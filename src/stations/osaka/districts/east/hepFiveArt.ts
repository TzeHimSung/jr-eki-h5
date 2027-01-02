import * as T from 'three'
import { Batch, canvas, contact, glow, label, onResetArt, random, solid, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import type { Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { addShaftCollar, addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import {
  FERRIS_BARRIER_FRONT_UV,
  FERRIS_BARRIER_REAR_UV,
  FERRIS_SKYLIGHT_FRONT_UV,
  FERRIS_SKYLIGHT_REAR_UV,
  HEP_FERRIS_AXLE,
  HEP_FIVE_1F_UV,
  HEP_FIVE_1F_VISUAL_UV,
  HEP_FIVE_7F_SOLID_CEIL_UV,
  HEP_FIVE_7F_UV,
  HEP_FIVE_7F_VISUAL_UV,
  HEP_FIVE_ALL_FLOORS,
  HEP_FIVE_ATRIUM_COLUMNS_UV,
  HEP_FIVE_ATRIUM_RAILS_UV,
  HEP_FIVE_ATRIUM_RING_FLOORS,
  HEP_FIVE_B1_INTERIOR_UV,
  HEP_FIVE_CEIL_SPECS,
  HEP_FIVE_LIFT_HOLE_UV,
  HEP_FIVE_RING_UV,
  HEP_FIVE_RING_VISUAL_UV,
  HEP_FIVE_SITE,
  WHITY_SEAM_NORTH_UV,
  WHITY_SEAM_SOUTH_UV,
  ferrisToWorld,
  hepFiveEscalators,
  hepFiveFixtures,
  hepFiveShops,
  hepFiveToWorld,
  type HepFiveFaceDir,
  type HepFiveFixtureSpec,
  type HepFiveFloorY,
  type HepFiveShopSpec,
} from './hepFiveLayout.ts'

// ============================================================================
// Wave 5 — HEP FIVE 4K Architectural Interior, Lighting, Merchandising & Signage
//          (B1F Whity Link & Tax-Free, 1F BEAMS STREET & Red-Whale Atrium,
//           2F–6F Ring Galleries & Munyugurumi Patio, 7F TAMLO & Ferris Wheel)
//
// Rendering, VRAM & Contract Guardrails:
//   - ZERO extra WebGL shader programs (uses ONLY oscRetailPbr, OscSignAtlas,
//     core/art.ts solid/steel/glow, and standard FrontSide MeshStandardMaterial).
//   - ZERO DoubleSide materials anywhere (never imports core/art.ts glass/railing).
//   - Strictly 3 packed FrontSide OscSignAtlas sheets (B1–2F, 3F–6F, 7F TAMLO &
//     Ferris Wheel; each 2048 x <=2048, <=12% aspect error, 0 bare numbers
//     36–46 / 56–58 in signMeta.texts), disposed cleanly on resetArt().
//   - ZERO coplanar / z-fighting overlaps:
//       * Floor overlays (+Y ShapeGeometry) at y + 0.018 (cleanly cut around
//         Glass Lift shaft & incoming escalator wells).
//       * Disjoint zone inlays (6F Munyugurumi mat, 7F oak boarding deck, 7F
//         TAMLO terrazzo bar pad, 1F BEAMS mat) strictly at y + 0.024.
//       * All shop/wall/fixture bases start at y + 0.034.
//       * Proud signage panels >= 0.028 m ahead of backing face.
//       * Visual ceilings strictly satisfy top < nextFloorY - 0.549.
//   - Per-floor visibility culling via oscFloorVisibility + lightweight
//     `atriumEdgeGroup` so 1F–6F visitors always see all 6 Red-Whale Atrium
//     ring balconies, glass balustrades, white columns & warm fascia coves.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const HEP_RED = 0xe01229
const TAX_BLUE = 0x0033cc
const NEON_PINK = 0xff52d4

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const sphereGeo = new T.SphereGeometry(0.5, 12, 10)
const ringGeo = new T.TorusGeometry(0.5, 0.07, 10, 28)
const horizRingGeo = new T.TorusGeometry(0.5, 0.045, 10, 32).rotateX(halfPi)

// ============================================================================
// 1. Lazily-Cached Procedural PBR Materials (Disposed via onResetArt())
// ============================================================================

interface HepFiveMats {
  readonly b1Terrazzo: T.MeshStandardMaterial
  readonly f1PearlTile: T.MeshStandardMaterial
  readonly galleryTile: T.MeshStandardMaterial
  readonly f6ConfettiTerrazzo: T.MeshStandardMaterial
  readonly f7TamloTile: T.MeshStandardMaterial
  readonly f7TamloTerrazzo: T.MeshStandardMaterial
  readonly beamsBrick: T.MeshStandardMaterial
  readonly tamloWhiteTile: T.MeshStandardMaterial
  readonly silverSlatCeil: T.MeshStandardMaterial
  readonly wallPlaster: T.MeshStandardMaterial
  readonly hepRedGloss: T.MeshStandardMaterial
  readonly taxFreeBlue: T.MeshStandardMaterial
  readonly blushChair: T.MeshStandardMaterial
  readonly darkMatTile: T.MeshStandardMaterial
}

let cachedMats: HepFiveMats | null = null
const activeAtlases: OscSignAtlas[] = []

function makeTileTex(
  seed: number,
  baseHex: string,
  specks: readonly string[],
  groutRgba: string,
  gridDiv = 2,
  rep = 14,
) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 520; i++) {
      c.fillStyle = specks[Math.floor(rng() * specks.length)]
      c.fillRect(rng() * 256, rng() * 256, 1.5 + rng() * 2.8, 1.5 + rng() * 2.8)
    }
    c.fillStyle = groutRgba
    const step = 256 / gridDiv
    for (let k = 0; k < gridDiv; k++) {
      c.fillRect(0, k * step, 256, 2)
      c.fillRect(k * step, 0, 2, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rep, rep)
  return tex
}

function makeConfettiTerrazzoTex() {
  // Iconic HEP FIVE 6F white terrazzo with colorful triangular confetti chips (6f_hep_five_munyugurumi_2025.jpg)
  const rng = random(6026)
  const colors = ['#d92662', '#1d8a8a', '#26448c', '#e66c37', '#f0b828', '#8a4fb8', '#3ba676']
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#ecebe7'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 2 ? '#e2e0da' : '#f4f3ef'
      c.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 2 + rng() * 3)
    }
    for (let i = 0; i < 56; i++) {
      const cx = rng() * 256
      const cy = rng() * 256
      const sz = 6 + rng() * 11
      const a = rng() * pi * 2
      c.fillStyle = colors[Math.floor(rng() * colors.length)]
      c.beginPath()
      c.moveTo(cx + Math.cos(a) * sz, cy + Math.sin(a) * sz)
      c.lineTo(cx + Math.cos(a + 2.1) * sz * 0.85, cy + Math.sin(a + 2.1) * sz * 0.85)
      c.lineTo(cx + Math.cos(a + 4.2) * sz * 0.9, cy + Math.sin(a + 4.2) * sz * 0.9)
      c.closePath()
      c.fill()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 16)
  return tex
}

function makeBrickTex() {
  // Authentic warm sandy-buff brick facade for 1F BEAMS STREET (1f_hep_five_beams_street_2026.webp)
  const rng = random(1998)
  const tones = ['#dfb286', '#d49d6e', '#e6be94', '#c99062', '#dca97c', '#e8c7a0']
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#c2aa92' // warm sandy mortar
    c.fillRect(0, 0, 256, 256)
    const rows = 10
    const cols = 4
    const rh = 256 / rows
    const cw = 256 / cols
    for (let r = 0; r < rows; r++) {
      const ox = (r % 2) * (cw * 0.5)
      for (let col = -1; col <= cols; col++) {
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(col * cw + ox + 2, r * rh + 2, cw - 4, rh - 4)
        c.fillStyle = 'rgba(120, 74, 38, 0.12)'
        c.fillRect(col * cw + ox + 2, r * rh + rh - 5, cw - 4, 3)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2.5, 2.2)
  return tex
}

function makeTamloGridTileTex() {
  // Iconic crisp white square ceramic tile w/ dark graphite grout for 7F TAMLO stadium steps
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#f2f0ea'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#3c4047'
    c.lineWidth = 2.5
    const step = 32
    for (let x = 0; x <= 256; x += step) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, 256)
      c.stroke()
    }
    for (let y = 0; y <= 256; y += step) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(256, y)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeSilverSlatTex() {
  // Silver-white linear metallic slat ceiling seen across HEP FIVE 1F–6F galleries
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#363b42'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 16) {
      c.fillStyle = '#dce0e6'
      c.fillRect(0, y + 2, 256, 11)
      c.fillStyle = '#eff2f6'
      c.fillRect(0, y + 3, 256, 3)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 16)
  return tex
}

function getMats(): HepFiveMats {
  if (cachedMats) return cachedMats
  cachedMats = {
    b1Terrazzo: new T.MeshStandardMaterial({
      name: 'HEP FIVE B1 Pale Terrazzo',
      map: makeTileTex(5101, '#e6e2da', ['#d8d3ca', '#f2efe8', '#cbc6bc'], 'rgba(130, 125, 118, 0.22)', 2, 16),
      roughness: 0.44,
      metalness: 0.04,
      emissive: 0x383530,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    f1PearlTile: new T.MeshStandardMaterial({
      name: 'HEP FIVE 1F Pearl Architectural Tile',
      map: makeTileTex(5102, '#eeeae3', ['#e2ddd4', '#f8f6f2', '#d7d1c7'], 'rgba(142, 138, 132, 0.24)', 4, 14),
      roughness: 0.36,
      metalness: 0.06,
      emissive: 0x3e3b35,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    galleryTile: new T.MeshStandardMaterial({
      name: 'HEP FIVE 2F-5F Youth Gallery Tile',
      map: makeTileTex(5103, '#e8e4dc', ['#dcd6cc', '#f4f1ea', '#d1cbc0'], 'rgba(134, 128, 120, 0.20)', 2, 16),
      roughness: 0.42,
      metalness: 0.05,
      emissive: 0x393630,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    f6ConfettiTerrazzo: new T.MeshStandardMaterial({
      name: 'HEP FIVE 6F Confetti Terrazzo',
      map: makeConfettiTerrazzoTex(),
      roughness: 0.42,
      metalness: 0.04,
      emissive: 0x3c3a37,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    f7TamloTile: new T.MeshStandardMaterial({
      name: 'HEP FIVE 7F TAMLO Matte Concrete Tile',
      map: makeTileTex(5107, '#d6d7da', ['#c8cacf', '#e2e4e8', '#bfc2c8'], 'rgba(110, 114, 120, 0.25)', 2, 15),
      roughness: 0.56,
      metalness: 0.04,
      emissive: 0x34363a,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    f7TamloTerrazzo: new T.MeshStandardMaterial({
      name: 'HEP FIVE 7F TAMLO Bar Speckled Terrazzo',
      map: makeTileTex(5108, '#edeae2', ['#2a2624', '#c97b5d', '#6e8c78', '#d9b56c'], 'rgba(140, 134, 126, 0.14)', 1, 8),
      roughness: 0.44,
      metalness: 0.04,
      emissive: 0x3a3731,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    beamsBrick: new T.MeshStandardMaterial({
      name: 'HEP FIVE 1F BEAMS STREET Brick',
      map: makeBrickTex(),
      roughness: 0.78,
      metalness: 0.02,
      emissive: 0x38281c,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    tamloWhiteTile: new T.MeshStandardMaterial({
      name: 'HEP FIVE 7F TAMLO Stadium Ceramic Tile',
      map: makeTamloGridTileTex(),
      roughness: 0.32,
      metalness: 0.06,
      emissive: 0x3e3d39,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    silverSlatCeil: new T.MeshStandardMaterial({
      name: 'HEP FIVE Silver Linear Slat Ceiling',
      map: makeSilverSlatTex(),
      roughness: 0.46,
      metalness: 0.34,
      emissive: 0x3a3e44,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    wallPlaster: new T.MeshStandardMaterial({
      name: 'HEP FIVE Matte Warm White Wall',
      color: 0xf1eee8,
      roughness: 0.82,
      metalness: 0.02,
      emissive: 0x3c3a36,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    hepRedGloss: new T.MeshStandardMaterial({
      name: 'HEP FIVE Signature Red Lacquer',
      color: HEP_RED,
      roughness: 0.26,
      metalness: 0.22,
      emissive: 0x620812,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    taxFreeBlue: new T.MeshStandardMaterial({
      name: 'Global Blue Tax-Free Cobalt',
      color: TAX_BLUE,
      roughness: 0.34,
      metalness: 0.1,
      emissive: 0x051866,
      emissiveIntensity: 0.34,
      side: T.FrontSide,
    }),
    blushChair: new T.MeshStandardMaterial({
      name: 'TAMLO Blush Peach Cafe Chair',
      color: 0xe6a392,
      roughness: 0.46,
      metalness: 0.04,
      emissive: 0x38201a,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    darkMatTile: new T.MeshStandardMaterial({
      name: 'HEP FIVE 6F Charcoal Display Mat',
      color: 0x2f2b29,
      roughness: 0.62,
      metalness: 0.06,
      emissive: 0x151312,
      emissiveIntensity: 0.18,
      side: T.FrontSide,
    }),
  }
  return cachedMats
}

onResetArt(() => {
  if (cachedMats) {
    for (const mat of Object.values(cachedMats)) {
      if (mat.map) {
        mat.map.dispose()
        releaseDrawingSurface(mat.map.source.data)
      }
      mat.dispose()
    }
    cachedMats = null
  }
  for (const atlas of activeAtlases) atlas.dispose()
  activeAtlases.length = 0
})

// ============================================================================
// 2. Geometry Helpers (Strictly FrontSide, World-Space Oriented ShapeGeometries)
// ============================================================================

function toWorldRing(uv: readonly Point[]): Point[] {
  return uv.map(([u, v]) => hepFiveToWorld(u, v))
}

function makeUpShape(ringWorld: readonly Point[], holesWorld: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  const shape = new T.Shape(ringWorld.map(([x, z]) => new T.Vector2(x, -z)))
  for (const h of holesWorld) shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, -z))))
  return new T.ShapeGeometry(shape)
}

function makeDownShape(ringWorld: readonly Point[], holesWorld: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  const shape = new T.Shape(ringWorld.map(([x, z]) => new T.Vector2(x, z)))
  for (const h of holesWorld) shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, z))))
  return new T.ShapeGeometry(shape)
}

function addFloorMesh(
  group: T.Group,
  y: number,
  ringWorld: readonly Point[],
  holesWorld: readonly (readonly Point[])[],
  mat: T.Material,
  name: string,
) {
  const geo = makeUpShape(ringWorld, holesWorld)
  // Normalize world-space planar UVs (~0.025 per metre so repeat.set(14..16) maps cleanly)
  const pos = geo.getAttribute('position') as T.BufferAttribute
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.024, pos.getY(i) * 0.024)
  }
  uv.needsUpdate = true
  const mesh = new T.Mesh(geo, mat)
  mesh.rotation.x = -halfPi
  mesh.position.y = y
  mesh.name = name
  group.add(mesh)
  return mesh
}

function addCeilingMesh(
  group: T.Group,
  y: number,
  ringWorld: readonly Point[],
  holesWorld: readonly (readonly Point[])[],
  mat: T.Material,
  name: string,
) {
  const geo = makeDownShape(ringWorld, holesWorld)
  const pos = geo.getAttribute('position') as T.BufferAttribute
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.024, pos.getY(i) * 0.024)
  }
  uv.needsUpdate = true
  const mesh = new T.Mesh(geo, mat)
  mesh.rotation.x = halfPi
  mesh.position.y = y
  mesh.name = name
  group.add(mesh)
  return mesh
}

function wellRectWorld(well: { u0: number; u1: number; v0: number; v1: number }, pad = 0.02): Point[] {
  return [
    hepFiveToWorld(well.u0 - pad, well.v0 - pad),
    hepFiveToWorld(well.u1 + pad, well.v0 - pad),
    hepFiveToWorld(well.u1 + pad, well.v1 + pad),
    hepFiveToWorld(well.u0 - pad, well.v1 + pad),
  ]
}

/** Strictly FrontSide clear-glass balustrade (0 DoubleSide, 0 coplanar). */
function addGlassBalustrade(
  b: Batch,
  pbr: OscRetailPbrPalette,
  a: Point,
  cPt: Point,
  y: number,
  height = 1.12,
  withFasciaGlow = false,
  fasciaBottomY?: number,
) {
  const [x0, z0] = a
  const [x1, z1] = cPt
  const len = Math.hypot(x1 - x0, z1 - z0)
  if (len < 0.05) return
  const yaw = Math.atan2(z0 - z1, x1 - x0)
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  // Brushed silver shoe [y + 0.034, y + 0.130]
  b.block(cx, y + 0.082, cz, len, 0.096, 0.098, 0xdce0e5, pbr.brushedAluminum, yaw)
  // Clear glass panel [y + 0.134, y + height - 0.044]
  const glassH = height - 0.178
  b.block(cx, y + 0.134 + glassH * 0.5, cz, len - 0.02, glassH, 0.034, 0xffffff, pbr.clearGlass, yaw)
  // Slim silver handrail [y + height - 0.04, y + height]
  b.block(cx, y + height - 0.02, cz, len + 0.02, 0.04, 0.058, 0xe4e8ec, pbr.brushedAluminum, yaw)
  // Vertical stainless posts
  const posts = Math.max(2, Math.ceil(len / 2.2))
  for (let i = 0; i <= posts; i++) {
    const t = i / posts
    const px = x0 + (x1 - x0) * t
    const pz = z0 + (z1 - z0) * t
    b.block(px, y + 0.134 + glassH * 0.5, pz, 0.038, glassH - 0.01, 0.054, 0xc8cfd6, steel, yaw)
  }
  if (withFasciaGlow && fasciaBottomY !== undefined) {
    // Slab edge brushed-silver fascia extending full interlayer from lower ceiling up to upper slab
    // (fTop = y + 0.016 stays strictly below y + 0.018 floor overlay -> zero coplanar overlap!)
    const fTop = y + 0.016
    const fH = Math.max(0.14, fTop - fasciaBottomY)
    b.block(cx, fasciaBottomY + fH * 0.5, cz, len + 0.04, fH, 0.14, 0xf2f4f7, pbr.brushedAluminum, yaw)
    b.block(cx, fasciaBottomY + 0.045, cz, len - 0.04, 0.042, 0.165, 0xffe4b8, glow, yaw)
  }
}

/** Full-height crystal-clear glass safety barrier on 7F separating visitors from the rotating Ferris wheel. */
function addFerrisGlassBarrier(
  b: Batch,
  pbr: OscRetailPbrPalette,
  aWorld: Point,
  bWorld: Point,
  y: number,
  height = 3.38,
) {
  const [x0, z0] = aWorld
  const [x1, z1] = bWorld
  const len = Math.hypot(x1 - x0, z1 - z0)
  if (len < 0.05) return
  const yaw = Math.atan2(z0 - z1, x1 - x0)
  const cx = (x0 + x1) * 0.5
  const cz = (z0 + z1) * 0.5
  // Brushed aluminum base plinth [y + 0.034, y + 0.154]
  b.block(cx, y + 0.094, cz, len, 0.12, 0.14, 0xd5dade, pbr.brushedAluminum, yaw)
  // Full-height clear architectural glazing [y + 0.158, y + height - 0.08]
  const glassH = height - 0.238
  b.block(cx, y + 0.158 + glassH * 0.5, cz, len - 0.04, glassH, 0.04, 0xffffff, pbr.clearGlass, yaw)
  // Horizontal brushed-steel waist safety rail at y + 1.12
  b.block(cx, y + 1.12, cz, len, 0.048, 0.072, 0xdce0e5, pbr.brushedAluminum, yaw)
  // Top stainless header transom
  b.block(cx, y + height - 0.038, cz, len + 0.04, 0.076, 0.12, 0xc8ced4, pbr.brushedAluminum, yaw)
  // Vertical slim stainless mullions every 2.4 m
  const bays = Math.max(2, Math.ceil(len / 2.4))
  for (let i = 0; i <= bays; i++) {
    const t = i / bays
    const px = x0 + (x1 - x0) * t
    const pz = z0 + (z1 - z0) * t
    b.block(px, y + 0.158 + glassH * 0.5, pz, 0.068, glassH, 0.098, 0xbec5cc, pbr.brushedAluminum, yaw)
  }
}

function localFrontParams(dir: HepFiveFaceDir): { rot: number; nu: number; nv: number } {
  switch (dir) {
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

// ============================================================================
// 3. Three Packed FrontSide Signage Atlases (B1–2F, 3F–6F, 7F TAMLO & Ferris)
// ============================================================================

function drawTaxFreeHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, w, h)
  // Red cherry-blossom Tax-Free badge on left
  c.fillStyle = '#e01229'
  c.beginPath()
  c.arc(h * 0.58, h * 0.5, h * 0.32, 0, pi * 2)
  c.fill()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(h * 0.58, h * 0.5, h * 0.11, 0, pi * 2)
  c.fill()
  label(c, 'Japan. Tax-free', h * 1.06, h * 0.42, h * 0.24, '#1b263b', 740, 'left', w * 0.32)
  label(c, 'Counter  免税カウンター', h * 1.06, h * 0.72, h * 0.19, '#4c566a', 600, 'left', w * 0.34)
  label(c, 'Global Blue', w * 0.94, h * 0.52, h * 0.44, '#002e8a', 860, 'right', w * 0.46)
}

function drawTaxFreeSkirt(c: Ink, w: number, h: number) {
  c.fillStyle = '#0033cc'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffffff'
  c.fillRect(w * 0.28, h * 0.16, w * 0.44, h * 0.32)
  label(c, 'Enjoy', w * 0.5, h * 0.33, h * 0.26, '#0033cc', 860, 'center', w * 0.4)
  label(c, 'the journey', w * 0.5, h * 0.72, h * 0.28, '#ffffff', 780, 'center', w * 0.84)
}

function drawBeamsMarquee(c: Ink, w: number, h: number) {
  c.fillStyle = '#241e1a'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#f06423'
  c.fillRect(0, h - Math.max(4, h * 0.08), w, Math.max(4, h * 0.08))
  label(c, 'B E A M S', w * 0.5, h * 0.48, h * 0.56, '#ffffff', 900, 'center', w * 0.86)
}

function drawBeamsStreetPlaque(c: Ink, w: number, h: number) {
  c.fillStyle = '#e2b98e'
  c.fillRect(0, 0, w, h)
  label(c, 'BEAMS', w * 0.5, h * 0.38, h * 0.42, '#2a1d14', 900, 'center', w * 0.88)
  label(c, 'S T R E E T', w * 0.5, h * 0.76, h * 0.24, '#3d2a1c', 820, 'center', w * 0.84)
}

function drawMunyuBanner(c: Ink, w: number, h: number) {
  c.fillStyle = '#f3e5ff'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#ff8ec8'
  c.lineWidth = Math.max(4, h * 0.06)
  c.strokeRect(4, 4, w - 8, h - 8)
  label(c, 'KThingS Presents', w * 0.5, h * 0.3, h * 0.22, '#8b5fb5', 700, 'center', w * 0.84)
  label(c, 'むにゅぐるみパティオ', w * 0.5, h * 0.68, h * 0.36, '#5b3680', 840, 'center', w * 0.9)
}

function drawMunyuStandee(c: Ink, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#5db7f2')
  g.addColorStop(0.55, '#9ed9ff')
  g.addColorStop(1, '#fff0f7')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ff7eb6'
  c.fillRect(w * 0.08, h * 0.06, w * 0.84, h * 0.12)
  label(c, '好評発売中!', w * 0.5, h * 0.12, h * 0.075, '#ffffff', 820, 'center', w * 0.76)
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(w * 0.5, h * 0.52, w * 0.29, 0, pi * 2)
  c.fill()
  c.fillStyle = '#73c2fb'
  c.beginPath()
  c.arc(w * 0.5, h * 0.52, w * 0.22, 0, pi * 2)
  c.fill()
  label(c, 'PLUSH COLLECTION', w * 0.5, h * 0.84, h * 0.065, '#3b5998', 780, 'center', w * 0.86)
  label(c, 'HEP FIVE 6F', w * 0.5, h * 0.92, h * 0.055, '#6a4c93', 700, 'center', w * 0.8)
}

function drawTamloStadiumLogo(c: Ink, w: number, h: number) {
  // Staggered charcoal-grey architectural `T A M / L O` sign (7f_hep_five_tamlo_official_01.webp)
  c.fillStyle = '#5f6368'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(4, h * 0.04)
  c.strokeRect(4, 4, w - 8, h - 8)
  label(c, 'T  A  M', w * 0.36, h * 0.34, h * 0.38, '#ffffff', 640, 'center', w * 0.62)
  label(c, 'L   O', w * 0.64, h * 0.72, h * 0.38, '#ffffff', 640, 'center', w * 0.56)
  label(c, 'EAT & MEET', w * 0.2, h * 0.74, h * 0.14, '#e5e7eb', 580, 'center', w * 0.32)
}

function drawTamloBarRoundel(c: Ink, w: number, h: number) {
  c.fillStyle = '#38363a'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#ff6ae0'
  c.lineWidth = Math.max(6, w * 0.05)
  c.beginPath()
  c.arc(w * 0.5, h * 0.5, Math.min(w, h) * 0.43, 0, pi * 2)
  c.stroke()
  label(c, 'EAT & MEET', w * 0.5, h * 0.32, h * 0.14, '#ffe6fa', 760, 'center', w * 0.68)
  label(c, 'T A M L O', w * 0.5, h * 0.6, h * 0.22, '#ffffff', 820, 'center', w * 0.72)
}

function drawMaruburgNoren(c: Ink, w: number, h: number) {
  c.fillStyle = '#f8f5ef'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#1f1e1d'
  c.lineWidth = 4
  c.strokeRect(4, 4, w - 8, h - 8)
  label(c, 'MB', w * 0.5, h * 0.42, h * 0.46, '#1a1918', 900, 'center', w * 0.8)
  label(c, 'MARUBURG', w * 0.5, h * 0.78, h * 0.18, '#383430', 740, 'center', w * 0.82)
}

function drawFerrisGantry(c: Ink, w: number, h: number) {
  c.fillStyle = '#181e28'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e01229'
  c.fillRect(0, 0, w * 0.18, h)
  c.fillStyle = '#ff4b5c'
  c.fillRect(0, h - Math.max(4, h * 0.08), w, Math.max(4, h * 0.08))
  label(c, '7F', w * 0.09, h * 0.54, h * 0.52, '#ffffff', 900, 'center', w * 0.15)
  label(c, 'FERRIS WHEEL BOARDING', w * 0.58, h * 0.38, h * 0.34, '#ffffff', 860, 'center', w * 0.76)
  label(c, 'HEP FIVE 観覧車 乗場ロビー · ¥800 / 15 min', w * 0.58, h * 0.76, h * 0.22, '#ffd6dc', 640, 'center', w * 0.76)
}

function drawFerrisTicketBoard(c: Ink, w: number, h: number) {
  c.fillStyle = '#20151b'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e01229'
  c.fillRect(0, 0, w, h * 0.32)
  label(c, 'TICKET · 観覧車チケット売場', w * 0.5, h * 0.17, h * 0.17, '#ffffff', 840, 'center', w * 0.9)
  label(c, '¥800  /  15 min', w * 0.5, h * 0.56, h * 0.28, '#ffe394', 860, 'center', w * 0.86)
  label(c, '11:00 – 22:45  LAST RIDE · 52 RED GONDOLAS', w * 0.5, h * 0.84, h * 0.13, '#f2d8de', 600, 'center', w * 0.9)
}

function drawWhityLinkHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#222b3e'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e01229'
  c.fillRect(0, 0, w * 0.22, h)
  c.fillStyle = '#f2d072'
  c.fillRect(0, h - Math.max(4, h * 0.08), w, Math.max(4, h * 0.08))
  label(c, 'HEP FIVE', w * 0.11, h * 0.52, h * 0.38, '#ffffff', 900, 'center', w * 0.19)
  label(c, 'B1F  FASHION · COSMETICS · TAX-FREE', w * 0.61, h * 0.4, h * 0.32, '#ffffff', 820, 'center', w * 0.72)
  label(c, 'ヘップファイブ B1F  ·  免税カウンター / エスカレーター 1F–7F', w * 0.61, h * 0.76, h * 0.19, '#dce8ff', 600, 'center', w * 0.72)
}

function drawInfoHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e01229'
  c.fillRect(0, 0, w * 0.22, h)
  label(c, 'i', w * 0.11, h * 0.54, h * 0.62, '#ffffff', 900, 'center', w * 0.16)
  label(c, 'INFORMATION', w * 0.61, h * 0.42, h * 0.36, '#1c1f24', 840, 'center', w * 0.72)
  label(c, 'インフォメーション · HEP FIVE 1F', w * 0.61, h * 0.78, h * 0.2, '#626870', 600, 'center', w * 0.72)
}

function buildAtlases() {
  const lowAtlas = new OscSignAtlas({
    name: 'HEP FIVE B1F-2F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 150,
    theme: 'hep',
  })
  const midAtlas = new OscSignAtlas({
    name: 'HEP FIVE 3F-6F Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 150,
    theme: 'hep',
  })
  const topAtlas = new OscSignAtlas({
    name: 'HEP FIVE 7F TAMLO & Ferris Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 150,
    theme: 'hep',
  })
  activeAtlases.push(lowAtlas, midAtlas, topAtlas)

  // Register shop fascias onto their floor-band atlas
  for (const s of hepFiveShops) {
    const atlas = s.y <= 6 ? lowAtlas : s.y <= 22 ? midAtlas : topAtlas
    const frontLen = s.front === '+u' || s.front === '-u' ? s.v1 - s.v0 : s.u1 - s.u0
    const signW = Math.min(6.4, Math.max(3.2, frontLen - 0.9))
    const signH = s.y === 12 || s.y === 15 ? 0.52 : 0.72
    atlas.addPanel(
      `shop-${s.id}`,
      signW,
      signH,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: s.title,
          sub: s.sub,
          bg: s.bg,
          fg: s.fg,
          accent: s.accent,
        }),
      { texts: [s.title, s.jp] },
    )
  }

  // B1F–2F Hero Panels
  lowAtlas
    .addPanel('b1-whity-header', 6.4, 0.86, drawWhityLinkHeader, {
      texts: ['HEP FIVE B1F', 'TAX-FREE'],
    })
    .addPanel('b1-taxfree-header', 5.2, 0.74, drawTaxFreeHeader, {
      texts: ['Japan. Tax-free Counter', 'Global Blue'],
    })
    .addPanel('b1-taxfree-skirt', 4.6, 0.88, drawTaxFreeSkirt, {
      texts: ['Enjoy the journey'],
    })
    .addPanel('f1-info-header', 2.1, 0.54, drawInfoHeader, {
      texts: ['INFORMATION', 'HEP FIVE 1F'],
    })
    .addPanel('f1-beams-marquee', 4.8, 0.82, drawBeamsMarquee, {
      texts: ['BEAMS'],
    })
    .addPanel('f1-beams-plaque', 2.2, 1.05, drawBeamsStreetPlaque, {
      texts: ['BEAMS STREET'],
    })

  // 3F–6F Hero Panels & Atrium Level Badges
  midAtlas
    .addPanel('f6-munyu-banner', 3.6, 0.76, drawMunyuBanner, {
      texts: ['KThingS Presents', 'むにゅぐるみパティオ'],
    })
    .addPanel('f6-munyu-standee', 0.92, 1.48, drawMunyuStandee, {
      texts: ['PLUSH COLLECTION', 'HEP FIVE 6F'],
    })
  for (const [lvl, desc] of [
    ['2F', '2F  STREET & MODE  ·  SUPER SPINNS / EMODA'],
    ['3F', '3F  CASUAL & WHALE OVERLOOK  ·  RAY CASSIN / BEIDELLI'],
    ['4F', '4F  ACCESSORIES & LIFESTYLE  ·  Lattice / niko and ...'],
    ['5F', '5F  STREET SELECT  ·  Chikashitsu + / MELTING POT'],
    ['6F', '6F  CHARACTER GOODS  ·  Munyugurumi Patio / LULUTI'],
  ] as const) {
    midAtlas.addPanel(
      `badge-${lvl}`,
      4.4,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: desc,
          bg: '#242830',
          fg: '#ffffff',
          accent: '#e01229',
        }),
      { texts: [lvl, desc] },
    )
  }

  // 7F TAMLO & Ferris Wheel Hero Panels
  topAtlas
    .addPanel('f7-tamlo-stadium', 3.4, 1.32, drawTamloStadiumLogo, {
      texts: ['TAMLO', 'EAT & MEET'],
    })
    .addPanel('f7-tamlo-roundel', 1.24, 1.24, drawTamloBarRoundel, {
      texts: ['EAT & MEET', 'TAMLO'],
    })
    .addPanel('f7-maruburg-noren', 1.7, 0.88, drawMaruburgNoren, {
      texts: ['MB', 'MARUBURG'],
    })
    .addPanel('f7-ferris-gantry', 6.4, 0.92, drawFerrisGantry, {
      texts: ['FERRIS WHEEL BOARDING', 'HEP FIVE 観覧車 7F'],
    })
    .addPanel('f7-ferris-ticket', 3.8, 1.35, drawFerrisTicketBoard, {
      texts: ['TICKET', '¥800 / 15 min', '観覧車チケット売場'],
    })

  return { lowAtlas, midAtlas, topAtlas }
}

// ============================================================================
// 4. Shopfront & Hero Fixture Builders (Disjoint Bases >= y + 0.034)
// ============================================================================

function buildShopfront(
  b: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: HepFiveMats,
  s: HepFiveShopSpec,
) {
  const cu = (s.u0 + s.u1) * 0.5
  const cv = (s.v0 + s.v1) * 0.5
  const wu = s.u1 - s.u0 - 0.06
  const dv = s.v1 - s.v0 - 0.06
  const base = s.y + 0.034
  const h = s.height - 0.04
  const { rot, nu, nv } = localFrontParams(s.front)
  const frontW = nu !== 0 ? dv : wu
  const shopDepth = nu !== 0 ? wu : dv
  const worldYaw = HEP_FIVE_SITE.yaw + rot
  const [cx, cz] = hepFiveToWorld(cu, cv)

  // Local helper relative to shopfront center facing +Z (outward normal = (nu, nv))
  const atShop = (alongFront: number, insetFromFront: number): Point => {
    const du = nu !== 0 ? nu * (shopDepth * 0.5 - insetFromFront) : nv * alongFront
    const dvOff = nv !== 0 ? nv * (shopDepth * 0.5 - insetFromFront) : -nu * alongFront
    return hepFiveToWorld(cu + du, cv + dvOff)
  }

  // Hero Flagship 1F BEAMS STREET (brick surround + corrugated brushed-steel theater-bulb marquee!)
  if (s.style === 'beamsBrick') {
    // Deep warm interior backdrop
    const [bx, bz] = atShop(0, shopDepth * 0.58)
    b.block(bx, base + h * 0.5, bz, frontW - 0.08, h, shopDepth * 0.82, 0x3b2a1e, pbr.warmOak, worldYaw)
    // Flanking honey-buff brick entrance piers (1f_hep_five_beams_street_2026.webp)
    const openingW = Math.min(4.6, frontW * 0.44)
    const pierW = (frontW - openingW) * 0.5
    for (const side of [-1, 1] as const) {
      const [px, pz] = atShop(side * (openingW * 0.5 + pierW * 0.5), 0.28)
      b.block(px, base + h * 0.5, pz, pierW - 0.04, h, 0.52, 0xffffff, mats.beamsBrick, worldYaw)
      // Charcoal steel portal vertical edge jamb
      const [jx, jz] = atShop(side * (openingW * 0.5 + 0.05), 0.04)
      b.block(jx, base + h * 0.5, jz, 0.09, h, 0.14, 0x24262a, pbr.darkCharcoalFrame, worldYaw)
    }
    // Brick upper header above doorway
    const doorH = 3.25
    const [hx, hz] = atShop(0, 0.28)
    b.block(hx, base + doorH + (h - doorH) * 0.5, hz, openingW + 0.04, h - doorH, 0.52, 0xffffff, mats.beamsBrick, worldYaw)
    // Cantilevered corrugated brushed-steel marquee canopy projecting cleanly 0.35 m inside shop margin
    const [mx, mz] = atShop(0, 0.06)
    b.block(mx, base + doorH + 0.16, mz, openingW + 2.4, 0.34, 0.54, 0xe4e8ed, pbr.brushedAluminum, worldYaw)
    // Warm glowing theater-bulb underside array!
    for (let i = -6; i <= 6; i++) {
      const [lx, lz] = atShop(i * 0.46, 0.02)
      b.dot(lx, base + doorH - 0.03, lz, 0.09, 0.05, 0.09, 0xffe4a8, glow, true)
    }
    // Illuminated interior oak showcase racks + warm wash visible inside the doorway
    const [ix, iz] = atShop(0, 0.92)
    b.block(ix, base + 0.56, iz, openingW - 0.6, 0.88, 0.58, 0xffffff, pbr.warmOak, worldYaw)
    b.block(ix, base + doorH - 0.12, iz, openingW - 0.4, 0.05, 0.22, 0xffecc8, glow, worldYaw)
    // Top BEAMS marquee sign + brick-pier BEAMS STREET plaque (proud >= 0.03 m!)
    const [sx, sz] = atShop(0, -0.02)
    atlas.stamp('f1-beams-marquee', sx, base + doorH + 0.78, sz, worldYaw, { w: 4.8, h: 0.82 })
    const [plx, plz] = atShop(-openingW * 0.5 - pierW * 0.5, -0.03)
    atlas.stamp('f1-beams-plaque', plx, base + 1.95, plz, worldYaw, { w: 2.2, h: 1.05 })
    return
  }

  // Standard & Themed HEP FIVE Storefronts (recessed backlit showcase + crisp architectural frame + proud fascia!)
  const fasciaH = s.y === 12 || s.y === 15 ? 0.56 : 0.78
  const fasciaY = base + h - fasciaH * 0.5 - 0.04
  const bodyTint =
    s.style === 'sheltterDark' || s.style === 'maruburgBlack' || s.style === 'brutalistSteel'
      ? 0x22252a
      : s.style === 'neonVintage'
        ? 0x201a2c
        : s.style === 'starbucksGreen'
          ? 0x2a3b30
          : s.style === 'nikoTimber'
            ? 0x3b483d
            : s.style === 'pomuAmber'
              ? 0x5c241e
              : s.style === 'munyugurumiPatio' || s.style === 'chiikawaKawaii'
                ? 0xf7eef8
                : 0xebe6de
  const bodyMat =
    s.style === 'nikoTimber' || s.style === 'starbucksGreen'
      ? pbr.warmOak
      : s.style === 'sheltterDark' || s.style === 'brutalistSteel' || s.style === 'maruburgBlack'
        ? pbr.darkCharcoalFrame
        : s.style === 'fashionWarm' || s.style === 'dressChampagne' || s.style === 'seoulBeige'
          ? pbr.champagneLimestone
          : archPlasterMat()

  // Solid recessed shop core (inset 0.16 m behind front plane so display bay has real depth!)
  const [coreX, coreZ] = atShop(0, shopDepth * 0.5 + 0.08)
  b.block(coreX, base + h * 0.5, coreZ, frontW, h, Math.max(0.4, shopDepth - 0.18), bodyTint, bodyMat, worldYaw)

  // Framing pilasters & upper fascia frieze at front face
  const pilasterW = 0.28
  for (const side of [-1, 1] as const) {
    const [px, pz] = atShop(side * (frontW * 0.5 - pilasterW * 0.5), 0.12)
    b.block(px, base + h * 0.5, pz, pilasterW, h, 0.24, bodyTint, bodyMat, worldYaw)
  }
  const [fx, fz] = atShop(0, 0.12)
  b.block(fx, fasciaY, fz, frontW, fasciaH + 0.08, 0.24, bodyTint, bodyMat, worldYaw)

  // Recessed showcase window glazing + warm top valence LED + merchandise shelving inside the bay
  const winW = Math.max(1.2, frontW - pilasterW * 2 - 0.12)
  const winH = Math.max(1.1, h - fasciaH - 0.32)
  const [wx, wz] = atShop(0, 0.09)
  b.block(wx, base + 0.16 + winH * 0.5, wz, winW, winH, 0.032, 0xffffff, pbr.clearGlass, worldYaw)
  // Low stone/wood display plinth & backlit header strip inside showcase
  const [plX, plZ] = atShop(0, 0.22)
  b.block(plX, base + 0.18, plZ, winW - 0.06, 0.32, 0.22, 0xd8d2c8, pbr.champagneLimestone, worldYaw)
  b.block(plX, base + 0.16 + winH - 0.05, plZ, winW - 0.12, 0.04, 0.08, 0xfff0d4, glow, worldYaw)

  // Merchandise accents inside shopfront window (clothing racks / plush shelves / cafe menu boards)
  const rackCount = Math.max(2, Math.min(5, Math.floor(winW / 1.8)))
  const accentPalette = [0xe86d82, 0x5ea9d8, 0xf2c96b, 0x62b895, 0x9b72cf]
  for (let i = 0; i < rackCount; i++) {
    const uOff = ((i + 0.5) / rackCount - 0.5) * (winW - 0.6)
    const [rx, rz] = atShop(uOff, 0.26)
    const col =
      s.style === 'sheltterDark' || s.style === 'brutalistSteel'
        ? i % 2 === 0
          ? 0x353840
          : 0xdedbd4
        : accentPalette[(i + Math.abs(Math.round(s.y))) % accentPalette.length]
    b.block(rx, base + 0.72, rz, 0.54, 0.68, 0.14, col, solid, worldYaw)
  }

  // Proud FrontSide fascia sign (>= 0.03 m ahead of backing face)
  const signW = Math.min(6.4, Math.max(3.2, frontW - 0.9))
  const signH = s.y === 12 || s.y === 15 ? 0.52 : 0.72
  const [sx, sz] = atShop(0, -0.03)
  atlas.stamp(`shop-${s.id}`, sx, fasciaY, sz, worldYaw, { w: signW, h: signH })

  // 7F Maruburg authentic white `MB` noren cloth hanging beneath the black fascia (7f_hep_five_tamlo_03.jpg)
  if (s.style === 'maruburgBlack') {
    const [nx, nz] = atShop(-1.1, -0.025)
    atlas.stamp('f7-maruburg-noren', nx, base + h - fasciaH - 0.58, nz, worldYaw, { w: 1.7, h: 0.88 })
  }

  // Subtle floor contact shadow along shop base
  contact(b, cx, s.y + 0.026, cz, Math.min(frontW, 4), Math.min(shopDepth, 2.5))
}

function buildHeroFixture(
  b: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: HepFiveMats,
  fx: HepFiveFixtureSpec,
) {
  const site = fx.frame === 'ferris' ? HEP_FERRIS_AXLE : HEP_FIVE_SITE
  const ca = (fx.a0 + fx.a1) * 0.5
  const cb = (fx.b0 + fx.b1) * 0.5
  const wa = fx.a1 - fx.a0 - 0.04
  const db = fx.b1 - fx.b0 - 0.04
  const base = fx.y + 0.034
  const { rot, nu, nv } = localFrontParams(fx.front)
  const worldYaw = site.yaw + rot
  const pt = (u: number, v: number): Point => localPoint(site.x, site.z, site.yaw, u, v)
  const [cx, cz] = pt(ca, cb)

  switch (fx.kind) {
    case 'taxFreeCounter': {
      // B1F Global Blue TAX-FREE COUNTER (b1_hep_five_taxfree_counter.webp)
      // Vivid cobalt counter front + crisp white canopy + warm birch slat rear wall
      const [rx, rz] = pt(fx.a1 - 0.35, cb)
      b.block(rx, base + 1.5, rz, db, 3.0, 0.45, 0xf2eee6, mats.wallPlaster, worldYaw)
      // Warm birch vertical slats on back wall
      for (let k = -4; k <= 4; k++) {
        const [slx, slz] = pt(fx.a1 - 0.62, cb + k * 0.34)
        b.block(slx, base + 1.45, slz, 0.08, 2.7, 0.09, 0xffffff, pbr.warmOak, worldYaw)
      }
      // Vivid cobalt blue reception counter desk along front (-u)
      const [dx, dz] = pt(fx.a0 + 0.48, cb)
      b.block(dx, base + 0.48, dz, db - 0.16, 0.96, 0.78, 0xffffff, mats.taxFreeBlue, worldYaw)
      b.block(dx, base + 0.99, dz, db - 0.1, 0.06, 0.86, 0xf5f4f0, pbr.champagneLimestone, worldYaw)
      // Crisp white overhead canopy fascia supported by sleek silver corner posts
      b.block(cx, base + 2.66, cz, db + 0.04, 0.72, wa, 0xf7f7f5, mats.wallPlaster, worldYaw)
      b.block(cx, base + 2.28, cz, db - 0.3, 0.04, wa - 0.3, 0xfff5e0, glow, worldYaw)
      for (const sb of [fx.b0 + 0.18, fx.b1 - 0.18]) {
        const [px, pz] = pt(fx.a0 + 0.18, sb)
        b.block(px, base + 1.32, pz, 0.18, 2.64, 0.18, 0xd8dce2, pbr.brushedAluminum, worldYaw)
      }
      // Proud Global Blue header & "Enjoy the journey" cobalt skirt panels!
      const [hx, hz] = pt(fx.a0 - 0.02, cb)
      atlas.stamp('b1-taxfree-header', hx, base + 2.66, hz, worldYaw, { w: Math.min(3.5, db - 0.2), h: 0.62 })
      atlas.stamp('b1-taxfree-skirt', hx + (dx - cx) * 0.02, base + 0.48, hz + (dz - cz) * 0.02, worldYaw, {
        w: Math.min(3.2, db - 0.4),
        h: 0.78,
      })
      return
    }

    case 'infoCounter1F': {
      // 1F INFORMATION Counter centered at (-6.8, -5.2)
      b.block(cx, base + 0.48, cz, db, 0.96, wa, 0xf5f4f0, mats.wallPlaster, worldYaw)
      b.block(cx, base + 0.12, cz, db + 0.04, 0.2, wa + 0.04, HEP_RED, mats.hepRedGloss, worldYaw)
      b.block(cx, base + 0.99, cz, db + 0.06, 0.06, wa + 0.06, 0xffffff, pbr.champagneLimestone, worldYaw)
      // Rear illuminated information pylon + header sign
      const [px, pz] = pt(fx.a0 + 0.16, cb)
      b.block(px, base + 1.12, pz, db - 0.14, 2.24, 0.22, 0x26292e, pbr.darkCharcoalFrame, worldYaw)
      const [sx, sz] = pt(fx.a0 + 0.31, cb)
      atlas.stamp('f1-info-header', sx, base + 1.88, sz, worldYaw, { w: 1.9, h: 0.49 })
      return
    }

    case 'munyugurumiIsland': {
      // 6F Munyugurumi Patio freestanding wire-grid plushie showcase island (6f_hep_five_munyugurumi_2025.jpg)
      b.block(cx, base + 0.38, cz, db, 0.76, wa, 0xf6f4f0, mats.wallPlaster, worldYaw)
      b.block(cx, base + 0.79, cz, db + 0.04, 0.06, wa + 0.04, 0xd8dce2, pbr.brushedAluminum, worldYaw)
      // Upper pastel plushie tier shelves + colorful plush cushions
      b.block(cx, base + 1.14, cz, db - 0.2, 0.06, wa - 0.3, 0xffffff, mats.wallPlaster, worldYaw)
      const plushCols = [0xffb3d9, 0x9be8d8, 0xffe082, 0xcab8ff, 0x90d5ff, 0xff9e80]
      for (let r = 0; r < 6; r++) {
        const bPos = fx.b0 + 0.55 + r * ((fx.b1 - fx.b0 - 1.1) / 5)
        for (const aOff of [-0.48, 0, 0.48]) {
          const [px, pz] = pt(ca + aOff, bPos)
          b.dot(px, base + 0.96, pz, 0.34, 0.28, 0.34, plushCols[(r + Math.round(aOff * 4 + 4)) % plushCols.length], solid, true)
          b.dot(px, base + 1.32, pz, 0.28, 0.26, 0.28, plushCols[(r + 2) % plushCols.length], solid, true)
        }
      }
      // Lavender overhead hanging patio banner suspended from 6F ceiling
      b.block(cx, fx.y + 2.46, cz, 3.66, 0.82, 0.08, 0xf3e5ff, mats.wallPlaster, worldYaw)
      const [bx1, bz1] = pt(ca + 0.06, cb)
      const [bx2, bz2] = pt(ca - 0.06, cb)
      atlas.stamp('f6-munyu-banner', bx1, fx.y + 2.46, bz1, worldYaw, { w: 3.6, h: 0.76 })
      atlas.stamp('f6-munyu-banner', bx2, fx.y + 2.46, bz2, worldYaw + pi, { w: 3.6, h: 0.76 })
      return
    }

    case 'munyugurumiStandee': {
      // 6F Portrait digital LED standee beside Munyugurumi Patio
      b.block(cx, base + 0.82, cz, wa, 1.56, 0.14, 0x242830, pbr.darkCharcoalFrame, worldYaw)
      const [sx, sz] = pt(ca, cb + 0.1)
      atlas.stamp('f6-munyu-standee', sx, base + 0.84, sz, worldYaw, { w: 0.86, h: 1.38 })
      return
    }

    case 'tamloNeonBar': {
      // 7F TAMLO Pink Neon Round Mirror Bar Counter beside 6F->7F escalator (7f_hep_five_tamlo_official_02.webp)
      // Counter sits along the escalator side (a0 + 0.48 = -7.42), stainless barstools tucked at -6.50 inside collider!
      const barA = fx.a0 + 0.48
      const [bcx, bcz] = pt(barA, cb)
      b.block(bcx, base + 0.98, bcz, db, 0.07, 0.62, 0xffffff, pbr.warmOak, worldYaw)
      for (let i = -3; i <= 3; i++) {
        const [lx, lz] = pt(barA, cb + i * 1.12)
        b.block(lx, base + 0.48, lz, 0.07, 0.96, 0.07, 0xd8dce2, pbr.brushedAluminum, worldYaw, 0, 0, cylGeo)
      }
      // 4 iconic suspended glowing hot-pink & white neon round mirrors + EAT & MEET roundel!
      const mirrorPositions = [-2.55, -0.85, 0.85, 2.55]
      for (const [idx, mOff] of mirrorPositions.entries()) {
        const [mx, mz] = pt(barA - 0.14, cb + mOff)
        // Slim stainless ceiling hanger rods
        b.block(mx, base + 2.38, mz, 0.03, 1.65, 0.03, 0xd0d6dc, pbr.brushedAluminum, worldYaw)
        // Circular mirror disc + glowing pink/white neon halo torus!
        b.block(mx, base + 1.64, mz, 0.92, 0.06, 0.92, 0xdbe2ea, pbr.brushedAluminum, worldYaw, halfPi, 0, fineCylGeo)
        const [rx, rz] = pt(barA - 0.08, cb + mOff)
        b.block(rx, base + 1.64, rz, 0.98, 0.98, 0.98, idx % 2 === 0 ? NEON_PINK : 0xfff6f0, glow, worldYaw, 0, 0, ringGeo)
      }
      // Hanging EAT & MEET TAMLO roundel sign on front end
      const [rdx, rdz] = pt(barA + 0.02, cb + 2.55)
      atlas.stamp('f7-tamlo-roundel', rdx, base + 1.64, rdz, worldYaw, { w: 0.9, h: 0.9 })
      // Brushed-stainless barstools neatly tucked inside collider along customer side (-6.50)
      for (const sv of [-25.4, -27.2, -29.0, -30.6]) {
        const [stx, stz] = pt(fx.a1 - 0.3, sv)
        b.block(stx, base + 0.34, stz, 0.12, 0.64, 0.12, 0xd0d5dc, pbr.brushedAluminum, worldYaw, 0, 0, cylGeo)
        b.block(stx, base + 0.67, stz, 0.38, 0.06, 0.38, 0xe8ecf0, pbr.brushedAluminum, worldYaw, 0, 0, cylGeo)
      }
      return
    }

    case 'tamloBistroTable': {
      // 7F TAMLO white round bistro table with blush-peach cafe chairs (strictly inside collider!)
      b.block(cx, base + 0.36, cz, 0.1, 0.72, 0.1, 0xd0d5dc, pbr.brushedAluminum, site.yaw, 0, 0, cylGeo)
      b.block(cx, base + 0.04, cz, 0.56, 0.05, 0.56, 0xbec5cc, pbr.brushedAluminum, site.yaw, 0, 0, cylGeo)
      b.block(cx, base + 0.74, cz, 0.88, 0.05, 0.88, 0xf7f6f2, mats.wallPlaster, site.yaw, 0, 0, fineCylGeo)
      for (const side of [-1, 1] as const) {
        const [chx, chz] = pt(ca + side * 0.88, cb)
        b.block(chx, base + 0.22, chz, 0.38, 0.42, 0.38, 0xffffff, pbr.warmOak, site.yaw)
        b.block(chx, base + 0.44, chz, 0.44, 0.06, 0.44, 0xffffff, mats.blushChair, site.yaw)
        const [bkx, bkz] = pt(ca + side * 1.08, cb)
        b.block(bkx, base + 0.68, bkz, 0.06, 0.44, 0.44, 0xffffff, mats.blushChair, site.yaw)
      }
      return
    }

    case 'tamloCableIsland': {
      // 7F Architectural oak-and-steel cafe standing pedestal cleanly sheathing `hep.ts`'s whale cables!
      // Aligned strictly with `site.yaw` (wa along u, db along v) matching its collider!
      b.block(cx, base + 0.44, cz, wa, 0.88, db, 0x2a2d33, pbr.darkCharcoalFrame, site.yaw)
      b.block(cx, base + 0.91, cz, wa + 0.04, 0.07, db + 0.04, 0xffffff, pbr.warmOak, site.yaw)
      // Brushed-steel twin cable collars at u = ±0.64 sheathing the cables rising to y = 26.89
      for (const su of [-0.64, 0.64]) {
        const [kx, kz] = pt(su, cb)
        b.block(kx, base + 0.98, kz, 0.26, 0.14, 0.26, 0xd8dce2, pbr.brushedAluminum, site.yaw, 0, 0, cylGeo)
      }
      return
    }

    case 'tamloStadiumTier1': {
      // 7F TAMLO Lower White-Tile Stepped Stadium Lounge facing the Ferris wheel (7f_hep_five_tamlo_official_01.webp)
      b.block(cx, base + 0.25, cz, wa, 0.5, db, 0xffffff, mats.tamloWhiteTile, worldYaw)
      // Dark graphite tile trim cap
      b.block(cx, base + 0.51, cz, wa + 0.02, 0.03, db + 0.02, 0x343840, pbr.darkCharcoalFrame, worldYaw)
      // Curved warm-oak drop-leaf cantilever side tables with warm underside glow!
      for (const rx of [-11.5, -8.8, -6.2]) {
        const [tx, tz] = pt(rx, fx.b0 + 0.24)
        b.block(tx, base + 0.54, tz, 0.46, 0.05, 0.58, 0xffffff, pbr.warmOak, worldYaw)
        b.block(tx, base + 0.34, tz, 0.46, 0.38, 0.06, 0xffffff, pbr.warmOak, worldYaw)
        b.block(tx, base + 0.49, tz, 0.38, 0.03, 0.42, 0xffe4a8, glow, worldYaw)
      }
      return
    }

    case 'tamloStadiumTier2': {
      // 7F TAMLO Upper White-Tile Stadium Tier + White Diagonal-Lattice Screen + Sculptural `TAM LO` Sign!
      b.block(cx, base + 0.52, cz, wa, 1.04, db, 0xffffff, mats.tamloWhiteTile, worldYaw)
      // Elevated white-tile side cheek walls flanking the stadium bay
      for (const endA of [fx.a0 + 0.22, fx.a1 - 0.22]) {
        const [ex, ez] = pt(endA, cb)
        b.block(ex, base + 1.48, ez, 0.36, 1.9, db, 0xffffff, mats.tamloWhiteTile, worldYaw)
      }
      // White architectural steel diagonal-lattice safety backdrop screens flanking the central `TAM LO` sign
      // (strictly skipped across |aOff| <= 1.76 so BOTH front & rear faces of `TAM LO` read 100% unobstructed!)
      for (const side of [-1, 1] as const) {
        const [flx, flz] = pt(ca + side * 2.86, fx.b1 - 0.16)
        b.block(flx, base + 1.08, flz, 2.16, 0.06, 0.06, 0xf2f0ec, steel, worldYaw)
        b.block(flx, base + 2.28, flz, 2.16, 0.06, 0.06, 0xf2f0ec, steel, worldYaw)
        // Vertical framing stanchion right beside the sign
        const [stx, stz] = pt(ca + side * 1.76, fx.b1 - 0.16)
        b.block(stx, base + 1.82, stz, 0.055, 1.54, 0.055, 0xf2f0ec, steel, worldYaw)
        for (const off of [2.15, 2.62, 3.09, 3.56]) {
          const [px, pz] = pt(ca + side * off, fx.b1 - 0.16)
          b.block(px, base + 1.68, pz, 0.04, 1.18, 0.04, 0xf4f2ee, steel, worldYaw, 0, 0.36)
        }
      }
      // Iconic staggered charcoal-grey `T A M / L O` sculptural signboard centered cleanly inline at fx.b1 - 0.16
      const [lgx, lgz] = pt(ca, fx.b1 - 0.16)
      b.block(lgx, base + 1.92, lgz, 3.46, 1.36, 0.12, 0x5c6066, pbr.darkCharcoalFrame, worldYaw)
      const [fsx, fsz] = pt(ca, fx.b1 - 0.25)
      const [bsx, bsz] = pt(ca, fx.b1 - 0.07)
      atlas.stamp('f7-tamlo-stadium', fsx, base + 1.92, fsz, worldYaw, { w: 3.4, h: 1.32 })
      atlas.stamp('f7-tamlo-stadium', bsx, base + 1.92, bsz, worldYaw + pi, { w: 3.4, h: 1.32 })
      return
    }

    case 'ferrisTicketBooth': {
      // 7F HEP FIVE Ferris Wheel Ticket Booth (`¥800 / 15 min` · 観覧車チケット売場)
      b.block(cx, base + 1.5, cz, wa, 3.0, db, 0x20181d, pbr.darkCharcoalFrame, worldYaw)
      // HEP signature red architectural canopy crown + glowing edge strip
      b.block(cx, base + 2.84, cz, wa + 0.18, 0.42, db + 0.18, HEP_RED, mats.hepRedGloss, worldYaw)
      b.block(cx, base + 2.6, cz, wa + 0.12, 0.045, db + 0.12, 0xffe8c2, glow, worldYaw)
      // Ticket sales counter shelf + glass teller window on front (-rz)
      const [fxPt, fzPt] = pt(ca, fx.b0 + 0.06)
      b.block(fxPt, base + 0.52, fzPt, wa - 0.2, 1.0, 0.22, HEP_RED, mats.hepRedGloss, worldYaw)
      b.block(fxPt, base + 1.04, fzPt, wa - 0.12, 0.06, 0.36, 0xd8dce2, pbr.brushedAluminum, worldYaw)
      b.block(fxPt, base + 1.78, fzPt, wa - 0.36, 1.38, 0.04, 0xffffff, pbr.clearGlass, worldYaw)
      // Backlit fare board proud of upper front face
      const [sx, sz] = pt(ca, fx.b0 - 0.04)
      atlas.stamp('f7-ferris-ticket', sx, base + 1.88, sz, worldYaw, { w: 3.8, h: 1.35 })
      return
    }

    case 'atriumBench':
    case 'ferrisWaitingBench': {
      const len = nu !== 0 ? db : wa
      const dep = nu !== 0 ? wa : db
      b.block(cx, base + 0.2, cz, len - 0.12, 0.36, dep - 0.16, 0x353940, pbr.darkCharcoalFrame, worldYaw)
      b.block(cx, base + 0.41, cz, len, 0.08, dep, 0xffffff, pbr.warmOak, worldYaw)
      return
    }
  }
}

// ============================================================================
// 5. Main Export: `hepFiveArt(scene: T.Scene): (p: Pos) => void`
// ============================================================================

export function hepFiveArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const mats = getMats()
  const { lowAtlas, midAtlas, topAtlas } = buildAtlases()

  const root = new T.Group()
  root.name = 'HEP FIVE Interior (B1F–7F)'
  scene.add(root)

  const visibilityUpdaters: ((p: Pos) => void)[] = []

  // Shared bounding box for HEP FIVE world-space culling (x ∈ [365, 445], z ∈ [26, 92])
  const BOUNDS = { x0: 364, x1: 448, z0: 24, z1: 94 }

  // --------------------------------------------------------------------------
  // 5A. Shared 6-Storey Red-Whale Atrium Group (`atriumEdgeGroup`)
  //     Visible from 1F–6F (`y ∈ [-1.5, 25.6]`) so looking UP from 1F or DOWN
  //     from 6F always displays every ring balcony, glass balustrade, glowing
  //     fascia, white atrium mega-column, and the 6F atrium cap soffit!
  // --------------------------------------------------------------------------
  const atriumEdgeGroup = new T.Group()
  atriumEdgeGroup.name = 'HEP FIVE Red-Whale Atrium Edges (1F–6F)'
  root.add(atriumEdgeGroup)
  const ab = new Batch(atriumEdgeGroup)

  const prevFloorOf: Readonly<Record<number, HepFiveFloorY>> = {
    6: 0,
    12: 6,
    15: 12,
    18: 15,
    22: 18,
  }
  for (const y of HEP_FIVE_ATRIUM_RING_FLOORS) {
    // Brushed-silver atrium fascia meets previous floor's ceiling cleanly (eliminating the 10–14 cm slit!)
    const prevCeilY = HEP_FIVE_CEIL_SPECS[prevFloorOf[y]].ceilY
    for (const [aUV, bUV] of HEP_FIVE_ATRIUM_RAILS_UV) {
      addGlassBalustrade(
        ab,
        pbr,
        hepFiveToWorld(...aUV),
        hepFiveToWorld(...bUV),
        y,
        1.12,
        true,
        prevCeilY - 0.02,
      )
    }
  }

  // 4 iconic white cylindrical atrium mega-columns rising seamlessly across 1F–6F
  for (const [cu, cv] of HEP_FIVE_ATRIUM_COLUMNS_UV) {
    const [wx, wz] = hepFiveToWorld(cu, cv)
    ab.block(wx, 12.58, wz, 0.96, 25.08, 0.96, 0xf2f0eb, mats.wallPlaster, HEP_FIVE_SITE.yaw, 0, 0, fineCylGeo)
    for (const y of [0, 6, 12, 15, 18, 22]) {
      ab.block(wx, y + 0.14, wz, 1.04, 0.2, 1.04, 0xf0f2f5, pbr.brushedAluminum, HEP_FIVE_SITE.yaw, 0, 0, fineCylGeo)
    }
  }

  // 6F Atrium Cap structural steel anchor beams (y = 24.96..25.10) holding `hep.ts`'s whale cables
  for (const cv of [-5.5, -10.0, -16.2]) {
    const [bx, bz] = hepFiveToWorld(-0.4, cv)
    ab.block(bx, 25.02, bz, 12.8, 0.14, 0.26, 0xf0f2f5, pbr.brushedAluminum, HEP_FIVE_SITE.yaw)
  }
  ab.finish(140)

  // Interlayer Escalator Well Collars (B1–7F) & Twin Glass Observation Lift Shaft Collars (1F–7F)
  // Kept visible across all floors so looking up OR down any well/shaft never exposes open ceiling plenums.
  const plenumGroup = new T.Group()
  plenumGroup.name = 'HEP FIVE Interlayer Plenum Collars (B1F–7F)'
  root.add(plenumGroup)
  const pb = new Batch(plenumGroup)

  for (const e of hepFiveEscalators) {
    const lowerCeilY = HEP_FIVE_CEIL_SPECS[e.fromY].ceilY
    addWellCollar(pb, {
      x0: e.wellUV.u0,
      x1: e.wellUV.u1,
      z0: e.wellUV.v0,
      z1: e.wellUV.v1,
      yLo: lowerCeilY - 0.02,
      yHi: e.toY - 0.004,
      outset: 0.025,
      thickness: 0.08,
      wallColor: 0xf2f4f7,
      trimColor: 0x383d44,
      wallMaterial: pbr.brushedAluminum,
      trimMaterial: pbr.darkCharcoalFrame,
      origin: HEP_FIVE_SITE,
    })
  }

  // Wrap the hepFiveGlass twin observation lift slab cutout across every floor interlayer (1F->7F)
  const liftHoleU = (HEP_FIVE_LIFT_HOLE_UV.u0 + HEP_FIVE_LIFT_HOLE_UV.u1) * 0.5
  const liftHoleV = (HEP_FIVE_LIFT_HOLE_UV.v0 + HEP_FIVE_LIFT_HOLE_UV.v1) * 0.5
  const liftHoleW = HEP_FIVE_LIFT_HOLE_UV.u1 - HEP_FIVE_LIFT_HOLE_UV.u0
  const liftHoleD = HEP_FIVE_LIFT_HOLE_UV.v1 - HEP_FIVE_LIFT_HOLE_UV.v0
  const [liftHoleX, liftHoleZ] = hepFiveToWorld(liftHoleU, liftHoleV)
  const liftPairs: readonly [HepFiveFloorY, HepFiveFloorY][] = [
    [0, 6],
    [6, 12],
    [12, 15],
    [15, 18],
    [18, 22],
    [22, 26],
  ]
  for (const [fromY, toY] of liftPairs) {
    addShaftCollar(pb, {
      cx: liftHoleX,
      cz: liftHoleZ,
      width: liftHoleW,
      depth: liftHoleD,
      yaw: HEP_FIVE_SITE.yaw,
      yLo: HEP_FIVE_CEIL_SPECS[fromY].ceilY - 0.02,
      yHi: toY - 0.004,
      outset: 0.03,
      thickness: 0.08,
      wallColor: 0xf0f2f6,
      accentColor: 0xc8cfd6,
      wallMaterial: pbr.brushedAluminum,
    })
  }
  pb.finish(125)

  visibilityUpdaters.push(
    visibleNear(
      plenumGroup,
      (p) =>
        p.y >= -8.0 &&
        p.y <= 30.0 &&
        p.x >= BOUNDS.x0 - 95 &&
        p.x <= BOUNDS.x1 + 95 &&
        p.z >= BOUNDS.z0 - 95 &&
        p.z <= BOUNDS.z1 + 95,
    ),
  )

  visibilityUpdaters.push(
    visibleNear(
      atriumEdgeGroup,
      (p) =>
        p.y >= -1.5 &&
        p.y <= 25.6 &&
        p.x >= BOUNDS.x0 - 110 &&
        p.x <= BOUNDS.x1 + 110 &&
        p.z >= BOUNDS.z0 - 110 &&
        p.z <= BOUNDS.z1 + 110,
    ),
  )

  // --------------------------------------------------------------------------
  // 5B. Per-Floor Groups (B1F, 1F, 2F, 3F, 4F, 5F, 6F, 7F)
  // --------------------------------------------------------------------------
  const floorBatches = new Map<HepFiveFloorY, { group: T.Group; batch: Batch; atlas: OscSignAtlas }>()

  for (const y of HEP_FIVE_ALL_FLOORS) {
    const spec = HEP_FIVE_CEIL_SPECS[y]
    const group = new T.Group()
    group.name = `HEP FIVE ${spec.label} (y=${y})`
    root.add(group)
    const batch = new Batch(group)
    const atlas = y <= 6 ? lowAtlas : y <= 22 ? midAtlas : topAtlas
    floorBatches.set(y, { group, batch, atlas })

    // 1. Floor Overlay Mesh (strictly at y + 0.018, cut around incoming escalator wells!)
    const incomingWells = hepFiveEscalators.filter((e) => e.toY === y).map((e) => wellRectWorld(e.wellUV, 0.02))
    const floorRingUV =
      y === -6
        ? HEP_FIVE_B1_INTERIOR_UV
        : y === 0
          ? HEP_FIVE_1F_VISUAL_UV
          : y === 26
            ? HEP_FIVE_7F_VISUAL_UV
            : HEP_FIVE_RING_VISUAL_UV
    const floorMat =
      y === -6
        ? mats.b1Terrazzo
        : y === 0
          ? mats.f1PearlTile
          : y === 22
            ? mats.f6ConfettiTerrazzo
            : y === 26
              ? mats.f7TamloTile
              : mats.galleryTile
    addFloorMesh(group, y + 0.018, toWorldRing(floorRingUV), incomingWells, floorMat, `HEP FIVE ${spec.label} Floor`)

    // 2. Ceiling Mesh (strictly at spec.ceilY, cut around outgoing escalator wells; top < nextFloorY - 0.549!)
    const outgoingWells = hepFiveEscalators.filter((e) => e.fromY === y).map((e) => wellRectWorld(e.wellUV, 0.02))
    const ceilRingUV =
      y === -6
        ? HEP_FIVE_B1_INTERIOR_UV
        : y === 22
          ? HEP_FIVE_1F_VISUAL_UV // 6F ceiling spans OVER the 6-storey Red-Whale Atrium!
          : y === 26
            ? HEP_FIVE_7F_SOLID_CEIL_UV // 7F leaves Ferris wheel skylight bay open!
            : HEP_FIVE_RING_VISUAL_UV // 1F–5F ceilings wrap around the open Red-Whale Atrium!
    const ceilMat = y >= 0 && y <= 22 ? mats.silverSlatCeil : pbr.matteWhiteCeiling
    addCeilingMesh(group, spec.ceilY, toWorldRing(ceilRingUV), outgoingWells, ceilMat, `HEP FIVE ${spec.label} Ceiling`)

    // Crisp recessed linear ceiling cove lighting strips (strictly below spec.ceilY, non-coplanar!)
    const stripY = spec.ceilY - 0.04
    const stripXs = y === 26 ? [-10.0, -4.0] : [-15.8, -10.4]
    for (const su of stripXs) {
      for (const sv of [-14.0, -37.5]) {
        if (y === 26 && sv < -34) continue
        const [lx, lz] = hepFiveToWorld(su, sv)
        batch.block(lx, stripY, lz, 0.14, 0.04, 6.2, 0xfff3de, glow, HEP_FIVE_SITE.yaw)
      }
    }

    // 3. Architectural Interior Perimeter Walls (meeting ceiling cleanly with zero top slit!)
    const wallBase = y + 0.034
    const wallH = Math.max(1.0, spec.ceilY - wallBase)
    const drawWallSeg = (x: number, z: number, yaw: number, len: number) => {
      batch.block(x, wallBase + wallH * 0.5, z, len, wallH, 0.16, 0xf1eee8, archPlasterMat(), yaw)
      batch.block(x, wallBase + 0.09, z, len, 0.16, 0.2, 0x353940, pbr.darkCharcoalFrame, yaw)
    }

    if (y === -6) {
      wallRuns([...HEP_FIVE_B1_INTERIOR_UV], (mx, mz, yaw, len, edgeIdx) => {
        if (edgeIdx === 2) return // Open Whity Sunny Terrace doorway!
        const [wx, wz] = hepFiveToWorld(mx, mz)
        drawWallSeg(wx, wz, HEP_FIVE_SITE.yaw + yaw, len)
      })
      // Clean transition header beam at Whity Sunny Terrace seam bridging Whity's -2.44 soffit to HEP B1's -1.82 ceiling!
      const sA = hepFiveToWorld(...WHITY_SEAM_SOUTH_UV)
      const sB = hepFiveToWorld(...WHITY_SEAM_NORTH_UV)
      const smx = (sA[0] + sB[0]) * 0.5
      const smz = (sA[1] + sB[1]) * 0.5
      const slen = Math.hypot(sB[0] - sA[0], sB[1] - sA[1])
      const syaw = Math.atan2(sA[1] - sB[1], sB[0] - sA[0])
      batch.block(smx, -2.14, smz, slen + 0.2, 0.62, 0.28, 0x222b3e, pbr.darkCharcoalFrame, syaw)
      batch.block(smx, -2.46, smz, slen, 0.04, 0.22, 0xffe6b8, glow, syaw)
      const [hfx, hfz] = localPoint(smx, smz, syaw, 0, -0.17)
      atlas.stamp('b1-whity-header', hfx, -2.14, hfz, syaw + pi, { w: 6.4, h: 0.86 })
    } else if (y === 0) {
      wallRuns([...HEP_FIVE_1F_UV], (mx, mz, yaw, len, edgeIdx) => {
        if (edgeIdx === 0) {
          for (const [u0, u1] of [
            [4.7, 10.9],
            [-8.9, -4.7],
            [-20.0, -14.0],
          ] as const) {
            const [wx, wz] = hepFiveToWorld((u0 + u1) * 0.5, -1.96)
            drawWallSeg(wx, wz, HEP_FIVE_SITE.yaw, u1 - u0)
          }
          return
        }
        const [wx, wz] = hepFiveToWorld(mx, mz)
        drawWallSeg(wx, wz, HEP_FIVE_SITE.yaw + yaw, len)
      })
    } else if (y === 26) {
      wallRuns([...HEP_FIVE_7F_UV], (mx, mz, yaw, len, edgeIdx) => {
        if (edgeIdx === 0) {
          for (const [u0, u1] of [
            [-8.9, 10.9],
            [-14.8, -14.0],
          ] as const) {
            const [wx, wz] = hepFiveToWorld((u0 + u1) * 0.5, -1.96)
            drawWallSeg(wx, wz, HEP_FIVE_SITE.yaw, u1 - u0)
          }
          return
        }
        if (edgeIdx === 1 || edgeIdx === 2) return // Ferris wheel full-height glass safety barrier rendered below!
        const [wx, wz] = hepFiveToWorld(mx, mz)
        drawWallSeg(wx, wz, HEP_FIVE_SITE.yaw + yaw, len)
      })
    } else {
      wallRuns([...HEP_FIVE_RING_UV], (mx, mz, yaw, len, edgeIdx) => {
        if (edgeIdx === 1 || edgeIdx === 2 || edgeIdx === 3) return // Atrium balustrades in atriumEdgeGroup!
        if (edgeIdx === 4) {
          for (const [u0, u1] of [
            [-8.9, -6.6],
            [-20.0, -14.0],
          ] as const) {
            const [wx, wz] = hepFiveToWorld((u0 + u1) * 0.5, -1.96)
            drawWallSeg(wx, wz, HEP_FIVE_SITE.yaw, u1 - u0)
          }
          return
        }
        const [wx, wz] = hepFiveToWorld(mx, mz)
        drawWallSeg(wx, wz, HEP_FIVE_SITE.yaw + yaw, len)
      })
      // Crisp floor-level atrium directory plaque on rear atrium column wall
      const [bx, bz] = hepFiveToWorld(-0.4, -20.52)
      const badgeId = `badge-${spec.label}`
      if (midAtlas.hasPanel(badgeId)) {
        midAtlas.stamp(badgeId, bx, y + 2.02, bz, HEP_FIVE_SITE.yaw, { w: 4.4, h: 0.56 })
      }
    }

    // 4. 3-Sided Frameless Clear-Glass Guardrails Around Every Incoming Escalator Well on Upper Floor!
    for (const e of hepFiveEscalators.filter((r) => r.toY === y)) {
      const { u0, u1, v0, v1 } = e.wellUV
      addGlassBalustrade(batch, pbr, hepFiveToWorld(u0 - 0.08, v0), hepFiveToWorld(u0 - 0.08, v1), y, 1.12)
      addGlassBalustrade(batch, pbr, hepFiveToWorld(u1 + 0.08, v0), hepFiveToWorld(u1 + 0.08, v1), y, 1.12)
      const closedV = e.v0 < e.v1 ? v0 - 0.08 : v1 + 0.08
      addGlassBalustrade(batch, pbr, hepFiveToWorld(u0 - 0.08, closedV), hepFiveToWorld(u1 + 0.08, closedV), y, 1.12)
    }

    // 5. Floor-Specific Architectural Inlays & Signature Set-Pieces (strictly y + 0.024 -> 0 coplanar!)
    if (y === 0) {
      // 1F BEAMS STREET warm welcome mat apron & subtle champagne atrium floor border
      const [mx, mz] = hepFiveToWorld(-18.1, -17.6)
      batch.block(mx, 0.024, mz, 1.4, 0.008, 4.6, 0xd8cdb8, pbr.champagneLimestone, HEP_FIVE_SITE.yaw)
    }
    if (y === 22) {
      // 6F Munyugurumi Patio dark charcoal brass-trimmed display carpet pad (6f_hep_five_munyugurumi_2025.jpg)
      const [mx, mz] = hepFiveToWorld(-16.5, -18.2)
      batch.block(mx, 22.024, mz, 3.6, 0.008, 7.6, 0xffffff, mats.darkMatTile, HEP_FIVE_SITE.yaw)
      batch.block(mx, 22.025, mz, 3.72, 0.006, 0.06, 0xd2b274, pbr.brushedBronze, HEP_FIVE_SITE.yaw)
    }
    if (y === 26) {
      // ---- 7F TAMLO Terrazzo Bar Zone Pad (7f_hep_five_tamlo_official_02.webp) ----
      const [tzx, tzz] = hepFiveToWorld(-4.6, -27.8)
      batch.block(tzx, 26.024, tzz, 5.2, 0.008, 8.6, 0xffffff, mats.f7TamloTerrazzo, HEP_FIVE_SITE.yaw)

      // ---- 7F TAMLO Sculptural Brushed-Metal Ribbon Ceiling Pendants (7f_hep_five_tamlo_03.jpg) ----
      for (const [idx, rv] of [-10.5, -15.5, -20.5, -25.5].entries()) {
        const ringU = -4.2 + (idx % 2 === 0 ? -0.6 : 0.6)
        const [rx, rz] = hepFiveToWorld(ringU, rv)
        const ringR = 1.3
        // Perfectly horizontal brushed-aluminum circular ribbon band (pre-rotated horizRingGeo, dia 2.60 m, h 0.20 m)
        batch.block(rx, 30.06, rz, ringR * 2, 2.2, ringR * 2, 0xe2e6eb, pbr.brushedAluminum, HEP_FIVE_SITE.yaw, 0, 0, horizRingGeo)
        batch.block(rx, 29.94, rz, ringR * 1.94, 0.55, ringR * 1.94, 0xfff3d8, glow, HEP_FIVE_SITE.yaw, 0, 0, horizRingGeo)
        // 3 slim vertical brushed-steel hanger rods anchored directly onto the exact ring rim (r = 1.30 m) up to ceiling (30.80)
        for (let k = 0; k < 3; k++) {
          const a = (k * pi * 2) / 3 + idx * 0.4
          const [hx, hz] = hepFiveToWorld(ringU + Math.cos(a) * ringR, rv + Math.sin(a) * ringR)
          batch.block(hx, 30.47, hz, 0.025, 0.68, 0.025, 0xc8ced4, steel, HEP_FIVE_SITE.yaw)
        }
      }

      // ---- 7F HEP FIVE Ferris Wheel Boarding Lobby (7f_hep_five_ferris_02.webp & 03.webp) ----
      // 1) Warm golden-oak timber boarding deck inlay (axle rx ∈ [-2.6, +10.2], rz ∈ [+3.62, +9.4])
      const [dkx, dkz] = ferrisToWorld(3.8, 6.5)
      batch.block(dkx, 26.024, dkz, 12.6, 0.008, 5.7, 0xffffff, pbr.warmOak, HEP_FERRIS_AXLE.yaw)

      // 2) Full-height crystal-clear glass safety barrier along ENTIRE 7F wheel edge (strictly blocking gondola entry!)
      addFerrisGlassBarrier(
        batch,
        pbr,
        hepFiveToWorld(-14.8, -2.0),
        hepFiveToWorld(...FERRIS_BARRIER_FRONT_UV),
        26,
        3.38,
      )
      addFerrisGlassBarrier(
        batch,
        pbr,
        hepFiveToWorld(...FERRIS_BARRIER_FRONT_UV),
        hepFiveToWorld(...FERRIS_BARRIER_REAR_UV),
        26,
        3.38,
      )

      // 3) Luminous cool-white glowing floor trough & recessed dark wheel pit strictly BEHIND the glass barrier!
      //    (axle rz ∈ [+1.4, +3.36], y = 25.86..25.96 -> strictly non-walkable & casts crisp uplight onto gondolas!)
      const [pitX, pitZ] = ferrisToWorld(-2.5, 0.8)
      batch.block(pitX, 25.84, pitZ, 29.0, 0.14, 5.2, 0x22262e, pbr.darkCharcoalFrame, HEP_FERRIS_AXLE.yaw)
      const [trX, trZ] = ferrisToWorld(-2.5, 2.55)
      batch.block(trX, 25.95, trZ, 27.6, 0.05, 1.45, 0xe8f6ff, glow, HEP_FERRIS_AXLE.yaw)
      batch.block(trX, 25.98, trZ, 27.6, 0.03, 1.48, 0xffffff, pbr.clearGlass, HEP_FERRIS_AXLE.yaw)

      // 4) Illuminated 7F Ferris Wheel Boarding Gantry suspended cleanly overhead from the skylight edge
      //    (0 floor posts -> 100% unobstructed timber boarding deck, headroom >= 3.16 m!)
      const [gx, gz] = ferrisToWorld(2.2, 9.2)
      for (const sgn of [-1, 1] as const) {
        const [px, pz] = ferrisToWorld(2.2 + sgn * 3.1, 9.2)
        batch.block(px, 30.38, pz, 0.06, 0.86, 0.06, 0xd8dce2, pbr.brushedAluminum, HEP_FERRIS_AXLE.yaw)
      }
      batch.block(gx, 29.66, gz, 6.84, 0.98, 0.28, 0x181e28, pbr.darkCharcoalFrame, HEP_FERRIS_AXLE.yaw)
      const [gfx, gfz] = ferrisToWorld(2.2, 9.38)
      const [gbx, gbz] = ferrisToWorld(2.2, 9.02)
      topAtlas.stamp('f7-ferris-gantry', gfx, 29.66, gfz, HEP_FERRIS_AXLE.yaw, { w: 6.4, h: 0.92 })
      topAtlas.stamp('f7-ferris-gantry', gbx, 29.66, gbz, HEP_FERRIS_AXLE.yaw + pi, { w: 6.4, h: 0.92 })

      // 5) Crisp fascia soffit beam along the open skylight ceiling edge (FERRIS_SKYLIGHT_FRONT -> REAR)
      const skA = hepFiveToWorld(...FERRIS_SKYLIGHT_FRONT_UV)
      const skB = hepFiveToWorld(...FERRIS_SKYLIGHT_REAR_UV)
      const skMx = (skA[0] + skB[0]) * 0.5
      const skMz = (skA[1] + skB[1]) * 0.5
      const skLen = Math.hypot(skB[0] - skA[0], skB[1] - skA[1])
      const skYaw = Math.atan2(skA[1] - skB[1], skB[0] - skA[0])
      batch.block(skMx, 30.86, skMz, skLen, 0.42, 0.24, 0xf2f0ea, mats.wallPlaster, skYaw)
      batch.block(skMx, 30.63, skMz, skLen - 0.1, 0.04, 0.12, 0xffe8c2, glow, skYaw)
    }

    // 6. Per-Floor Visibility Culling via oscFloorVisibility()
    const dy = y === -6 ? 6.8 : y === 0 || y === 6 ? 6.8 : y === 12 || y === 15 ? 4.8 : 5.4
    const guard = oscFloorVisibility({
      floorY: y,
      x0: BOUNDS.x0,
      x1: BOUNDS.x1,
      z0: BOUNDS.z0,
      z1: BOUNDS.z1,
      pad: 68,
      dy,
    })
    visibilityUpdaters.push(guard.attach(group))
  }

  // --------------------------------------------------------------------------
  // 5C. Populate All 41 Shopfronts & 18 Architectural Hero Fixtures
  // --------------------------------------------------------------------------
  for (const s of hepFiveShops) {
    const entry = floorBatches.get(s.y)!
    buildShopfront(entry.batch, entry.atlas, pbr, mats, s)
  }
  for (const fx of hepFiveFixtures) {
    const entry = floorBatches.get(fx.y)!
    buildHeroFixture(entry.batch, entry.atlas, pbr, mats, fx)
  }

  // Flush each floor's instanced geometry batch & its Floor Signage Atlas (1 draw call per floor band!)
  for (const { batch } of floorBatches.values()) batch.finish(110)

  // Flush each packed atlas into a cleanly culled group matching its floor band
  const lowSigns = new T.Group()
  lowSigns.name = 'HEP FIVE B1F-2F Signs'
  root.add(lowSigns)
  lowAtlas.flush(lowSigns, 85)
  visibilityUpdaters.push(
    visibleNear(
      lowSigns,
      (p) =>
        p.y >= -10 &&
        p.y <= 13 &&
        p.x >= BOUNDS.x0 - 68 &&
        p.x <= BOUNDS.x1 + 68 &&
        p.z >= BOUNDS.z0 - 68 &&
        p.z <= BOUNDS.z1 + 68,
    ),
  )

  const midSigns = new T.Group()
  midSigns.name = 'HEP FIVE 3F-6F Signs'
  root.add(midSigns)
  midAtlas.flush(midSigns, 85)
  visibilityUpdaters.push(
    visibleNear(
      midSigns,
      (p) =>
        p.y >= 6 &&
        p.y <= 26.5 &&
        p.x >= BOUNDS.x0 - 68 &&
        p.x <= BOUNDS.x1 + 68 &&
        p.z >= BOUNDS.z0 - 68 &&
        p.z <= BOUNDS.z1 + 68,
    ),
  )

  const topSigns = new T.Group()
  topSigns.name = 'HEP FIVE 7F TAMLO & Ferris Signs'
  root.add(topSigns)
  topAtlas.flush(topSigns, 95)
  visibilityUpdaters.push(
    visibleNear(
      topSigns,
      (p) =>
        p.y >= 20 &&
        p.y <= 34 &&
        p.x >= BOUNDS.x0 - 75 &&
        p.x <= BOUNDS.x1 + 75 &&
        p.z >= BOUNDS.z0 - 75 &&
        p.z <= BOUNDS.z1 + 75,
    ),
  )

  return (p: Pos) => {
    for (const update of visibilityUpdaters) update(p)
  }
}
