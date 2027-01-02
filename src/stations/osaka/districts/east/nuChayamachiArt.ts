import * as T from 'three'
import { Batch, canvas, contact, glow, label, onResetArt, random, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import { addShaftCollar, addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR } from '../../station/portalKit.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { nu } from './eastLayout.ts'
import {
  NU_1F_DIR_UV,
  NU_1F_LOBBY_UV,
  NU_ALL_FLOORS,
  NU_CEIL_SPECS,
  NU_FULL_FLOORS,
  NU_INTERIOR_COLUMNS_UV,
  NU_LIFT_HOLE_UV,
  NU_LIFT_SPEC,
  NU_OUTLINE_UV,
  NU_RAMPS,
  nuChayamachiBenches,
  nuChayamachiShops,
  nuChayamachiTables,
  nuPoint,
  nuRampCutUV,
  nuWellGuardrails,
  type NuFloorY,
  type NuFullFloorY,
  type NuRampSpec,
  type NuShopSpec,
} from './nuChayamachiLayout.ts'

// ============================================================================
// Wave 5 — NU Chayamachi 4K Architectural Exterior & B1F–6F Interior Art
// Benchmark: 2026-12-15 18:18 JST
//
// Performance, VRAM & Architectural Guardrails:
//   - Per-floor main/detail T.Groups wired to oscFloorVisibility() + separate
//     lightweight exterior copper-louver curtain group (visible from Chayamachi).
//   - Packed FrontSide OscSignAtlas per floor (<= 2048 px, 1 draw call / floor).
//   - Strictly ZERO custom shaders, ZERO large glow boxes, ZERO coplanar faces.
//   - Exact ceiling slab bounds matching NU_CEIL_SPECS (all < nextFloorY - 0.549,
//     6F top 26.20 < 27.0 PLATEAU crown!).
//   - Leak-free cleanup via onResetArt().
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const orbGeo = new T.SphereGeometry(0.5, 12, 10)
const bellGeo = new T.ConeGeometry(0.5, 1, 16, 1, true)

const ownedGeos: T.BufferGeometry[] = []
function trackGeo<G extends T.BufferGeometry>(geo: G): G {
  ownedGeos.push(geo)
  return geo
}

// ============================================================================
// 1. Lazily-Cached Bespoke Procedural PBR Materials (FrontSide Only)
// ============================================================================

interface NuMats {
  readonly b1SlateTile: T.MeshStandardMaterial
  readonly nuCorridorTile: T.MeshStandardMaterial
  readonly f2TravertineTile: T.MeshStandardMaterial
  readonly animateConcrete: T.MeshStandardMaterial
  readonly animateCobaltCeil: T.MeshStandardMaterial
  readonly gigoCobaltCeil: T.MeshStandardMaterial
  readonly towerHoneyWood: T.MeshStandardMaterial
  readonly towerPurpleCol: T.MeshStandardMaterial
  readonly towerExposedCeil: T.MeshStandardMaterial
  readonly b1DarkCeil: T.MeshStandardMaterial
  readonly f5IndustrialCeil: T.MeshStandardMaterial
  readonly oxidizedCopper: T.MeshStandardMaterial
  readonly oxidizedCopperDark: T.MeshStandardMaterial
  readonly exteriorGlazing: T.MeshStandardMaterial
  readonly vinylWoodFloor: T.MeshStandardMaterial
  readonly guitarSlatWall: T.MeshStandardMaterial
}

let cachedMats: NuMats | null = null

function makeTileTex(seed: number, base: string, light: string, dark: string, seam: string, rep = 14) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = i % 2 === 0 ? light : dark
      c.fillRect(rng() * 256, rng() * 256, 4 + rng() * 14, 3 + rng() * 10)
    }
    c.fillStyle = seam
    c.fillRect(0, 127, 256, 1.5)
    c.fillRect(127, 0, 1.5, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rep, rep)
  return tex
}

function makeHoneyWoodPlankTex() {
  // Iconic alternating honey-gold & ivory wood plank flooring of 6F TOWER RECORDS (6f_nu_tower_records_01.webp)
  const rng = random(6062026)
  const tones = ['#e4be6c', '#eed89e', '#d6a44e', '#f2e4ba', '#dfb460', '#e9cc84']
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#e4be6c'
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      let x = 0
      while (x < 256) {
        const w = 48 + Math.floor(rng() * 64)
        c.fillStyle = tones[(r * 3 + Math.floor(rng() * tones.length)) % tones.length]
        c.fillRect(x + 1, y + 1, Math.min(w, 256 - x) - 1, rh - 2)
        c.fillStyle = 'rgba(116, 78, 32, 0.22)'
        c.fillRect(x, y, 1.2, rh)
        x += w
      }
      c.fillStyle = 'rgba(110, 76, 36, 0.26)'
      c.fillRect(0, y, 256, 1.2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(1, 1)
  return tex
}

function makeSlatWoodTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#38271b'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 16) {
      c.fillStyle = '#6f4d32'
      c.fillRect(0, y + 3, 256, 11)
      c.fillStyle = '#825d3e'
      c.fillRect(0, y + 4, 256, 3)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 2)
  return tex
}

function getMats(): NuMats {
  if (cachedMats) return cachedMats
  cachedMats = {
    b1SlateTile: new T.MeshStandardMaterial({
      name: 'NU B1 Slate Stone Tile',
      map: makeTileTex(5011, '#585c62', 'rgba(165,172,182,0.14)', 'rgba(34,36,40,0.18)', 'rgba(26,28,32,0.34)', 1),
      roughness: 0.46,
      metalness: 0.08,
      emissive: 0x1e2024,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    nuCorridorTile: new T.MeshStandardMaterial({
      name: 'NU Warm Grey 600mm Corridor Tile',
      map: makeTileTex(5012, '#cfc6b8', 'rgba(246,240,230,0.16)', 'rgba(128,118,104,0.14)', 'rgba(98,88,76,0.28)', 1),
      roughness: 0.44,
      metalness: 0.05,
      emissive: 0x353028,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    f2TravertineTile: new T.MeshStandardMaterial({
      name: 'NU 2F Warm Travertine Gallery Floor',
      map: makeTileTex(5013, '#dfd6c7', 'rgba(250,245,236,0.18)', 'rgba(154,142,126,0.14)', 'rgba(124,114,98,0.22)', 1),
      roughness: 0.46,
      metalness: 0.04,
      emissive: 0x383229,
      emissiveIntensity: 0.25,
      side: T.FrontSide,
    }),
    animateConcrete: new T.MeshStandardMaterial({
      name: 'NU 3F Animate Polished Concrete',
      map: makeTileTex(5014, '#c4c7cc', 'rgba(232,235,240,0.20)', 'rgba(120,124,132,0.16)', 'rgba(108,112,120,0.20)', 1),
      roughness: 0.36,
      metalness: 0.06,
      emissive: 0x323438,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    animateCobaltCeil: new T.MeshStandardMaterial({
      name: 'NU 3F Animate Cobalt Painted Ceiling',
      color: 0x0d5ec4,
      roughness: 0.78,
      metalness: 0.06,
      emissive: 0x083470,
      emissiveIntensity: 0.44,
      side: T.FrontSide,
    }),
    gigoCobaltCeil: new T.MeshStandardMaterial({
      name: 'NU 4F GiGO Deep Royal Cobalt Ceiling',
      color: 0x0c3ba6,
      roughness: 0.8,
      metalness: 0.08,
      emissive: 0x062266,
      emissiveIntensity: 0.42,
      side: T.FrontSide,
    }),
    towerHoneyWood: new T.MeshStandardMaterial({
      name: 'NU 6F Tower Records Honey Plank Floor',
      map: makeHoneyWoodPlankTex(),
      roughness: 0.44,
      metalness: 0.05,
      emissive: 0x3c2e16,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    towerPurpleCol: new T.MeshStandardMaterial({
      name: 'NU 6F Tower Records Magenta Purple Column',
      color: 0x7c1f6e,
      roughness: 0.46,
      metalness: 0.06,
      emissive: 0x2e0928,
      emissiveIntensity: 0.34,
      side: T.FrontSide,
    }),
    towerExposedCeil: new T.MeshStandardMaterial({
      name: 'NU 6F Tower Records Light Grey Exposed Soffit',
      color: 0xd0d2d4,
      roughness: 0.84,
      metalness: 0.04,
      emissive: 0x3d3f42,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    b1DarkCeil: new T.MeshStandardMaterial({
      name: 'NU B1 Dark Studio Ceiling',
      color: 0x2c3036,
      roughness: 0.82,
      metalness: 0.08,
      emissive: 0x16181c,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    f5IndustrialCeil: new T.MeshStandardMaterial({
      name: 'NU 5F Industrial Matte Loft Ceiling',
      color: 0x4b4e54,
      roughness: 0.84,
      metalness: 0.08,
      emissive: 0x222428,
      emissiveIntensity: 0.3,
      side: T.FrontSide,
    }),
    oxidizedCopper: new T.MeshStandardMaterial({
      name: 'NU Oxidized Copper Louver Fin',
      color: 0xb65d35,
      roughness: 0.36,
      metalness: 0.72,
      emissive: 0x38190b,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    oxidizedCopperDark: new T.MeshStandardMaterial({
      name: 'NU Aged Bronze Copper Fin',
      color: 0x7c3e26,
      roughness: 0.42,
      metalness: 0.68,
      emissive: 0x221008,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    exteriorGlazing: new T.MeshStandardMaterial({
      userData: { glazing: true },
      name: 'NU Curtain Wall Low-Iron Dusk Glazing',
      color: ARCH_GLASS_COLOR,
      transparent: true,
      opacity: 0.34,
      roughness: 0.12,
      metalness: 0.28,
      emissive: 0x2a2218,
      emissiveIntensity: 0.18,
      depthWrite: false,
      side: T.FrontSide,
    }),
    vinylWoodFloor: new T.MeshStandardMaterial({
      name: 'NU 4F Tower Vinyl Warm Wood Floor',
      map: makeHoneyWoodPlankTex(),
      color: 0xd4b68c,
      roughness: 0.52,
      metalness: 0.04,
      emissive: 0x2c2012,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    guitarSlatWall: new T.MeshStandardMaterial({
      name: 'NU 5F Ishibashi Guitar Slat Wall',
      map: makeSlatWoodTex(),
      roughness: 0.54,
      metalness: 0.05,
      emissive: 0x24180e,
      emissiveIntensity: 0.24,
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
// 2. Shape Geometry Helper in `nu` Local Coordinates (CCW outer, CW holes)
// ============================================================================

function ensureWinding(pts: T.Vector2[], wantCW: boolean): T.Vector2[] {
  return T.ShapeUtils.isClockWise(pts) === wantCW ? pts : [...pts].reverse()
}

function makeNuSlab(
  name: string,
  outerUV: readonly Point[],
  holesUV: readonly (readonly Point[])[],
  yBottom: number,
  thickness: number,
  mat: T.Material,
  uvScale = 0.28,
): T.Mesh {
  // Shape lives in (u, -v); after rotateX(-pi/2), (x, y, z) -> (x, z, -y) = (u, z, v)!
  const outerVecs = ensureWinding(
    outerUV.map(([u, v]) => new T.Vector2(u, -v)),
    false,
  )
  const shape = new T.Shape(outerVecs)
  for (const h of holesUV) {
    const holeVecs = ensureWinding(
      h.map(([u, v]) => new T.Vector2(u, -v)),
      true,
    )
    shape.holes.push(new T.Path(holeVecs))
  }
  const geo = trackGeo(new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }))
  geo.rotateX(-halfPi)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * uvScale, pos.getZ(i) * uvScale)
  }
  uv.needsUpdate = true
  const mesh = new T.Mesh(geo, mat)
  mesh.name = name
  mesh.position.y = yBottom
  mesh.receiveShadow = true
  mesh.userData.drawDistance = 120
  return mesh
}

// ============================================================================
// 3. Packed Signage Atlas Painters (Exterior + Per-Floor Crisp 4K Graphics)
// ============================================================================

function drawNuEscBlade(c: Ink, w: number, h: number, badge: string, jp: string, en: string, dir: 'up' | 'down', bg = '#231d19', accent = '#d4864a') {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.fillStyle = accent
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.08)))
  const bw = Math.round(h * 0.94)
  c.fillStyle = accent
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.16), bw, Math.round(h * 0.68))
  label(c, badge, h * 0.1 + bw * 0.5, h * 0.52, h * 0.42, '#1a1512', 850, 'center', bw * 0.86)
  const tx = h * 0.24 + bw
  const maxW = w - tx - h * 0.94
  label(c, jp, tx, h * 0.39, h * 0.27, '#ffffff', 760, 'left', maxW)
  label(c, en, tx, h * 0.74, h * 0.17, '#e8d8c4', 580, 'left', maxW)
  drawArrow(c, w - h * 0.46, h * 0.52, h * 0.44, dir === 'up' ? 'upRight' : 'downRight', '#ffd858')
}

function drawSpeechBubble(c: Ink, w: number, h: number, line1: string, line2: string) {
  c.fillStyle = '#0d5ec4'
  c.fillRect(0, 0, w, h)
  // Crisp white comic speech bubble (3f_nu_animate_umeda_01.jpg)
  c.fillStyle = '#ffffff'
  c.strokeStyle = '#182438'
  c.lineWidth = Math.max(4, h * 0.03)
  const r = h * 0.14
  const x0 = w * 0.05
  const y0 = h * 0.08
  const bw = w * 0.9
  const bh = h * 0.74
  c.beginPath()
  c.roundRect(x0, y0, bw, bh, r)
  c.fill()
  c.stroke()
  label(c, line1, w * 0.5, y0 + bh * 0.38, bh * 0.32, '#141a24', 840, 'center', bw * 0.86)
  label(c, line2, w * 0.5, y0 + bh * 0.74, bh * 0.24, '#0c5ec2', 740, 'center', bw * 0.86)
}

function drawGigoFascia(c: Ink, w: number, h: number, sub: string) {
  // Authentic deep cobalt GiGO fascia with diagonal rainbow stripes (4f_nu_gigo_interior_02.jpg)
  c.fillStyle = '#0c3ca8'
  c.fillRect(0, 0, w, h)
  const stripes = ['#e61c24', '#f4801a', '#ffd400', '#20b24a', '#18a8e8', '#b828a8']
  for (let i = 0; i < stripes.length; i++) {
    c.fillStyle = stripes[i]
    c.beginPath()
    const sx = w * 0.03 + i * (w * 0.032)
    c.moveTo(sx, h)
    c.lineTo(sx + w * 0.024, h)
    c.lineTo(sx + w * 0.075, 0)
    c.lineTo(sx + w * 0.051, 0)
    c.closePath()
    c.fill()
  }
  label(c, 'GiGO', w * 0.54, h * 0.44, h * 0.58, '#ffffff', 900, 'center', w * 0.52)
  label(c, sub, w * 0.54, h * 0.82, h * 0.19, '#72ecff', 680, 'center', w * 0.62)
}

function drawTowerBanner(c: Ink, w: number, h: number, main: string, sub: string, darkBg = false) {
  c.fillStyle = darkBg ? '#181716' : '#f5c71a'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c4161c'
  c.fillRect(0, 0, w, Math.max(4, h * 0.09))
  c.fillRect(0, h - Math.max(4, h * 0.08), w, Math.max(4, h * 0.08))
  label(c, main, w * 0.5, h * 0.44, h * 0.4, darkBg ? '#f5c71a' : '#c4161c', 900, 'center', w * 0.9)
  label(c, sub, w * 0.5, h * 0.78, h * 0.2, darkBg ? '#ffffff' : '#181614', 720, 'center', w * 0.9)
}

function drawKpopPushWall(c: Ink, w: number, h: number) {
  // Bold red-on-black K-POP BUYER PUSH ITEM!! header + colorful album panels (6f_nu_tower_records_gate_01.jpg)
  c.fillStyle = '#141418'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#0e0e12'
  c.fillRect(0, 0, w, h * 0.24)
  c.strokeStyle = '#ff3842'
  c.lineWidth = 3
  c.strokeRect(4, 4, w - 8, h * 0.22)
  label(c, 'K-POP BUYER PUSH ITEM!!', w * 0.5, h * 0.13, h * 0.14, '#ff343c', 900, 'center', w * 0.92)
  const cols = [
    { bg: '#1554a6', fg: '#ffffff', title: 'GLOBAL CHART', sub: 'NEW MINI ALBUM' },
    { bg: '#e8d820', fg: '#14161a', title: 'LIMITED VER.', sub: 'PHOTOCARD SET' },
    { bg: '#d82228', fg: '#ffffff', title: 'SOLO DEBUT', sub: 'SPECIAL EDITION' },
    { bg: '#6c2488', fg: '#f8e688', title: 'UMEDA PUSH', sub: 'PANEL EXHIBITION' },
  ]
  const pw = w / cols.length
  cols.forEach((col, i) => {
    c.fillStyle = col.bg
    c.fillRect(i * pw + 6, h * 0.28, pw - 12, h * 0.66)
    label(c, col.title, i * pw + pw * 0.5, h * 0.52, h * 0.11, col.fg, 860, 'center', pw - 20)
    label(c, col.sub, i * pw + pw * 0.5, h * 0.72, h * 0.068, col.fg, 680, 'center', pw - 20)
  })
}

function drawNuDirectory(c: Ink, w: number, h: number) {
  c.fillStyle = '#241e1a'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b65d35'
  c.fillRect(0, 0, w, h * 0.15)
  label(c, 'NU CHAYAMACHI', w * 0.5, h * 0.055, h * 0.05, '#fff6eb', 840, 'center', w * 0.9)
  label(c, 'FLOOR GUIDE · B1F–6F', w * 0.5, h * 0.112, h * 0.032, '#ffe0be', 640, 'center', w * 0.9)
  const rows: readonly [string, string, string][] = [
    ['6F', 'TOWER RECORDS · CAFE', '#f5c71a'],
    ['5F', 'ムラサキスポーツ · 石橋楽器店', '#e8a268'],
    ['4F', 'TOWER VINYL · GiGO NU茶屋町', '#64d8ff'],
    ['3F', 'アニメイト梅田 · Café Gratte', '#5ea8ff'],
    ['2F', 'BIG TIME · FRAPBOIS · uno pulir', '#e8d8c2'],
    ['1F', 'Onitsuka Tiger · コリドールプラザ', '#d8b48c'],
    ['B1F', 'FEELCYCLE · jump one · クリニック', '#86d8cc'],
  ]
  const step = (h * 0.8) / rows.length
  rows.forEach(([fl, txt, col], i) => {
    const ry = h * 0.18 + i * step
    c.fillStyle = '#342b26'
    c.fillRect(w * 0.05, ry, w * 0.9, step * 0.82)
    c.fillStyle = col
    c.fillRect(w * 0.05, ry, w * 0.17, step * 0.82)
    label(c, fl, w * 0.135, ry + step * 0.42, step * 0.42, '#1a1614', 860, 'center', w * 0.15)
    label(c, txt, w * 0.25, ry + step * 0.42, step * 0.34, '#f8f2ea', 680, 'left', w * 0.68)
  })
}

// ============================================================================
// 4. Exterior Oxidized-Copper Horizontal Louver Curtain Wall (2F–6F, y=6..26.85)
// ============================================================================

function buildNuExterior(parent: T.Group, pbr: OscRetailPbrPalette, mats: NuMats) {
  const b = new Batch(parent)
  const atlas = new OscSignAtlas({
    name: 'NU Chayamachi 2F-6F Exterior Facade Atlas',
    atlasWidth: 1024,
    maxAtlasHeight: 1024,
    pxPerMeter: 96,
    lit: true,
    theme: 'lucua',
  })

  // Iconic 2F west curtain graphics matching 1f_nu_chayamachi_facade_2026_01.webp
  atlas.addPanel(
    'ext-animate',
    8.2,
    2.4,
    (c, w, h) => {
      c.fillStyle = '#1468cc'
      c.fillRect(0, 0, w, h)
      label(c, 'animate', w * 0.5, h * 0.48, h * 0.62, '#ffffff', 900, 'center', w * 0.86)
      label(c, '3F  アニメイト梅田', w * 0.5, h * 0.86, h * 0.18, '#ffeb6b', 720, 'center', w * 0.86)
    },
    { texts: ['animate', '3F アニメイト梅田'] },
  )
  atlas.addPanel(
    'ext-tower-vinyl-4f',
    2.2,
    4.2,
    (c, w, h) => {
      c.fillStyle = '#f2c61a'
      c.fillRect(0, 0, w, h)
      label(c, 'TOWER', w * 0.5, h * 0.34, h * 0.14, '#1a1816', 900, 'center', w * 0.86)
      label(c, 'VINYL', w * 0.5, h * 0.5, h * 0.14, '#1a1816', 900, 'center', w * 0.86)
      label(c, '4F', w * 0.5, h * 0.72, h * 0.16, '#c4161c', 900, 'center', w * 0.82)
    },
    { texts: ['TOWER VINYL 4F'] },
  )
  atlas.addPanel(
    'ext-tower-records-6f',
    2.2,
    4.2,
    (c, w, h) => {
      c.fillStyle = '#f2c61a'
      c.fillRect(0, 0, w, h)
      label(c, 'TOWER', w * 0.5, h * 0.34, h * 0.14, '#c4161c', 900, 'center', w * 0.86)
      label(c, 'RECORDS', w * 0.5, h * 0.5, h * 0.125, '#c4161c', 900, 'center', w * 0.86)
      label(c, '6F', w * 0.5, h * 0.72, h * 0.16, '#1a1816', 900, 'center', w * 0.82)
    },
    { texts: ['TOWER RECORDS 6F'] },
  )
  atlas.addPanel(
    'ext-nu-copper-logo',
    7.8,
    2.2,
    (c, w, h) => {
      c.fillStyle = '#7c3e26'
      c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 10) {
        c.fillStyle = y % 20 === 0 ? '#b65d35' : '#582918'
        c.fillRect(0, y, w, 4)
      }
      label(c, 'NU', w * 0.5, h * 0.42, h * 0.62, '#1c1816', 900, 'center', w * 0.8)
      label(c, 'c h a y a m a c h i', w * 0.5, h * 0.82, h * 0.2, '#f5e4cf', 720, 'center', w * 0.86)
    },
    { texts: ['NU chayamachi'] },
  )
  atlas.addPanel(
    'ext-roof-tower',
    10.4,
    1.8,
    (c, w, h) => {
      c.fillStyle = '#f2efe8'
      c.fillRect(0, 0, w, h)
      label(c, 'TOWER RECORDS', w * 0.5, h * 0.54, h * 0.62, '#c81c22', 900, 'center', w * 0.92)
    },
    { texts: ['TOWER RECORDS'] },
  )

  // Wrap all 5 perimeter edges of NU_OUTLINE_UV from y = 6.0 to y = 26.85 (meeting PLATEAU 27.0 crown!)
  const ring = NU_OUTLINE_UV
  for (let i = 0; i < ring.length; i++) {
    const [u0, v0] = ring[i]
    const [u1, v1] = ring[(i + 1) % ring.length]
    const du = u1 - u0
    const dv = v1 - v0
    const len = Math.hypot(du, dv)
    const mu = (u0 + u1) * 0.5
    const mv = (v0 + v1) * 0.5
    const edgeYaw = Math.atan2(-dv, du)
    // Outward normal for CCW ring in (u, v): (+dv/len, -du/len) — verify sign!
    // Check edge 0: (1.8, 6.0) -> (51.4, 6.0): du = +49.6, dv = 0. Outward is +v = (0, +1)!
    // So outward normal is (-dv/len, +du/len)!
    const nx = -dv / len
    const nz = du / len
    const outRot = Math.atan2(nx, nz)

    // Full interlayer perimeter spandrel closures (closing all 0.38–0.40 m slab-to-ceiling gaps cleanly!)
    // Disjoint X/Z normal tiers: inner bulkhead nx ∈ [-0.07, +0.07], glazing [0.08, 0.11],
    // exterior spandrel [0.115, 0.195], mullions [0.20, 0.24], copper louvers [0.26, 0.46].
    const spandrelBands: readonly [yLo: number, yHi: number, innerHi: number][] = [
      [5.06, 6.18, 5.996],
      [11.06, 12.18, 11.996],
      [14.3, 15.18, 14.996],
      [17.3, 18.18, 17.996],
      [21.1, 22.18, 21.996],
      [25.78, 26.85, 26.82],
    ]
    for (const [yLo, yHi, innerHi] of spandrelBands) {
      // Interior interlayer plenum closure flush with floor/ceiling perimeter (disjoint from upper floor sill >= upperY + 0.004)
      const inH = innerHi - yLo
      b.block(mu, yLo + inH * 0.5, mv, len + 0.06, inH, 0.14, 0x36312d, pbr.darkCharcoalFrame, edgeYaw)
      // Exterior spandrel band proud of glazing (zero coplanar overlap with glazing or mullions)
      const exH = yHi - yLo
      b.block(mu + nx * 0.155, yLo + exH * 0.5, mv + nz * 0.155, len + 0.18, exH, 0.08, 0x302925, pbr.darkCharcoalFrame, edgeYaw)
    }
    // Curtain glazing backing (y = 6.0..26.5, strictly non-coplanar with inner bulkhead, spandrels & louver fins)
    b.block(mu + nx * 0.095, 16.25, mv + nz * 0.095, len - 0.04, 20.5, 0.03, 0xffffff, mats.exteriorGlazing, edgeYaw)
    // Vertical dark aluminum curtain mullions every ~4.5 m
    const bays = Math.max(2, Math.round(len / 4.5))
    for (let k = 0; k <= bays; k++) {
      const f = k / bays - 0.5
      const pu = mu + du * f + nx * 0.22
      const pv = mv + dv * f + nz * 0.22
      b.block(pu, 16.25, pv, 0.12, 20.5, 0.04, 0xffffff, pbr.darkCharcoalFrame, edgeYaw)
    }

    // Authentic warm oxidized-copper horizontal louver fins wrapping 3F–6F (y = 11.4..26.6, every 0.52 m!)
    // Matches 1f_nu_chayamachi_exterior_2024.webp & 1f_nu_chayamachi_side_facade_2026.webp!
    for (let ly = 11.55; ly <= 26.45; ly += 0.52) {
      const finMat = Math.round(ly * 2) % 3 === 0 ? mats.oxidizedCopperDark : mats.oxidizedCopper
      b.block(mu + nx * 0.36, ly, mv + nz * 0.36, len + 0.1, 0.12, 0.2, 0xffffff, finMat, edgeYaw)
    }

    // West entrance facade signage (edge 4: (1.8, -5.6) -> (1.8, 6.0), facing -u west toward Chayamachi Street!)
    if (i === 4) {
      atlas.stamp('ext-animate', mu + nx * 0.5, 12.2, mv + nz * 0.5, outRot)
      atlas.stamp('ext-tower-vinyl-4f', 1.8 + nx * 0.27, 8.6, 2.2, outRot)
      atlas.stamp('ext-tower-records-6f', 1.8 + nx * 0.27, 8.6, 4.7, outRot)
      atlas.stamp('ext-nu-copper-logo', mu + nx * 0.5, 17.0, mv + nz * 0.5, outRot)
      atlas.stamp('ext-roof-tower', mu + nx * 0.5, 25.5, mv + nz * 0.5, outRot)
    }
    // NW chamfer facade copper NU emblem & rooftop TOWER RECORDS
    if (i === 3) {
      atlas.stamp('ext-nu-copper-logo', mu + nx * 0.5, 17.0, mv + nz * 0.5, outRot)
      atlas.stamp('ext-roof-tower', mu + nx * 0.5, 25.5, mv + nz * 0.5, outRot)
    }
    // South facade (edge 0) 2F Tower Records & Vinyl decals visible along side street
    if (i === 0) {
      atlas.stamp('ext-tower-vinyl-4f', 12.0, 8.6, 6.0 + nz * 0.27, outRot)
      atlas.stamp('ext-tower-records-6f', 16.0, 8.6, 6.0 + nz * 0.27, outRot)
    }
  }

  b.finish(195)
  atlas.flush(parent, 195)
}

// ============================================================================
// 5. Shopfront, Display Furniture & Floor-Specific Hero Props Builder
// ============================================================================

function buildShopUnit(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  mats: NuMats,
  s: NuShopSpec,
) {
  const cu = (s.u0 + s.u1) * 0.5
  const cv = (s.v0 + s.v1) * 0.5
  const su = s.u1 - s.u0
  const sv = s.v1 - s.v0
  const y = s.y

  // Orientation of primary front face
  const isEW = s.front === '+u' || s.front === '-u'
  const frontW = isEW ? sv : su
  const frontDepth = isEW ? su : sv
  const rotY = s.front === '+v' ? 0 : s.front === '-v' ? pi : s.front === '+u' ? halfPi : -halfPi
  const nx = s.front === '+u' ? 1 : s.front === '-u' ? -1 : 0
  const nz = s.front === '+v' ? 1 : s.front === '-v' ? -1 : 0

  // Helper placing a part in shop-local coords (lu along front width, ly from floor, lv outward toward front)
  const part = (
    target: Batch,
    lu: number,
    ly: number,
    lv: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mat: T.Material,
  ) => {
    const [pu, pv] = localPoint(cu, cv, rotY, lu, lv)
    target.block(pu, y + ly, pv, w, h, d, color, mat, rotY)
  }

  const rng = random(s.id.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7))

  // Low-profile islands (manga gondolas, vinyl bins, claw banks, skate/synth islands, CD racks)
  if (s.lowIsland) {
    if (s.theme === 'animateManga') {
      // Crisp white manga shelving gondola with multi-colored comic spine tiers (3f_nu_animate_umeda_01.jpg)
      part(main, 0, 0.34, 0, frontW - 0.1, 0.68, frontDepth - 0.1, 0xf6f7fa, pbr.matteWhiteCeiling)
      part(main, 0, 0.96, 0, frontW - 0.16, 1.0, 0.24, 0xf8f9fc, pbr.matteWhiteCeiling)
      const mangaColors = [0xe83b4a, 0x2482e8, 0xffc824, 0x2ec474, 0xf47a24, 0x9c4ce8, 0xf4f4f8, 0xff6ca8]
      for (const side of [-1, 1] as const) {
        for (const shelfY of [0.74, 1.02, 1.28]) {
          part(detail, 0, shelfY - 0.03, side * 0.42, frontW - 0.22, 0.03, 0.48, 0xedf0f5, pbr.brushedAluminum)
          const count = Math.max(6, Math.floor((frontW - 0.4) / 0.28))
          for (let i = 0; i < count; i++) {
            const bx = -frontW * 0.46 + ((i + 0.5) / count) * (frontW * 0.92)
            const col = mangaColors[Math.floor(rng() * mangaColors.length)]
            part(detail, bx, shelfY + 0.09, side * 0.42, 0.22, 0.2, 0.18, col, pbr.matteWhiteCeiling)
          }
        }
      }
      // Yellow/Blue top category sign card
      const pid = `sign-${s.id}`
      const sw = Math.min(2.6, frontW - 0.4)
      atlas.addPanel(pid, sw, 0.36, (c, w, h) => drawOscFascia(c, w, h, { title: s.title, bg: s.fasciaBg, fg: s.fasciaFg, accent: s.accent }), { texts: [s.title] })
      const [sx, sz] = localPoint(cu, cv, rotY, 0, 0.15)
      atlas.stamp(pid, sx, y + 1.56, sz, rotY)
      const [sx2, sz2] = localPoint(cu, cv, rotY, 0, -0.15)
      atlas.stamp(pid, sx2, y + 1.56, sz2, rotY + pi)
      return
    }

    if (s.theme === 'towerVinylBins') {
      // Warm oak flip-through 12-inch vinyl record bins stuffed with colorful LP covers!
      part(main, 0, 0.46, 0, frontW - 0.12, 0.92, frontDepth - 0.12, 0xffffff, pbr.warmOak)
      part(main, 0, 0.94, 0, frontW - 0.06, 0.06, frontDepth - 0.06, 0x1b1916, pbr.darkCharcoalFrame)
      const lpColors = [0xd83228, 0xf2c61a, 0x1e60a8, 0x268854, 0xf0eae0, 0x282422, 0xe86c28, 0x7c2a86]
      const bins = Math.max(8, Math.floor((frontW - 0.4) / 0.44))
      for (const side of [-1, 1] as const) {
        for (let i = 0; i < bins; i++) {
          const bx = -frontW * 0.46 + ((i + 0.5) / bins) * (frontW * 0.92)
          for (let row = 0; row < 2; row++) {
            const col = lpColors[Math.floor(rng() * lpColors.length)]
            part(detail, bx, 1.11, side * (0.24 + row * 0.36), 0.34, 0.32, 0.04, col, pbr.matteWhiteCeiling)
          }
        }
      }
      const pid = `sign-${s.id}`
      const sw = Math.min(2.8, frontW - 0.4)
      atlas.addPanel(pid, sw, 0.36, (c, w, h) => drawTowerBanner(c, w, h, s.title, '4F ANALOG VINYL', true), { texts: [s.title] })
      const [sx, sz] = localPoint(cu, cv, rotY, 0, 0.14)
      atlas.stamp(pid, sx, y + 1.48, sz, rotY)
      const [sx2, sz2] = localPoint(cu, cv, rotY, 0, -0.14)
      atlas.stamp(pid, sx2, y + 1.48, sz2, rotY + pi)
      return
    }

    if (s.theme === 'gigoClawBank') {
      // Neon-trimmed UFO Catcher Triple Twin claw machine arrays (4f_nu_gigo_interior_01/02.jpg)
      const cabs = Math.max(3, Math.floor(frontW / 1.45))
      const cw = (frontW - 0.18) / cabs
      const plushPalette = [0x46b8ff, 0xff70b8, 0xffe048, 0xffffff, 0x70e8a8, 0xd478ff]
      for (let i = 0; i < cabs; i++) {
        const cx = -frontW * 0.5 + 0.09 + (i + 0.5) * cw
        // White lower console + magenta/cyan illuminated prize chute base
        part(main, cx, 0.44, 0, cw - 0.08, 0.88, frontDepth - 0.1, 0xf2f4f8, pbr.matteWhiteCeiling)
        part(detail, cx, 0.44, frontDepth * 0.5 - 0.02, cw * 0.46, 0.38, 0.04, i % 2 === 0 ? 0xff3cb8 : 0x24d8ff, glow)
        part(detail, cx, 0.44, -frontDepth * 0.5 + 0.02, cw * 0.46, 0.38, 0.04, i % 2 === 0 ? 0x24d8ff : 0xff3cb8, glow)
        // Upper acrylic showcase cabinet with neon top frame
        part(main, cx, 1.42, 0, cw - 0.12, 1.06, frontDepth - 0.16, 0xffffff, pbr.clearGlass)
        part(main, cx, 1.98, 0, cw - 0.08, 0.14, frontDepth - 0.08, 0x16389c, pbr.darkCharcoalFrame)
        part(detail, cx, 1.9, frontDepth * 0.5 - 0.02, cw - 0.14, 0.045, 0.04, i % 2 === 0 ? 0x3ce8ff : 0xff4cc0, glow)
        part(detail, cx, 1.9, -frontDepth * 0.5 + 0.02, cw - 0.14, 0.045, 0.04, i % 2 === 0 ? 0xff4cc0 : 0x3ce8ff, glow)
        // Stacked plushies inside showcase
        for (let k = 0; k < 4; k++) {
          const px = cx + ((k % 2) - 0.5) * (cw * 0.38)
          const py = 1.06 + Math.floor(k / 2) * 0.28
          const pCol = plushPalette[(i + k) % plushPalette.length]
          const [wx, wz] = localPoint(cu, cv, rotY, px, 0)
          detail.block(wx, y + py, wz, 0.26, 0.26, 0.26, pCol, pbr.matteWhiteCeiling, rotY, 0, 0, orbGeo)
        }
      }
      return
    }

    if (s.theme === 'towerRecordsRacks') {
      // Angled matte-black TOWER RECORDS CD & K-POP display racks (6f_nu_tower_records_01.webp)
      part(main, 0, 0.72, 0, frontW - 0.12, 1.44, frontDepth - 0.14, 0x1a1a1d, pbr.darkCharcoalFrame)
      const albumPalette = [0xf5c71a, 0xe02832, 0x2692e8, 0xff62b0, 0x36c878, 0xffffff, 0x8e42d8, 0xff8c24]
      for (const side of [-1, 1] as const) {
        for (const tierY of [0.56, 0.94, 1.28]) {
          part(detail, 0, tierY - 0.04, side * 0.48, frontW - 0.24, 0.03, 0.28, 0x2b2b30, pbr.darkCharcoalFrame)
          const cnt = Math.max(8, Math.floor((frontW - 0.4) / 0.32))
          for (let i = 0; i < cnt; i++) {
            const ax = -frontW * 0.46 + ((i + 0.5) / cnt) * (frontW * 0.92)
            part(detail, ax, tierY + 0.08, side * 0.52, 0.24, 0.22, 0.05, albumPalette[Math.floor(rng() * albumPalette.length)], pbr.matteWhiteCeiling)
          }
        }
      }
      const pid = `sign-${s.id}`
      const sw = Math.min(2.8, frontW - 0.4)
      atlas.addPanel(pid, sw, 0.38, (c, w, h) => drawTowerBanner(c, w, h, s.title, 'NO MUSIC, NO LIFE.', s.fasciaBg === '#181818'), { texts: [s.title] })
      const [sx, sz] = localPoint(cu, cv, rotY, 0, 0.16)
      atlas.stamp(pid, sx, y + 1.68, sz, rotY)
      const [sx2, sz2] = localPoint(cu, cv, rotY, 0, -0.16)
      atlas.stamp(pid, sx2, y + 1.68, sz2, rotY + pi)
      return
    }

    // 5F Murasaki Skate/Sneaker island & Ishibashi Synth/Pedal island
    part(main, 0, 0.52, 0, frontW - 0.12, 1.04, frontDepth - 0.12, s.theme === 'murasakiIsland' ? 0x282b32 : 0x2c221a, pbr.walnut)
    part(main, 0, 1.07, 0, frontW - 0.06, 0.06, frontDepth - 0.06, 0xffffff, pbr.warmOak)
    const propCols = s.theme === 'murasakiIsland' ? [0xe83228, 0xf2c61a, 0x2492e8, 0x32b864] : [0x1c1c20, 0xd82828, 0xf2a418, 0x28a4d8]
    const cnt = Math.max(5, Math.floor((frontW - 0.4) / 0.65))
    for (let i = 0; i < cnt; i++) {
      const px = -frontW * 0.44 + ((i + 0.5) / cnt) * (frontW * 0.88)
      part(detail, px, 1.24, 0, 0.44, 0.24, 0.56, propCols[i % propCols.length], pbr.darkCharcoalFrame)
    }
    const pid = `sign-${s.id}`
    const sw = Math.min(2.6, frontW - 0.4)
    atlas.addPanel(pid, sw, 0.36, (c, w, h) => drawOscFascia(c, w, h, { title: s.title, bg: s.fasciaBg, fg: s.fasciaFg, accent: s.accent }), { texts: [s.title] })
    const [sx, sz] = localPoint(cu, cv, rotY, 0, 0.14)
    atlas.stamp(pid, sx, y + 1.54, sz, rotY)
    return
  }

  // Full-height Storefronts & Flagship Walls
  const isDarkTheme =
    s.theme === 'feelcycle' ||
    s.theme === 'jumpOne' ||
    s.theme === 'bigTime' ||
    s.theme === 'gigoArcadeWall' ||
    s.theme === 'murasakiWall' ||
    s.theme === 'ishibashiAmpWall' ||
    s.theme === 'towerKpopWall' ||
    s.theme === 'animateKpop'
  const bodyMat =
    s.theme === 'ishibashiGuitarWall'
      ? mats.guitarSlatWall
      : isDarkTheme
        ? pbr.darkCharcoalFrame
        : s.theme === 'dentalClinic' || s.theme === 'wellnessClinic' || s.theme === 'frapbois'
          ? pbr.matteWhiteCeiling
          : pbr.champagneLimestone

  const bodyTint =
    s.theme === 'gigoArcadeWall'
      ? 0x0e3ca8
      : s.theme === 'animateCounter'
        ? 0x105ac0
        : 0xffffff

  // Signature fascia signboard along upper front face
  const fasciaH = Math.min(0.66, Math.max(0.38, s.h * 0.18))
  const fasciaW = Math.min(6.4, Math.max(2.0, frontW - 0.6))
  const fasciaY = s.h - fasciaH * 0.5 - 0.08

  if (s.staffed && frontDepth >= 2.2) {
    // Open recessed waist-high service counter alcove (staff stand visibly 0.64 m behind counter!)
    const recessD = 1.28
    const backD = Math.max(0.4, frontDepth - recessD)
    const openTopY = Math.max(1.62, fasciaY - fasciaH * 0.5 - 0.06)
    const sideW = Math.min(0.55, Math.max(0.28, frontW * 0.08))
    const openW = Math.max(1.2, frontW - sideW * 2)
    // Recessed back wall (full height)
    part(main, 0, s.h * 0.5, -frontDepth * 0.5 + backD * 0.5, frontW - 0.04, s.h, backD, bodyTint, bodyMat)
    // Flanking side piers framing the open counter window
    for (const side of [-1, 1] as const) {
      part(main, side * (frontW * 0.5 - sideW * 0.5), s.h * 0.5, frontDepth * 0.5 - recessD * 0.5, sideW, s.h, recessD, bodyTint, bodyMat)
    }
    // Upper transom soffit above counter opening
    const headH = Math.max(0.28, s.h - openTopY)
    part(main, 0, openTopY + headH * 0.5, frontDepth * 0.5 - recessD * 0.5, openW, headH, recessD, bodyTint, bodyMat)
    // Waist-high front serving counter (y = 0..0.96) + dark counter top
    part(main, 0, 0.48, frontDepth * 0.5 - 0.14, openW + 0.04, 0.96, 0.28, 0xffffff, s.theme === 'animateGratte' || s.theme === 'dentalClinic' ? pbr.matteWhiteCeiling : pbr.warmOak)
    part(detail, 0, 0.98, frontDepth * 0.5 - 0.14, openW + 0.08, 0.04, 0.34, 0x1e1c1a, pbr.darkCharcoalFrame)
    // Warm recessed overhead counter lighting inside alcove
    part(detail, 0, openTopY - 0.03, frontDepth * 0.5 - 0.52, openW - 0.2, 0.035, 0.08, warm, glow)
  } else {
    // Core enclosure volume (recessed 0.04 m from front for proud architectural framing)
    part(main, 0, s.h * 0.5, -0.04, frontW - 0.04, s.h, Math.max(0.4, frontDepth - 0.08), bodyTint, bodyMat)
  }
  // Dark kickplate base
  part(main, 0, 0.08, frontDepth * 0.5 - 0.02, frontW, 0.16, 0.06, 0x262424, pbr.darkCharcoalFrame)
  const signId = `fascia-${s.id}`
  atlas.addPanel(
    signId,
    fasciaW,
    fasciaH,
    (c, w, h) => {
      if (s.theme === 'gigoArcadeWall') {
        drawGigoFascia(c, w, h, s.sub)
      } else if (s.theme === 'towerCheckout' || s.theme === 'towerCafeCounter' || s.theme === 'towerVinylWall' || s.theme === 'towerStage') {
        drawTowerBanner(c, w, h, s.title, s.sub, false)
      } else {
        drawOscFascia(c, w, h, {
          title: s.title,
          sub: s.sub,
          bg: s.fasciaBg,
          fg: s.fasciaFg,
          subColor: s.fasciaSub,
          accent: s.accent,
        })
      }
    },
    { texts: [s.title, s.sub] },
  )
  // Proud sign backing & FrontSide panel (+0.035 m clear of core)
  part(main, 0, fasciaY, frontDepth * 0.5 - 0.005, fasciaW + 0.08, fasciaH + 0.06, 0.04, 0x222020, pbr.darkCharcoalFrame)
  const [fx, fz] = localPoint(cu, cv, rotY, 0, frontDepth * 0.5 + 0.025)
  atlas.stamp(signId, fx, y + fasciaY, fz, rotY)

  // Subtle thin linear fascia cove glow (<= 0.04 m)
  part(detail, 0, fasciaY - fasciaH * 0.5 - 0.04, frontDepth * 0.5 + 0.01, fasciaW, 0.032, 0.035, warm, glow)

  // Theme-specific 3D showcase details on the front face!
  if (s.staffed && frontDepth >= 2.2) {
    // Open counter alcove already exposes the barista/clerk behind the waist-high counter; skip opaque front glazing!
  } else if (s.theme === 'feelcycle') {
    // Neon cyan/magenta framing & stylized studio spin-bike silhouettes behind glass
    part(detail, 0, 1.35, frontDepth * 0.5 - 0.01, frontW - 0.8, 2.2, 0.04, 0xffffff, pbr.clearGlass)
    part(detail, 0, 2.48, frontDepth * 0.5 + 0.02, frontW - 0.7, 0.045, 0.04, 0x00d8ff, glow)
    part(detail, 0, 0.24, frontDepth * 0.5 + 0.02, frontW - 0.7, 0.045, 0.04, 0xff2eb8, glow)
  } else if (s.theme === 'ishibashiGuitarWall') {
    // Iconic Ishibashi Music multi-tier electric & acoustic guitar showcase wall!
    const guitarColors = [0xd83220, 0xf2e4c4, 0x1a5cb8, 0xc87424, 0x1a1a1e, 0x268854, 0xe8b434, 0x8c2432]
    const cols = Math.max(8, Math.floor((frontW - 1.2) / 0.82))
    for (let i = 0; i < cols; i++) {
      const gx = -frontW * 0.45 + ((i + 0.5) / cols) * (frontW * 0.9)
      for (const gy of [0.88, 1.72]) {
        const gCol = guitarColors[(i + (gy > 1.2 ? 3 : 0)) % guitarColors.length]
        // Guitar body + neck mounted cleanly against slatwall
        part(detail, gx, gy, frontDepth * 0.5 + 0.04, 0.34, 0.44, 0.08, gCol, pbr.matteWhiteCeiling)
        part(detail, gx, gy + 0.42, frontDepth * 0.5 + 0.04, 0.07, 0.48, 0.05, 0xd8b47c, pbr.warmOak)
      }
    }
  } else if (s.theme === 'ishibashiAmpWall') {
    // Stacked Marshall-style black & tweed guitar amplifier showcase wall!
    const stacks = Math.max(4, Math.floor((frontW - 1.0) / 1.4))
    for (let i = 0; i < stacks; i++) {
      const ax = -frontW * 0.44 + ((i + 0.5) / stacks) * (frontW * 0.88)
      const tweed = i % 3 === 1
      part(detail, ax, 0.58, frontDepth * 0.5 + 0.08, 0.86, 0.88, 0.24, tweed ? 0xc89a56 : 0x1a1a1d, pbr.darkCharcoalFrame)
      part(detail, ax, 1.28, frontDepth * 0.5 + 0.08, 0.82, 0.42, 0.22, tweed ? 0xd8aa62 : 0x202024, pbr.darkCharcoalFrame)
      part(detail, ax, 1.18, frontDepth * 0.5 + 0.2, 0.72, 0.08, 0.02, 0xd8b24c, pbr.brushedBronze)
    }
  } else if (s.theme === 'murasakiWall') {
    // Vertical surfboard & skateboard deck showcase wall!
    const boardCols = [0xf2c61a, 0xe83828, 0x24a8e8, 0xf8f6f0, 0x32c478, 0xff7034, 0x7c48d8]
    const cnt = Math.max(5, Math.floor((frontW - 1.0) / 0.92))
    for (let i = 0; i < cnt; i++) {
      const bx = -frontW * 0.44 + ((i + 0.5) / cnt) * (frontW * 0.88)
      const isSurf = i % 2 === 0
      part(detail, bx, isSurf ? 1.18 : 1.32, frontDepth * 0.5 + 0.05, isSurf ? 0.46 : 0.24, isSurf ? 1.78 : 0.84, 0.06, boardCols[i % boardCols.length], pbr.matteWhiteCeiling)
    }
  } else if (s.theme === 'towerKpopWall') {
    // Full-width illuminated K-POP BUYER PUSH ITEM!! photo exhibition wall (6f_nu_tower_records_gate_01.jpg)
    const wallW = Math.min(8.8, frontW - 1.4)
    const wallH = 2.05
    const kpId = `kpop-wall-${s.id}`
    atlas.addPanel(kpId, wallW, wallH, drawKpopPushWall, { texts: ['K-POP BUYER PUSH ITEM!!'] })
    const [kx, kz] = localPoint(cu, cv, rotY, 0, frontDepth * 0.5 + 0.03)
    atlas.stamp(kpId, kx, y + 1.24, kz, rotY)
  } else if (s.theme === 'gigoArcadeWall') {
    // Glowing cyan/magenta vertical neon accent pillars along GiGO east arcade wall
    const cnt = Math.max(3, Math.floor(frontW / 3.0))
    for (let i = 0; i < cnt; i++) {
      const gx = -frontW * 0.42 + ((i + 0.5) / cnt) * (frontW * 0.84)
      part(detail, gx, 1.02, frontDepth * 0.5 + 0.04, 1.3, 1.2, 0.06, 0xffffff, pbr.clearGlass)
      part(detail, gx, 1.65, frontDepth * 0.5 + 0.06, 1.3, 0.045, 0.04, i % 2 === 0 ? 0x2ce8ff : 0xff3cb8, glow)
    }
  } else if (s.theme === 'towerVinylWall') {
    // Framed 12-inch vinyl LP wall art jackets + service counter
    const sleeveCols = [0xe83228, 0xf2c61a, 0x2068c0, 0x28985c, 0xf4f0e4, 0xd86820]
    const cnt = Math.max(5, Math.floor((frontW - 0.8) / 0.72))
    for (let i = 0; i < cnt; i++) {
      const vx = -frontW * 0.44 + ((i + 0.5) / cnt) * (frontW * 0.88)
      part(detail, vx, 1.18, frontDepth * 0.5 + 0.04, 0.42, 0.42, 0.04, sleeveCols[i % sleeveCols.length], pbr.matteWhiteCeiling)
    }
    part(main, 0, 0.48, frontDepth * 0.5 + 0.06, frontW - 1.2, 0.96, 0.14, 0xffffff, pbr.warmOak)
  } else if (s.theme === 'towerCafeCounter' || s.theme === 'animateGratte' || s.theme === 'towerCheckout') {
    // Warm timber / clean service counter ledge along front
    part(main, 0, 0.48, frontDepth * 0.5 + 0.06, frontW - 0.8, 0.96, 0.16, 0xffffff, s.theme === 'animateGratte' ? pbr.matteWhiteCeiling : pbr.warmOak)
    part(detail, 0, 0.98, frontDepth * 0.5 + 0.06, frontW - 0.76, 0.04, 0.2, 0x1e1c1a, pbr.darkCharcoalFrame)
  } else {
    // Retail glazing bay + warm top reveal
    part(detail, 0, Math.min(1.5, s.h * 0.46), frontDepth * 0.5 + 0.01, frontW - 0.8, Math.min(2.4, s.h - 1.0), 0.03, 0xffffff, pbr.clearGlass)
  }

  // Secondary side fascia when specified
  if (s.secondaryFront) {
    const sRot =
      s.secondaryFront === '+v' ? 0 : s.secondaryFront === '-v' ? pi : s.secondaryFront === '+u' ? halfPi : -halfPi
    const sOff = s.secondaryFront === '+v' || s.secondaryFront === '-v' ? sv * 0.5 + 0.025 : su * 0.5 + 0.025
    const [sx, sz] = localPoint(cu, cv, sRot, 0, sOff)
    atlas.stamp(signId, sx, y + fasciaY, sz, sRot, { w: Math.min(fasciaW, (s.secondaryFront === '+v' || s.secondaryFront === '-v' ? su : sv) - 0.6) })
  }

  void nx
  void nz
}

// ============================================================================
// 6. Per-Floor Interior Architectural Assembly (B1, 1F Lobby, 2F–6F)
// ============================================================================

function buildFloor(
  mainGroup: T.Group,
  detailGroup: T.Group,
  pbr: OscRetailPbrPalette,
  mats: NuMats,
  y: NuFloorY,
) {
  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)
  const spec = NU_CEIL_SPECS[y]
  const atlas = new OscSignAtlas({
    name: `NU Chayamachi ${y} Sign Atlas`,
    atlasWidth: 2048,
    maxAtlasHeight: 1024,
    pxPerMeter: 140,
    lit: true,
    theme: 'lucua',
  })

  const outline = y === 0 ? NU_1F_LOBBY_UV : NU_OUTLINE_UV

  // --- A. Floor & Ceiling Slabs with Exact Escalator & Lift Shaft Cutouts ---
  const incomingRamps = NU_RAMPS.filter((r) => r.toY === y)
  const outgoingRamps = NU_RAMPS.filter((r) => r.fromY === y)
  const floorHoles: Point[][] = [NU_LIFT_HOLE_UV as Point[], ...incomingRamps.map((r) => nuRampCutUV(r, 0, 0))]
  const ceilHoles: Point[][] = [NU_LIFT_HOLE_UV as Point[], ...outgoingRamps.map((r) => nuRampCutUV(r, 0.2, 0.12))]

  const floorMat =
    y === -6
      ? mats.b1SlateTile
      : y === 0
        ? mats.nuCorridorTile
        : y === 6
          ? mats.f2TravertineTile
          : y === 12
            ? mats.animateConcrete
            : y === 15
              ? mats.nuCorridorTile
              : y === 18
                ? mats.animateConcrete
                : mats.towerHoneyWood

  const ceilMat =
    y === -6
      ? mats.b1DarkCeil
      : y === 0 || y === 6 || y === 15
        ? pbr.matteWhiteCeiling
        : y === 12
          ? mats.animateCobaltCeil
          : y === 18
            ? mats.f5IndustrialCeil
            : mats.towerExposedCeil

  mainGroup.add(makeNuSlab(`NU ${y} Floor`, outline, floorHoles, y + 0.002, 0.008, floorMat, y === 22 ? 0.34 : 0.28))
  const ceilThickness = Math.max(0.08, spec.topY - spec.undersideY)
  mainGroup.add(makeNuSlab(`NU ${y} Ceiling`, outline, ceilHoles, spec.undersideY, ceilThickness, ceilMat, 0.2))

  // Full-height interlayer escalator well collars & NW lift shaft cutout collars
  // (removes the nextFloorY - 0.55 truncation gap cleanly from undersideY to nextFloorY - 0.004!)
  const nextFloorOf: Partial<Record<NuFloorY, NuFloorY>> = {
    [-6]: 0,
    0: 6,
    6: 12,
    12: 15,
    15: 18,
    18: 22,
  }
  const nextY = nextFloorOf[y]
  if (nextY !== undefined) {
    const wellCollarColor = y === 12 || y === 15 ? 0x1646a8 : y === -6 || y === 18 ? 0x3b3e44 : 0xe8e2d6
    const wellCollarMat = y === 12 || y === 15 ? archPlasterMat() : y === -6 || y === 18 ? pbr.darkCharcoalFrame : archPlasterMat()
    for (const r of outgoingRamps) {
      const uLo = Math.min(r.u0, r.u1) - 0.2
      const uHi = Math.max(r.u0, r.u1) + 0.2
      const vLo = r.v0 - r.w - 0.12
      const vHi = r.v0 + r.w + 0.12
      addWellCollar(main, {
        x0: uLo,
        x1: uHi,
        z0: vLo,
        z1: vHi,
        yLo: spec.undersideY - 0.02,
        yHi: r.toY - 0.004,
        outset: 0.025,
        thickness: 0.08,
        wallColor: wellCollarColor,
        trimColor: 0x2d2926,
        wallMaterial: wellCollarMat,
        trimMaterial: pbr.darkCharcoalFrame,
        trim: true,
      })
    }
    addShaftCollar(main, {
      cx: NU_LIFT_SPEC.u,
      cz: NU_LIFT_SPEC.v,
      width: NU_LIFT_SPEC.width + 0.16,
      depth: NU_LIFT_SPEC.depth + 0.16,
      yaw: 0,
      yLo: spec.undersideY - 0.02,
      yHi: nextY - 0.004,
      outset: 0.025,
      thickness: 0.08,
      wallColor: 0x383432,
      accentColor: 0xb65d35,
      wallMaterial: pbr.darkCharcoalFrame,
    })
  }

  // --- B. Floor-Specific Architectural Signature Ceilings, Flooring & Columns ---
  if (y === 0) {
    // 1F Lobby North Portal Frame (u ∈ [8.2, 19.8]) + Overhead `← Elevator / ↑2F-6F / B1F↓` Sign.
    // Bronze portal jambs sit strictly inside the flanking eastLayout.ts wall colliders
    // (u <= 8.2, u >= 19.8, v <= -6.50) so free-walk grid clearance stays 100% unobstructed.
    main.block(14.0, 4.76, -6.68, 12.2, 0.62, 0.32, 0xffffff, pbr.darkCharcoalFrame)
    main.block(8.04, 2.38, -6.68, 0.28, 4.76, 0.32, 0xffffff, pbr.brushedBronze)
    main.block(19.96, 2.38, -6.68, 0.28, 4.76, 0.32, 0xffffff, pbr.brushedBronze)
    atlas.addPanel(
      'nu-1f-portal-header',
      6.4,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#231d19'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#b65d35'
        c.fillRect(0, 0, w, 5)
        label(c, '← Elevator (B1F–6F)   ·   ↑ 2F–6F  TOWER RECORDS / animate   ·   B1F↓', w * 0.5, h * 0.54, h * 0.38, '#fff4e0', 780, 'center', w * 0.94)
      },
      { texts: ['← Elevator (B1F–6F) · ↑ 2F–6F TOWER RECORDS / animate · B1F↓'] },
    )
    atlas.stamp('nu-1f-portal-header', 14.0, 4.76, -6.49, 0)
    atlas.stamp('nu-1f-portal-header', 14.0, 4.76, -6.87, pi)

    // 1F Directory Pylon
    main.block(NU_1F_DIR_UV.u, 1.04, NU_1F_DIR_UV.v, NU_1F_DIR_UV.w, 2.08, NU_1F_DIR_UV.d, 0xffffff, pbr.darkCharcoalFrame)
    atlas.addPanel('nu-1f-dir', 0.86, 1.62, drawNuDirectory, { texts: ['NU CHAYAMACHI FLOOR GUIDE'] })
    atlas.stamp('nu-1f-dir', NU_1F_DIR_UV.u, 1.14, NU_1F_DIR_UV.v + NU_1F_DIR_UV.d * 0.5 + 0.02, 0)
    atlas.stamp('nu-1f-dir', NU_1F_DIR_UV.u, 1.14, NU_1F_DIR_UV.v - NU_1F_DIR_UV.d * 0.5 - 0.02, pi)

    // Dark walnut floor inlay strip leading from Corridor Plaza straight to Lift & Escalators
    main.block(14.0, 0.015, -9.8, 0.24, 0.005, 7.6, 0xffffff, pbr.walnut)
    // Lobby warm linear ceiling cove strips
    for (const lu of [11.5, 16.5, 24.5, 34.5]) {
      detail.block(lu, 5.05, -10.2, 0.08, 0.04, 3.8, warm, glow)
    }
    // 1F Lobby perimeter walls fully enclosing west & east entry flanks up to the v=-6.52 portal jambs
    // (west u=8.04 & east u=19.96 sit strictly inside flanking eastLayout.ts wall colliders: 0 grid hits, 0 sky gap!)
    const lobbyWalls: readonly [number, number, number, number][] = [
      [19.96, -6.52, 19.96, -11.6],
      [19.96, -11.6, 39.6, -11.6],
      [39.6, -11.6, 39.6, -21.8],
      [39.6, -21.8, 13.2, -21.8],
      [13.2, -21.8, 8.04, -13.6],
      [8.04, -13.6, 8.04, -6.52],
    ]
    for (const [u0, v0, u1, v1] of lobbyWalls) {
      const len = Math.hypot(u1 - u0, v1 - v0)
      const yaw = Math.atan2(-(v1 - v0), u1 - u0)
      main.block((u0 + u1) * 0.5, 2.54, (v0 + v1) * 0.5, len, 5.08, 0.16, 0xffffff, pbr.champagneLimestone, yaw)
    }
  } else {
    // Full Floor Interior Columns (B1, 2F–6F) — Floor-authentic wraps!
    const colH = spec.undersideY - y
    const colMat =
      y === 22
        ? mats.towerPurpleCol
        : y === 12
          ? mats.animateCobaltCeil
          : y === 15
            ? pbr.champagneLimestone
            : pbr.darkCharcoalFrame
    for (const [cu, cv] of NU_INTERIOR_COLUMNS_UV) {
      const isGigoCol = y === 15 && cu >= 30
      main.block(cu, y + colH * 0.5, cv, 0.78, colH, 0.78, 0xffffff, isGigoCol ? mats.gigoCobaltCeil : colMat)
      main.block(cu, y + 0.08, cv, 0.84, 0.16, 0.84, 0x262424, pbr.darkCharcoalFrame)
      contact(main, cu, y + 0.011, cv, 1.18, 1.18)
    }

    // Floor-specific signature inlays & ceiling features
    if (y === 12) {
      // 3F ANIMATE UMEDA: White zigzag track lighting & spotlight cans under cobalt ceiling (3f_nu_animate_umeda_01.jpg)!
      for (let i = 0; i < 6; i++) {
        const zu = 8.0 + i * 7.2
        const vA = i % 2 === 0 ? -9.8 : -6.2
        const vB = i % 2 === 0 ? -6.2 : -9.8
        detail.pipe(zu, 14.27, vA, zu + 7.2, 14.27, vB, 0.06, 0xf6f8fc, pbr.matteWhiteCeiling)
        detail.pipe(zu, 14.27, -0.55 + (i % 2 ? 0.7 : -0.7), zu + 7.2, 14.27, -0.55 + (i % 2 ? -0.7 : 0.7), 0.06, 0xf6f8fc, pbr.matteWhiteCeiling)
        detail.block(zu + 3.6, 14.24, -8.0, 0.85, 0.035, 0.08, 0xffffff, glow)
        detail.block(zu + 3.6, 14.24, -0.55, 0.85, 0.035, 0.08, 0xffffff, glow)
      }
      // Multilingual hanging white speech-bubble panels!
      const bubbles: readonly [string, number, number, string, string][] = [
        ['b1', 21.0, -7.8, 'Eu amo anime!', 'めっちゃアニメ好き!'],
        ['b2', 31.5, -7.8, 'New Releases 新刊', 'アニメイト梅田 3F'],
        ['b3', 31.5, -0.35, 'K-POP IMPORT!', 'グッズコーナー'],
      ]
      for (const [id, bu, bv, l1, l2] of bubbles) {
        atlas.addPanel(`bub-${id}`, 1.7, 0.72, (c, w, h) => drawSpeechBubble(c, w, h, l1, l2), { texts: [l1, l2] })
        atlas.stamp(`bub-${id}`, bu, 13.86, bv, 0)
        atlas.stamp(`bub-${id}`, bu, 13.86, bv - 0.04, pi)
      }
    } else if (y === 15) {
      // 4F Split Identity: West TOWER VINYL warm wood floor + Central NU walnut seam + East GiGO cobalt ceiling & warm bell pendants!
      main.block(14.0, 15.014, 0.8, 22.8, 0.005, 9.6, 0xffffff, mats.vinylWoodFloor)
      main.block(26.0, 15.014, -8.2, 26.0, 0.005, 0.24, 0xffffff, pbr.walnut)
      // GiGO East Wing Deep Royal Cobalt Ceiling Cap (non-coplanar, y = 17.28..17.31) + Warm Bell Pendants (4f_nu_gigo_interior_01/02.jpg)
      main.block(40.2, 17.295, -5.0, 20.6, 0.035, 20.4, 0xffffff, mats.gigoCobaltCeil)
      for (const bu of [32.0, 36.8, 41.6, 45.2]) {
        for (const bv of [-8.4, -2.5, 1.2]) {
          if (bu < 37 && bv < -5) continue // keep clear of escalator well edge
          detail.pipe(bu, 17.04, bv, bu, 17.28, bv, 0.025, 0x20242c, steel)
          detail.block(bu, 16.96, bv, 0.36, 0.24, 0.36, 0xfff0d4, pbr.matteWhiteCeiling, 0, 0, 0, bellGeo)
          detail.block(bu, 16.86, bv, 0.14, 0.06, 0.14, 0xffe2a6, glow, 0, 0, 0, orbGeo)
        }
      }
      // Overhead GiGO entrance header fascia dividing public corridor from GiGO east zone
      main.block(30.0, 17.04, -5.2, 0.28, 0.44, 9.2, 0x0c3ca8, mats.gigoCobaltCeil)
      atlas.addPanel('gigo-zone-hdr', 5.2, 0.42, (c, w, h) => drawGigoFascia(c, w, h, 'GET INTO THE GAMING OASIS'), { texts: ['GiGO'] })
      atlas.stamp('gigo-zone-hdr', 29.83, 17.04, -5.2, -halfPi)
    } else if (y === 18) {
      // 5F Split Flooring: Ishibashi Music warm oak east wing + track lighting bars (strictly off v=0.8 column line!)
      main.block(40.2, 18.014, -6.0, 20.8, 0.005, 22.0, 0xffffff, pbr.warmOak)
      for (const lu of [12.0, 22.0, 32.0, 42.0]) {
        detail.block(lu, 21.08, -8.2, 6.2, 0.04, 0.08, 0xffe8c2, glow)
        detail.block(lu, 21.08, -0.35, 6.2, 0.04, 0.08, 0xffe8c2, glow)
      }
    } else if (y === 22) {
      // 6F TOWER RECORDS FLAGSHIP: Signature crisscrossing curved/angled honey-oak ceiling beams (6f_nu_tower_records_01.webp)!
      for (let i = 0; i < 6; i++) {
        const bu = 9.0 + i * 7.4
        // Diagonal crisscrossing oak ceiling beams suspended cleanly at y = 25.64..25.76 (above cameraClear 25.56!)
        main.block(bu, 25.7, -3.5, 11.4, 0.14, 0.56, 0xffffff, pbr.warmOak, 0.42)
        main.block(bu, 25.66, -3.5, 11.4, 0.14, 0.56, 0xffffff, pbr.warmOak, -0.42)
        detail.block(bu, 25.58, -7.8, 0.24, 0.06, 0.24, 0xffe6b0, glow)
        detail.block(bu, 25.58, -0.35, 0.24, 0.06, 0.24, 0xffe6b0, glow)
      }
      // Yellow-and-black hanging TOWER RECORDS monitors along central aisles (clear of all columns!)
      const hanging: readonly [string, number, number, string, string][] = [
        ['tr-h1', 21.5, -7.8, 'NO MUSIC, NO LIFE.', 'TOWER RECORDS 梅田NU茶屋町店'],
        ['tr-h2', 31.5, -7.8, 'J-POP · K-POP · ROCK', 'WEST JAPAN FLAGSHIP 6F'],
        ['tr-h3', 31.5, -0.35, 'K-POP BUYER PUSH!!', 'PANEL EXHIBITION · 6F'],
      ]
      for (const [id, hu, hv, t1, t2] of hanging) {
        atlas.addPanel(id, 2.4, 0.48, (c, w, h) => drawTowerBanner(c, w, h, t1, t2, false), { texts: [t1, t2] })
        detail.pipe(hu - 0.9, 25.25, hv, hu - 0.9, 25.78, hv, 0.02, 0x222226, steel)
        detail.pipe(hu + 0.9, 25.25, hv, hu + 0.9, 25.78, hv, 0.02, 0x222226, steel)
        main.block(hu, 25.02, hv, 2.48, 0.54, 0.08, 0x1a1a1d, pbr.darkCharcoalFrame)
        atlas.stamp(id, hu, 25.02, hv + 0.05, 0)
        atlas.stamp(id, hu, 25.02, hv - 0.05, pi)
      }
    } else {
      // B1 & 2F: Warm recessed architectural linear cove lines (strictly off v=0.8 column line!)
      const coveY = spec.undersideY - 0.03
      for (const lu of [14.0, 26.0, 38.0]) {
        detail.block(lu, coveY, -8.2, 8.2, 0.035, 0.08, warm, glow)
        detail.block(lu, coveY, -0.35, 8.2, 0.035, 0.08, warm, glow)
      }
    }

    // Perimeter interior baseboards & clean window sills on B1, 2F–6F
    const hWall = spec.undersideY - y
    const ring = NU_OUTLINE_UV
    for (let i = 0; i < ring.length; i++) {
      const [u0, v0] = ring[i]
      const [u1, v1] = ring[(i + 1) % ring.length]
      const len = Math.hypot(u1 - u0, v1 - v0)
      const yaw = Math.atan2(-(v1 - v0), u1 - u0)
      const mu = (u0 + u1) * 0.5
      const mv = (v0 + v1) * 0.5
      if (y === -6) {
        // B1 is underground — solid architectural perimeter walls all around!
        main.block(mu, y + hWall * 0.5, mv, len, hWall, 0.14, 0xffffff, pbr.darkCharcoalFrame, yaw)
      } else {
        // 2F–6F: low perimeter sill curb inside curtain glazing (starts at y + 0.004 -> zero overlap w/ interlayer bulkhead!)
        main.block(mu, y + 0.284, mv, len, 0.56, 0.14, 0xffffff, pbr.darkCharcoalFrame, yaw)
      }
    }
  }

  // --- C. 3-Side Glass & Copper Guardrails around Upper Escalator Wells + Overhead Blades ---
  for (const gr of nuWellGuardrails.filter((g) => g.y === y)) {
    main.block(gr.u, y + 0.08, gr.v, gr.w, 0.16, gr.d, 0xffffff, pbr.darkCharcoalFrame)
    main.block(gr.u, y + 0.58, gr.v, Math.max(0.06, gr.w - 0.04), 0.84, Math.max(0.06, gr.d - 0.06), 0xffffff, pbr.clearGlass)
    main.block(gr.u, y + 1.03, gr.v, gr.w + 0.02, 0.07, gr.d + 0.02, 0xffffff, mats.oxidizedCopper)
  }

  const bladeY = Math.min(spec.undersideY - 0.34, y + 2.52)
  const addRampBlade = (r: NuRampSpec, isOutgoing: boolean) => {
    const bu = isOutgoing ? r.u0 : r.u1
    const bv = r.v0
    const dirSign = isOutgoing ? (r.u1 > r.u0 ? -1 : 1) : r.u0 > r.u1 ? -1 : 1
    const bid = `esc-${r.id}-${isOutgoing ? 'out' : 'in'}`
    const floorTag = isOutgoing ? (r.toY === 0 ? '1F' : `${r.toY === 6 ? 2 : r.toY === 12 ? 3 : r.toY === 15 ? 4 : r.toY === 18 ? 5 : 6}F`) : r.fromY === -6 ? 'B1F' : `${r.fromY === 0 ? 1 : r.fromY === 6 ? 2 : r.fromY === 12 ? 3 : r.fromY === 15 ? 4 : 5}F`
    const jp = isOutgoing ? r.labelUpJp : r.labelDownJp
    const en = isOutgoing ? r.labelUpEn : r.labelDownEn
    atlas.addPanel(bid, 2.4, 0.44, (c, w, h) => drawNuEscBlade(c, w, h, floorTag, jp, en, isOutgoing ? 'up' : 'down'), { texts: [floorTag, jp, en] })
    const rot = dirSign > 0 ? halfPi : -halfPi
    main.block(bu + dirSign * 0.45, bladeY, bv, 0.08, 0.48, 2.48, 0x201c1a, pbr.darkCharcoalFrame)
    atlas.stamp(bid, bu + dirSign * 0.51, bladeY, bv, rot)
  }
  for (const r of outgoingRamps) addRampBlade(r, true)
  for (const r of incomingRamps) addRampBlade(r, false)

  // --- D. Floor Shops, Interactive Cafe Tables & Benches ---
  if (y !== 0) {
    const fy = y as NuFullFloorY
    for (const s of nuChayamachiShops.filter((q) => q.y === fy)) {
      buildShopUnit(main, detail, atlas, pbr, mats, s)
    }
    for (const t of nuChayamachiTables.filter((q) => q.y === fy)) {
      // Tabletop & dark steel pedestal base
      const topMat = t.style === 'gratteCafe' ? pbr.matteWhiteCeiling : pbr.warmOak
      main.block(t.u, y + 0.74, t.v, t.w, 0.055, t.d, 0xffffff, topMat)
      main.block(t.u, y + 0.37, t.v, 0.14, 0.7, 0.14, 0x202226, pbr.darkCharcoalFrame)
      main.block(t.u, y + 0.03, t.v, Math.min(0.9, t.w * 0.6), 0.05, 0.54, 0x202226, pbr.darkCharcoalFrame)
      // Listening turntables on 4F Tower Vinyl bar!
      if (t.style === 'vinylListening') {
        for (const ox of [-0.62, 0.62]) {
          detail.block(t.u + ox, y + 0.8, t.v, 0.46, 0.07, 0.38, 0x1a1a1e, pbr.darkCharcoalFrame)
          detail.block(t.u + ox - 0.04, y + 0.845, t.v, 0.3, 0.02, 0.3, 0x101012, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
          detail.block(t.u + ox - 0.04, y + 0.86, t.v, 0.1, 0.015, 0.1, 0xf2c61a, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
        }
      }
      // Interactive chairs tucked cleanly under tabletop
      const sides: readonly (1 | -1)[] = t.seatSide === 'both' ? [1, -1] : t.seatSide === 'front' ? [1] : [-1]
      const perSide = Math.max(1, Math.floor(t.seats / sides.length))
      const usable = Math.max(0.4, t.w - 0.72)
      const pitch = perSide > 1 ? usable / (perSide - 1) : 0
      const seatV = t.d * 0.5 + 0.25
      const chairCol = t.style === 'gratteCafe' ? 0x2278d8 : t.style === 'vinylListening' ? 0x2c2824 : 0xd9a83c
      for (const side of sides) {
        for (let i = 0; i < perSide; i++) {
          const lu = perSide > 1 ? -usable * 0.5 + i * pitch : 0
          detail.block(t.u + lu, y + 0.44, t.v + side * seatV, 0.4, 0.05, 0.38, chairCol, pbr.matteWhiteCeiling)
          detail.block(t.u + lu, y + 0.68, t.v + side * (seatV + 0.17), 0.38, 0.42, 0.05, chairCol, pbr.matteWhiteCeiling)
          detail.block(t.u + lu, y + 0.22, t.v + side * seatV, 0.07, 0.42, 0.07, 0x222428, pbr.darkCharcoalFrame)
        }
      }
    }
    for (const bn of nuChayamachiBenches.filter((q) => q.y === fy)) {
      main.block(bn.u, y + 0.24, bn.v, bn.w - 0.12, 0.44, bn.d - 0.12, 0x282624, pbr.darkCharcoalFrame)
      main.block(bn.u, y + 0.47, bn.v, bn.w, 0.07, bn.d, 0xffffff, pbr.warmOak)
    }
  }

  main.finish(120)
  detail.finish(72)
  atlas.flush(mainGroup, 115)
}

// ============================================================================
// 7. Public Entrypoint — `nuChayamachiArt(scene: T.Scene): (p: Pos) => void`
// ============================================================================

export function nuChayamachiArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const mats = getMats()
  const updaters: ((p: Pos) => void)[] = []

  // World bounding box of NU Chayamachi for visibility culling
  const [cx, cz] = nuPoint(26, -8)

  // 1. Exterior Oxidized-Copper Curtain Wall Group (visible across Chayamachi approach)
  const extGroup = new T.Group()
  extGroup.name = 'NU Chayamachi 2F-6F Copper Facade'
  extGroup.position.set(nu.x, 0, nu.z)
  extGroup.rotation.y = nu.yaw
  scene.add(extGroup)
  buildNuExterior(extGroup, pbr, mats)
  updaters.push((p) => {
    extGroup.visible = p.y >= -1 && Math.hypot(p.x - cx, p.z - cz) < 220
  })

  // 2. Per-Floor Interior Main & Detail Groups (B1, 1F Lobby, 2F–6F)
  for (const y of NU_ALL_FLOORS) {
    const mainGroup = new T.Group()
    mainGroup.name = `NU Chayamachi y=${y} Main`
    mainGroup.position.set(nu.x, 0, nu.z)
    mainGroup.rotation.y = nu.yaw
    scene.add(mainGroup)

    const detailGroup = new T.Group()
    detailGroup.name = `NU Chayamachi y=${y} Detail`
    detailGroup.position.set(nu.x, 0, nu.z)
    detailGroup.rotation.y = nu.yaw
    scene.add(detailGroup)

    buildFloor(mainGroup, detailGroup, pbr, mats, y)

    const vis = oscFloorVisibility({
      floorY: y,
      x0: cx - 34,
      x1: cx + 34,
      z0: cz - 32,
      z1: cz + 32,
      pad: 72,
      dy: 6.8,
      detailPad: 46,
      detailDy: 3.6,
    })
    updaters.push(vis.attach(mainGroup, detailGroup))
  }

  void NU_FULL_FLOORS
  void NU_LIFT_SPEC

  return (p: Pos) => {
    for (const u of updaters) u(p)
  }
}
