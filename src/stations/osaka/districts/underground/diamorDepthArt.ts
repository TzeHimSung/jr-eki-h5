import * as T from 'three'
import {
  applyInstancedWorldUv,
  Batch,
  canvas,
  contact,
  glow,
  label,
  onResetArt,
  random,
  solid,
  steel,
  warm,
} from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import type { Site } from '../../../../kit/floorplan.ts'
import { umedaHangingSign, type Ink } from '../../signage/index.ts'
import { drawOscFascia, oscRetailPbr, OscSignAtlas } from '../oscSharedArt.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { fashionable, market, variety } from './shoppingLanes.ts'
import {
  DIAMOR_B1_Y,
  diamorBenches,
  diamorBladeSigns,
  diamorEastWing,
  diamorUnitBays,
  diamorZoneSite,
  marketEastPortalPiers,
  type DiamorBenchSpec,
  type DiamorBladeSignSpec,
  type DiamorUnitBay,
  type DiamorZoneKey,
} from './diamorDepthLayout.ts'

// ============================================================================
// Wave 4 — DIAMOR Osaka Underground Architectural Depth Art (2026-12-15 18:18)
//
// Performance & Visual Guardrails:
//   - 4 zone T.Groups (Market, Variety, Fashionable, East Wing) with tight
//     distance + vertical culling (visibleNear) so off-screen areas retire cleanly.
//   - Reuses shared oscRetailPbr() + 2 tightly-packed OscSignAtlas sheets
//     (<= 2048 x 2048, FrontSide, 1 draw call per zone group).
//   - 4 compact lazily-cached procedural PBR textures (polygonal limestone,
//     terracotta brick, terracotta/white mosaic strip, wavy terrazzo inlay),
//     cleanly disposed via onResetArt().
//   - ZERO custom shaders, ZERO coplanar overlaps (>= 0.02 m proud offsets,
//     floor borders strictly outside diamorAisle runners & medallions).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const orbGeo = new T.SphereGeometry(0.5, 12, 10)
const coneGeo = new T.ConeGeometry(0.5, 1, 14)

// ----------------------------------------------------------------------------
// 1. Lazily-Cached Bespoke DIAMOR Procedural PBR Materials (Reset-Safe)
// ----------------------------------------------------------------------------

interface DiamorDepthMats {
  readonly polygonalLimestone: T.MeshStandardMaterial
  readonly terracottaBrick: T.MeshStandardMaterial
  readonly darkBrickTile: T.MeshStandardMaterial
  readonly mosaicStrip: T.MeshStandardMaterial
  readonly wavyTerrazzo: T.MeshStandardMaterial
  readonly milanEmeraldStone: T.MeshStandardMaterial
  readonly marketGreenSteel: T.MeshStandardMaterial
  readonly kobanRedGlow: T.MeshBasicMaterial
}

let cachedMats: DiamorDepthMats | null = null

function diamorDepthMats(): DiamorDepthMats {
  if (cachedMats) return cachedMats

  // 1) Polygonal Italian cream-sand limestone ashlar (b1_diamor_market_street_01/02.webp)
  const polyMap = canvas(256, 256, (c) => {
    const rng = random(20261241)
    c.fillStyle = '#5c5144'
    c.fillRect(0, 0, 256, 256)
    const palette = ['#ded0b8', '#d3c2a6', '#e6d9c2', '#cbb899', '#d8c8ae']
    const cols = 5
    const rows = 5
    const pts: [number, number][][] = []
    for (let r = 0; r <= rows; r++) {
      const row: [number, number][] = []
      for (let col = 0; col <= cols; col++) {
        const jx = col === 0 || col === cols ? 0 : (rng() - 0.5) * 20
        const jy = r === 0 || r === rows ? 0 : (rng() - 0.5) * 20
        row.push([(col * 256) / cols + jx, (r * 256) / rows + jy])
      }
      pts.push(row)
    }
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const p0 = pts[r][col]
        const p1 = pts[r][col + 1]
        const p2 = pts[r + 1][col + 1]
        const p3 = pts[r + 1][col]
        c.beginPath()
        c.moveTo(p0[0], p0[1])
        c.lineTo(p1[0], p1[1])
        c.lineTo(p2[0], p2[1])
        c.lineTo(p3[0], p3[1])
        c.closePath()
        c.fillStyle = palette[Math.floor(rng() * palette.length)]
        c.fill()
        c.strokeStyle = '#5b4f41'
        c.lineWidth = 3.2
        c.stroke()
      }
    }
  })
  polyMap.wrapS = polyMap.wrapT = T.RepeatWrapping
  polyMap.repeat.set(1, 1)

  // 2) Warm multi-tone terracotta & tan Italian brick (b1_diamor_variety_street_01/02)
  const brickMap = canvas(256, 256, (c) => {
    const rng = random(20261242)
    c.fillStyle = '#6c5848'
    c.fillRect(0, 0, 256, 256)
    const shades = ['#9e6e52', '#b38464', '#865b44', '#c19675', '#92654c', '#a87b5e']
    const bh = 16
    const bw = 42
    for (let row = 0; row < 16; row++) {
      const ox = (row % 2) * (bw * 0.5)
      for (let col = -1; col <= 7; col++) {
        c.fillStyle = shades[Math.floor(rng() * shades.length)]
        c.fillRect(col * bw + ox + 2, row * bh + 2, bw - 3.5, bh - 3)
      }
    }
  })
  brickMap.wrapS = brickMap.wrapT = T.RepeatWrapping
  brickMap.repeat.set(1, 1)

  // 3) Dark charcoal-brown brick tile (Saint-Marc Café +R & ORIHICA inner fascia)
  const darkBrickMap = canvas(256, 128, (c) => {
    const rng = random(20261243)
    c.fillStyle = '#191716'
    c.fillRect(0, 0, 256, 128)
    const shades = ['#2c2826', '#332f2c', '#262321', '#383330']
    const bh = 16
    const bw = 32
    for (let row = 0; row < 8; row++) {
      const ox = (row % 2) * 16
      for (let col = -1; col <= 8; col++) {
        c.fillStyle = shades[Math.floor(rng() * shades.length)]
        c.fillRect(col * bw + ox + 1.5, row * bh + 1.5, bw - 2.5, bh - 2.5)
      }
    }
  })
  darkBrickMap.wrapS = darkBrickMap.wrapT = T.RepeatWrapping
  darkBrickMap.repeat.set(1, 2)

  // 4) White/cream & terracotta-russet irregular stone mosaic strip (Saint-Marc & Market St)
  const mosaicMap = canvas(256, 256, (c) => {
    const rng = random(20261244)
    c.fillStyle = '#8b7b6c'
    c.fillRect(0, 0, 256, 256)
    const light = ['#f2ece1', '#e8dfd0', '#f7f3ea', '#ddd2c1']
    const russet = ['#b26f50', '#9e5d42', '#c07e5d', '#8e513a']
    const step = 16
    for (let y = 0; y < 256; y += step) {
      const isRussetBand = y >= 96 && y < 176
      for (let x = 0; x < 256; x += step) {
        const pal = isRussetBand ? russet : light
        c.fillStyle = pal[Math.floor(rng() * pal.length)]
        c.fillRect(x + 1.5, y + 1.5, step - 3, step - 3)
      }
    }
  })
  mosaicMap.wrapS = mosaicMap.wrapT = T.RepeatWrapping
  mosaicMap.repeat.set(1, 1)

  // 5) Wavy Italian terrazzo stone border inlay (Variety Street b1_diamor_variety_street_02.webp)
  const waveMap = canvas(512, 128, (c) => {
    const rng = random(20261245)
    c.fillStyle = '#e7dfd1'
    c.fillRect(0, 0, 512, 128)
    // Flowing sinusoidal terracotta/russet wave ribbon across the border strip
    c.beginPath()
    c.moveTo(0, 64)
    for (let x = 0; x <= 512; x += 8) {
      c.lineTo(x, 42 + Math.sin((x / 512) * pi * 4) * 20)
    }
    for (let x = 512; x >= 0; x -= 8) {
      c.lineTo(x, 86 + Math.sin((x / 512) * pi * 4) * 20)
    }
    c.closePath()
    c.fillStyle = '#9e694d'
    c.fill()
    // Dark stone accent edge along the wave crest
    c.strokeStyle = '#5a4a3f'
    c.lineWidth = 4
    c.stroke()
    // Irregular broken-stone tesserae speckle across both bands
    for (let i = 0; i < 900; i++) {
      const sx = rng() * 512
      const sy = rng() * 128
      c.fillStyle = i % 3 === 0 ? 'rgba(255,250,242,0.45)' : 'rgba(92,76,62,0.22)'
      c.fillRect(sx, sy, 3 + rng() * 5, 2.5 + rng() * 4)
    }
  })
  waveMap.wrapS = waveMap.wrapT = T.RepeatWrapping
  waveMap.repeat.set(0.25, 1)

  // 6) Deep Milanese emerald marble (2026-11-02 Urban Chic at Milan West Restrooms)
  const emeraldMap = canvas(256, 256, (c) => {
    const rng = random(20261246)
    c.fillStyle = '#1b3a31'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 36; i++) {
      c.strokeStyle = i % 3 === 0 ? 'rgba(218, 198, 152, 0.16)' : 'rgba(120, 178, 156, 0.14)'
      c.lineWidth = 1 + rng() * 2.2
      const y0 = rng() * 256
      c.beginPath()
      c.moveTo(0, y0)
      c.bezierCurveTo(85, y0 + (rng() - 0.5) * 48, 170, y0 + (rng() - 0.5) * 48, 256, y0 + (rng() - 0.5) * 28)
      c.stroke()
    }
  })
  emeraldMap.wrapS = emeraldMap.wrapT = T.RepeatWrapping

  cachedMats = {
    polygonalLimestone: new T.MeshStandardMaterial({
      name: 'DIAMOR Polygonal Limestone',
      map: polyMap,
      roughness: 0.72,
      metalness: 0.04,
      emissive: 0x352e24,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    terracottaBrick: new T.MeshStandardMaterial({
      name: 'DIAMOR Terracotta Brick',
      map: brickMap,
      roughness: 0.78,
      metalness: 0.03,
      emissive: 0x2f1e15,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    darkBrickTile: new T.MeshStandardMaterial({
      name: 'DIAMOR Dark Brick Tile',
      map: darkBrickMap,
      roughness: 0.58,
      metalness: 0.08,
      emissive: 0x161412,
      emissiveIntensity: 0.16,
      side: T.FrontSide,
    }),
    mosaicStrip: new T.MeshStandardMaterial({
      name: 'DIAMOR Mosaic Floor Border',
      map: mosaicMap,
      roughness: 0.42,
      metalness: 0.05,
      emissive: 0x362e26,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    wavyTerrazzo: new T.MeshStandardMaterial({
      name: 'DIAMOR Wavy Terrazzo Inlay',
      map: waveMap,
      roughness: 0.4,
      metalness: 0.06,
      emissive: 0x342a22,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    milanEmeraldStone: new T.MeshStandardMaterial({
      name: 'DIAMOR Milan Emerald Marble',
      map: emeraldMap,
      roughness: 0.34,
      metalness: 0.1,
      emissive: 0x0d211b,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    marketGreenSteel: new T.MeshStandardMaterial({
      name: 'DIAMOR Market Green Steel',
      color: 0x364d43,
      roughness: 0.44,
      metalness: 0.52,
      emissive: 0x121e19,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    kobanRedGlow: new T.MeshBasicMaterial({
      name: 'DIAMOR Koban Red Globe',
      color: 0xff2c24,
      toneMapped: false,
      side: T.FrontSide,
    }),
  }

  // Metric world-scale UV tiling (prevents 114 m mosaic & terrazzo UV stretching across streets)
  applyInstancedWorldUv(cachedMats.polygonalLimestone, 1.5)
  applyInstancedWorldUv(cachedMats.terracottaBrick, 1.2)
  applyInstancedWorldUv(cachedMats.darkBrickTile, 1.0)
  applyInstancedWorldUv(cachedMats.mosaicStrip, 0.94)
  applyInstancedWorldUv(cachedMats.wavyTerrazzo, 1.48)
  applyInstancedWorldUv(cachedMats.milanEmeraldStone, 1.8)

  onResetArt(() => {
    if (!cachedMats) return
    for (const mat of Object.values(cachedMats)) {
      if ('map' in mat && mat.map) {
        const tex = mat.map
        tex.dispose()
        releaseDrawingSurface(tex.source.data)
        mat.map = null
      }
      mat.dispose()
    }
    cachedMats = null
  })

  return cachedMats
}

// ----------------------------------------------------------------------------
// 2. Custom Graphic Painters for Packed OscSignAtlas Sheets
// ----------------------------------------------------------------------------

function drawDiamorArchCrest(c: Ink, cx: number, cy: number, r: number, color: string) {
  c.save()
  c.strokeStyle = color
  c.lineWidth = Math.max(2, r * 0.085)
  for (let i = 0; i < 4; i++) {
    const rad = r * (0.42 + i * 0.19)
    c.beginPath()
    c.moveTo(cx - rad, cy + r * 0.65)
    c.arc(cx, cy - r * 0.08, rad, pi, pi * 2)
    c.lineTo(cx + rad, cy + r * 0.65)
    c.stroke()
  }
  // Radiating sunburst spokes from base center
  for (let k = -3; k <= 3; k++) {
    const a = -halfPi + k * 0.34
    c.beginPath()
    c.moveTo(cx, cy + r * 0.65)
    c.lineTo(cx + Math.cos(a) * r * 0.98, cy - r * 0.08 + Math.sin(a) * r * 0.98)
    c.stroke()
  }
  c.beginPath()
  c.moveTo(cx - r, cy + r * 0.65)
  c.lineTo(cx + r, cy + r * 0.65)
  c.stroke()
  c.restore()
}

function drawMarketPortalSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#2c221b'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#b99963'
  c.fillRect(0, 0, w, Math.max(3, h * 0.05))
  c.fillRect(0, h - Math.max(3, h * 0.05), w, Math.max(3, h * 0.05))
  drawDiamorArchCrest(c, w * 0.27, h * 0.48, h * 0.33, '#f7f2e6')
  label(c, 'ディアモール大阪', w * 0.57, h * 0.38, h * 0.36, '#fffdf7', 740, 'center', w * 0.48)
  label(c, 'DIAMOR OSAKA', w * 0.57, h * 0.74, h * 0.22, '#e8d7b8', 620, 'center', w * 0.44)
}

function drawSaintMarcFascia(c: Ink, w: number, h: number) {
  // Charcoal brick-tile header with warm blush circular +R medallion & サンマルクカフェ
  c.fillStyle = '#282422'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#1b1817'
  c.lineWidth = 2
  for (let y = 0; y < h; y += 16) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(w, y)
    c.stroke()
  }
  // Glowing blush-pink circular +R emblem
  const cx = w * 0.41
  const cy = h * 0.5
  const rad = h * 0.38
  c.fillStyle = '#f0b8a8'
  c.beginPath()
  c.arc(cx, cy, rad, 0, pi * 2)
  c.fill()
  c.strokeStyle = '#fff3ea'
  c.lineWidth = 3
  c.stroke()
  label(c, '+R', cx, cy + 2, rad * 1.15, '#fffcf8', 600, 'center', rad * 1.7)
  // Crisp warm-white Japanese logotype
  label(c, 'サンマルクカフェ', w * 0.63, h * 0.52, h * 0.44, '#fff8ea', 780, 'center', w * 0.36)
}

function drawSaintMarcPoster(c: Ink, w: number, h: number, variant: 0 | 1) {
  c.fillStyle = variant === 0 ? '#2b1c14' : '#f4eee4'
  c.fillRect(0, 0, w, h)
  if (variant === 0) {
    c.fillStyle = '#734525'
    c.beginPath()
    c.ellipse(w * 0.5, h * 0.62, w * 0.34, h * 0.22, -0.25, 0, pi * 2)
    c.fill()
    c.fillStyle = '#c98842'
    c.beginPath()
    c.ellipse(w * 0.52, h * 0.58, w * 0.28, h * 0.16, -0.25, 0, pi * 2)
    c.fill()
    label(c, 'CHOCO CRO', w * 0.5, h * 0.2, h * 0.16, '#f6dfb8', 780, 'center', w * 0.86)
    label(c, 'チョコクロ · +R', w * 0.5, h * 0.86, h * 0.1, '#f2d0a0', 620, 'center', w * 0.86)
  } else {
    c.fillStyle = '#a25a44'
    c.beginPath()
    c.arc(w * 0.5, h * 0.46, w * 0.26, 0, pi * 2)
    c.fill()
    label(c, '+R', w * 0.5, h * 0.47, w * 0.26, '#fff8f0', 600, 'center', w * 0.45)
    label(c, 'サンマルクカフェ', w * 0.5, h * 0.78, h * 0.1, '#3b2b22', 700, 'center', w * 0.86)
    label(c, 'Rich · Relax · Rhythm', w * 0.5, h * 0.15, h * 0.08, '#7a5d4b', 560, 'center', w * 0.86)
  }
}

function drawOrihicaFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#25272b'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c2a67d'
  c.fillRect(0, 0, w, 4)
  // Illuminated architectural white outline logotype + navy MENS pill
  label(c, 'O R I H I C A', w * 0.41, h * 0.52, h * 0.5, '#f2f9ff', 760, 'center', w * 0.56)
  const px = w * 0.72
  const py = h * 0.24
  const pw = w * 0.21
  const ph = h * 0.52
  c.fillStyle = '#183458'
  c.fillRect(px, py, pw, ph)
  label(c, 'M E N S', px + pw * 0.5, py + ph * 0.54, ph * 0.54, '#eaf4ff', 700, 'center', pw * 0.85)
}

function drawMilanRestroomFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#1a382f'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d4b274'
  c.fillRect(0, 0, w, 5)
  c.fillRect(0, h - 5, w, 5)
  label(c, 'RESTROOMS  ·  トイレ', w * 0.5, h * 0.37, h * 0.34, '#f8edd2', 740, 'center', w * 0.88)
  label(
    c,
    'Urban Chic at Milan   |   パウダー・バリアフリー   2026.11 RENEWAL',
    w * 0.5,
    h * 0.75,
    h * 0.19,
    '#d8c394',
    600,
    'center',
    w * 0.9,
  )
}

function drawKobanFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#192a40'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e0bd62'
  c.fillRect(0, 0, w, 5)
  c.fillRect(0, h - 5, w, 5)
  // Golden Japanese Police Crest (旭日章) on the left
  const cx = w * 0.11
  const cy = h * 0.5
  const r = h * 0.31
  c.fillStyle = '#e5bf5c'
  for (let i = 0; i < 8; i++) {
    c.save()
    c.translate(cx, cy)
    c.rotate((i * pi) / 4)
    c.beginPath()
    c.moveTo(0, -r)
    c.lineTo(r * 0.24, -r * 0.28)
    c.lineTo(-r * 0.24, -r * 0.28)
    c.closePath()
    c.fill()
    c.restore()
  }
  c.beginPath()
  c.arc(cx, cy, r * 0.36, 0, pi * 2)
  c.fill()
  label(c, 'ダイヤモンド地下街交番', w * 0.55, h * 0.38, h * 0.37, '#ffffff', 780, 'center', w * 0.74)
  label(c, 'KOBAN  ·  OSAKA PREFECTURAL POLICE  大阪府警', w * 0.55, h * 0.76, h * 0.2, '#e8d08e', 640, 'center', w * 0.74)
}

function drawFamilyMartFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#00a040'
  c.fillRect(0, 0, w, h * 0.24)
  c.fillStyle = '#008fd5'
  c.fillRect(0, h * 0.76, w, h * 0.24)
  label(c, 'FamilyMart', w * 0.5, h * 0.52, h * 0.38, '#007a3d', 820, 'center', w * 0.86)
}

function drawMilanGalleriaBanner(c: Ink, w: number, h: number, emerald: boolean) {
  c.fillStyle = emerald ? '#184235' : '#7b2232'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#dfc17e'
  c.lineWidth = 6
  c.strokeRect(8, 8, w - 16, h - 16)
  drawDiamorArchCrest(c, w * 0.5, h * 0.28, w * 0.32, '#efd696')
  label(c, 'DIAMOR', w * 0.5, h * 0.56, w * 0.21, '#fff9eb', 780, 'center', w * 0.84)
  label(c, 'OSAKA', w * 0.5, h * 0.69, w * 0.17, '#e8c982', 660, 'center', w * 0.82)
  label(c, 'MILAN GALLERIA', w * 0.5, h * 0.82, w * 0.11, '#e6e0d2', 600, 'center', w * 0.82)
  label(c, 'Wonder Christmas 2026', w * 0.5, h * 0.91, w * 0.095, '#f4d996', 600, 'center', w * 0.84)
}

function drawBladeSign(c: Ink, w: number, h: number, spec: DiamorBladeSignSpec) {
  c.fillStyle = spec.bg
  c.fillRect(0, 0, w, h)
  c.strokeStyle = spec.accent
  c.lineWidth = 5
  c.strokeRect(6, 6, w - 12, h - 12)
  if (spec.sub) {
    label(c, spec.title, w * 0.5, h * 0.4, h * 0.31, spec.fg, 760, 'center', w * 0.86)
    label(c, spec.sub, w * 0.5, h * 0.74, h * 0.2, spec.accent, 620, 'center', w * 0.86)
  } else {
    label(c, spec.title, w * 0.5, h * 0.52, h * 0.36, spec.fg, 760, 'center', w * 0.86)
  }
}

// ----------------------------------------------------------------------------
// 3. Shared Architectural Helpers (Unit Shells, Benches, Blade Signs, Sconces)
// ----------------------------------------------------------------------------

function buildBench(b: Batch, spec: DiamorBenchSpec) {
  const pbr = oscRetailPbr()
  const { u, v, width, depth } = spec
  // Honed travertine stone plinth legs & center support
  for (const du of [-width * 0.38, 0, width * 0.38]) {
    b.block(u + du, 0.21, v, 0.18, 0.42, depth - 0.08, 0xffffff, pbr.travertine)
  }
  // Subtle warm under-seat LED toe-kick recessed underneath
  b.block(u, 0.12, v, width - 0.32, 0.04, depth - 0.26, 0xffe4b3, glow)
  // Warm honey-oak slatted seat deck (y = 0.42..0.47)
  for (let i = -2; i <= 2; i++) {
    b.block(u, 0.45, v + i * 0.115, width, 0.048, 0.095, 0xffffff, pbr.warmOak)
  }
  // Brushed-bronze end & center armrests
  for (const du of [-width * 0.48, 0, width * 0.48]) {
    b.block(u + du, 0.52, v, 0.036, 0.14, depth - 0.06, 0xffffff, pbr.brushedBronze)
  }
  contact(b, u, 0.012, v, width + 0.36, depth + 0.34)
}

function buildWroughtBlade(
  b: Batch,
  atlas: OscSignAtlas,
  spec: DiamorBladeSignSpec,
) {
  const pbr = oscRetailPbr()
  const sign = Math.sign(spec.edge)
  // Anchor on pier face just inside corridor edge, project 0.66 m inward at y = 2.94 m
  const wallV = spec.edge - sign * 0.06
  const projV = spec.edge - sign * 0.46
  const tipV = spec.edge - sign * 0.84
  // Vintage black wrought-iron wall plate, horizontal scroll bar & diagonal brace
  b.block(spec.u, 3.06, wallV, 0.08, 0.52, 0.05, 0x22201e, pbr.darkCharcoalFrame)
  b.pipe(spec.u, 3.24, wallV, spec.u, 3.24, tipV, 0.024, 0x22201e, steel)
  b.pipe(spec.u, 2.86, wallV, spec.u, 3.24, projV, 0.02, 0x22201e, steel)
  // Hanging double-sided blade plaque box (0.64 m wide x 0.42 m tall)
  b.block(spec.u, 2.94, projV, 0.055, 0.44, 0.66, 0x22201e, pbr.darkCharcoalFrame)
  // Stamp both +u and -u faces (+0.035 m proud of 0.055 m box half-thickness 0.0275 m!)
  atlas.stamp(spec.id, spec.u + 0.036, 2.94, projV, halfPi, { w: 0.62, h: 0.4 })
  atlas.stamp(spec.id, spec.u - 0.036, 2.94, projV, -halfPi, { w: 0.62, h: 0.4 })
}

function buildWallSconce(b: Batch, u: number, edge: number, y = 2.46) {
  const sign = Math.sign(edge)
  const wallV = edge - sign * 0.14
  const lampV = edge - sign * 0.28
  b.block(u, y, wallV, 0.09, 0.24, 0.04, 0x242220, steel)
  b.pipe(u, y, wallV, u, y + 0.06, lampV, 0.018, 0x242220, steel)
  b.block(u, y + 0.18, lampV, 0.16, 0.05, 0.16, 0x242220, steel)
  b.block(u, y + 0.06, lampV, 0.12, 0.19, 0.12, 0xffe4aa, glow)
  b.block(u, y - 0.05, lampV, 0.13, 0.035, 0.13, 0x242220, steel)
}

/**
 * Builds one recessed 2.8 m architectural shop / service bay with custom theme
 * interior, travertine or brick portal frame, clear glazing & crisp fascia sign.
 */
function buildUnitBay(b: Batch, atlas: OscSignAtlas, bay: DiamorUnitBay) {
  const pbr = oscRetailPbr()
  const mats = diamorDepthMats()
  const plaster = archPlasterMat()
  const sign = Math.sign(bay.edge) // -1 for north (-v) bays, +1 for south (+v) bays
  const dir = -sign // +1 points inward into corridor for north bays; -1 for south bays
  const rotFront = sign < 0 ? 0 : pi // FrontSide normal facing into corridor
  const len = bay.u1 - bay.u0
  const cu = (bay.u0 + bay.u1) * 0.5
  const d = bay.depth
  const innerV = (offset: number) => bay.edge + sign * offset

  // Base architectural enclosure (floor, warm lit ceiling, rear & side party walls)
  b.block(cu, 0.03, innerV(d * 0.5), len - 0.06, 0.05, d - 0.06, 0xffffff, pbr.champagneLimestone)
  b.block(cu, 3.92, innerV(d * 0.5), len - 0.08, 0.06, d - 0.08, 0xfff5e0, glow)
  b.block(cu, 4.14, innerV(d * 0.5), len, 0.08, d, 0xffffff, pbr.champagneLimestone)
  // Rear wall & side return walls
  const rearColor =
    bay.theme === 'saintMarc' || bay.theme === 'zetteria' || bay.theme === 'orihica'
      ? 0x3b2d24
      : bay.theme === 'milanRestrooms'
        ? 0x1d3b32
        : bay.theme === 'koban'
          ? 0xdce0e4
          : 0xefe7da
  b.block(cu, 2.02, innerV(d - 0.09), len - 0.04, 4.02, 0.14, rearColor, plaster)
  for (const s of [-1, 1]) {
    b.block(cu + s * (len * 0.5 - 0.08), 2.02, innerV(d * 0.5), 0.14, 4.02, d - 0.04, rearColor, plaster)
  }

  // Outer corridor portal frame (travertine for East Wing/Fashionable, brick for Variety/ORIHICA,
  // polygonal limestone for Market St, emerald marble + travertine for Milan Restrooms)
  const pierMat =
    bay.theme === 'orihica' || bay.zone === 'variety'
      ? mats.terracottaBrick
      : bay.zone === 'market'
        ? mats.polygonalLimestone
        : bay.theme === 'milanRestrooms'
          ? mats.milanEmeraldStone
          : pbr.travertine
  const pierW = 0.34
  for (const s of [-1, 1]) {
    b.block(cu + s * (len * 0.5 - pierW * 0.5), 2.06, innerV(0.08), pierW, 4.12, 0.2, 0xffffff, pierMat)
  }
  // Upper travertine / brick soffit cornice above 3.30 m
  b.block(cu, 3.74, innerV(0.1), len, 0.84, 0.22, 0xffffff, pierMat)

  // Inner storefront header fascia band (y = 2.68..3.30) + crisp OscSignAtlas graphic
  const innerW = len - pierW * 2
  const fasciaMat =
    bay.theme === 'saintMarc' || bay.theme === 'orihica' || bay.theme === 'zetteria'
      ? mats.darkBrickTile
      : bay.theme === 'milanRestrooms'
        ? mats.milanEmeraldStone
        : plaster
  const fasciaColor =
    bay.theme === 'saintMarc' || bay.theme === 'orihica' || bay.theme === 'zetteria' || bay.theme === 'milanRestrooms'
      ? 0xffffff
      : Number.parseInt(bay.bg.slice(1), 16)
  b.block(cu, 3.0, innerV(0.14), innerW, 0.64, 0.16, fasciaColor, fasciaMat)
  // Top & bottom brushed-bronze/steel molding lines
  b.block(cu, 3.33, innerV(0.04), innerW + 0.08, 0.05, 0.1, 0xffffff, pbr.brushedBronze)
  b.block(cu, 2.66, innerV(0.06), innerW, 0.045, 0.12, 0xffffff, pbr.darkCharcoalFrame)

  // Main fascia sign panel stamped cleanly 0.03 m proud of innerV(0.06) face
  const signW = Math.min(innerW - 0.18, 8.8)
  const signH = 0.58
  atlas.stamp(`fascia_${bay.id}`, cu, 3.0, innerV(0.03), rotFront, { w: signW, h: signH })

  // Storefront crystal-clear glazing + black/bronze mullions (y = 0.16..2.64)
  b.block(cu, 0.09, innerV(0.1), innerW, 0.18, 0.14, 0xffffff, pbr.darkCharcoalFrame)
  if (bay.theme !== 'orihica') {
    b.block(cu, 1.4, innerV(0.11), innerW - 0.06, 2.48, 0.024, 0xffffff, pbr.clearGlass)
  }
  const mullionCount = Math.max(2, Math.round(innerW / 2.3))
  for (let i = 0; i <= mullionCount; i++) {
    const u = cu - innerW * 0.5 + (innerW * i) / mullionCount
    b.block(u, 1.4, innerV(0.1), 0.06, 2.48, 0.08, 0xffffff, pbr.darkCharcoalFrame)
  }

  // ---- Theme-Specific Bespoke 4K Interior & Facade Vignettes ----
  if (bay.theme === 'saintMarc') {
    // 62 SAINT-MARC CAFÉ +R (1:1 faithful to b1_diamor_east_wing_saintmarc_01.jpg & 02.jpg)
    // Warm honey-oak interior wood ceiling planks
    b.block(cu, 3.78, innerV(d * 0.52), innerW - 0.12, 0.07, d - 0.25, 0xffffff, pbr.warmOak)
    // Left bay: hanging circular glowing blush-pink +R window medallion + oak counter & 6 grey stools
    const leftU = cu - innerW * 0.34
    b.block(leftU, 1.88, innerV(0.24), 0.88, 0.88, 0.06, 0xf0b8a8, glow, 0, halfPi, 0, cylGeo)
    b.block(leftU, 0.88, innerV(0.72), innerW * 0.3, 0.06, 0.52, 0xffffff, pbr.warmOak)
    b.block(leftU, 0.44, innerV(0.92), innerW * 0.28, 0.84, 0.08, 0xffffff, pbr.warmOak)
    for (let k = 0; k < 5; k++) {
      const su = leftU - innerW * 0.11 + k * (innerW * 0.055)
      b.block(su, 0.58, innerV(0.55), 0.28, 0.05, 0.28, 0x9aa0a6, solid, 0, 0, 0, cylGeo)
      b.block(su, 0.29, innerV(0.55), 0.04, 0.56, 0.04, 0x565a5e, steel)
    }
    // Center bay: long oak communal table with frosted ribbed glass divider & 4 charcoal cone pendants
    b.block(cu, 0.76, innerV(1.42), innerW * 0.32, 0.06, 0.92, 0xffffff, pbr.warmOak)
    b.block(cu, 1.04, innerV(1.42), innerW * 0.3, 0.48, 0.04, 0xffffff, pbr.frostedGlass)
    b.block(cu, 1.29, innerV(1.42), innerW * 0.31, 0.035, 0.06, 0xffffff, pbr.darkCharcoalFrame)
    for (let k = 0; k < 4; k++) {
      const pu = cu - innerW * 0.11 + k * (innerW * 0.075)
      b.pipe(pu, 3.74, innerV(1.42), pu, 2.22, innerV(1.42), 0.014, 0x262628, steel)
      b.block(pu, 2.1, innerV(1.42), 0.34, 0.28, 0.34, 0x4b4e54, solid, 0, 0, 0, coneGeo)
      b.block(pu, 1.98, innerV(1.42), 0.22, 0.05, 0.22, 0xfff0cc, glow, 0, 0, 0, cylGeo)
    }
    // Right bay: glowing CHOCO CRO & +R posters + oak bakery pastry counter + yellow & grey café chairs
    const rightU = cu + innerW * 0.32
    atlas.stamp('saintmarc_poster_0', rightU - 0.85, 1.38, innerV(0.18), rotFront, { w: 0.72, h: 1.04 })
    atlas.stamp('saintmarc_poster_1', rightU + 0.05, 1.38, innerV(0.18), rotFront, { w: 0.72, h: 1.04 })
    b.block(rightU, 0.56, innerV(1.85), innerW * 0.28, 1.04, 0.68, 0xffffff, pbr.warmOak)
    b.block(rightU, 1.15, innerV(1.78), innerW * 0.26, 0.26, 0.48, 0xffe4aa, glow)
    // Yellow & slate-grey bistro chairs by front window
    for (const [du, col] of [
      [-0.75, 0xe8b42c],
      [-0.15, 0x8d959e],
      [0.55, 0xe8b42c],
    ] as const) {
      b.block(rightU + du, 0.5, innerV(0.88), 0.38, 0.34, 0.38, col)
      b.block(rightU + du, 0.22, innerV(0.88), 0.06, 0.4, 0.06, 0x6f553c)
    }
  } else if (bay.theme === 'orihica') {
    // 54 ORIHICA flagship (1:1 faithful to b1_diamor_variety_street_01.jpg)
    // Warm-wood illuminated THE SHIRTS SHOP sign on interior pier + stepped dark-walnut shirt display tables
    b.block(cu, 0.56, innerV(1.05), 2.1, 0.62, 1.1, 0xffffff, pbr.walnut)
    b.block(cu, 0.96, innerV(1.05), 1.75, 0.24, 0.86, 0xffffff, pbr.walnut)
    b.block(cu, 1.18, innerV(1.05), 1.35, 0.2, 0.64, 0xffffff, pbr.walnut)
    // Crisp folded white, pale-blue & slate dress-shirt stacks on stepped tiers
    const shirtCols = [0xf6f8fb, 0xd4e2f2, 0xe8eef5, 0xbfc8d4, 0xffffff]
    for (let k = 0; k < 5; k++) {
      b.block(cu - 0.72 + k * 0.36, 0.92, innerV(0.75), 0.28, 0.12, 0.32, shirtCols[k])
      b.block(cu - 0.54 + k * 0.27, 1.13, innerV(1.05), 0.24, 0.12, 0.28, shirtCols[(k + 2) % 5])
    }
    // Central white-shirt + waistcoat mannequin torso & flanking navy suit stands
    b.block(cu, 1.56, innerV(1.05), 0.42, 0.56, 0.22, 0xf7f9fc)
    b.block(cu, 1.54, innerV(0.98), 0.34, 0.46, 0.12, 0x262e3d)
    for (const s of [-1, 1]) {
      const mu = cu + s * (innerW * 0.33)
      b.block(mu, 1.05, innerV(1.15), 0.44, 1.25, 0.26, s < 0 ? 0x1d2636 : 0x3b3530)
      b.block(mu, 1.82, innerV(1.15), 0.18, 0.22, 0.18, 0x2a292b, solid, 0, 0, 0, orbGeo)
      // Suit hanging rack behind
      b.pipe(mu - 0.85, 1.65, innerV(2.05), mu + 0.85, 1.65, innerV(2.05), 0.025, 0xc4c9ce, steel)
      for (let j = 0; j < 6; j++) {
        b.block(mu - 0.72 + j * 0.28, 1.22, innerV(2.05), 0.18, 0.82, 0.38, j % 2 ? 0x202a3c : 0x343840)
      }
    }
    // Warm-wood backlit THE SHIRTS SHOP header inside rear bay
    atlas.stamp('orihica_shirts_sign', cu + 0.9, 2.25, innerV(2.35), rotFront, { w: 1.55, h: 0.34 })
  } else if (bay.theme === 'milanRestrooms') {
    // 2026-11-02 Newly Renovated "Urban Chic at Milan" West Restrooms Portal
    // Triple Milanese brass-trimmed decorative arches framing deep emerald marble + warm recessed vanity vestibule
    const archSpan = innerW / 3
    for (let i = 0; i < 3; i++) {
      const au = cu - innerW * 0.5 + (i + 0.5) * archSpan
      // Fluted travertine arch jambs
      for (const s of [-1, 1]) {
        b.block(au + s * (archSpan * 0.44), 1.35, innerV(0.16), 0.2, 2.55, 0.22, 0xffffff, pbr.travertine)
      }
      // Illuminated golden-brass arch crown curve
      for (let k = 0; k < 6; k++) {
        const a0 = (pi * k) / 6
        const a1 = (pi * (k + 1)) / 6
        const r = archSpan * 0.38
        const u0 = au - Math.cos(a0) * r
        const y0 = 2.02 + Math.sin(a0) * 0.52
        const u1 = au - Math.cos(a1) * r
        const y1 = 2.02 + Math.sin(a1) * 0.52
        b.pipe(u0, y0, innerV(0.12), u1, y1, innerV(0.12), 0.045, 0xd9b672, steel)
        b.pipe(u0, y0 - 0.04, innerV(0.16), u1, y1 - 0.04, innerV(0.16), 0.024, 0xffebc2, glow)
      }
    }
    // Visible warm-lit Milan marble vestibule & glowing backlit brass oval vanity mirrors inside
    b.block(cu, 0.88, innerV(2.15), innerW - 0.8, 0.12, 0.65, 0xffffff, pbr.champagneLimestone)
    for (const s of [-1, 0, 1]) {
      const mu = cu + s * (innerW * 0.27)
      b.block(mu, 1.72, innerV(2.42), 0.72, 1.04, 0.05, 0xd4b274, steel)
      b.block(mu, 1.72, innerV(2.38), 0.64, 0.96, 0.04, 0xfff4dd, glow)
    }
    // Crisp glowing emerald/champagne pictogram plaques on outer piers
    atlas.stamp('milan_wc_icons', cu - innerW * 0.32, 1.65, innerV(0.02), rotFront, { w: 1.05, h: 0.42 })
    atlas.stamp('milan_wc_icons', cu + innerW * 0.32, 1.65, innerV(0.02), rotFront, { w: 1.05, h: 0.42 })
  } else if (bay.theme === 'koban') {
    // ダイヤモンド地下街交番 (Diamond Underground Police Box / KOBAN)
    // Authentic glowing RED POLICE GLOBE LAMP (赤色灯) mounted proud on west pier!
    const lampU = bay.u0 + 0.35
    const lampV = bay.edge + dir * 0.38
    b.pipe(lampU, 2.46, bay.edge + dir * 0.04, lampU, 2.46, lampV, 0.028, 0xc4cad0, steel)
    b.block(lampU, 2.34, lampV, 0.16, 0.08, 0.16, 0x3b4048, steel)
    b.block(lampU, 2.52, lampV, 0.28, 0.32, 0.28, 0xff2c24, mats.kobanRedGlow, 0, 0, 0, orbGeo)
    // Warm illuminated Koban interior reception counter, community map board & desk lamp
    b.block(cu, 0.52, innerV(1.25), innerW * 0.68, 1.0, 0.72, 0xffffff, pbr.warmOak)
    b.block(cu, 1.04, innerV(1.25), innerW * 0.7, 0.06, 0.78, 0xf2f0ea)
    b.block(cu + 1.2, 1.38, innerV(1.25), 0.26, 0.38, 0.22, 0xffe8b0, glow)
    // Community safety notice board on interior rear wall & exterior east pier (matched 1.91:1 aspect)
    atlas.stamp('koban_notice', cu, 1.92, innerV(2.42), rotFront, { w: 2.2, h: 1.15 })
    atlas.stamp('koban_notice', bay.u1 - 0.95, 1.55, innerV(0.02), rotFront, { w: 1.05, h: 0.55 })
  } else if (bay.theme === 'zetteria') {
    // 66 ZETTERIA (ゼッテリア) flagship gourmet burger café
    b.block(cu, 0.55, innerV(1.45), innerW * 0.62, 1.06, 0.78, 0xffffff, pbr.walnut)
    b.block(cu, 1.1, innerV(1.45), innerW * 0.64, 0.06, 0.84, 0xe8d8c0)
    // Glowing golden burger & coffee menu lightboxes above order counter
    atlas.stamp('zetteria_menu', cu, 2.15, innerV(1.95), rotFront, { w: 4.2, h: 0.74 })
    // Warm amber globe pendants & café banquettes along front window
    for (let k = -3; k <= 3; k++) {
      const pu = cu + k * 1.45
      b.pipe(pu, 3.85, innerV(0.95), pu, 2.38, innerV(0.95), 0.015, 0x2b2420, steel)
      b.block(pu, 2.26, innerV(0.95), 0.24, 0.24, 0.24, 0xffd788, glow, 0, 0, 0, orbGeo)
    }
    for (const s of [-1, 1]) {
      b.block(cu + s * (innerW * 0.34), 0.74, innerV(0.75), 1.35, 0.06, 0.72, 0xffffff, pbr.warmOak)
      b.block(cu + s * (innerW * 0.34), 0.44, innerV(1.22), 1.35, 0.52, 0.45, 0x7c3e26)
    }
  } else if (bay.theme === 'sojibou') {
    // 65 そじ坊 (Shinshu Soba) — cedar vertical lattice (格子), noren curtains, shoji lanterns & soba vitrine
    for (let k = 0; k < 14; k++) {
      const lu = cu - innerW * 0.44 + k * ((innerW * 0.88) / 13)
      if (Math.abs(lu - cu) < 1.0) continue // keep central entry open
      b.block(lu, 1.4, innerV(0.22), 0.05, 2.38, 0.08, 0xffffff, pbr.warmOak)
    }
    // Traditional indigo/linen hanging noren curtains across doorway
    for (let k = -1; k <= 1; k++) {
      b.block(cu + k * 0.56, 2.22, innerV(0.26), 0.48, 0.72, 0.03, 0x243448)
    }
    // Illuminated soba & tempura display vitrine on left window
    b.block(cu - innerW * 0.27, 0.92, innerV(0.65), 1.9, 0.9, 0.58, 0xfff0ce, glow)
    b.block(cu - innerW * 0.27, 0.42, innerV(0.65), 1.96, 0.8, 0.64, 0xffffff, pbr.walnut)
    // Warm shoji square lanterns flanking entry
    for (const s of [-1, 1]) {
      b.block(cu + s * 1.15, 2.05, innerV(0.02), 0.26, 0.38, 0.18, 0xffe4aa, glow)
    }
  } else if (bay.theme === 'familyMart') {
    // 64 FamilyMart — bright white stocked aisles & FAMIMA CAFÉ counter
    for (let r = 0; r < 2; r++) {
      const zOff = 0.85 + r * 0.95
      b.block(cu, 0.85, innerV(zOff), innerW * 0.76, 1.62, 0.46, 0xf2f5f7)
      const cols = [0x00a040, 0x008fd5, 0xe85a3c, 0xf2c84b, 0x4ca864]
      for (let k = 0; k < 8; k++) {
        b.block(cu - innerW * 0.32 + k * (innerW * 0.09), 1.05 + (k % 2) * 0.28, innerV(zOff - 0.24), 0.26, 0.22, 0.14, cols[k % 5])
      }
    }
  } else if (bay.theme === 'docomo') {
    // 69 NTT docomo — bright white showroom with glowing crimson accent & smartphone demo tables
    b.block(cu, 1.95, innerV(d - 0.18), innerW * 0.72, 2.2, 0.06, 0xfff8f9, glow)
    for (const s of [-1, 1]) {
      b.block(cu + s * 1.65, 0.88, innerV(1.05), 1.95, 0.08, 0.82, 0xf8f9fb)
      b.block(cu + s * 1.65, 0.44, innerV(1.05), 1.75, 0.84, 0.62, 0xe6e8ec)
      for (let k = -2; k <= 2; k++) {
        b.block(cu + s * 1.65 + k * 0.34, 0.96, innerV(1.05), 0.12, 0.08, 0.18, 0x1c2026)
      }
    }
  } else if (bay.theme === 'marketFlowerFm') {
    // 42/43 Aoyama Flower Market & FamilyMart accent bay
    b.block(cu - 1.4, 0.56, innerV(0.85), 3.6, 0.52, 0.92, 0xffffff, pbr.warmOak)
    b.block(cu - 1.4, 0.94, innerV(1.32), 3.6, 0.52, 0.68, 0xffffff, pbr.warmOak)
    const blooms = [0xe84c6c, 0xf6c942, 0xf9f3ea, 0xd86284, 0xef8c46, 0x9b68c8]
    for (let k = 0; k < 10; k++) {
      const bu = cu - 2.95 + k * 0.34
      b.block(bu, 0.96, innerV(0.85), 0.24, 0.26, 0.24, blooms[k % blooms.length], solid, 0, 0, 0, orbGeo)
      b.block(bu, 1.34, innerV(1.32), 0.26, 0.28, 0.26, blooms[(k + 2) % blooms.length], solid, 0, 0, 0, orbGeo)
    }
    // Right half: FamilyMart blue/green mini fascia accent
    atlas.stamp('mkt_fm_accent', cu + 2.1, 1.85, innerV(0.24), rotFront, { w: 2.3, h: 0.55 })
  } else if (bay.theme === 'market31') {
    // 30 31 ICE CREAM — pink/blue gelato dipping cabinet with colorful ice-cream tubs
    b.block(cu, 0.58, innerV(0.95), innerW * 0.72, 1.06, 0.86, 0xf8e2ee)
    b.block(cu, 1.24, innerV(0.95), innerW * 0.7, 0.42, 0.82, 0xffffff, pbr.clearGlass)
    const scoops = [0xf28cb1, 0x86d6b0, 0xf7e38c, 0x7ab4e8, 0xb68ce0, 0x6e442c]
    for (let k = 0; k < 9; k++) {
      b.block(cu - innerW * 0.28 + k * (innerW * 0.07), 1.14, innerV(0.95), 0.26, 0.14, 0.38, scoops[k % scoops.length])
    }
  } else {
    // Clean refined retail/dining showcase for musi-vege, Watanabe Eye, TO THE HERBS, fini,
    // ACE BAGS / shop in, Histoire, Chance Center, Desigual, East Restroom
    const accentNum = Number.parseInt(bay.accent.slice(1), 16)
    b.block(cu, 0.54, innerV(1.2), innerW * 0.68, 0.98, 0.76, 0xffffff, pbr.warmOak)
    b.block(cu, 1.05, innerV(1.2), innerW * 0.7, 0.05, 0.8, 0xffffff, pbr.champagneLimestone)
    for (let row = 0; row < 3; row++) {
      const sy = 0.85 + row * 0.58
      b.block(cu, sy, innerV(2.25), innerW * 0.74, 0.045, 0.38, 0xffffff, pbr.walnut)
      for (let k = 0; k < 6; k++) {
        b.block(
          cu - innerW * 0.28 + k * (innerW * 0.112),
          sy + 0.16,
          innerV(2.25),
          0.32,
          0.26,
          0.24,
          (row + k) % 2 === 0 ? accentNum : 0xf2eadc,
        )
      }
    }
    if (bay.theme === 'desigual') {
      atlas.stamp('desigual_art', cu, 1.68, innerV(2.38), rotFront, { w: 2.6, h: 1.4 })
    }
  }
}

// ----------------------------------------------------------------------------
// 4. Zone Builders (Market Street, Variety Street, Fashionable Street, East Wing)
// ----------------------------------------------------------------------------

function buildMarketStreetDepth(g: T.Group, atlas: OscSignAtlas) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const mats = diamorDepthMats()

  // 1) Signature East Mouth Arched Portal at u = 144.5 (matching b1_diamor_market_street_01.webp)
  for (const pier of marketEastPortalPiers) {
    b.block(pier.u, pier.height * 0.5, pier.v, pier.width, pier.height, pier.depth, 0xffffff, mats.polygonalLimestone)
    b.block(pier.u, 0.12, pier.v, pier.width + 0.06, 0.24, pier.depth + 0.06, 0xffffff, pbr.brushedBronze)
    b.block(pier.u, 3.26, pier.v, pier.width + 0.08, 0.08, pier.depth + 0.08, 0xffffff, pbr.brushedBronze)
  }
  // Overhead deep dark-brown portal lintel beam (v in [-5.45, +5.45], y = 3.24..4.16)
  b.block(144.5, 3.7, 0, 0.88, 0.92, 10.9, 0x2c221b, pbr.darkCharcoalFrame)
  b.block(144.5, 3.24, 0, 0.94, 0.055, 10.94, 0xffffff, pbr.brushedBronze)
  // Double-sided luminous "ディアモール大阪 / DIAMOR OSAKA" + Italian arch crest
  atlas.stamp('market_east_portal', 144.97, 3.7, 0, halfPi, { w: 7.4, h: 0.78 })
  atlas.stamp('market_east_portal', 144.03, 3.7, 0, -halfPi, { w: 7.4, h: 0.78 })
  // Signature glowing green emergency exit box hanging inside east mouth (b1_diamor_market_street_01.webp)
  b.block(143.65, 3.06, -2.2, 0.14, 0.34, 0.38, 0x16a85a, glow)
  // Recessed warm soffit downlights under the portal beam
  for (const v of [-3.0, -1.0, 1.0, 3.0]) {
    b.dot(144.5, 3.2, v, 0.18, 0.04, 0.18, 0xfff0cc, glow, true)
  }

  // 2) Deep-Green Steel Arch Ribs with Curved White Luminous Strips along u in [29.5, 144.7]
  // Strictly y_local = 3.86..4.12 (y_world = -2.14..-1.88 > -2.2 headroom, < 4.16 diamorAisle vault!)
  const archSpanHalf = 4.62
  const segs = 8
  for (let u = 31.9; u <= 143.0; u += 4.8) {
    // Skip u = 68 hanging sign zone (u in [64, 72])
    if (Math.abs(u - 68) < 3.6) continue
    for (let k = 0; k < segs; k++) {
      const t0 = -1 + (2 * k) / segs
      const t1 = -1 + (2 * (k + 1)) / segs
      const v0 = t0 * archSpanHalf
      const v1 = t1 * archSpanHalf
      const y0 = 4.12 - 0.26 * t0 * t0 // 3.86 at v=±4.62, 4.12 at v=0
      const y1 = 4.12 - 0.26 * t1 * t1
      // Deep forest-green structural steel arch rib
      b.pipe(u, y0, v0, u, y1, v1, 0.11, 0xffffff, mats.marketGreenSteel, true)
      // Continuous curved crisp white luminous LED strip inlaid along underside (y >= 3.82 -> world -2.18!)
      b.pipe(u, y0 - 0.042, v0, u, y1 - 0.042, v1, 0.036, 0xfafcff, glow, true)
    }
    // Springing bracket capitals anchored cleanly into side cornices
    for (const s of [-1, 1]) {
      b.block(u, 3.84, s * 4.82, 0.26, 0.28, 0.44, 0xffffff, mats.marketGreenSteel)
    }
  }

  // 3) Polygonal Italian Limestone Pier Pilasters + Warm Wall Sconces along existing shopfronts
  const { flamedGranite } = jrPbr()
  const northPierUs = [20.2, 33.8, 47.6, 61.4, 75.2, 89.0, 97.0, 117.5, 137.8]
  const southPierUs = [28.2, 44.0, 60.0, 76.0, 86.0, 101.3, 116.6, 131.8]
  for (const u of northPierUs) {
    b.block(u, 1.94, -5.34, 0.54, 3.88, 0.18, 0xffffff, mats.polygonalLimestone)
    b.block(u, 0.12, -5.32, 0.58, 0.22, 0.22, 0x9b8e7d, flamedGranite)
    buildWallSconce(b, u, -5.34, 2.46)
  }
  for (const u of southPierUs) {
    b.block(u, 1.94, 5.34, 0.54, 3.88, 0.18, 0xffffff, mats.polygonalLimestone)
    b.block(u, 0.12, 5.32, 0.58, 0.22, 0.22, 0x9b8e7d, flamedGranite)
    buildWallSconce(b, u, 5.34, 2.46)
  }

  // 4) Warm Cream/Terracotta Mosaic Side Floor Borders (y_local = 0.015, strictly outside diamorAisle v=±3.72..4.08)
  for (const s of [-1, 1]) {
    b.block(86.5, 0.015, s * 4.7, 114.0, 0.014, 0.94, 0xffffff, mats.mosaicStrip)
  }

  // 5) Gap Bays, Rest Benches & Wrought-Iron Hanging Shop Blades
  for (const bay of diamorUnitBays) {
    if (bay.zone === 'market') buildUnitBay(b, atlas, bay)
  }
  for (const bench of diamorBenches) {
    if (bench.zone === 'market') buildBench(b, bench)
  }
  for (const blade of diamorBladeSigns) {
    if (blade.zone === 'market') buildWroughtBlade(b, atlas, blade)
  }

  b.finish(95)
  atlas.flush(g, 95)
}

function buildVarietyStreetDepth(g: T.Group, atlas: OscSignAtlas) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const mats = diamorDepthMats()
  const { mat: floraMat, shrubbery } = greeneryKit(g)
  const rng = random(20261248)

  // 1) Warm Terracotta-Brick Arched Pilaster Bays & High Trailing Greenery Planters
  //    (y_world = -2.75..-2.22 -> y_local = 3.25..3.78, ZERO floor obstruction!)
  const eastPilasters = [17.2, 23.0, 28.8, 34.6, 40.4, 46.2, 52.0, 57.8, 63.6]
  const westPilasters = [12.2, 18.6, 25.0, 31.2, 48.2, 54.4, 60.6, 66.8]

  const buildBrickArcadeRun = (us: readonly number[], sideSign: -1 | 1, skipGap?: [number, number]) => {
    const vPier = sideSign * 5.1
    const vPlanter = sideSign * 4.86
    for (let i = 0; i < us.length; i++) {
      const u = us[i]
      // Terracotta-brick pilaster column flush against storefront edge
      b.block(u, 1.9, vPier, 0.52, 3.8, 0.18, 0xffffff, mats.terracottaBrick)
      b.block(u, 0.12, vPier, 0.56, 0.22, 0.22, 0x8d725e, jrPbr().flamedGranite)
      // Corbelled brick capital at y = 3.28..3.52
      b.block(u, 3.4, vPier - sideSign * 0.06, 0.62, 0.24, 0.28, 0xffffff, mats.terracottaBrick)
      buildWallSconce(b, u, vPier, 2.42)

      // Overhead terracotta-brick arch lintel + high greenery planter trough between consecutive pilasters
      if (i < us.length - 1) {
        const uNext = us[i + 1]
        if (skipGap && u < skipGap[1] && uNext > skipGap[0]) continue
        const span = uNext - u
        const um = (u + uNext) * 0.5
        // Brick header band at y = 3.58..3.88
        b.block(um, 3.73, vPier, span - 0.12, 0.3, 0.22, 0xffffff, mats.terracottaBrick)
        // Elevated bronze planter trough tucked at arch capital level (y = 3.26..3.46, world -2.74..-2.54)
        b.block(um, 3.36, vPlanter, span - 0.64, 0.22, 0.34, 0xffffff, pbr.walnut)
        b.block(um, 3.24, vPlanter, span - 0.72, 0.032, 0.06, 0xffe4b0, glow)
        // Cascading trailing ivy greenery tucked cleanly high above headroom (y = 3.48..3.76)
        const clusters = Math.max(4, Math.floor((span - 0.8) / 0.65))
        for (let k = 0; k < clusters; k++) {
          const fu = u + 0.55 + ((span - 1.1) * (k + 0.5)) / clusters
          const sc = 0.44 + rng() * 0.16
          b.block(
            fu,
            3.56,
            vPlanter - sideSign * 0.04,
            sc * 1.12,
            sc * 0.86,
            sc * 0.9,
            k % 2 ? 0x6f9862 : 0x567f4c,
            floraMat,
            rng() * pi * 2,
            0,
            0,
            shrubbery,
          )
        }
      }
    }
  }

  buildBrickArcadeRun(eastPilasters, -1)
  buildBrickArcadeRun(westPilasters, 1, [31.5, 47.8])

  // 2) Wavy Italian Terrazzo Stone Floor Border Inlays (y_local = 0.015, v = ±2.74)
  //    Strictly clear of diamorAisle runners (v = ±3.72..4.08) and center medallions (v in [-1.7, 1.7])!
  for (const [u0, u1] of [
    [14.5, 32.8],
    [43.2, 66.5],
  ] as const) {
    const midU = (u0 + u1) * 0.5
    const len = u1 - u0
    for (const s of [-1, 1]) {
      b.block(midU, 0.015, s * 2.74, len, 0.014, 1.48, 0xffffff, mats.wavyTerrazzo)
    }
  }

  // 3) Authentic 2026 Flagship Bays (ORIHICA, ACE BAGS/shop in, Histoire, Chance Center) & Blades
  for (const bay of diamorUnitBays) {
    if (bay.zone === 'variety') buildUnitBay(b, atlas, bay)
  }
  for (const blade of diamorBladeSigns) {
    if (blade.zone === 'variety') buildWroughtBlade(b, atlas, blade)
  }

  b.finish(95)
  atlas.flush(g, 95)
}

function buildFashionableAndWestEastWingDepth(g: T.Group, atlas: OscSignAtlas) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const mats = diamorDepthMats()

  // 1) Hanging Milan Galleria DIAMOR OSAKA Overhead Banners inside the Skylight Vault
  //    (v = ±2.85, y_local = 3.65..4.45 -> y_world = -2.35..-1.55; clears tree u=60 & sign u=23!)
  const bannerUs = [32, 46, 74, 88, 114, 128]
  for (let i = 0; i < bannerUs.length; i++) {
    const u = bannerUs[i]
    const panelId = i % 2 === 0 ? 'milan_banner_emerald' : 'milan_banner_burgundy'
    for (const s of [-1, 1]) {
      const bv = s * 2.85
      // Thin suspension rods up to skylight purlin (y = 4.92) + top & bottom brushed-bronze dowels
      b.pipe(u, 4.92, bv - 0.34, u, 4.46, bv - 0.34, 0.014, 0xc8a86b, steel)
      b.pipe(u, 4.92, bv + 0.34, u, 4.46, bv + 0.34, 0.014, 0xc8a86b, steel)
      b.block(u, 4.46, bv, 0.045, 0.045, 0.86, 0xffffff, pbr.brushedBronze)
      b.block(u, 3.64, bv, 0.045, 0.045, 0.86, 0xffffff, pbr.brushedBronze)
      // Thin solid banner core (0.02 m thick) with double-sided FrontSide stamps proud by 0.016 m
      b.block(u, 4.05, bv, 0.02, 0.8, 0.78, i % 2 === 0 ? 0x184235 : 0x7b2232)
      atlas.stamp(panelId, u + 0.018, 4.05, bv, halfPi, { w: 0.76, h: 0.78 })
      atlas.stamp(panelId, u - 0.018, 4.05, bv, -halfPi, { w: 0.76, h: 0.78 })
    }
  }

  // 2) Honed Travertine & Brushed-Brass Pilaster Accents along Fashionable Street (u = 21..76)
  for (const u of [21.2, 32.0, 43.0, 54.0, 65.0, 75.8]) {
    for (const s of [-1, 1]) {
      b.block(u, 1.98, s * 4.9, 0.44, 3.96, 0.14, 0xffffff, pbr.travertine)
      b.block(u, 3.92, s * 4.86, 0.5, 0.1, 0.2, 0xffffff, pbr.brushedBronze)
    }
  }

  // 3) East Wing West-Half (fashionable u = 104..152) Terracotta/White Mosaic Border Strip
  //    Strictly at v = -4.55 (north side, clear of fashionableGallery runners at v = -4.02..-3.66!)
  b.block(128.0, 0.015, -4.56, 46.0, 0.014, 0.84, 0xffffff, mats.mosaicStrip)
  b.block(146.0, 0.015, 4.56, 11.0, 0.014, 0.84, 0xffffff, mats.mosaicStrip)

  // 4) Recessed Bays (Milan West Restrooms, 79 Desigual, 61 musi-vege, 62 Saint-Marc +R,
  //    63 Watanabe Eye, 67 TO THE HERBS), Benches & Blade Signs
  for (const bay of diamorUnitBays) {
    if (bay.zone === 'fashionable') buildUnitBay(b, atlas, bay)
  }
  for (const bench of diamorBenches) {
    if (bench.zone === 'fashionable') buildBench(b, bench)
  }
  for (const blade of diamorBladeSigns) {
    if (blade.zone === 'fashionable') buildWroughtBlade(b, atlas, blade)
  }

  b.finish(105)
  atlas.flush(g, 105)
}

function buildEastWingDepth(g: T.Group, atlas: OscSignAtlas) {
  const b = new Batch(g)
  const pbr = oscRetailPbr()
  const mats = diamorDepthMats()

  // 1) East Wing Dining Arcade Continuous Warm Travertine Ceiling Soffits, Recessed Plaster Coves & Lighting
  //    (u = 2..73, y_local = 3.96..4.22, cleanly breaking around EV-4 lift shaft at u=56.0, v=-5.08!)
  const plaster = archPlasterMat()
  for (const [u0, u1] of [
    [2.0, 53.0],
    [59.0, 74.0],
  ] as const) {
    b.block((u0 + u1) * 0.5, 4.21, 0, u1 - u0, 0.06, 8.6, 0xf3ece0, plaster)
  }
  b.block(56.0, 4.21, 0.85, 6.0, 0.06, 6.9, 0xf3ece0, plaster)
  for (let u = 4; u <= 72; u += 6) {
    // Keep transverse ceiling beam clear of EV-4 shaft (u in [53.2, 58.8])
    if (u >= 53 && u <= 59) continue
    b.block(u, 4.14, 0, 0.36, 0.16, 9.6, 0xffffff, pbr.travertine)
    b.block(u, 4.04, 0, 0.16, 0.04, 8.2, 0xffecc6, glow)
    for (const s of [-1, 1]) {
      b.dot(u + 3, 4.12, s * 3.85, 0.16, 0.045, 0.16, 0xfff0ce, glow, true)
    }
  }
  // Longitudinal warm travertine cornice beams along both arcade edges (north side breaks around EV-4 u=53.0..59.0)
  for (const [u0, u1] of [
    [2.0, 53.0],
    [59.0, 74.0],
  ] as const) {
    const mid = (u0 + u1) * 0.5
    const len = u1 - u0
    b.block(mid, 4.12, -4.58, len, 0.24, 0.84, 0xffffff, pbr.travertine)
    b.block(mid, 3.99, -4.18, len, 0.042, 0.07, 0xffecc6, glow)
  }
  b.block(38.0, 4.12, 4.58, 72.0, 0.24, 0.84, 0xffffff, pbr.travertine)
  b.block(38.0, 3.99, 4.18, 72.0, 0.042, 0.07, 0xffecc6, glow)

  // 2) White/Terracotta Mosaic Floor Border Strips along East Wing Arcade Edges (y_local = 0.015)
  //    Broken cleanly around cross-corridor mouths & EV-4 lift lobby!
  for (const [u0, u1, side] of [
    [10.2, 16.2, -1],
    [25.2, 39.6, -1],
    [6.0, 19.2, 1],
    [39.2, 53.6, 1],
    [63.4, 72.6, 1],
  ] as const) {
    b.block((u0 + u1) * 0.5, 0.015, side * 4.42, u1 - u0, 0.014, 1.04, 0xffffff, mats.mosaicStrip)
  }
  // Subtle bronze center floor trim rails flanking the main promenade (north rail breaks cleanly at EV-4 u=53..59)
  b.block(27.5, 0.016, -3.82, 50.0, 0.014, 0.09, 0xffffff, pbr.brushedBronze)
  b.block(66.5, 0.016, -3.82, 15.0, 0.014, 0.09, 0xffffff, pbr.brushedBronze)
  b.block(38.0, 0.016, 3.82, 71.0, 0.014, 0.09, 0xffffff, pbr.brushedBronze)

  // 3) East Wing Hanging Bilingual Directory Sign
  umedaHangingSign(b, {
    x: 22.0,
    y: 3.16,
    z: 0,
    w: 4.8,
    h: 0.78,
    rot: -halfPi,
    ceilingY: 4.14,
    theme: 'diamor',
    front: { jp: '東翼ダイニング · 御堂筋方面', en: 'DIAMOR East Wing · Midosuji / Koban', arrow: 'up' },
    back: {
      jp: 'ファッショナブルストリート · 円形広場',
      en: 'Fashionable St. / Circular Plaza',
      badges: ['JR'],
      arrow: 'up',
    },
  })

  // 4) All East Wing Recessed Bays (64 FamilyMart, 65 Sojibou, WC, 66 ZETTERIA, 68 fini, 69 docomo,
  //    Diamond Underground Police Box), Benches & Blade Signs
  for (const bay of diamorUnitBays) {
    if (bay.zone === 'eastWing') buildUnitBay(b, atlas, bay)
  }
  for (const bench of diamorBenches) {
    if (bench.zone === 'eastWing') buildBench(b, bench)
  }
  for (const blade of diamorBladeSigns) {
    if (blade.zone === 'eastWing') buildWroughtBlade(b, atlas, blade)
  }

  b.finish(105)
  atlas.flush(g, 105)
}

// ----------------------------------------------------------------------------
// 5. Atlas Registration & Public Entrypoint: diamorDepthArt(scene)
// ----------------------------------------------------------------------------

function populateSignAtlas(atlas: OscSignAtlas, zones: readonly DiamorZoneKey[]) {
  const zoneSet = new Set(zones)

  // Shared special feature panels by zone
  if (zoneSet.has('market')) {
    atlas.addPanel('market_east_portal', 7.4, 0.78, drawMarketPortalSign, {
      texts: ['ディアモール大阪', 'DIAMOR OSAKA'],
    })
    atlas.addPanel(
      'mkt_fm_accent',
      2.3,
      0.55,
      (c, w, h) => drawFamilyMartFascia(c, w, h),
      { texts: ['FamilyMart'] },
    )
  }
  if (zoneSet.has('variety')) {
    atlas.addPanel(
      'orihica_shirts_sign',
      1.55,
      0.34,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'THE SHIRTS SHOP',
          bg: '#8a5832',
          fg: '#fff7e6',
          accent: '#e2c184',
        }),
      { texts: ['THE SHIRTS SHOP'] },
    )
  }
  if (zoneSet.has('fashionable')) {
    atlas.addPanel('milan_banner_emerald', 0.76, 0.78, (c, w, h) => drawMilanGalleriaBanner(c, w, h, true), {
      texts: ['DIAMOR OSAKA', 'MILAN GALLERIA'],
    })
    atlas.addPanel('milan_banner_burgundy', 0.76, 0.78, (c, w, h) => drawMilanGalleriaBanner(c, w, h, false), {
      texts: ['DIAMOR OSAKA', 'Wonder Christmas 2026'],
    })
    atlas.addPanel(
      'milan_wc_icons',
      1.05,
      0.42,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'WC · パウダー',
          sub: 'BARRIER-FREE',
          bg: '#1b3a31',
          fg: '#f5e8cc',
          accent: '#d4b274',
        }),
      { texts: ['WC', 'BARRIER-FREE'] },
    )
    atlas.addPanel('saintmarc_poster_0', 0.72, 1.04, (c, w, h) => drawSaintMarcPoster(c, w, h, 0), {
      texts: ['CHOCO CRO'],
    })
    atlas.addPanel('saintmarc_poster_1', 0.72, 1.04, (c, w, h) => drawSaintMarcPoster(c, w, h, 1), {
      texts: ['サンマルクカフェ'],
    })
    atlas.addPanel(
      'desigual_art',
      2.6,
      1.4,
      (c, w, h) => {
        c.fillStyle = '#201c1f'
        c.fillRect(0, 0, w, h)
        const colors = ['#d94a36', '#e8a832', '#268478', '#c63664', '#f2e8d8']
        for (let i = 0; i < 6; i++) {
          c.fillStyle = colors[i % colors.length]
          c.beginPath()
          c.arc(w * (0.14 + i * 0.14), h * (0.35 + (i % 2) * 0.3), h * 0.24, 0, pi * 2)
          c.fill()
        }
        label(c, 'Desigual.', w * 0.5, h * 0.52, h * 0.28, '#ffffff', 780, 'center', w * 0.85)
      },
      { texts: ['Desigual.'] },
    )
  }
  if (zoneSet.has('eastWing')) {
    atlas.addPanel(
      'zetteria_menu',
      4.2,
      0.74,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ZEPPIN BURGER  ·  FAIR TRADE COFFEE  ·  SHAKES',
          sub: '絶品チーズバーガー · モーニング · カフェラテ',
          bg: '#2c1e16',
          fg: '#ffe6ad',
          subColor: '#f3d4b4',
          accent: '#d67438',
        }),
      { texts: ['ZEPPIN BURGER'] },
    )
    atlas.addPanel(
      'koban_notice',
      2.2,
      1.15,
      (c, w, h) => {
        c.fillStyle = '#f2f0e8'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#1b3556'
        c.fillRect(0, 0, w, h * 0.26)
        label(c, '大阪府警察  安全・安心マップ', w * 0.5, h * 0.14, h * 0.13, '#ffffff', 740, 'center', w * 0.9)
        c.fillStyle = '#d8e3ee'
        c.fillRect(w * 0.08, h * 0.34, w * 0.42, h * 0.56)
        c.fillStyle = '#fbe9d8'
        c.fillRect(w * 0.55, h * 0.34, w * 0.37, h * 0.56)
        label(c, 'UMEDA AREA MAP', w * 0.29, h * 0.62, h * 0.09, '#243c5a', 650, 'center', w * 0.38)
        label(c, '交番ご案内 110番', w * 0.73, h * 0.62, h * 0.095, '#8c2a24', 700, 'center', w * 0.34)
      },
      { texts: ['大阪府警察', 'UMEDA AREA MAP'] },
    )
  }

  // Bay main fascia panels
  for (const bay of diamorUnitBays) {
    if (!zoneSet.has(bay.zone)) continue
    const w = Math.min(bay.u1 - bay.u0 - 0.86, 8.8)
    const h = 0.58
    atlas.addPanel(
      `fascia_${bay.id}`,
      w,
      h,
      (c, pw, ph) => {
        if (bay.theme === 'saintMarc') drawSaintMarcFascia(c, pw, ph)
        else if (bay.theme === 'orihica') drawOrihicaFascia(c, pw, ph)
        else if (bay.theme === 'milanRestrooms') drawMilanRestroomFascia(c, pw, ph)
        else if (bay.theme === 'koban') drawKobanFascia(c, pw, ph)
        else if (bay.theme === 'familyMart') drawFamilyMartFascia(c, pw, ph)
        else
          drawOscFascia(c, pw, ph, {
            title: bay.title,
            sub: bay.sub,
            bg: bay.bg,
            fg: bay.fg,
            accent: bay.accent,
          })
      },
      { texts: [bay.title, bay.jp] },
    )
  }

  // Wrought-iron blade signs
  for (const blade of diamorBladeSigns) {
    if (!zoneSet.has(blade.zone)) continue
    atlas.addPanel(blade.id, 0.62, 0.4, (c, pw, ph) => drawBladeSign(c, pw, ph, blade), {
      texts: blade.sub ? [blade.title, blade.sub] : [blade.title],
    })
  }
}

function makeZoneGroup(scene: T.Scene, name: string, site: Site) {
  const g = new T.Group()
  g.name = name
  g.position.set(site.x, DIAMOR_B1_Y, site.z)
  g.rotation.y = site.yaw
  scene.add(g)
  return g
}

export function diamorDepthArt(scene: T.Scene): (p: Pos) => void {
  // 2 tightly-packed FrontSide signage atlases (Market+Variety & Fashionable+EastWing)
  const northAtlas = new OscSignAtlas({
    name: 'DIAMOR Market & Variety Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 140,
    theme: 'diamor',
  })
  const southAtlas = new OscSignAtlas({
    name: 'DIAMOR Fashionable & East Wing Sign Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 140,
    theme: 'diamor',
  })
  populateSignAtlas(northAtlas, ['market', 'variety'])
  populateSignAtlas(southAtlas, ['fashionable', 'eastWing'])

  const marketGroup = makeZoneGroup(scene, 'DIAMOR Depth — Market Street', market)
  const varietyGroup = makeZoneGroup(scene, 'DIAMOR Depth — Variety Street', variety)
  const fashionableGroup = makeZoneGroup(scene, 'DIAMOR Depth — Fashionable Street', fashionable)
  const eastWingGroup = makeZoneGroup(scene, 'DIAMOR Depth — East Wing Arcade', diamorEastWing)

  buildMarketStreetDepth(marketGroup, northAtlas)
  buildVarietyStreetDepth(varietyGroup, northAtlas)
  buildFashionableAndWestEastWingDepth(fashionableGroup, southAtlas)
  buildEastWingDepth(eastWingGroup, southAtlas)

  onResetArt(() => {
    northAtlas.dispose()
    southAtlas.dispose()
  })

  // Zone centers for clean distance + vertical culling (strictly B1 underground band)
  const [mx, mz] = localPoint(market.x, market.z, market.yaw, 84, 0)
  const [vx, vz] = localPoint(variety.x, variety.z, variety.yaw, 42, 0)
  const [fx, fz] = localPoint(fashionable.x, fashionable.z, fashionable.yaw, 82, 0)
  const [ex, ez] = localPoint(diamorEastWing.x, diamorEastWing.z, diamorEastWing.yaw, 38, 0)

  const inB1 = (p: Pos) => p.y < -0.5 && p.y > -11.5
  const near = (p: Pos, x: number, z: number, r: number) =>
    inB1(p) && (p.x - x) ** 2 + (p.z - z) ** 2 < r * r

  const visMarket = visibleNear(marketGroup, (p) => near(p, mx, mz, 138))
  const visVariety = visibleNear(varietyGroup, (p) => near(p, vx, vz, 118))
  const visFashionable = visibleNear(fashionableGroup, (p) => near(p, fx, fz, 148))
  const visEastWing = visibleNear(eastWingGroup, (p) => near(p, ex, ez, 128))

  return (p: Pos) => {
    visMarket(p)
    visVariety(p)
    visFashionable(p)
    visEastWing(p)
  }
}
