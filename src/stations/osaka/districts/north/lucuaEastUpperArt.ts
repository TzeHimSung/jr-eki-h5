import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { rampPoint, type Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  OSC_PALETTE,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import { LUCUA_EAST_CEIL_Y, subtractRects, type Bounds2D } from './lucuaEastMidLayout.ts'
import {
  LUCUA_EAST_10F_Y,
  LUCUA_EAST_6F_Y,
  LUCUA_EAST_UPPER_ATRIUM_SHAFT,
  LUCUA_EAST_UPPER_CEIL_TOP,
  LUCUA_EAST_UPPER_CEIL_Y,
  LUCUA_EAST_UPPER_ENVELOPES,
  lucuaEastUpperCeilHoles,
  lucuaEastUpperEscalators,
  lucuaEastUpperFixtures,
  lucuaEastUpperRamps,
  lucuaEastUpperShops,
  upperEscalatorWellBox,
  type LucuaEastUpperEscalatorSpec,
  type LucuaEastUpperFixtureSpec,
  type LucuaEastUpperFloorY,
  type LucuaEastUpperShopSpec,
} from './lucuaEastUpperLayout.ts'

// ============================================================================
// Phase 2 — LUCUA East Wing 7F–9F 4K Interiors & Twin Escalator Art (6F->10F)
//
// Performance, VRAM & Contract Guarantees:
//   - Exactly 4 packed OscSignAtlas textures (<= 2048 x 1600, FrontSide only,
//     <= 12% aspect error, 1 draw call per floor via stamp()+flush()):
//       1) 7F Atlas  2) 8F Atlas  3) 9F Atlas  4) 6F/10F Transfer Blades Atlas.
//   - Strict per-floor oscFloorVisibility() culling:
//       6F / 7F / 8F / 10F: dy = 4.8, detailDy = 3.6
//       9F (6.0 m loft!):   dy = 6.8, detailDy = 5.6
//   - Shared oscRetailPbr() + compact cached procedural PBR textures cleanly
//     disposed via onResetArt() + releaseDrawingSurface().
//   - ZERO DoubleSide, ZERO coplanar overlaps, ZERO 2 cm ceiling tile slits,
//     flush ceiling seals above every fascia, EVERY chair/table/prop grounded.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)

const HERO_SKIP_STANDARD = new Set([
  'urbanResearch',
  'wiredCafe',
  'muji2024',
  'donguri',
  'kikiBakery',
  'moomin',
  'threeCoins',
  'francfranc',
  'lucuaHall',
  'baseyard',
  'loft9f',
  'starbucks9f',
  'infoDesk9f',
])

// ----------------------------------------------------------------------------
// 1. Cached Signature 7F–9F Interior Materials (FrontSide, Disposed on resetArt)
// ----------------------------------------------------------------------------

interface LucuaEastUpperMats {
  readonly darkTaupeTile: T.MeshStandardMaterial
  readonly wiredFloorTile: T.MeshStandardMaterial
  readonly wiredWoodWool: T.MeshStandardMaterial
  readonly retroStripeFabric: T.MeshStandardMaterial
  readonly washTransomGrid: T.MeshStandardMaterial
  readonly coolGrayTile: T.MeshStandardMaterial
  readonly mujiFlutedGreige: T.MeshStandardMaterial
  readonly mujiStoneFloor: T.MeshStandardMaterial
  readonly donguriCedarPlank: T.MeshStandardMaterial
  readonly donguriMossCarpet: T.MeshStandardMaterial
  readonly lushFoliage: T.MeshStandardMaterial
  readonly moominSageWall: T.MeshStandardMaterial
  readonly creamIvoryTile9f: T.MeshStandardMaterial
  readonly hallWhiteGallery: T.MeshStandardMaterial
  readonly hallTeakWood: T.MeshStandardMaterial
  readonly baseyardConcrete: T.MeshStandardMaterial
  readonly baseyardDrywall: T.MeshStandardMaterial
  readonly safetyOrangeCrate: T.MeshStandardMaterial
  readonly loftYellow: T.MeshStandardMaterial
  readonly starbucksGreen: T.MeshStandardMaterial
  readonly infoCrimson: T.MeshStandardMaterial
}

let cachedUpperMats: LucuaEastUpperMats | null = null

function makeTileTex(
  seed: number,
  r0: number,
  g0: number,
  b0: number,
  groutRgba: string,
  variance: number,
  repX: number,
  repY: number,
) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = `rgb(${r0},${g0},${b0})`
    c.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const d = Math.round((rng() - 0.5) * variance)
        c.fillStyle = `rgb(${r0 + d},${g0 + d},${b0 + d})`
        c.fillRect(col * 128 + 2, row * 128 + 2, 124, 124)
        for (let i = 0; i < 65; i++) {
          const s = Math.round((rng() - 0.5) * 10)
          c.fillStyle = `rgba(${r0 + s},${g0 + s},${b0 + s},0.28)`
          c.fillRect(col * 128 + 3 + rng() * 118, row * 128 + 3 + rng() * 118, 4 + rng() * 10, 3 + rng() * 8)
        }
      }
    }
    c.fillStyle = groutRgba
    c.fillRect(0, 0, 256, 2)
    c.fillRect(0, 127, 256, 2)
    c.fillRect(0, 0, 2, 256)
    c.fillRect(127, 0, 2, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeWoodWoolTex() {
  const rng = random(7011)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#c8b388'
    c.fillRect(0, 0, 256, 256)
    const strokes = ['#b49d72', '#d7c59c', '#9e885e', '#e2d3ae']
    for (let i = 0; i < 1400; i++) {
      c.strokeStyle = strokes[Math.floor(rng() * strokes.length)]
      c.lineWidth = 1.2 + rng() * 1.4
      const x = rng() * 256
      const y = rng() * 256
      const ang = rng() * pi * 2
      const len = 6 + rng() * 14
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
      c.stroke()
    }
    c.fillStyle = 'rgba(110, 92, 66, 0.3)'
    c.fillRect(0, 127, 256, 2)
    c.fillRect(127, 0, 2, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 5)
  return tex
}

function makeRetroStripeTex() {
  const tex = canvas(128, 128, (c) => {
    const bands = ['#d8a434', '#4d3528', '#c66432', '#e8d8b4', '#8e7834', '#382a24', '#d9982c', '#dfd2b8']
    for (let i = 0; i < bands.length; i++) {
      c.fillStyle = bands[i]
      c.fillRect(i * 16, 0, 16, 128)
    }
    c.fillStyle = 'rgba(255,255,255,0.08)'
    for (let y = 0; y < 128; y += 4) c.fillRect(0, y, 128, 1)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 1)
  return tex
}

function makeWashTransomTex() {
  const tex = canvas(256, 128, (c) => {
    c.fillStyle = '#5a5f64'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#e8e5dc'
    for (let x = 0; x < 256; x += 16) c.fillRect(x, 0, 2, 128)
    for (let y = 0; y < 128; y += 16) c.fillRect(0, y, 256, 2)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

function makeFlutedGreigeTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#d3cbc0'
    c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 8) {
      c.fillStyle = '#e4ddd3'
      c.fillRect(x, 0, 4, 256)
      c.fillStyle = '#b9afa2'
      c.fillRect(x + 4, 0, 2, 256)
      c.fillStyle = '#c8bfb2'
      c.fillRect(x + 6, 0, 2, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(10, 2)
  return tex
}

function makeCedarPlankTex() {
  const rng = random(8022)
  const tex = canvas(256, 256, (c) => {
    const tones = ['#7d4b26', '#8d5730', '#6d3f1e', '#986036', '#764522', '#87512b']
    for (let i = 0; i < 8; i++) {
      c.fillStyle = tones[i % tones.length]
      c.fillRect(i * 32, 0, 31, 256)
      for (let g = 0; g < 14; g++) {
        c.fillStyle = 'rgba(46, 24, 10, 0.22)'
        c.fillRect(i * 32 + 2 + rng() * 26, 0, 1 + rng() * 1.5, 256)
      }
      c.fillStyle = '#482812'
      c.fillRect(i * 32 + 31, 0, 1, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 1)
  return tex
}

function makeMossCarpetTex() {
  const rng = random(8033)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#6f8e36'
    c.fillRect(0, 0, 256, 256)
    const greens = ['#7d9e3e', '#5e7c2b', '#86a846', '#658330', '#547024']
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = greens[Math.floor(rng() * greens.length)]
      c.fillRect(rng() * 256, rng() * 256, 2 + rng() * 5, 2 + rng() * 5)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 3)
  return tex
}

function makeLushFoliageTex() {
  const rng = random(8044)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#1e3a18'
    c.fillRect(0, 0, 256, 256)
    const greens = ['#2f5a22', '#3d722a', '#4f8c34', '#26481c', '#63a03d', '#376524']
    for (let i = 0; i < 760; i++) {
      c.save()
      c.translate(rng() * 256, rng() * 256)
      c.rotate((rng() - 0.5) * pi)
      c.fillStyle = greens[Math.floor(rng() * greens.length)]
      c.beginPath()
      c.ellipse(0, 0, 5 + rng() * 9, 3 + rng() * 5, 0, 0, pi * 2)
      c.fill()
      c.restore()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

function makeMoominSageTex() {
  const rng = random(8055)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#4b5d4e'
    c.fillRect(0, 0, 256, 256)
    // Subtle white Tove Jansson botanical leaf line-art frieze near top edge
    c.strokeStyle = 'rgba(244, 242, 234, 0.55)'
    c.lineWidth = 2
    for (let i = 0; i < 18; i++) {
      const bx = i * 16 + rng() * 8
      const by = 14 + rng() * 34
      c.beginPath()
      c.ellipse(bx, by, 10, 4, (rng() - 0.5) * 1.4, 0, pi * 2)
      c.stroke()
    }
    c.fillStyle = 'rgba(255,255,255,0.04)'
    for (let i = 0; i < 400; i++) c.fillRect(rng() * 256, rng() * 256, 3, 3)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 1)
  return tex
}

function makeTeakWoodTex() {
  const rng = random(9011)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#8a3b1e'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 140; i++) {
      const y = (i / 140) * 256
      c.strokeStyle = i % 3 === 0 ? 'rgba(176, 86, 46, 0.24)' : 'rgba(72, 26, 10, 0.28)'
      c.lineWidth = 1 + rng() * 2
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(85, y + (rng() - 0.5) * 5, 170, y - (rng() - 0.5) * 5, 256, y)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeConcreteMortarTex() {
  const rng = random(9022)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#5a5c5b'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2200; i++) {
      const v = 74 + Math.floor(rng() * 38)
      c.fillStyle = `rgba(${v},${v + 1},${v},0.38)`
      c.fillRect(rng() * 256, rng() * 256, 3 + rng() * 9, 2 + rng() * 6)
    }
    for (let i = 0; i < 120; i++) {
      c.fillStyle = 'rgba(42, 44, 43, 0.22)'
      c.fillRect(rng() * 256, rng() * 256, 14 + rng() * 24, 2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeOrangeCrateTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#e86a17'
    c.fillRect(0, 0, 256, 256)
    // 3 stacked horizontal plastic milk crates with dark ventilation slots
    for (let row = 0; row < 3; row++) {
      const y0 = Math.round((row * 256) / 3)
      const ch = Math.round(256 / 3)
      c.fillStyle = '#c4520c'
      c.fillRect(0, y0, 256, 5)
      c.fillRect(0, y0 + ch - 4, 256, 4)
      c.fillStyle = '#f5842e'
      c.fillRect(0, y0 + 5, 256, 4)
      // Label strip in upper center
      c.fillStyle = '#f8f0e4'
      c.fillRect(96, y0 + 14, 64, 12)
      // Vertical ventilation slots along lower half of each crate
      c.fillStyle = '#7c3208'
      for (let sx = 12; sx < 244; sx += 16) {
        c.fillRect(sx, y0 + 34, 8, ch - 44)
      }
      // Side rib dividers
      c.fillStyle = '#d45a0e'
      c.fillRect(0, y0, 8, ch)
      c.fillRect(124, y0, 8, ch)
      c.fillRect(248, y0, 8, ch)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 1)
  return tex
}

function getUpperEastMats(): LucuaEastUpperMats {
  if (cachedUpperMats) return cachedUpperMats

  cachedUpperMats = {
    darkTaupeTile: new T.MeshStandardMaterial({
      name: 'LUCUA East 7F Dark Taupe Tile',
      map: makeTileTex(7001, 78, 70, 63, 'rgba(34, 30, 26, 0.45)', 10, 16, 16),
      roughness: 0.46,
      metalness: 0.05,
      emissive: 0x1c1814,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    wiredFloorTile: new T.MeshStandardMaterial({
      name: 'LUCUA East 7F WIRED CAFE Terracotta Rose Tile',
      map: makeTileTex(7002, 194, 158, 152, 'rgba(128, 96, 90, 0.35)', 8, 6, 5),
      roughness: 0.5,
      metalness: 0.03,
      emissive: 0x382826,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    wiredWoodWool: new T.MeshStandardMaterial({
      name: 'LUCUA East 7F WIRED CAFE Wood-Wool Ceiling',
      map: makeWoodWoolTex(),
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x3c3424,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    retroStripeFabric: new T.MeshStandardMaterial({
      name: 'LUCUA East 7F WIRED CAFE Retro Stripe Fabric',
      map: makeRetroStripeTex(),
      roughness: 0.86,
      metalness: 0.02,
      emissive: 0x261c12,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    washTransomGrid: new T.MeshStandardMaterial({
      name: 'LUCUA East 7F WASH Grid Transom',
      map: makeWashTransomTex(),
      roughness: 0.48,
      metalness: 0.14,
      emissive: 0x26282a,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    coolGrayTile: new T.MeshStandardMaterial({
      name: 'LUCUA East 8F Cool Pale-Gray Tile',
      map: makeTileTex(8001, 220, 220, 216, 'rgba(155, 156, 152, 0.36)', 6, 16, 16),
      roughness: 0.36,
      metalness: 0.04,
      emissive: 0x424240,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    mujiFlutedGreige: new T.MeshStandardMaterial({
      name: 'LUCUA East 8F MUJI 2024 Fluted Stone-Greige',
      map: makeFlutedGreigeTex(),
      roughness: 0.72,
      metalness: 0.03,
      emissive: 0x38342e,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    mujiStoneFloor: new T.MeshStandardMaterial({
      name: 'LUCUA East 8F MUJI 2024 Warm Ivory Floor',
      map: makeTileTex(8002, 236, 232, 224, 'rgba(182, 175, 165, 0.22)', 5, 10, 4),
      roughness: 0.42,
      metalness: 0.03,
      emissive: 0x45423c,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    donguriCedarPlank: new T.MeshStandardMaterial({
      name: 'LUCUA East 8F Donguri Rustic Cedar Plank',
      map: makeCedarPlankTex(),
      roughness: 0.78,
      metalness: 0.03,
      emissive: 0x2a180c,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    donguriMossCarpet: new T.MeshStandardMaterial({
      name: 'LUCUA East 8F Donguri Moss Carpet',
      map: makeMossCarpetTex(),
      roughness: 0.92,
      metalness: 0.01,
      emissive: 0x1e2c10,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    lushFoliage: new T.MeshStandardMaterial({
      name: 'LUCUA East Lush Foliage Canopy',
      map: makeLushFoliageTex(),
      roughness: 0.86,
      metalness: 0.02,
      emissive: 0x142812,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    moominSageWall: new T.MeshStandardMaterial({
      name: 'LUCUA East 8F MOOMIN Sage Green Wall',
      map: makeMoominSageTex(),
      roughness: 0.74,
      metalness: 0.03,
      emissive: 0x1a221b,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    creamIvoryTile9f: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F Cream Ivory Tile',
      map: makeTileTex(9001, 227, 223, 214, 'rgba(162, 155, 144, 0.3)', 6, 16, 16),
      roughness: 0.38,
      metalness: 0.04,
      emissive: 0x423e38,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    hallWhiteGallery: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F LUCUA HALL White Gallery Floor',
      map: makeTileTex(9002, 242, 244, 247, 'rgba(205, 210, 216, 0.28)', 3, 6, 6),
      roughness: 0.24,
      metalness: 0.06,
      emissive: 0x4c4e52,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    hallTeakWood: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F LUCUA HALL Reddish Teak',
      map: makeTeakWoodTex(),
      roughness: 0.44,
      metalness: 0.06,
      emissive: 0x2e1208,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    baseyardConcrete: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F baseyard Dark Concrete Mortar',
      map: makeConcreteMortarTex(),
      roughness: 0.88,
      metalness: 0.04,
      emissive: 0x1e201f,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    baseyardDrywall: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F baseyard Exposed Gray Drywall',
      color: 0xc8cacc,
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x36383a,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    safetyOrangeCrate: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F baseyard Safety-Orange Milk Crates',
      map: makeOrangeCrateTex(),
      roughness: 0.44,
      metalness: 0.04,
      emissive: 0x421a04,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    loftYellow: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F LOFT Signature Yellow',
      color: 0xffd400,
      roughness: 0.34,
      metalness: 0.04,
      emissive: 0x443600,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    starbucksGreen: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F Starbucks Forest Green',
      color: 0x1e4d3b,
      roughness: 0.54,
      metalness: 0.06,
      emissive: 0x0c2018,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    infoCrimson: new T.MeshStandardMaterial({
      name: 'LUCUA East 9F LUCUA Information Crimson',
      color: 0xc81e4b,
      roughness: 0.36,
      metalness: 0.08,
      emissive: 0x3a0816,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
  }

  return cachedUpperMats
}

onResetArt(() => {
  if (!cachedUpperMats) return
  for (const mat of Object.values(cachedUpperMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      mat.map.dispose()
      releaseDrawingSurface(mat.map.image)
    }
    mat.dispose()
  }
  cachedUpperMats = null
})

// ----------------------------------------------------------------------------
// 2. Reusable Signage Painters (ZERO duplicated English on JP line!)
// ----------------------------------------------------------------------------

function drawUpperEscalatorBlade(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jp: string,
  en: string,
  dir: 'up' | 'down',
) {
  c.fillStyle = '#22201e'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c8346a'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.07)))
  const badgeW = Math.round(h * 0.96)
  c.fillStyle = '#b4255c'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.14), badgeW, Math.round(h * 0.72))
  label(c, floorCode, h * 0.1 + badgeW / 2, h * 0.52, h * 0.4, '#ffffff', 800, 'center', badgeW * 0.86)
  const tx = h * 0.2 + badgeW
  const textMaxW = w - tx - h * 0.95
  label(c, jp, tx, h * 0.38, h * 0.27, '#fffaf2', 700, 'left', textMaxW)
  label(c, en, tx, h * 0.74, h * 0.18, '#e3d7c8', 540, 'left', textMaxW)
  drawArrow(c, w - h * 0.48, h * 0.52, h * 0.48, dir === 'up' ? 'upRight' : 'downRight', '#ffe7a6')
}

function drawUpperFloorGuide(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  headline: string,
  highlights: readonly string[],
) {
  c.fillStyle = '#f6f3ec'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#242225'
  c.fillRect(0, 0, w, h * 0.22)
  c.fillStyle = '#c8346a'
  c.fillRect(0, h * 0.22, w, Math.max(4, Math.round(h * 0.025)))
  label(c, 'LUCUA', w * 0.16, h * 0.115, h * 0.12, '#ff8eb6', 760, 'center', w * 0.28)
  label(c, floorCode, w * 0.4, h * 0.115, h * 0.14, '#ffffff', 800, 'center', w * 0.16)
  label(c, 'FLOOR GUIDE', w * 0.73, h * 0.115, h * 0.085, '#e8dfd2', 620, 'center', w * 0.44)
  label(c, headline, w * 0.5, h * 0.34, h * 0.082, '#2b2623', 720, 'center', w * 0.9)
  const cols = 2
  const rows = Math.ceil(highlights.length / cols)
  const startY = h * 0.44
  const rowStep = (h * 0.5) / Math.max(1, rows)
  for (let i = 0; i < highlights.length; i++) {
    const col = i % cols
    const row = Math.floor(i / cols)
    const rx = col === 0 ? w * 0.05 : w * 0.52
    const ry = startY + row * rowStep
    c.fillStyle = '#e7dfd1'
    c.fillRect(rx, ry, w * 0.43, rowStep * 0.76)
    label(c, highlights[i], rx + w * 0.215, ry + rowStep * 0.39, rowStep * 0.4, '#242120', 650, 'center', w * 0.39)
  }
}

function drawBridgePortalBanner(c: Ink, w: number, h: number) {
  c.fillStyle = '#1f2126'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c8346a'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  const bw = Math.round(h * 1.05)
  c.fillStyle = '#c8346a'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.16), bw, Math.round(h * 0.68))
  label(c, '7F', h * 0.1 + bw / 2, h * 0.52, h * 0.38, '#ffffff', 800, 'center', bw * 0.88)
  const tx = h * 0.22 + bw
  const maxW = w - tx - h * 0.24
  label(c, 'アトリウム連絡通路・中央エレベーター', tx, h * 0.4, h * 0.28, '#fffbf4', 720, 'left', maxW)
  label(c, '7F Atrium Bridge · LUCUA 1100 · Atrium Lift', tx, h * 0.76, h * 0.18, '#d9d4c9', 540, 'left', maxW)
}

// ----------------------------------------------------------------------------
// 3. Escalator Well Architecture (Aprons, Balustrades, Blades & Safety Strips)
// ----------------------------------------------------------------------------

function buildUpperEscalatorWell(
  lowerBatch: Batch,
  upperBatch: Batch,
  e: LucuaEastUpperEscalatorSpec,
  lowerCeilY: number,
  upperFloorY: number,
  upperCeilY: number,
  atlasLower: OscSignAtlas,
  atlasUpper: OscSignAtlas,
  lowUpPanel: string,
  lowBackPanel: string,
  upDownPanel: string,
  upBackPanel: string,
) {
  const pbr = oscRetailPbr()
  const ramp = lucuaEastUpperRamps.find(
    (r) =>
      r.from.y === e.fromY &&
      Math.abs(r.from.x - e.from[0]) < 0.05 &&
      Math.abs(r.to.x - e.to[0]) < 0.05,
  )
  if (!ramp) return

  const angle = Math.atan2(ramp.dx, ramp.dz)
  const t = 0.12
  const yLo = lowerCeilY - 0.02
  const yHi = upperFloorY - 0.02
  const apronH = Math.max(0.18, yHi - yLo)
  const yMid = (yLo + yHi) / 2
  const spanU = ramp.length + t * 2
  const spanV = ramp.w * 2 + t * 2

  const place = (
    target: Batch,
    u: number,
    y: number,
    v: number,
    wV: number,
    hY: number,
    dU: number,
    col: number,
    mat: T.Material,
  ) => {
    const p = rampPoint(ramp, u, v)
    target.block(p.x, y, p.z, wV, hY, dU, col, mat, angle)
  }

  // Opaque champagne-limestone well collar sealing plenum cleanly between lower ceiling & upper slab
  for (const s of [-1, 1]) {
    place(lowerBatch, ramp.length / 2, yMid, s * (ramp.w + t / 2), t, apronH, spanU, 0xf2ece1, pbr.champagneLimestone)
    place(lowerBatch, ramp.length / 2, yLo + 0.025, s * (ramp.w + t + 0.07), 0.16, 0.05, spanU + 0.24, 0xffffff, pbr.brushedBronze)
    place(lowerBatch, ramp.length / 2, yLo + 0.09, s * (ramp.w - 0.01), 0.025, 0.035, ramp.length - 0.3, warm, glow)
  }
  for (const u of [-t / 2, ramp.length + t / 2]) {
    place(lowerBatch, u, yMid, 0, spanV, apronH, t, 0xf2ece1, pbr.champagneLimestone)
  }

  // Upper floor sleek glass balustrade guard (sides ±(w+0.06) and back end u=-0.06; top exit u=len open!)
  const guardH = 1.04
  for (const s of [-1, 1]) {
    const v = s * (ramp.w + 0.06)
    place(upperBatch, ramp.length / 2, upperFloorY + 0.1, v, 0.11, 0.16, ramp.length + 0.14, 0xffffff, pbr.brushedAluminum)
    place(upperBatch, ramp.length / 2, upperFloorY + 0.58, v, 0.036, 0.78, ramp.length - 0.08, 0xb8d6e0, pbr.clearGlass)
    place(upperBatch, ramp.length / 2, upperFloorY + guardH, v, 0.082, 0.055, ramp.length + 0.16, 0xffffff, pbr.brushedBronze)
    const posts = Math.max(4, Math.round(ramp.length / 1.8))
    for (let i = 0; i <= posts; i++) {
      place(upperBatch, (ramp.length * i) / posts, upperFloorY + 0.58, v, 0.048, 0.78, 0.048, 0xffffff, pbr.brushedAluminum)
    }
  }
  place(upperBatch, -0.06, upperFloorY + 0.1, 0, ramp.w * 2 + 0.24, 0.16, 0.11, 0xffffff, pbr.brushedAluminum)
  place(upperBatch, -0.06, upperFloorY + 0.58, 0, ramp.w * 2 + 0.1, 0.78, 0.036, 0xb8d6e0, pbr.clearGlass)
  place(upperBatch, -0.06, upperFloorY + guardH, 0, ramp.w * 2 + 0.26, 0.055, 0.082, 0xffffff, pbr.brushedBronze)

  // High-visibility yellow safety comb approach strips (strictly proud of y + 0.013 floor inlay!)
  place(lowerBatch, -0.92, e.fromY + 0.02, 0, ramp.w * 1.9, 0.008, 0.26, 0xe8b92e, steel)
  place(upperBatch, ramp.length + 0.92, upperFloorY + 0.02, 0, ramp.w * 1.9, 0.008, 0.26, 0xe8b92e, steel)

  // Suspended directional blades strictly >= 2.45 m above floor (passes upper-art.test.mjs 1.97 m ray!)
  const bladeW = 2.4
  const bladeH = 0.44
  const lowSignY =
    e.fromY === 22
      ? 24.76
      : e.fromY === 26
        ? 28.7
        : e.fromY === 29.5
          ? 32.2
          : 36.25 // 9F 6.0 m loft
  const upSignY =
    upperFloorY === 26
      ? 28.7
      : upperFloorY === 29.5
        ? 32.2
        : upperFloorY === 33
          ? 36.25
          : 42.3 // 10F below 43.236 ceiling

  const lowP = rampPoint(ramp, -1.25, 0)
  const upP = rampPoint(ramp, ramp.length + 1.25, 0)

  // Lower landing housing & hanger rods
  lowerBatch.block(lowP.x, lowSignY, lowP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const lowRodH = Math.max(0.12, lowerCeilY - 0.004 - (lowSignY + bladeH / 2 + 0.032))
  for (const s of [-0.85, 0.85]) {
    const rp = rampPoint(ramp, -1.25, s)
    lowerBatch.block(rp.x, lowSignY + bladeH / 2 + 0.032 + lowRodH / 2, rp.z, 0.032, lowRodH, 0.032, 0xffffff, pbr.brushedAluminum)
  }
  const lowFrontP = rampPoint(ramp, -1.25 - 0.064, 0)
  const lowBackP = rampPoint(ramp, -1.25 + 0.064, 0)
  atlasLower.stamp(lowUpPanel, lowFrontP.x, lowSignY, lowFrontP.z, angle + pi)
  atlasLower.stamp(lowBackPanel, lowBackP.x, lowSignY, lowBackP.z, angle)

  // Upper landing housing & hanger rods
  upperBatch.block(upP.x, upSignY, upP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const upRodH = Math.max(0.12, upperCeilY - 0.004 - (upSignY + bladeH / 2 + 0.032))
  for (const s of [-0.85, 0.85]) {
    const rp = rampPoint(ramp, ramp.length + 1.25, s)
    upperBatch.block(rp.x, upSignY + bladeH / 2 + 0.032 + upRodH / 2, rp.z, 0.032, upRodH, 0.032, 0xffffff, pbr.brushedAluminum)
  }
  const upFrontP = rampPoint(ramp, ramp.length + 1.25 + 0.064, 0)
  const upBackP = rampPoint(ramp, ramp.length + 1.25 - 0.064, 0)
  atlasUpper.stamp(upDownPanel, upFrontP.x, upSignY, upFrontP.z, angle)
  atlasUpper.stamp(upBackPanel, upBackP.x, upSignY, upBackP.z, angle + pi)
}

// ----------------------------------------------------------------------------
// 4. Shared Standard Storefront Builder (Strictly Disjoint Y Tiers -> 0 Coplanar!)
// ----------------------------------------------------------------------------

function shopFaceRot(dir: LucuaEastUpperShopSpec['front']): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function registerStandardShopPanels(atlas: OscSignAtlas, shops: readonly LucuaEastUpperShopSpec[]) {
  for (const s of shops) {
    if (HERO_SKIP_STANDARD.has(s.theme)) continue
    const wX = s.x1 - s.x0
    const wZ = s.z1 - s.z0
    const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
    for (const face of faces) {
      const span = face === 'north' || face === 'south' ? wX : wZ
      const signW = Math.max(1.8, Math.min(s.island ? span - 0.28 : 5.0, span - 0.4))
      const signH = s.y === 33 ? 0.66 : 0.5
      // Reuse single panel ID across north/south faces of island shops
      const panelId = s.island ? `shop-${s.id}` : `shop-${s.id}-${face}`
      if (atlas.hasPanel(panelId)) continue
      atlas.addPanel(
        panelId,
        signW,
        signH,
        (c, cw, ch) => {
          if (s.theme === 'wash') {
            // Iconic deep navy glowing WASH signboard (7f_lucua_east_wash_corridor.jpg)
            c.fillStyle = '#1b2640'
            c.fillRect(0, 0, cw, ch)
            c.shadowColor = 'rgba(180, 215, 255, 0.92)'
            c.shadowBlur = Math.max(8, Math.round(ch * 0.16))
            label(c, 'W  A  S  H', cw * 0.5, ch * 0.53, ch * 0.56, '#ffffff', 800, 'center', cw * 0.82)
            c.shadowBlur = 0
          } else if (s.theme === 'babyRoom') {
            c.fillStyle = '#f5f0e8'
            c.fillRect(0, 0, cw, ch)
            c.fillStyle = '#e2889c'
            c.fillRect(0, 0, cw, Math.max(4, Math.round(ch * 0.08)))
            label(c, 'ベビー休憩室 · 8F Baby Room', cw * 0.5, ch * 0.42, ch * 0.36, '#364454', 760, 'center', cw * 0.9)
            label(c, 'NURSING ROOM · DIAPER CHANGING · FAMILY REST', cw * 0.5, ch * 0.78, ch * 0.18, '#746c64', 560, 'center', cw * 0.9)
          } else {
            drawOscFascia(c, cw, ch, {
              title: s.name,
              sub: s.island ? undefined : s.sub,
              bg: s.fasciaBg,
              fg: s.fasciaFg,
              subColor: s.fasciaSub,
              accent: s.accent,
            })
          }
        },
        { texts: [s.name, s.jp] },
      )
    }
  }
}

function buildUpperStandardShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  s: LucuaEastUpperShopSpec,
) {
  const pbr = oscRetailPbr()
  const mats = getUpperEastMats()
  const ceilY = LUCUA_EAST_UPPER_CEIL_Y[s.y]
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0

  // Flush ceiling seal for non-island bays: top sits 0.004 m under ceilY (zero slits, zero coplanar!)
  const topY = s.island ? s.y + s.height : ceilY - 0.004
  const baseY = s.y + 0.016
  const totalH = topY - baseY
  const isLoft = s.y === 33
  const fasciaH = isLoft ? 0.66 : 0.5
  const headerH = isLoft ? 1.56 : 0.7
  const headerBottom = topY - headerH
  const kickH = 0.14
  const kickTop = baseY + kickH
  const showBottom = kickTop + 0.004
  const showTop = headerBottom - 0.004
  const showH = Math.max(1.2, showTop - showBottom)
  const showMidY = (showBottom + showTop) / 2
  const signY = headerBottom + headerH * (isLoft ? 0.42 : 0.5)

  const bodyMat =
    s.theme === 'boutiqueDark' || s.theme === 'boutiqueSport'
      ? pbr.walnut
      : s.theme === 'boutiqueWarm'
        ? pbr.warmOak
        : s.theme === 'boutiqueStreet'
          ? pbr.darkCharcoalFrame
          : pbr.champagneLimestone
  const bodyTint =
    s.theme === 'boutiquePastel'
      ? 0xf7eef1
      : s.theme === 'boutiqueClinical'
        ? 0xf2f6fa
        : s.theme === 'boutiqueIvory' || s.theme === 'wash'
          ? 0xf5f1e9
          : 0xffffff

  // Core interior mass inset by 0.08 m from footprint so front fascia/pilasters stay strictly disjoint
  main.block(
    cx,
    baseY + totalH / 2,
    cz,
    Math.max(0.2, w - 0.16),
    totalH,
    Math.max(0.2, d - 0.16),
    bodyTint,
    bodyMat,
  )

  const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
  for (const face of faces) {
    const rotY = shopFaceRot(face)
    const isZ = face === 'north' || face === 'south'
    const span = isZ ? w : d
    const outX = face === 'east' ? s.x1 : face === 'west' ? s.x0 : cx
    const outZ = face === 'south' ? s.z1 : face === 'north' ? s.z0 : cz
    const nx = face === 'east' ? 1 : face === 'west' ? -1 : 0
    const nz = face === 'south' ? 1 : face === 'north' ? -1 : 0

    const frameCol =
      s.theme === 'boutiqueDark' || s.theme === 'boutiqueStreet' || s.theme === 'boutiqueSport'
        ? OSC_PALETTE.darkCharcoal
        : s.theme === 'boutiqueClinical'
          ? 0xe8eff5
          : 0xffffff
    const frameMat =
      s.theme === 'wash'
        ? mats.washTransomGrid
        : s.theme === 'boutiqueDark' || s.theme === 'boutiqueStreet' || s.theme === 'boutiqueSport'
          ? pbr.darkCharcoalFrame
          : s.theme === 'boutiqueClinical'
            ? pbr.matteWhiteCeiling
            : pbr.champagneLimestone

    // 1. Flush upper header bulkhead sealing tightly up to topY (ceilY - 0.004)
    main.block(
      outX - nx * 0.04,
      headerBottom + headerH / 2,
      outZ - nz * 0.04,
      isZ ? span - 0.02 : 0.076,
      headerH,
      isZ ? 0.076 : span - 0.02,
      frameCol,
      frameMat,
    )
    // Cove light strip strictly proud & disjoint beneath header
    main.block(
      outX + nx * 0.005,
      headerBottom - 0.018,
      outZ + nz * 0.005,
      isZ ? span - 0.3 : 0.03,
      0.026,
      isZ ? 0.03 : span - 0.3,
      0xfff1d4,
      glow,
    )
    // Crisp FrontSide OscSignAtlas fascia strictly +0.028 m proud of header
    const panelId = s.island ? `shop-${s.id}` : `shop-${s.id}-${face}`
    atlas.stamp(panelId, outX + nx * 0.028, signY, outZ + nz * 0.028, rotY)

    // 2. Kickplate baseboard strictly below showBottom
    main.block(
      outX - nx * 0.036,
      baseY + kickH / 2,
      outZ - nz * 0.036,
      isZ ? span - 0.02 : 0.072,
      kickH,
      isZ ? 0.072 : span - 0.02,
      OSC_PALETTE.darkCharcoal,
      pbr.darkCharcoalFrame,
    )

    // 3. Illuminated showcase vitrine glazing bays + disjoint bronze pilasters
    const bayCount = Math.max(1, Math.min(4, Math.floor(span / 4.0)))
    const bayW = (span - 0.24) / bayCount
    const winH = Math.max(1.1, showH - 0.08)
    const rackColors = [0xd8ccb8, 0x35373b, 0xb48460, 0x4b6376, 0xd8a8b6]

    for (let i = 0; i < bayCount; i++) {
      const off = -span / 2 + 0.12 + (i + 0.5) * bayW
      const bx = isZ ? cx + off : outX - nx * 0.045
      const bz = isZ ? outZ - nz * 0.045 : cz + off
      const vw = Math.max(0.75, bayW - 0.26)

      // Backlit showroom vitrine recess + clear glass pane (disjoint in depth!)
      main.block(
        bx - nx * 0.02,
        showMidY,
        bz - nz * 0.02,
        isZ ? vw : 0.03,
        winH,
        isZ ? 0.03 : vw,
        s.theme === 'boutiqueDark' || s.theme === 'boutiqueStreet' || s.theme === 'boutiqueSport'
          ? 0x5c544a
          : 0xf4ead8,
        glow,
      )
      main.block(
        bx + nx * 0.035,
        showMidY,
        bz + nz * 0.035,
        isZ ? vw : 0.02,
        winH,
        isZ ? 0.02 : vw,
        0xb4d0da,
        pbr.clearGlass,
      )

      // Curated merchandise silhouettes inside showcase bay
      if (vw >= 1.1) {
        const shelfY = s.y + 0.72
        detail.block(
          bx + nx * 0.008,
          shelfY,
          bz + nz * 0.008,
          isZ ? vw - 0.24 : 0.034,
          0.038,
          isZ ? 0.034 : vw - 0.24,
          0xffffff,
          pbr.warmOak,
        )
        const items = Math.min(4, Math.max(2, Math.floor(vw / 0.74)))
        for (let k = 0; k < items; k++) {
          const ioff = ((k + 0.5) / items - 0.5) * (vw - 0.42)
          const ix = isZ ? bx + ioff : bx + nx * 0.009
          const iz = isZ ? bz + nz * 0.009 : bz + ioff
          const col = rackColors[(i * 3 + k + Math.round(s.y)) % rackColors.length]
          detail.block(
            ix,
            shelfY + 0.42,
            iz,
            isZ ? 0.24 : 0.026,
            0.7,
            isZ ? 0.026 : 0.24,
            col,
            pbr.champagneLimestone,
          )
        }
      }
    }

    // Disjoint vertical bronze pilasters spanning [showBottom, showTop]
    for (let i = 0; i <= bayCount; i++) {
      const off = -span / 2 + 0.12 + i * bayW
      const px = isZ ? cx + off : outX - nx * 0.015
      const pz = isZ ? outZ - nz * 0.015 : cz + off
      main.block(px, showMidY, pz, 0.095, showH, 0.095, 0xffffff, pbr.brushedBronze)
    }
  }
}

// ----------------------------------------------------------------------------
// 5. Floor Corridor Inlays, Seamless Ceilings (0 Slits!) & Perimeter Overlooks
// ----------------------------------------------------------------------------

function buildUpperFloorInlay(main: Batch, y: LucuaEastUpperFloorY) {
  const mats = getUpperEastMats()
  const mat = y === 26 ? mats.darkTaupeTile : y === 29.5 ? mats.coolGrayTile : mats.creamIvoryTile9f

  const holes: Bounds2D[] = [
    ...lucuaEastUpperEscalators.filter((e) => e.toY === y).map((e) => upperEscalatorWellBox(e, 0.04)),
    LUCUA_EAST_UPPER_ATRIUM_SHAFT,
  ]
  // Exclude custom walk-in flagship floor inlays so zero floor slabs overlap
  if (y === 26) {
    holes.push({ x0: 23.8, x1: 37.0, z0: -95.2, z1: -86.6 }) // URBAN RESEARCH travertine court
    holes.push({ x0: 20.4, x1: 37.6, z0: -64.2, z1: -52.5 }) // WIRED CAFE rose-terracotta tiles
  } else if (y === 29.5) {
    holes.push({ x0: 59.2, x1: 70.8, z0: -80.4, z1: -76.6 }) // MOOMIN light oak inlay
    holes.push({ x0: 22.8, x1: 51.8, z0: -65.0, z1: -54.4 }) // MUJI 2024 warm ivory terrazzo
    holes.push({ x0: 62.2, x1: 76.4, z0: -64.2, z1: -54.4 }) // Donguri moss + birch floor
    holes.push({ x0: 105.6, x1: 112.4, z0: -68.8, z1: -55.6 }) // Francfranc ivory floor
  } else {
    holes.push({ x0: 21.2, x1: 39.6, z0: -102.2, z1: -87.0 }) // LUCUA HALL white gallery floor
    holes.push({ x0: 22.4, x1: 58.6, z0: -61.8, z1: -54.2 }) // LOFT bright terrazzo
    holes.push({ x0: 59.4, x1: 73.2, z0: -61.8, z1: -55.6 }) // Starbucks 9F warm oak
    holes.push({ x0: 79.4, x1: 104.6, z0: -80.8, z1: -76.4 }) // baseyard concrete court
  }

  const slabs = subtractRects(LUCUA_EAST_UPPER_ENVELOPES[y], holes)
  for (const r of slabs) {
    const rw = r.x1 - r.x0
    const rd = r.z1 - r.z0
    if (rw < 0.04 || rd < 0.04) continue
    main.block((r.x0 + r.x1) / 2, y + 0.011, (r.z0 + r.z1) / 2, rw, 0.004, rd, 0xffffff, mat)
  }
}

function buildUpperCeilingAndLighting(main: Batch, detail: Batch, y: LucuaEastUpperFloorY) {
  const pbr = oscRetailPbr()
  const ceilY = LUCUA_EAST_UPPER_CEIL_Y[y]
  const ceilTop = LUCUA_EAST_UPPER_CEIL_TOP[y]
  const ceilThick = ceilTop - ceilY
  const ceilMidY = ceilY + ceilThick / 2

  const holes: Bounds2D[] = [...lucuaEastUpperCeilHoles[y]]
  // Exclude custom specialty ceiling zones so zero tiles overlap
  const customCeilZones: Bounds2D[] =
    y === 26
      ? [{ x0: 20.4, x1: 37.6, z0: -64.2, z1: -52.5 }] // WIRED CAFE wood-wool ceiling
      : y === 33
        ? [{ x0: 21.2, x1: 39.6, z0: -102.2, z1: -87.0 }] // LUCUA HALL pure-white gallery ceiling
        : []
  for (const cz of customCeilZones) holes.push(cz)

  // EXACT tile spans (rw, rd — ZERO 2 cm tile slits!)
  const tiles = subtractRects(LUCUA_EAST_UPPER_ENVELOPES[y], holes)
  const ceilTint = y === 26 ? 0xe0dad0 : y === 29.5 ? 0xf6f5f0 : 0xf4f1ea
  for (const r of tiles) {
    const rw = r.x1 - r.x0
    const rd = r.z1 - r.z0
    if (rw < 0.04 || rd < 0.04) continue
    main.block((r.x0 + r.x1) / 2, ceilMidY, (r.z0 + r.z1) / 2, rw, ceilThick, rd, ceilTint, pbr.matteWhiteCeiling)
  }

  // Linear dark HVAC slot diffusers & recessed pinhole downlights along main concourse aisles
  // Span x ∈ [32.0, 104.8] (strictly inside open concourse, clear of east anchors at x >= 105.6!)
  const aisleZs = y === 33 ? [-74.85, -68.6, -62.9] : [-74.85, -66.6]
  for (const az of aisleZs) {
    detail.block(68.4, ceilY - 0.018, az - 0.62, 72.8, 0.02, 0.055, 0x3b3d40, steel)
    detail.block(68.4, ceilY - 0.018, az + 0.62, 72.8, 0.02, 0.055, 0x3b3d40, steel)
    for (let x = 28.0; x <= 104.0; x += 4.2) {
      if (holes.some((h) => x >= h.x0 - 0.3 && x <= h.x1 + 0.3 && az >= h.z0 - 0.3 && az <= h.z1 + 0.3)) {
        continue
      }
      detail.block(x, ceilY - 0.018, az, 0.22, 0.02, 0.22, 0x454240, steel, 0, 0, 0, discGeo)
      detail.block(x, ceilY - 0.034, az, 0.15, 0.01, 0.15, y === 29.5 ? 0xfff8ea : 0xfff1d4, glow, 0, 0, 0, discGeo)
    }
  }
  // 9F 6.0 m loft architectural ceiling light troughs running along the main east-west spine
  if (y === 33) {
    for (const tx of [33.5, 66.5, 96.5]) {
      detail.block(tx, ceilY - 0.04, -74.85, 8.4, 0.06, 0.42, 0xfff8e8, glow)
      detail.block(tx, ceilY - 0.02, -74.85, 8.6, 0.025, 0.56, 0xdedad0, pbr.matteWhiteCeiling)
    }
  }
  // NW Lobe downlights
  for (let z = -98.0; z <= -70.0; z += 4.5) {
    for (const x of [28.0, 32.8]) {
      if (holes.some((h) => x >= h.x0 - 0.3 && x <= h.x1 + 0.3 && z >= h.z0 - 0.3 && z <= h.z1 + 0.3)) {
        continue
      }
      detail.block(x, ceilY - 0.014, z, 0.22, 0.02, 0.22, 0x454240, steel, 0, 0, 0, discGeo)
      detail.block(x, ceilY - 0.03, z, 0.15, 0.01, 0.15, 0xfff3d8, glow, 0, 0, 0, discGeo)
    }
  }
}

function buildUpperPerimeterWalls(main: Batch, y: LucuaEastUpperFloorY) {
  const pbr = oscRetailPbr()
  const ceilY = LUCUA_EAST_UPPER_CEIL_Y[y]
  const baseY = y + 0.016
  const topY = ceilY - 0.004
  const h = topY - baseY
  const cy = (baseY + topY) / 2

  const wallX = (x: number, z0: number, z1: number, glazed = false) => {
    const len = z1 - z0
    if (len < 0.2) return
    const cz = (z0 + z1) / 2
    if (glazed) {
      const sillH = 0.96
      const headH = 0.22
      const glassH = Math.max(0.8, h - sillH - headH - 0.008)
      const glassMidY = baseY + sillH + 0.004 + glassH / 2
      main.block(x, baseY + sillH / 2, cz, 0.11, sillH, len, 0xf2ece0, pbr.champagneLimestone)
      main.block(x, glassMidY, cz, 0.036, glassH, len, 0xa8cad8, pbr.clearGlass)
      main.block(x, topY - headH / 2, cz, 0.13, headH, len, 0xffffff, pbr.brushedBronze)
      const bays = Math.max(1, Math.round(len / 2.2))
      for (let i = 0; i <= bays; i++) {
        main.block(x, glassMidY, z0 + (len * i) / bays, 0.08, glassH, 0.075, 0xffffff, pbr.brushedBronze)
      }
    } else {
      main.block(x, baseY + 0.07, cz, 0.13, 0.14, len, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(x, baseY + 0.144 + (h - 0.144) / 2, cz, 0.11, h - 0.144, len, 0xf3ede2, pbr.champagneLimestone)
    }
  }
  const wallZ = (z: number, x0: number, x1: number, glazed = false) => {
    const len = x1 - x0
    if (len < 0.2) return
    const cx = (x0 + x1) / 2
    if (glazed) {
      const sillH = 0.86
      const headH = 0.22
      const glassH = Math.max(0.8, h - sillH - headH - 0.008)
      const glassMidY = baseY + sillH + 0.004 + glassH / 2
      main.block(cx, baseY + sillH / 2, z, len, sillH, 0.11, 0xf2ece0, pbr.champagneLimestone)
      main.block(cx, glassMidY, z, len, glassH, 0.036, 0xa8cad8, pbr.clearGlass)
      main.block(cx, topY - headH / 2, z, len, headH, 0.13, 0xffffff, pbr.brushedBronze)
      const bays = Math.max(1, Math.round(len / 2.4))
      for (let i = 0; i <= bays; i++) {
        main.block(x0 + (len * i) / bays, glassMidY, z, 0.075, glassH, 0.08, 0xffffff, pbr.brushedBronze)
      }
    } else {
      main.block(cx, baseY + 0.07, z, len, 0.14, 0.13, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(cx, baseY + 0.144 + (h - 0.144) / 2, z, len, h - 0.144, 0.11, 0xf3ede2, pbr.champagneLimestone)
    }
  }

  // West Atrium edge (x = 20.26)
  if (y === 26) {
    // 7F keeps z∈[-76.0, -65.43] 100% OPEN for Atrium bridge & atriumLift7 lobby!
    wallX(20.26, -87.4, -80.0, true)
    // WIRED CAFE full-height Atrium-facing clear glass along West & South (inset 0.07 m inside 7f-wired-west-glass-wall)
    wallX(20.26, -65.36, -52.28, true)
    wallZ(-52.28, 20.32, 37.8, true)
  } else if (y === 29.5) {
    // 8F has NO bridge: continuous glazed Atrium overlook north of MUJI skincare (-64.8)
    wallX(20.26, -87.4, -64.8, true)
  } else {
    // 9F has NO bridge: tall 5.6 m glazed Atrium overlook between LUCUA HALL (-87.0) and LOFT (-61.8)
    wallX(20.26, -87.0, -61.8, true)
  }

  // East wall north of carillonLift clear mouth (keep z∈[-75.7,-71.5] 100% OPEN on all 3 floors!)
  wallX(115.72, -82.5, -75.8, false)
  // North edge east of North Row (x ∈ [109.2, 115.72] on 7F/8F, [106.0, 115.72] on 9F)
  wallZ(-82.52, y === 33 ? 106.0 : 109.2, 115.72, false)
  // Avoid unused warning on cy
  void cy
}

// ----------------------------------------------------------------------------
// 6. Grounded Shared Fixtures & Furniture Builder (0 Floating Legs!)
// ----------------------------------------------------------------------------

function addGroundedChair(
  detail: Batch,
  x: number,
  y: number,
  z: number,
  rotY: number,
  seatCol: number,
  seatMat: T.Material,
  legMat: T.Material,
) {
  const floorTop = y + 0.013
  const seatY = y + 0.44
  const legH = seatY - 0.035 - floorTop
  const legMidY = floorTop + legH / 2
  const cos = Math.cos(rotY)
  const sin = Math.sin(rotY)
  const pt = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos]

  // Seat cushion & angled backrest
  detail.block(x, seatY, z, 0.44, 0.07, 0.44, seatCol, seatMat, rotY)
  const [bx, bz] = pt(0, -0.19)
  detail.block(bx, seatY + 0.24, bz, 0.44, 0.42, 0.07, seatCol, seatMat, rotY)
  // 4 strictly grounded legs resting flush on floorTop
  for (const lx of [-0.17, 0.17]) {
    for (const lz of [-0.17, 0.17]) {
      const [fx, fz] = pt(lx, lz)
      detail.block(fx, legMidY, fz, 0.04, legH, 0.04, 0xffffff, legMat)
    }
  }
}

function buildUpperFixtures(main: Batch, detail: Batch, fixtures: readonly LucuaEastUpperFixtureSpec[], atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getUpperEastMats()

  for (const f of fixtures) {
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const w = f.x1 - f.x0
    const d = f.z1 - f.z0
    const floorTop = f.y + 0.013
    const ceilY = LUCUA_EAST_UPPER_CEIL_Y[f.y]
    const topY = ceilY - 0.004

    if (f.kind === 'column') {
      const baseH = 0.18
      const capH = 0.12
      const shaftBottom = floorTop + baseH + 0.004
      const shaftTop = topY - capH - 0.004
      main.block(cx, floorTop + baseH / 2, cz, w + 0.04, baseH, d + 0.04, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(cx, (shaftBottom + shaftTop) / 2, cz, w, shaftTop - shaftBottom, d, f.y === 26 ? 0x56504a : 0xf4efe5, pbr.champagneLimestone)
      main.block(cx, topY - capH / 2, cz, w + 0.04, capH, d + 0.04, 0xffffff, pbr.brushedBronze)
    } else if (f.kind === 'urMossPillar') {
      // Iconic URBAN RESEARCH Store moss-green framed backlit UR center pillar (7f_lucua_east_urban_research.png)
      const lowMossH = 0.46
      const highMossH = 0.44
      const boxBottom = floorTop + lowMossH + 0.004
      const boxTop = topY - highMossH - 0.004
      const boxH = boxTop - boxBottom
      const boxMidY = (boxBottom + boxTop) / 2
      main.block(cx, floorTop + lowMossH / 2, cz, w, lowMossH, d, 0xffffff, mats.lushFoliage)
      main.block(cx, topY - highMossH / 2, cz, w, highMossH, d, 0xffffff, mats.lushFoliage)
      main.block(cx, boxMidY, cz, w - 0.06, boxH, d - 0.06, 0xfafaf8, glow)
      // Backlit UR panels on all 4 vertical faces strictly proud of core
      atlas.stamp('hero-ur-pillar', cx, boxMidY, f.z1 + 0.022, 0)
      atlas.stamp('hero-ur-pillar', cx, boxMidY, f.z0 - 0.022, pi)
      atlas.stamp('hero-ur-pillar', f.x1 + 0.022, boxMidY, cz, halfPi)
      atlas.stamp('hero-ur-pillar', f.x0 - 0.022, boxMidY, cz, -halfPi)
    } else if (f.kind === 'urConcretePlinth') {
      // Raw concrete stepped display plinth + sneakers & folded apparel (7f_lucua_east_urban_research.png)
      detail.block(cx, floorTop + 0.04, cz, w - 0.08, 0.08, d - 0.08, 0x262932, pbr.darkCharcoalFrame)
      detail.block(cx, floorTop + 0.44, cz, w, 0.72, d, 0x9e9a92, mats.baseyardConcrete)
      // Curated footwear & garments on top
      for (const [dx, col] of [
        [-0.68, 0xf2f0ea],
        [0, 0x2c3644],
        [0.68, 0x9e7a56],
      ] as const) {
        detail.block(cx + dx, floorTop + 0.87, cz, 0.36, 0.14, 0.48, col, pbr.champagneLimestone)
      }
    } else if (f.kind === 'wiredPillar') {
      // Iconic charcoal-gray WIRED CAFE feature pillar w/ wood shelves & gold starburst clock (7f_lucua_east_wired_cafe.jpg)
      const colH = topY - floorTop
      main.block(cx, floorTop + colH / 2, cz, w, colH, d, 0x43413e, pbr.darkCharcoalFrame)
      // Floating warm-oak shelves around pillar
      for (const sy of [f.y + 1.56, f.y + 1.98]) {
        detail.block(cx, sy, cz, w + 0.32, 0.045, d + 0.32, 0xffffff, pbr.warmOak)
      }
      // Globe & vintage glass bottles on shelves
      detail.dot(cx - 0.56, f.y + 2.16, cz + 0.46, 0.24, 0.24, 0.24, 0x968054)
      detail.block(cx + 0.48, f.y + 1.7, cz + 0.52, 0.14, 0.22, 0.14, 0xd85a3a, pbr.champagneLimestone)
      // Dramatic Gold Starburst Mid-Century Clock mounted cleanly on both North & East pillar faces!
      for (const [ox, oz, isEast] of [
        [0, -(d / 2 + 0.032), false],
        [w / 2 + 0.032, 0, true],
      ] as const) {
        const clkY = f.y + 2.52
        detail.block(
          cx + ox,
          clkY,
          cz + oz,
          isEast ? 0.03 : 0.22,
          0.22,
          isEast ? 0.22 : 0.03,
          0xf8f4e8,
          pbr.matteWhiteCeiling,
          0,
          isEast ? 0 : halfPi,
          isEast ? halfPi : 0,
          discGeo,
        )
        for (let i = 0; i < 12; i++) {
          const a = (i * pi) / 6
          const rLen = i % 2 === 0 ? 0.34 : 0.24
          const rx = cx + ox + (isEast ? 0.008 : Math.cos(a) * rLen * 0.55)
          const ry = clkY + Math.sin(a) * rLen * 0.55
          const rz = cz + oz + (isEast ? Math.cos(a) * rLen * 0.55 : -0.008)
          detail.block(
            rx,
            ry,
            rz,
            isEast ? 0.018 : 0.024,
            rLen * 0.6,
            isEast ? 0.024 : 0.018,
            0xdcb044,
            pbr.brushedBronze,
            isEast ? a - halfPi : 0,
            0,
            isEast ? 0 : a - halfPi,
          )
        }
      }
    } else if (f.kind === 'wiredBanquette') {
      // Mustard-yellow button-tufted banquette resting flush along West Atrium window
      const baseH = 0.42
      detail.block(cx, floorTop + baseH / 2, cz, w - 0.1, baseH, d, 0x3b3530, pbr.darkCharcoalFrame)
      detail.block(cx + 0.04, floorTop + baseH + 0.08, cz, w - 0.04, 0.16, d, 0xd8a22c, pbr.champagneLimestone)
      detail.block(f.x0 + 0.12, floorTop + baseH + 0.4, cz, 0.2, 0.48, d, 0xc99224, pbr.champagneLimestone)
    } else if (f.kind === 'wiredWindowBar') {
      // Dark-oak south window work counter + 4 grounded bar stools + glowing cafe lamps/monitors
      const topH = 0.76
      detail.block(cx, floorTop + topH, cz, w, 0.06, d, 0xffffff, pbr.walnut)
      for (let lx = f.x0 + 0.24; lx <= f.x1 - 0.2; lx += 2.4) {
        detail.block(lx, floorTop + (topH - 0.03) / 2, cz, 0.06, topH - 0.03, d - 0.12, 0x26282b, pbr.darkCharcoalFrame)
      }
      for (const sx of [24.2, 26.8, 29.4, 31.8]) {
        detail.block(sx, floorTop + topH + 0.2, cz + 0.12, 0.44, 0.3, 0.04, 0x22252a, pbr.darkCharcoalFrame)
        detail.block(sx, floorTop + topH + 0.2, cz + 0.09, 0.4, 0.26, 0.015, 0xdcebf4, glow)
        addGroundedChair(detail, sx, f.y, cz - 0.52, pi, 0x342c28, pbr.walnut, pbr.darkCharcoalFrame)
      }
    } else if (f.kind === 'wiredCafeTable') {
      // Warm oak bistro table w/ grounded base + 2 grounded mustard cafe chairs
      detail.block(cx, floorTop + 0.025, cz, 0.54, 0.05, 0.54, 0x2c2b2a, pbr.darkCharcoalFrame)
      detail.block(cx, floorTop + 0.38, cz, 0.08, 0.66, 0.08, 0x2c2b2a, pbr.darkCharcoalFrame)
      detail.block(cx, floorTop + 0.73, cz, 0.86, 0.05, 0.86, 0xffffff, pbr.warmOak)
      addGroundedChair(detail, cx + 0.52, f.y, cz, -halfPi, 0xd6a234, pbr.champagneLimestone, pbr.darkCharcoalFrame)
    } else if (f.kind === 'wiredLoungeTable') {
      // Low oak coffee table + grounded retro striped & mustard armchairs (7f_lucua_east_wired_cafe.jpg)
      detail.block(cx, floorTop + 0.025, cz, 0.56, 0.05, 0.56, 0x2a2928, pbr.darkCharcoalFrame)
      detail.block(cx, floorTop + 0.34, cz, 0.09, 0.58, 0.09, 0x2a2928, pbr.darkCharcoalFrame)
      detail.block(cx, floorTop + 0.65, cz, 1.05, 0.05, 0.84, 0xffffff, pbr.warmOak)
      addGroundedChair(detail, cx - 0.86, f.y, cz, halfPi, 0xffffff, mats.retroStripeFabric, pbr.darkCharcoalFrame)
      addGroundedChair(detail, cx + 0.86, f.y, cz, -halfPi, 0xd6a434, pbr.champagneLimestone, pbr.darkCharcoalFrame)
    } else if (f.kind === 'threeCoinsTable') {
      // Pale ash-wood stepped display plinth w/ floral & lifestyle goods (8f_lucua_east_3coins_corridor.jpg)
      detail.block(cx, floorTop + 0.38, cz, w, 0.76, d, 0xffffff, pbr.warmOak)
      detail.block(cx, floorTop + 0.86, cz, w * 0.72, 0.2, d * 0.64, 0xe8dfd2, pbr.champagneLimestone)
      const cols = [0xf4b6c4, 0xf8e2a4, 0xa8be38, 0xf6f2ea]
      for (let i = 0; i < 4; i++) {
        const px = cx + (i - 1.5) * 0.52
        detail.dot(px, floorTop + 1.04, cz, 0.22, 0.24, 0.22, cols[i])
      }
    } else if (f.kind === 'moominCabinet') {
      // Signature Tove Jansson sage-green cabinetry + light oak countertop (8f_lucua_east_moomin_shop.jpg)
      detail.block(cx, floorTop + 0.44, cz, w - 0.04, 0.88, d - 0.04, 0x4b5d4e, pbr.champagneLimestone)
      detail.block(cx, floorTop + 0.91, cz, w, 0.055, d, 0xffffff, pbr.warmOak)
      detail.block(cx, floorTop + 0.04, cz, w - 0.08, 0.08, d - 0.08, 0x364438, pbr.darkCharcoalFrame)
      for (const dx of [-0.9, 0, 0.9]) {
        detail.block(cx + dx, floorTop + 1.02, cz, 0.24, 0.16, 0.24, 0xf7f5f0, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
      }
    } else if (f.kind === 'mujiApparelIsland') {
      // 2024 MUJI renewal monolithic matte-white open apparel cubby + pastel linen mannequins (8f_lucua_east_muji_2024.webp)
      const islandH = 2.08
      detail.block(cx, floorTop + islandH / 2, cz, w, islandH, 0.52, 0xf6f4ef, pbr.matteWhiteCeiling)
      detail.block(cx, floorTop + 0.06, cz, w + 0.04, 0.12, 0.58, 0xd4ccc0, pbr.champagneLimestone)
      // Open folded-knit shelves on south face + 2 grounded sleek white mannequins on north front
      for (const sy of [f.y + 0.65, f.y + 1.15, f.y + 1.65]) {
        detail.block(cx, sy, cz + 0.28, w - 0.24, 0.035, 0.24, 0xffffff, pbr.warmOak)
      }
      const tunicCols = [0xd6e6e0, 0xe8e4c8, 0xe4d8cc]
      for (let i = 0; i < 2; i++) {
        const mx = cx + (i === 0 ? -0.76 : 0.76)
        const mz = cz - 0.52
        // Grounded steel mannequin base plate & stand
        detail.block(mx, floorTop + 0.02, mz, 0.36, 0.04, 0.36, 0xc8ccd0, pbr.brushedAluminum)
        detail.block(mx, floorTop + 0.54, mz, 0.05, 1.0, 0.05, 0xc8ccd0, pbr.brushedAluminum)
        // Draped pastel linen apparel torso + minimalist white mannequin head
        detail.block(mx, floorTop + 1.24, mz, 0.38, 0.84, 0.22, tunicCols[(i + Math.round(cx)) % tunicCols.length], pbr.champagneLimestone)
        detail.dot(mx, floorTop + 1.78, mz, 0.19, 0.24, 0.2, 0xf8f6f2)
      }
    } else if (f.kind === 'mujiDisplayTable') {
      // Honed concrete frame + warm oak nesting display table w/ folded textiles (8f_lucua_east_muji_2024.webp)
      detail.block(cx, floorTop + 0.28, cz, w - 0.28, 0.56, d - 0.28, 0xffffff, pbr.warmOak)
      detail.block(cx, floorTop + 0.78, cz, w, 0.07, d, 0xbab4a8, mats.baseyardConcrete)
      for (const sx of [-1, 1]) {
        detail.block(cx + sx * (w / 2 - 0.05), floorTop + 0.38, cz, 0.09, 0.74, d - 0.06, 0xbab4a8, mats.baseyardConcrete)
      }
      for (const [dx, col] of [
        [-0.72, 0xe6e0d4],
        [0, 0x9ca69a],
        [0.72, 0xd8c8b6],
      ] as const) {
        detail.block(cx + dx, floorTop + 0.88, cz, 0.46, 0.12, 0.56, col, pbr.champagneLimestone)
      }
    } else if (f.kind === 'donguriTotoroMound') {
      // SHOWSTOPPER: Giant Sleeping Big Totoro + Medium Blue & Small White Totoro + Forest Canopy Arch (8f_lucua_east_donguri_ghibli.jpg)
      // Layered mossy mound
      detail.block(cx, floorTop + 0.18, cz, w - 0.2, 0.36, d - 0.2, 0xffffff, mats.donguriMossCarpet)
      detail.dot(cx - 0.3, floorTop + 0.42, cz + 0.2, 3.6, 0.52, 3.2, 0x5c7c28)
      // Giant Sculpted Big Totoro (horizontally circular spheres so rand() rotation keeps belly & chevrons 100% symmetric!)
      const tx = cx - 0.1
      const tz = cz + 0.1
      detail.dot(tx, floorTop + 1.18, tz, 1.72, 1.72, 1.72, 0x6b6d72) // plump torso (r=0.86)
      detail.dot(tx, floorTop + 1.12, tz - 0.36, 1.16, 1.18, 1.16, 0xeee8d8) // iconic cream belly (r=0.58 -> front tz-0.94)
      // Three symmetrical charcoal chevron belly marks cleanly proud of curved belly surface
      for (const [dx, czOff] of [
        [-0.26, -0.875],
        [0, -0.936],
        [0.26, -0.875],
      ] as const) {
        detail.block(tx + dx, floorTop + 1.24, tz + czOff, 0.16, 0.065, 0.06, 0x4c4e52, pbr.darkCharcoalFrame)
      }
      detail.dot(tx, floorTop + 2.02, tz, 1.12, 0.86, 1.12, 0x6b6d72) // head (r=0.56)
      for (const sx of [-0.36, 0.36]) {
        detail.block(tx + sx, floorTop + 2.52, tz, 0.18, 0.48, 0.16, 0x6b6d72, pbr.champagneLimestone) // pointed ears
        detail.dot(tx + sx * 0.72, floorTop + 2.06, tz - 0.49, 0.14, 0.14, 0.14, 0xfcfcfc) // bright eyes
        detail.dot(tx + sx * 0.72, floorTop + 2.06, tz - 0.545, 0.07, 0.07, 0.07, 0x18181a) // pupils
      }
      // Medium Blue Totoro (Chuu-Totoro) perched left-front
      detail.dot(tx - 1.28, floorTop + 0.76, tz - 0.78, 0.74, 0.88, 0.68, 0x3b8ec2)
      detail.dot(tx - 1.28, floorTop + 0.72, tz - 1.0, 0.5, 0.56, 0.38, 0xeee8d8)
      // Small White Totoro (Chibi-Totoro) perched on tree stump right-front
      detail.block(tx + 1.32, floorTop + 0.44, tz - 0.74, 0.58, 0.88, 0.58, 0xffffff, pbr.walnut, 0, 0, 0, cylGeo)
      detail.dot(tx + 1.32, floorTop + 1.04, tz - 0.74, 0.42, 0.52, 0.4, 0xfafaf8)
      // Lush fern bushes rimming the front of the mound
      for (const [bx, bz] of [
        [tx - 1.75, tz - 1.32],
        [tx - 0.75, tz - 1.56],
        [tx + 0.55, tz - 1.56],
        [tx + 1.65, tz - 1.25],
      ] as const) {
        detail.dot(bx, floorTop + 0.36, bz, 0.88, 0.64, 0.82, 0x2e6422)
      }
      // Gnarled forest tree trunks rising at left & right of mound into overhead leafy canopy arch
      for (const trX of [f.x0 + 0.45, f.x1 - 0.45]) {
        main.block(trX, floorTop + (topY - floorTop) / 2, cz + 0.5, 0.52, topY - floorTop, 0.52, 0x5c3e26, pbr.walnut, 0, 0, 0, cylGeo)
      }
      // Overhead lush green leafy forest canopy arch (strictly above 2.45 m!)
      main.block(cx, topY - 0.34, cz - 0.1, w + 0.2, 0.56, d - 0.2, 0xffffff, mats.lushFoliage)
    } else if (f.kind === 'donguriTreePillar') {
      // Hollow rustic oak trunk pillar w/ glowing Ghibli art screen (8f_lucua_east_donguri_ghibli.jpg)
      const colH = topY - floorTop
      main.block(cx, floorTop + colH / 2, cz, w, colH, d, 0x6b4b30, pbr.walnut, 0, 0, 0, cylGeo)
      detail.block(cx, f.y + 1.65, f.z0 - 0.04, 0.84, 0.54, 0.06, 0x22201e, pbr.darkCharcoalFrame)
      detail.block(cx, f.y + 1.65, f.z0 - 0.075, 0.76, 0.46, 0.02, 0xfcf6e8, glow)
    } else if (f.kind === 'donguriBirchTable') {
      detail.block(cx, floorTop + 0.44, cz, w, 0.88, d, 0xe8d4b2, pbr.warmOak)
      detail.block(cx, floorTop + 0.92, cz, w + 0.06, 0.06, d + 0.06, 0xf2e2c6, pbr.warmOak)
      for (const [dx, col] of [
        [-0.9, 0x6b6d72],
        [0, 0xd84434],
        [0.9, 0x3b8ec2],
      ] as const) {
        detail.dot(cx + dx, floorTop + 1.08, cz, 0.26, 0.28, 0.26, col)
      }
    } else if (f.kind === 'donguriBirchShelf') {
      detail.block(cx, floorTop + 0.58, cz, w, 1.16, 0.46, 0xe6d2b0, pbr.warmOak)
      for (const sy of [f.y + 0.45, f.y + 0.82, f.y + 1.16]) {
        detail.block(cx, sy, cz, w + 0.04, 0.04, 0.68, 0xf2e4c8, pbr.warmOak)
      }
    } else if (f.kind === 'francfrancTable') {
      // Chic Francfranc blush-ivory marble & brushed-gold decor display table + glowing table lamps
      detail.block(cx, floorTop + 0.42, cz, w - 0.16, 0.84, d - 0.16, 0xf8eef1, pbr.matteWhiteCeiling)
      detail.block(cx, floorTop + 0.87, cz, w, 0.06, d, 0xfaf7f4, pbr.champagneLimestone)
      detail.block(cx, floorTop + 0.05, cz, w - 0.1, 0.1, d - 0.1, 0xffffff, pbr.brushedBronze)
      for (const dz of [-0.72, 0.72]) {
        detail.block(cx, floorTop + 1.02, cz + dz, 0.16, 0.24, 0.16, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(cx, floorTop + 1.24, cz + dz, 0.34, 0.22, 0.34, 0xfff0dc, glow, 0, 0, 0, cylGeo)
      }
    } else if (f.kind === 'hallPortalJamb') {
      // Rich reddish-teak vertical portal jambs framing LUCUA HALL (9f_lucua_east_lucua_hall.jpg)
      const colH = topY - floorTop
      main.block(cx, floorTop + colH / 2, cz, w, colH, d, 0xffffff, mats.hallTeakWood)
    } else if (f.kind === 'hallPillar') {
      // Signature cream-white square exhibition column w/ stainless kickplate inside LUCUA HALL
      const baseH = 0.2
      const shaftBottom = floorTop + baseH + 0.004
      main.block(cx, floorTop + baseH / 2, cz, w + 0.03, baseH, d + 0.03, 0xffffff, pbr.brushedAluminum)
      main.block(cx, (shaftBottom + topY) / 2, cz, w, topY - shaftBottom, d, 0xf6f3ec, pbr.matteWhiteCeiling)
    } else if (f.kind === 'hallArtEasel') {
      // Free-standing white museum exhibition partition wall w/ illuminated Dec 2026 art graphics
      const panelH = 2.24
      detail.block(cx, floorTop + 0.06, cz, w + 0.12, 0.12, d + 0.1, 0xffffff, pbr.brushedAluminum)
      detail.block(cx, floorTop + 0.124 + (panelH - 0.124) / 2, cz, w, panelH - 0.124, 0.24, 0xfafafa, pbr.matteWhiteCeiling)
      const artId = f.id === '9f-hall-easel-1' ? 'hero-hall-art-1' : 'hero-hall-art-2'
      atlas.stamp(artId, cx, f.y + 1.32, cz + 0.145, 0)
      atlas.stamp(artId, cx, f.y + 1.32, cz - 0.145, pi)
    } else if (f.kind === 'baseyardCounter') {
      // Galvanized corrugated/brushed-steel industrial checkout counter (9f_lucua_east_baseyard_tokyo.jpg)
      detail.block(cx, floorTop + 0.5, cz, w, 1.0, d, 0xbec4ca, pbr.brushedAluminum)
      detail.block(cx, floorTop + 1.02, cz, w + 0.04, 0.04, d + 0.06, 0x9aa0a6, pbr.brushedAluminum)
      for (const sx of [cx - 2.6, cx + 2.6]) {
        detail.block(sx, floorTop + 1.2, cz - 0.1, 0.36, 0.32, 0.06, 0xf4f4f2, pbr.matteWhiteCeiling)
      }
    } else if (f.kind === 'baseyardCrateTable') {
      // Iconic stacked bright safety-orange plastic milk-crate display tables (#E86A17, 9f_lucua_east_baseyard_tokyo.jpg)
      detail.block(cx, floorTop + 0.44, cz, w, 0.88, d, 0xffffff, mats.safetyOrangeCrate)
      detail.block(cx, floorTop + 0.91, cz, w - 0.04, 0.05, d - 0.04, 0xf6f3ee, pbr.matteWhiteCeiling)
      for (let x = f.x0 + 0.55; x <= f.x1 - 0.5; x += 0.85) {
        detail.block(x, floorTop + 0.99, cz, 0.42, 0.1, 0.52, x % 1.7 < 0.85 ? 0x26282e : 0xe8d8c4, pbr.champagneLimestone)
      }
    } else if (f.kind === 'baseyardRack') {
      // Minimalist white/black steel garment rack + side orange milk crates (9f_lucua_east_baseyard_tokyo.jpg)
      detail.block(cx - 0.65, floorTop + 0.02, cz, 1.2, 0.04, 0.54, 0xd8dce0, pbr.brushedAluminum)
      for (const dx of [-1.2, -0.1]) {
        detail.block(cx + dx, floorTop + 0.82, cz, 0.04, 1.56, 0.04, 0xd8dce0, pbr.brushedAluminum)
      }
      detail.block(cx - 0.65, floorTop + 1.6, cz, 1.16, 0.04, 0.04, 0xd8dce0, pbr.brushedAluminum)
      for (let i = 0; i < 4; i++) {
        detail.block(cx - 1.0 + i * 0.24, floorTop + 1.12, cz, 0.12, 0.72, 0.4, i % 2 === 0 ? 0x1a1c1e : 0xf4f4f2, pbr.champagneLimestone)
      }
      // Small orange milk-crate stack beside rack
      detail.block(cx + 0.68, floorTop + 0.34, cz, 0.86, 0.68, 0.72, 0xffffff, mats.safetyOrangeCrate)
    } else if (f.kind === 'loftPortalJamb') {
      // Bold LOFT Yellow (#FFD400) tall loft portal columns
      const colH = topY - floorTop
      main.block(cx, floorTop + colH / 2, cz, w, colH, d, 0xffffff, mats.loftYellow)
    } else if (f.kind === 'loftGondola') {
      // Crisp 4000K white modular LOFT stationery/cosmetics/variety gondola packed w/ vibrant wares
      detail.block(cx, floorTop + 0.12, cz, w, 0.24, d, 0x242426, pbr.darkCharcoalFrame)
      detail.block(cx, floorTop + 0.78, cz, w - 0.06, 1.08, 0.36, 0xfcfcfc, pbr.matteWhiteCeiling)
      // Yellow LOFT category topper bar
      detail.block(cx, floorTop + 1.38, cz, w - 0.04, 0.12, 0.42, 0xffffff, mats.loftYellow)
      const goodsCols = [0xffd400, 0xe85a4a, 0x4ca6dc, 0x76b868, 0xf298b8, 0xf4f0e4]
      for (const sy of [f.y + 0.56, f.y + 0.98]) {
        detail.block(cx, sy, cz, w - 0.1, 0.04, d - 0.08, 0xf8f8f8, pbr.matteWhiteCeiling)
        for (let i = 0; i < 6; i++) {
          const gx = f.x0 + 0.42 + (i * (w - 0.84)) / 5
          detail.block(gx, sy + 0.14, cz - 0.46, 0.34, 0.22, 0.24, goodsCols[(i + Math.round(cx)) % goodsCols.length], pbr.champagneLimestone)
          detail.block(gx, sy + 0.14, cz + 0.46, 0.34, 0.22, 0.24, goodsCols[(i + 2 + Math.round(cx)) % goodsCols.length], pbr.champagneLimestone)
        }
      }
    } else if (f.kind === 'sbuxTable') {
      // Round warm-oak Starbucks cafe table w/ grounded base + 2 grounded dark-wood cafe chairs
      detail.block(cx, floorTop + 0.025, cz, 0.52, 0.05, 0.52, 0x26282a, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(cx, floorTop + 0.38, cz, 0.09, 0.66, 0.09, 0x26282a, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(cx, floorTop + 0.73, cz, 0.86, 0.05, 0.86, 0xffffff, pbr.warmOak, 0, 0, 0, cylGeo)
      addGroundedChair(detail, cx - 0.58, f.y, cz, halfPi, 0x5c3e2b, pbr.walnut, pbr.darkCharcoalFrame)
      addGroundedChair(detail, cx + 0.58, f.y, cz, -halfPi, 0x5c3e2b, pbr.walnut, pbr.darkCharcoalFrame)
    } else if (f.kind === 'infoCounter') {
      // Iconic vivid crimson-red & crisp-white LUCUA 9F Information concierge counter
      detail.block(cx, floorTop + 0.06, cz, w + 0.04, 0.12, d + 0.04, 0x242226, pbr.darkCharcoalFrame)
      detail.block(cx, floorTop + 0.54, cz, w, 0.84, d, 0xffffff, mats.infoCrimson)
      detail.block(cx, floorTop + 1.0, cz, w + 0.08, 0.08, d + 0.08, 0xfafaf8, pbr.matteWhiteCeiling)
    }
  }
}

// ----------------------------------------------------------------------------
// 7. Floor-by-Floor 4K Showstopper Hero Landmark Builders
// ----------------------------------------------------------------------------

function build7fUrbanResearchAndWiredLandmarks(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getUpperEastMats()
  const y = 26
  const topY = LUCUA_EAST_UPPER_CEIL_Y[y] - 0.004
  const baseY = y + 0.016
  const h = topY - baseY

  // === 1. URBAN RESEARCH Store (NW Lobe, 7f_lucua_east_urban_research.png) ===
  // Warm light-travertine court inlay contrasting against dark taupe 7F corridor
  main.block(30.4, y + 0.011, -90.9, 13.16, 0.004, 8.56, 0xded9cf, pbr.travertine)
  // Recessed interior perimeter showcase walls (disjoint from one another -> 0 coplanar!)
  main.block(30.4, baseY + h / 2, -99.1, 19.9, h, 7.7, 0xeae5dc, pbr.champagneLimestone)
  main.block(22.1, baseY + h / 2, -91.28, 3.32, h, 7.68, 0xe6e0d6, pbr.champagneLimestone)
  main.block(38.7, baseY + h / 2, -91.28, 3.32, h, 7.68, 0xe6e0d6, pbr.champagneLimestone)
  // Luminous square gallery ceiling panels inside UR court
  for (const [lx, lz] of [
    [26.6, -91.2],
    [34.2, -91.2],
  ] as const) {
    detail.block(lx, topY - 0.025, lz, 2.6, 0.04, 2.2, 0xfffaf0, glow)
  }
  // Black-steel suspended marquee rails flanking the moss-green UR pillar at z = -87.8
  for (const [mx, wSpan] of [
    [26.6, 5.4],
    [34.2, 5.4],
  ] as const) {
    main.block(mx, topY - 0.34, -87.8, wSpan, 0.56, 0.14, 0x26282a, pbr.darkCharcoalFrame)
    atlas.stamp('hero-ur-marquee', mx, topY - 0.34, -87.7, 0)
  }
  // Back interior moss-accent showcase wall & minimalist steel apparel racks
  detail.block(30.4, y + 1.5, -95.18, 8.6, 2.4, 0.1, 0xffffff, mats.lushFoliage)
  detail.block(30.4, y + 1.38, -95.11, 7.6, 1.9, 0.06, 0xf8f6f2, glow)

  // === 2. WIRED CAFE (SW Atrium Overlook, 7f_lucua_east_wired_cafe.jpg) ===
  // Dusty-rose/terracotta cafe tile floor & textured wood-wool acoustic ceiling
  main.block(29.0, y + 0.011, -58.35, 17.16, 0.004, 11.66, 0xffffff, mats.wiredFloorTile)
  main.block(29.0, LUCUA_EAST_UPPER_CEIL_Y[y] + 0.03, -58.35, 17.2, 0.06, 11.7, 0xffffff, mats.wiredWoodWool)
  // Back espresso/kitchen counter core (x ∈ [33.6, 37.6], z ∈ [-63.4, -55.2])
  main.block(35.6, baseY + h / 2, -59.3, 3.92, h, 8.12, 0x353330, pbr.darkCharcoalFrame)
  main.block(33.58, y + 0.54, -59.3, 0.24, 1.04, 7.6, 0xffffff, pbr.warmOak)
  // Flush north & west industrial header + WIRED CAFE glowing signboard
  main.block(28.9, topY - 0.36, -64.18, 17.0, 0.72, 0.2, 0x2e2c2a, pbr.darkCharcoalFrame)
  atlas.stamp('hero-wired-sign', 28.9, topY - 0.36, -64.31, pi)
  atlas.stamp('hero-wired-sign', 33.54, topY - 0.36, -59.3, -halfPi)
  // SHOWSTOPPER: Dramatic Black Spider-Arm Edison Bulb Chandelier centered at (29.2, 28.5, -58.4)
  // All arms & bulbs stay strictly >= 28.32 (2.32 m clearance above 7F floor!)
  const chX = 29.2
  const chZ = -58.4
  detail.block(chX, topY - 0.04, chZ, 0.42, 0.06, 0.42, 0x1a1a1c, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    const rad = i % 2 === 0 ? 1.55 : 0.92
    const bx = chX + Math.cos(a) * rad
    const bz = chZ + Math.sin(a) * rad
    const dropY = i % 2 === 0 ? 28.38 : 28.54
    detail.pipe(chX, topY - 0.06, chZ, bx, topY - 0.24, bz, 0.018, 0x18181a, steel)
    detail.pipe(bx, topY - 0.24, bz, bx, dropY + 0.1, bz, 0.014, 0x18181a, steel)
    detail.dot(bx, dropY, bz, 0.13, 0.17, 0.13, 0xffd268, glow)
  }
  // Warm green/ivory drum pendants over West Atrium banquette
  for (const pz of [-60.8, -55.8]) {
    detail.pipe(22.2, topY - 0.04, pz, 22.2, 28.45, pz, 0.016, 0x222224, steel)
    detail.block(22.2, 28.34, pz, 0.32, 0.24, 0.32, 0xe8ef98, glow, 0, 0, 0, cylGeo)
  }
}

function build8fFlagshipLandmarks(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getUpperEastMats()
  const y = 29.5
  const topY = LUCUA_EAST_UPPER_CEIL_Y[y] - 0.004
  const baseY = y + 0.016
  const h = topY - baseY

  // === 1. 無印良品 (MUJI) 2024-10 Renewal (SW Flagship, 8f_lucua_east_muji_2024.webp) ===
  // Warm ivory micro-terrazzo walk-in floor (NOT brown cedar!)
  main.block(37.3, y + 0.011, -59.7, 28.96, 0.004, 10.56, 0xffffff, mats.mujiStoneFloor)
  // Full-width fluted stone-greige rear showcase wall (z ∈ [-54.4, -52.5])
  main.block(36.2, baseY + h / 2, -53.45, 31.5, h, 1.82, 0xffffff, mats.mujiFlutedGreige)
  // West skincare backlit shelving wall (z1 = -54.46, strictly disjoint from muji-back!)
  main.block(21.6, baseY + h / 2, -59.63, 2.32, h, 10.28, 0xe8e3dc, pbr.champagneLimestone)
  // Backlit skincare recesses on east face of West wall (x = 22.78)
  for (let sz = -63.6; sz <= -55.6; sz += 2.0) {
    main.block(22.78, y + 1.48, sz, 0.04, 2.1, 1.65, 0xfff4de, glow)
    for (const sy of [y + 0.86, y + 1.32, y + 1.78, y + 2.22]) {
      detail.block(22.82, sy, sz, 0.14, 0.035, 1.6, 0xffffff, pbr.warmOak)
    }
  }
  // Stepped stone-greige (#CFC7BC) floating portal fascia sealed flush to 32.72 ceiling!
  main.block(37.2, topY - 0.36, -64.9, 29.4, 0.72, 0.34, 0xcfc7bc, pbr.champagneLimestone)
  atlas.stamp('hero-muji-fascia', 37.2, topY - 0.36, -65.1, pi)
  // Floating glowing white 無印良品 marquee above West skincare zone
  main.block(24.0, topY - 0.42, -62.0, 0.1, 0.44, 3.2, 0xcfc7bc, pbr.champagneLimestone)
  atlas.stamp('hero-muji-wall', 24.08, topY - 0.42, -62.0, halfPi)

  // === 2. ジブリがいっぱい どんぐり共和国 + Kiki's Bakery (8f_lucua_east_donguri_ghibli.jpg) ===
  // Lush moss-green carpet flowing around left forest mound + warm birch floor right
  main.block(65.6, y + 0.011, -59.3, 6.76, 0.004, 9.76, 0xffffff, mats.donguriMossCarpet)
  main.block(72.7, y + 0.011, -59.3, 7.36, 0.004, 9.76, 0xead4b0, pbr.warmOak)
  // Back wall (x1 = 76.34, strictly disjoint from Kiki's Bakery at x0 = 76.44!)
  main.block(69.27, baseY + h / 2, -53.45, 14.12, h, 1.82, 0xd8c8ae, pbr.warmOak)
  // Rustic reclaimed cedar-plank full-width fascia across z = -64.25 (sealed flush to 32.72 ceiling!)
  main.block(69.3, topY - 0.38, -64.25, 14.2, 0.76, 0.28, 0xffffff, mats.donguriCedarPlank)
  atlas.stamp('hero-donguri-fascia', 69.3, topY - 0.38, -64.42, pi)
  // Kiki's Bakery (グーチョキパン店) right-side green-shuttered cream cottage storefront (x ∈ [76.44, 81.96])
  main.block(79.2, baseY + h / 2, -57.95, 5.48, h, 10.8, 0xe8dbb2, pbr.champagneLimestone)
  // Deep forest-green tiled awning fascia sealed flush to 32.72 ceiling!
  main.block(79.2, topY - 0.36, -63.44, 5.56, 0.72, 0.24, 0x1f5b42, pbr.champagneLimestone)
  // Narrowed to w=3.8 centered at x=79.6 (1.3 m clear east of Donguri projecting cedar fascia x1=76.4!)
  atlas.stamp('hero-donguri-kiki', 79.6, topY - 0.36, -63.59, pi)
  // Sunlit cream-mullioned bakery window + bright emerald-green louvered shutters!
  main.block(79.2, y + 1.48, -63.38, 2.2, 1.56, 0.06, 0xfff2cc, glow)
  for (const sx of [77.82, 80.58]) {
    detail.block(sx, y + 1.48, -63.42, 0.56, 1.62, 0.08, 0x248854, pbr.warmOak)
  }

  // === 3. MOOMIN SHOP OSAKA (North Walk-In, 8f_lucua_east_moomin_shop.jpg) ===
  main.block(65.0, y + 0.011, -78.5, 11.56, 0.004, 3.76, 0xdcb888, pbr.warmOak)
  // Back sage-green & white mural wall + sage side piers (strictly disjoint!)
  main.block(65.0, baseY + h / 2, -81.4, 13.9, h, 1.9, 0xffffff, mats.moominSageWall)
  main.block(58.6, baseY + h / 2, -78.46, 1.14, h, 3.76, 0xffffff, mats.moominSageWall)
  main.block(71.4, baseY + h / 2, -78.46, 1.14, h, 3.76, 0xffffff, mats.moominSageWall)
  // Warm stone-greige fascia bulkhead sealed flush to 32.72 ceiling!
  main.block(65.0, topY - 0.36, -76.55, 14.0, 0.72, 0.28, 0x9c948a, pbr.champagneLimestone)
  atlas.stamp('hero-moomin-fascia', 65.0, topY - 0.36, -76.38, 0)
  // Framed colorful MOOMIN SHOP OSAKA poster on West sage pier
  detail.block(58.6, y + 1.45, -76.54, 1.04, 1.48, 0.06, 0x222422, pbr.darkCharcoalFrame)
  atlas.stamp('hero-moomin-poster', 58.6, y + 1.45, -76.48, 0)
  // Black steel open shelving w/ warm gooseneck lamps lining East sage pier (x = 70.78)
  for (const sy of [y + 0.68, y + 1.18, y + 1.68, y + 2.18]) {
    detail.block(70.66, sy, -78.5, 0.24, 0.04, 3.4, 0xffffff, pbr.warmOak)
  }
  for (const lz of [-79.6, -78.5, -77.4]) {
    detail.block(70.58, y + 2.42, lz, 0.22, 0.14, 0.16, 0x1e2022, pbr.darkCharcoalFrame)
    detail.dot(70.56, y + 2.34, lz, 0.09, 0.06, 0.09, 0xfff0c8, glow)
  }

  // === 4. 3COINS+plus (NW Lobe, 8f_lucua_east_3coins_corridor.jpg) ===
  main.block(30.4, baseY + h / 2, -99.5, 19.9, h, 6.9, 0xf2f0eb, pbr.champagneLimestone)
  main.block(22.1, baseY + h / 2, -91.66, 3.32, h, 8.5, 0xeeece6, pbr.champagneLimestone)
  main.block(38.7, baseY + h / 2, -91.66, 3.32, h, 8.5, 0xeeece6, pbr.champagneLimestone)
  // Brushed silver illuminated fascia sealed flush to 32.72 ceiling!
  main.block(30.4, topY - 0.38, -87.4, 13.4, 0.76, 0.26, 0xb8bdc2, pbr.brushedAluminum)
  atlas.stamp('hero-3coins-fascia', 30.4, topY - 0.38, -87.24, 0)
  // Iconic bright lime-green (#A8BE38) floor boundary stripe across entrance threshold (proud of floor inlay!)
  main.block(30.4, y + 0.016, -86.85, 16.4, 0.004, 0.36, 0xa8be38, pbr.matteWhiteCeiling)

  // === 5. Francfranc (East Walk-In Flagship) ===
  main.block(109.0, y + 0.011, -62.2, 6.76, 0.004, 13.16, 0xf9f4f5, pbr.matteWhiteCeiling)
  main.block(114.0, baseY + h / 2, -62.9, 3.12, h, 14.5, 0xf6ecee, pbr.champagneLimestone)
  main.block(108.95, baseY + h / 2, -69.5, 6.68, h, 1.32, 0xf6ecee, pbr.champagneLimestone)
  // Blush-ivory & brushed-gold overhead portal valance facing West (x = 105.68, sealed flush to 32.72!)
  main.block(105.68, topY - 0.38, -62.2, 0.24, 0.76, 13.4, 0xf7edf0, pbr.champagneLimestone)
  main.block(105.68, topY - 0.78, -62.2, 0.28, 0.04, 13.4, 0xffffff, pbr.brushedBronze)
  atlas.stamp('hero-francfranc-fascia', 105.53, topY - 0.38, -62.2, -halfPi)
  // Backlit decorative lamp & cushion wall bays along x = 112.38 (shelves strictly disjoint at x <= 112.34)
  for (let lz = -67.2; lz <= -57.2; lz += 2.5) {
    main.block(112.38, y + 1.5, lz, 0.04, 2.1, 2.0, 0xfff2e6, glow)
    for (const sy of [y + 0.9, y + 1.5, y + 2.1]) {
      detail.block(112.26, sy, lz, 0.16, 0.04, 1.9, 0xffffff, pbr.brushedBronze)
    }
  }
}

function build9fLoftShowstopperLandmarks(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getUpperEastMats()
  const y = 33
  const ceilY = LUCUA_EAST_UPPER_CEIL_Y[y] // 38.62 (6.0 m loft!)
  const ceilTop = LUCUA_EAST_UPPER_CEIL_TOP[y] // 38.70
  const topY = ceilY - 0.004
  const baseY = y + 0.016
  const h = topY - baseY

  // === 1. LUCUA HALL (NW Lobe 315 m² Gallery, 9f_lucua_east_lucua_hall.jpg) ===
  // Luminous glossy white gallery floor & crisp pure-white loft ceiling
  main.block(30.4, y + 0.011, -94.6, 18.36, 0.004, 15.16, 0xffffff, mats.hallWhiteGallery)
  main.block(30.4, (ceilY + ceilTop) / 2, -94.6, 18.4, ceilTop - ceilY, 15.2, 0xfafbfc, pbr.matteWhiteCeiling)
  // Crisp white gallery perimeter walls w/ double white acoustic doors & stainless kickplates
  main.block(30.4, baseY + h / 2, -102.6, 19.9, h, 0.72, 0xf7f8fa, pbr.matteWhiteCeiling)
  main.block(20.8, baseY + h / 2, -94.78, 0.72, h, 14.8, 0xf7f8fa, pbr.matteWhiteCeiling)
  main.block(40.0, baseY + h / 2, -94.78, 0.72, h, 14.8, 0xf7f8fa, pbr.matteWhiteCeiling)
  for (const dz of [-98.2, -91.6]) {
    detail.block(21.22, y + 1.22, dz, 0.04, 2.4, 1.8, 0xe8ecef, pbr.brushedAluminum)
    detail.block(39.58, y + 1.22, dz, 0.04, 2.4, 1.8, 0xe8ecef, pbr.brushedAluminum)
  }
  // Signature rich reddish-teak (#8A3B1E) loft portal architrave spanning z = -86.95 (sealed flush to 38.62!)
  main.block(30.4, topY - 0.96, -86.95, 17.56, 1.92, 0.68, 0xffffff, mats.hallTeakWood)
  // Glowing pink LUCUA + white HALL 3D-style channel sign mounted cleanly on lower-center teak architrave
  atlas.stamp('hero-hall-portal', 32.8, topY - 1.34, -86.58, 0)
  // White gallery spotlight tracks & warm downlights suspended cleanly at y = 37.9
  for (const tz of [-99.4, -95.2, -91.0]) {
    detail.block(30.4, 37.95, tz, 16.4, 0.06, 0.08, 0xffffff, pbr.brushedAluminum)
    for (let tx = 23.2; tx <= 37.6; tx += 2.4) {
      detail.block(tx, 37.82, tz, 0.1, 0.18, 0.1, 0xf6f6f6, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
      detail.dot(tx, 37.7, tz, 0.08, 0.06, 0.08, 0xfff8e6, glow)
    }
  }

  // === 2. LUCUA Osaka LOFT (Massive SW Bright-Yellow 6.0 m Loft Flagship!) ===
  // Bright neutral terrazzo floor inlay inside LOFT court
  main.block(40.5, y + 0.011, -58.0, 36.16, 0.004, 7.56, 0xf2f1ed, pbr.matteWhiteCeiling)
  // Tall 5.56 m back & west perimeter shelving walls (strictly disjoint!)
  main.block(39.7, baseY + h / 2, -53.35, 38.5, h, 1.62, 0xf8f8f6, pbr.matteWhiteCeiling)
  main.block(21.4, baseY + h / 2, -57.8, 1.92, h, 7.08, 0xf8f8f6, pbr.matteWhiteCeiling)
  // Unmistakable Bright LOFT Yellow (#FFD400) tall loft portal fascia sealed flush to 38.62 ceiling!
  main.block(39.9, topY - 0.94, -61.7, 36.16, 1.88, 0.56, 0xffffff, mats.loftYellow)
  // Black architectural soffit reveal strip under yellow fascia
  main.block(39.9, topY - 1.92, -61.7, 36.16, 0.08, 0.6, 0x1a1a1c, pbr.darkCharcoalFrame)
  // Twin giant Loft wordmarks facing North promenade across the 36 m frontage
  atlas.stamp('hero-loft-portal', 31.2, topY - 0.92, -62.01, pi)
  atlas.stamp('hero-loft-portal', 48.8, topY - 0.92, -62.01, pi)
  // Glowing LOFT category headers along the tall rear wall (y = 36.75)
  for (const [cx, catId] of [
    [28.5, 'hero-loft-cat-1'],
    [40.0, 'hero-loft-cat-2'],
    [51.5, 'hero-loft-cat-3'],
  ] as const) {
    main.block(cx, 36.75, -54.22, 6.2, 0.64, 0.08, 0xffffff, mats.loftYellow)
    atlas.stamp(catId, cx, 36.75, -54.29, pi)
  }
  // Crisp 4000K continuous luminous loft light strips overhead inside LOFT
  for (let lx = 26.0; lx <= 55.0; lx += 5.8) {
    detail.block(lx, topY - 0.06, -58.0, 0.42, 0.06, 6.6, 0xfcfef8, glow)
  }

  // === 3. baseyard tokyo (North Walk-In Concrete Portal + Orange Crates, 9f_lucua_east_baseyard_tokyo.jpg) ===
  main.block(92.0, y + 0.011, -78.6, 25.16, 0.004, 4.36, 0xd8dad8, mats.baseyardDrywall)
  // Exposed cool-gray drywall back wall + dark concrete-mortar monolithic flanking piers (disjoint!)
  main.block(92.0, baseY + h / 2, -81.6, 27.9, h, 1.52, 0xffffff, mats.baseyardDrywall)
  main.block(78.7, baseY + h / 2, -78.6, 1.32, h, 4.32, 0xffffff, mats.baseyardConcrete)
  main.block(105.3, baseY + h / 2, -78.6, 1.32, h, 4.32, 0xffffff, mats.baseyardConcrete)
  // Tall dark concrete-mortar loft header beam spanning z = -76.55 (sealed flush to 38.62!)
  main.block(92.0, topY - 1.06, -76.55, 25.24, 2.12, 0.44, 0xffffff, mats.baseyardConcrete)
  atlas.stamp('hero-baseyard-portal', 96.4, topY - 1.24, -76.3, 0)
  // Iconic black square ベースヤード トーキョー emblem centered on exposed gray rear wall
  atlas.stamp('hero-baseyard-back', 94.3, y + 2.38, -80.8, 0)
  // Exposed white linear industrial LED ceiling tubes inside baseyard
  for (const lx of [84.5, 92.0, 99.5]) {
    detail.block(lx, 36.5, -78.6, 5.2, 0.06, 0.08, 0xffffff, glow)
  }

  // === 4. Starbucks Coffee 9F (South Walk-In Cafe between west9to10 & east9to10) ===
  main.block(66.3, y + 0.011, -58.7, 13.76, 0.004, 6.16, 0xd4ac7c, pbr.warmOak)
  // Back forest-green & cedar-slat espresso bar core (z ∈ [-55.6, -52.5])
  main.block(66.3, baseY + h / 2, -54.05, 13.72, h, 3.02, 0xffffff, mats.starbucksGreen)
  main.block(66.3, y + 0.56, -55.64, 12.6, 1.08, 0.36, 0xffffff, pbr.warmOak)
  // Tall timber & green loft header valance (sealed flush to 38.62!)
  main.block(66.3, topY - 0.94, -61.7, 13.72, 1.88, 0.28, 0xffffff, mats.starbucksGreen)
  atlas.stamp('hero-sbux-9f', 66.3, topY - 1.05, -61.87, pi)
  // Warm brass drum cafe pendants suspended cleanly above head height (y = 36.1)
  for (const px of [62.1, 65.9, 69.7]) {
    detail.pipe(px, topY - 0.04, -59.4, px, 36.32, -59.4, 0.02, 0x222426, steel)
    detail.block(px, 36.16, -59.4, 0.44, 0.28, 0.44, 0xffe4aa, glow, 0, 0, 0, cylGeo)
  }

  // === 5. Red LUCUA 9F Information Desk Alcove ===
  main.block(87.8, baseY + h / 2, -53.95, 8.72, h, 2.82, 0xf8f5f0, pbr.matteWhiteCeiling)
  main.block(87.8, topY - 0.94, -61.7, 8.72, 1.88, 0.28, 0xffffff, mats.infoCrimson)
  atlas.stamp('hero-info-9f', 87.8, topY - 1.05, -61.87, pi)
}

// ----------------------------------------------------------------------------
// 8. Main Export: lucuaEastUpperArt(scene)
// ----------------------------------------------------------------------------

export function lucuaEastUpperArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const updaters: ((p: Pos) => void)[] = []

  // Strictly <= 4 OscSignAtlas textures (<= 2048 x 1600):
  //   1) atlas7f, 2) atlas8f, 3) atlas9f, 4) atlasTransfer (shared by 6F & 10F!)
  const atlas7f = new OscSignAtlas({ name: 'LUCUA East 7F Atlas', atlasWidth: 2048, maxAtlasHeight: 1600, pxPerMeter: 155 })
  const atlas8f = new OscSignAtlas({ name: 'LUCUA East 8F Atlas', atlasWidth: 2048, maxAtlasHeight: 1600, pxPerMeter: 155 })
  const atlas9f = new OscSignAtlas({ name: 'LUCUA East 9F Atlas', atlasWidth: 2048, maxAtlasHeight: 1600, pxPerMeter: 155 })
  const atlasTransfer = new OscSignAtlas({ name: 'LUCUA East 6F/10F Escalator Atlas', atlasWidth: 2048, maxAtlasHeight: 512, pxPerMeter: 170 })

  const floorAtlases: Record<LucuaEastUpperFloorY, OscSignAtlas> = {
    26: atlas7f,
    29.5: atlas8f,
    33: atlas9f,
  }

  // --- Register 7F Hero, Portal, Guide & Escalator Panels ---
  atlas7f
    .addPanel(
      'hero-ur-marquee',
      5.2,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#26282a'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255, 255, 255, 0.9)'
        c.shadowBlur = 10
        label(c, 'URBAN RESEARCH Store', w * 0.5, h * 0.53, h * 0.52, '#ffffff', 760, 'center', w * 0.9)
        c.shadowBlur = 0
      },
      { texts: ['URBAN RESEARCH Store'] },
    )
    .addPanel(
      'hero-ur-pillar',
      1.52,
      2.2,
      (c, w, h) => {
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, w, h)
        label(c, 'U R', w * 0.5, h * 0.44, h * 0.24, '#244894', 860, 'center', w * 0.8)
        label(c, 'URBAN RESEARCH', w * 0.5, h * 0.62, h * 0.068, '#38548c', 700, 'center', w * 0.86)
        label(c, 'Store', w * 0.5, h * 0.72, h * 0.072, '#38548c', 640, 'center', w * 0.6)
      },
      { texts: ['UR', 'URBAN RESEARCH Store'] },
    )
    .addPanel(
      'hero-wired-sign',
      5.2,
      0.62,
      (c, w, h) => {
        c.fillStyle = '#2e2c2a'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d8a836'
        c.fillRect(0, h - 6, w, 6)
        label(c, 'W I R E D   C A F E', w * 0.5, h * 0.44, h * 0.46, '#fff4d8', 820, 'center', w * 0.86)
        label(c, 'COFFEE · DINING · ATRIUM LOUNGE · LUCUA 7F', w * 0.5, h * 0.8, h * 0.18, '#e2c484', 600, 'center', w * 0.88)
      },
      { texts: ['WIRED CAFE'] },
    )
    .addPanel('portal-7f-bridge', 3.6, 0.48, drawBridgePortalBanner, { texts: ['7F Atrium Bridge', 'LUCUA 1100'] })
    .addPanel(
      'guide-7f',
      2.2,
      1.3,
      (c, w, h) =>
        drawUpperFloorGuide(c, w, h, '7F', "MEN'S & UNISEX SELECT · WIRED CAFE", [
          'URBAN RESEARCH (NW)',
          'WIRED CAFE (SW)',
          "FREAK'S STORE MEN'S",
          'SALOMON STORE (NE)',
          'STUDIOUS MENS (E)',
          'FRED PERRY · Lee',
          'HARE · MAISON SPECIAL',
          'WASH · POKER FACE',
        ]),
      { texts: ['LUCUA 7F', 'URBAN RESEARCH', 'WIRED CAFE'] },
    )
    .addPanel(
      'esc-7f-to-6f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '6F', 'プラザ・サンリオハウス', 'PLAZA · sanrio house', 'down'),
      { texts: ['6F', 'PLAZA'] },
    )
    .addPanel(
      'esc-7f-to-8f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '8F', '無印良品・どんぐり共和国', 'MUJI · Donguri · Francfranc', 'up'),
      { texts: ['8F', 'MUJI'] },
    )
    .addPanel(
      'esc-7f-self',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '7F', 'ワイアードカフェ・アーバンリサーチ', 'WIRED CAFE · URBAN RESEARCH', 'up'),
      { texts: ['7F', 'WIRED CAFE'] },
    )

  // --- Register 8F Hero, Guide & Escalator Panels ---
  atlas8f
    .addPanel(
      'hero-muji-fascia',
      6.4,
      0.66,
      (c, w, h) => {
        c.fillStyle = '#cfc7bc'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#e8e3dc'
        c.fillRect(0, h - 6, w, 6)
        label(c, '無印良品   M U J I', w * 0.5, h * 0.46, h * 0.48, '#2d2a26', 760, 'center', w * 0.84)
        label(c, 'APPAREL · SKINCARE · DAILY ESSENTIALS', w * 0.5, h * 0.82, h * 0.17, '#645d55', 560, 'center', w * 0.86)
      },
      { texts: ['無印良品', 'MUJI'] },
    )
    .addPanel(
      'hero-muji-wall',
      3.0,
      0.42,
      (c, w, h) => {
        c.fillStyle = '#cfc7bc'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255, 255, 255, 0.92)'
        c.shadowBlur = 10
        label(c, '無 印 良 品', w * 0.5, h * 0.54, h * 0.56, '#ffffff', 780, 'center', w * 0.84)
        c.shadowBlur = 0
      },
      { texts: ['無印良品'] },
    )
    .addPanel(
      'hero-donguri-fascia',
      6.4,
      0.68,
      (c, w, h) => {
        // Rustic cedar fascia w/ glowing green logo & soot sprites (8f_lucua_east_donguri_ghibli.jpg)
        c.fillStyle = '#7b4a26'
        c.fillRect(0, 0, w, h)
        for (let x = 0; x < w; x += 64) {
          c.fillStyle = 'rgba(54, 28, 12, 0.35)'
          c.fillRect(x, 0, 2, h)
        }
        // Soot sprites (Makkuro Kurosuke) peeking on left & right
        for (const sx of [w * 0.14, w * 0.2, w * 0.85]) {
          const sy = h * 0.52
          const r = h * 0.19
          c.fillStyle = '#181818'
          c.beginPath()
          c.arc(sx, sy, r, 0, pi * 2)
          c.fill()
          for (const ex of [-r * 0.34, r * 0.34]) {
            c.fillStyle = '#ffffff'
            c.beginPath()
            c.arc(sx + ex, sy - r * 0.08, r * 0.3, 0, pi * 2)
            c.fill()
            c.fillStyle = '#121212'
            c.beginPath()
            c.arc(sx + ex, sy - r * 0.08, r * 0.12, 0, pi * 2)
            c.fill()
          }
        }
        c.shadowColor = 'rgba(84, 224, 96, 0.85)'
        c.shadowBlur = 10
        label(c, 'ジブリがいっぱい どんぐり共和国', w * 0.52, h * 0.48, h * 0.4, '#88f27c', 820, 'center', w * 0.58)
        c.shadowBlur = 0
        label(c, 'DONGURI REPUBLIC · STUDIO GHIBLI', w * 0.52, h * 0.82, h * 0.16, '#f6e8cc', 620, 'center', w * 0.54)
      },
      { texts: ['ジブリがいっぱい どんぐり共和国', 'Donguri Republic'] },
    )
    .addPanel(
      'hero-donguri-kiki',
      3.8,
      0.62,
      (c, w, h) => {
        c.fillStyle = '#1f5b42'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#248854'
        c.fillRect(0, h - 6, w, 6)
        label(c, 'グーチョキパン店', w * 0.5, h * 0.4, h * 0.44, '#f8f0d8', 780, 'center', w * 0.88)
        label(c, "KIKI'S BAKERY", w * 0.5, h * 0.78, h * 0.24, '#c4e6d2', 640, 'center', w * 0.84)
      },
      { texts: ['グーチョキパン店', "KIKI'S BAKERY"] },
    )
    .addPanel(
      'hero-moomin-fascia',
      5.6,
      0.62,
      (c, w, h) => {
        c.fillStyle = '#9c948a'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255, 250, 236, 0.85)'
        c.shadowBlur = 10
        label(c, 'MOOMIN SHOP', w * 0.5, h * 0.46, h * 0.5, '#1e201e', 840, 'center', w * 0.84)
        c.shadowBlur = 0
        label(c, 'OSAKA · LUCUA 8F', w * 0.5, h * 0.82, h * 0.18, '#f4efe6', 640, 'center', w * 0.6)
      },
      { texts: ['MOOMIN SHOP OSAKA'] },
    )
    .addPanel(
      'hero-moomin-poster',
      0.96,
      1.38,
      (c, w, h) => {
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#4b5d4e'
        c.fillRect(0, 0, w, h * 0.18)
        label(c, 'MOOMIN SHOP', w * 0.5, h * 0.1, h * 0.08, '#ffffff', 780, 'center', w * 0.88)
        // Bright geometric Nordic color accent circles
        const patches: readonly [number, number, string][] = [
          [0.28, 0.42, '#e86898'],
          [0.72, 0.38, '#58b4e4'],
          [0.5, 0.56, '#f4d434'],
          [0.3, 0.72, '#62b478'],
        ]
        for (const [px, py, col] of patches) {
          c.fillStyle = col
          c.beginPath()
          c.arc(w * px, h * py, w * 0.15, 0, pi * 2)
          c.fill()
        }
        // Iconic white Moomin silhouette center
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.ellipse(w * 0.5, h * 0.56, w * 0.18, h * 0.16, 0, 0, pi * 2)
        c.fill()
        label(c, 'OSAKA · LUCUA 8F', w * 0.5, h * 0.9, h * 0.055, '#4b5d4e', 700, 'center', w * 0.86)
      },
      { texts: ['MOOMIN SHOP OSAKA'] },
    )
    .addPanel(
      'hero-3coins-fascia',
      5.6,
      0.64,
      (c, w, h) => {
        c.fillStyle = '#9aa0a6'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#a8be38'
        c.fillRect(0, h - 7, w, 7)
        c.shadowColor = 'rgba(255, 255, 255, 0.95)'
        c.shadowBlur = 12
        label(c, '3COINS+plus', w * 0.5, h * 0.48, h * 0.56, '#ffffff', 860, 'center', w * 0.84)
        c.shadowBlur = 0
      },
      { texts: ['3COINS+plus'] },
    )
    .addPanel(
      'hero-francfranc-fascia',
      5.6,
      0.64,
      (c, w, h) => {
        c.fillStyle = '#f7edf0'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d6a468'
        c.fillRect(0, 0, w, 6)
        label(c, 'Francfranc', w * 0.5, h * 0.46, h * 0.52, '#242024', 760, 'center', w * 0.84)
        label(c, 'INTERIOR · LIGHTING · GIFT · LUCUA 8F', w * 0.5, h * 0.82, h * 0.17, '#8e7076', 580, 'center', w * 0.88)
      },
      { texts: ['Francfranc'] },
    )
    .addPanel(
      'guide-8f',
      2.2,
      1.3,
      (c, w, h) =>
        drawUpperFloorGuide(c, w, h, '8F', 'LIFESTYLE · MUJI · GHIBLI · FRANCFRANC', [
          '無印良品 MUJI (SW)',
          'どんぐり共和国 (S)',
          'Francfranc (E)',
          '3COINS+plus (NW)',
          'MOOMIN SHOP (N)',
          'LUSH · OWNDAYS',
          'MARKS&WEB · Miffy',
          '8F Baby Room (SE)',
        ]),
      { texts: ['LUCUA 8F', 'MUJI', 'Francfranc'] },
    )
    .addPanel(
      'esc-8f-to-7f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '7F', 'ワイアードカフェ・アーバンリサーチ', 'WIRED CAFE · URBAN RESEARCH', 'down'),
      { texts: ['7F', 'WIRED CAFE'] },
    )
    .addPanel(
      'esc-8f-to-9f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '9F', 'ロフト・ルクアホール・ベースヤード', 'LOFT · LUCUA HALL · baseyard', 'up'),
      { texts: ['9F', 'LOFT'] },
    )
    .addPanel(
      'esc-8f-self',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '8F', '無印良品・どんぐり共和国', 'MUJI · Donguri · Francfranc', 'up'),
      { texts: ['8F', 'MUJI'] },
    )

  // --- Register 9F Hero, Exhibition, Guide & Escalator Panels ---
  atlas9f
    .addPanel(
      'hero-loft-portal',
      7.2,
      1.12,
      (c, w, h) => {
        // Unmistakable bright LOFT yellow (#FFD400) + bold black Loft wordmark
        c.fillStyle = '#ffd400'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#141414'
        c.fillRect(0, h - 10, w, 10)
        label(c, 'Loft', w * 0.34, h * 0.52, h * 0.72, '#141414', 900, 'center', w * 0.44)
        label(c, 'LUCUA OSAKA LOFT', w * 0.72, h * 0.42, h * 0.24, '#1a1a1a', 780, 'center', w * 0.44)
        label(c, 'ルクア大阪ロフト · STATIONERY · BEAUTY · HOME', w * 0.72, h * 0.72, h * 0.16, '#3a3414', 620, 'center', w * 0.46)
      },
      { texts: ['Loft', 'LUCUA Osaka LOFT'] },
    )
    .addPanel(
      'hero-loft-cat-1',
      6.0,
      0.6,
      (c, w, h) => {
        c.fillStyle = '#ffd400'
        c.fillRect(0, 0, w, h)
        label(c, 'STATIONERY  ·  文具', w * 0.5, h * 0.53, h * 0.52, '#141414', 820, 'center', w * 0.88)
      },
      { texts: ['STATIONERY'] },
    )
    .addPanel(
      'hero-loft-cat-2',
      6.0,
      0.6,
      (c, w, h) => {
        c.fillStyle = '#ffd400'
        c.fillRect(0, 0, w, h)
        label(c, 'HEALTH & BEAUTY  ·  コスメ', w * 0.5, h * 0.53, h * 0.5, '#141414', 820, 'center', w * 0.88)
      },
      { texts: ['HEALTH & BEAUTY'] },
    )
    .addPanel(
      'hero-loft-cat-3',
      6.0,
      0.6,
      (c, w, h) => {
        c.fillStyle = '#ffd400'
        c.fillRect(0, 0, w, h)
        label(c, 'HOME & VARIETY  ·  生活雑貨', w * 0.5, h * 0.53, h * 0.5, '#141414', 820, 'center', w * 0.88)
      },
      { texts: ['HOME & VARIETY'] },
    )
    .addPanel(
      'hero-hall-portal',
      6.2,
      0.86,
      (c, w, h) => {
        // Reddish-teak architrave backing w/ iconic pink LUCUA + pure-white HALL 3D letters (9f_lucua_east_lucua_hall.jpg)
        c.fillStyle = '#8a3b1e'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255, 110, 165, 0.7)'
        c.shadowBlur = 10
        label(c, 'L U C U A', w * 0.34, h * 0.54, h * 0.62, '#ff6ea4', 840, 'center', w * 0.52)
        c.shadowColor = 'rgba(255, 255, 255, 0.8)'
        label(c, 'H A L L', w * 0.74, h * 0.54, h * 0.62, '#ffffff', 720, 'center', w * 0.38)
        c.shadowBlur = 0
      },
      { texts: ['LUCUA HALL'] },
    )
    .addPanel(
      'hero-hall-art-1',
      3.8,
      1.6,
      (c, w, h) => {
        c.fillStyle = '#f8f6f2'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#c8346a'
        c.fillRect(w * 0.06, h * 0.12, w * 0.24, h * 0.76)
        c.fillStyle = '#ffd400'
        c.beginPath()
        c.arc(w * 0.28, h * 0.5, h * 0.26, 0, pi * 2)
        c.fill()
        label(c, 'OSAKA WINTER EXHIBITION 2026', w * 0.64, h * 0.34, h * 0.12, '#8a3b1e', 760, 'center', w * 0.6)
        label(c, 'LUCUA HALL  9F', w * 0.64, h * 0.56, h * 0.2, '#222428', 840, 'center', w * 0.6)
        label(c, 'DESIGN · ART · POP-UP GALLERY', w * 0.64, h * 0.76, h * 0.1, '#66625e', 600, 'center', w * 0.6)
      },
      { texts: ['LUCUA HALL 9F'] },
    )
    .addPanel(
      'hero-hall-art-2',
      3.8,
      1.6,
      (c, w, h) => {
        c.fillStyle = '#1e242c'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#48a4d4'
        c.fillRect(w * 0.06, h * 0.14, w * 0.88, h * 0.08)
        c.fillStyle = '#f28246'
        c.fillRect(w * 0.06, h * 0.78, w * 0.88, h * 0.08)
        label(c, 'UMEDA CREATIVE MARKET', w * 0.5, h * 0.44, h * 0.17, '#ffffff', 800, 'center', w * 0.84)
        label(c, '2026.12 · LUCUA OSAKA 9F EVENT SPACE', w * 0.5, h * 0.64, h * 0.1, '#d8e4ec', 600, 'center', w * 0.84)
      },
      { texts: ['UMEDA CREATIVE MARKET'] },
    )
    .addPanel(
      'hero-baseyard-portal',
      6.4,
      0.86,
      (c, w, h) => {
        c.fillStyle = '#5a5c5b'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255, 255, 255, 0.9)'
        c.shadowBlur = 12
        label(c, 'baseyard tokyo', w * 0.5, h * 0.53, h * 0.54, '#ffffff', 760, 'center', w * 0.86)
        c.shadowBlur = 0
      },
      { texts: ['baseyard tokyo'] },
    )
    .addPanel(
      'hero-baseyard-back',
      4.4,
      1.5,
      (c, w, h) => {
        c.fillStyle = '#c8cacc'
        c.fillRect(0, 0, w, h)
        // Iconic matte-black square Japanese logo box centered above lowercase text (9f_lucua_east_baseyard_tokyo.jpg)
        const bx = w * 0.5 - h * 0.24
        c.fillStyle = '#181a1c'
        c.fillRect(bx, h * 0.12, h * 0.48, h * 0.46)
        label(c, 'ベースヤード', w * 0.5, h * 0.28, h * 0.11, '#ffffff', 760, 'center', h * 0.42)
        label(c, 'トーキョー', w * 0.5, h * 0.44, h * 0.11, '#ffffff', 760, 'center', h * 0.42)
        label(c, 'baseyard tokyo', w * 0.5, h * 0.78, h * 0.18, '#1a1c1e', 780, 'center', w * 0.82)
      },
      { texts: ['ベースヤード トーキョー', 'baseyard tokyo'] },
    )
    .addPanel(
      'hero-sbux-9f',
      5.8,
      0.82,
      (c, w, h) => {
        c.fillStyle = '#1e4d3b'
        c.fillRect(0, 0, w, h)
        // Iconic green siren circular medallion on left
        c.fillStyle = '#00704a'
        c.beginPath()
        c.arc(h * 0.58, h * 0.5, h * 0.36, 0, pi * 2)
        c.fill()
        c.strokeStyle = '#ffffff'
        c.lineWidth = 4
        c.stroke()
        label(c, '★', h * 0.58, h * 0.52, h * 0.36, '#ffffff', 800, 'center')
        label(c, 'STARBUCKS COFFEE', w * 0.57, h * 0.42, h * 0.42, '#ffffff', 820, 'center', w * 0.72)
        label(c, 'LUCUA 9F LOFT CAFE', w * 0.57, h * 0.78, h * 0.2, '#cbe4d8', 600, 'center', w * 0.68)
      },
      { texts: ['STARBUCKS COFFEE'] },
    )
    .addPanel(
      'hero-info-9f',
      5.2,
      0.82,
      (c, w, h) => {
        c.fillStyle = '#c81e4b'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.arc(h * 0.58, h * 0.5, h * 0.34, 0, pi * 2)
        c.fill()
        label(c, '?', h * 0.58, h * 0.53, h * 0.46, '#c81e4b', 900, 'center')
        label(c, 'Information  ·  インフォメーション', w * 0.58, h * 0.42, h * 0.34, '#ffffff', 800, 'center', w * 0.74)
        label(c, 'LUCUA 9F VISITOR DESK & TAX-FREE', w * 0.58, h * 0.78, h * 0.19, '#ffe2ec', 600, 'center', w * 0.74)
      },
      { texts: ['Information', 'インフォメーション'] },
    )
    .addPanel(
      'guide-9f',
      2.2,
      1.3,
      (c, w, h) =>
        drawUpperFloorGuide(c, w, h, '9F', 'LOFT · LUCUA HALL · BASEYARD TOKYO', [
          'LUCUA Osaka LOFT (SW)',
          'LUCUA HALL (NW)',
          'baseyard tokyo (N)',
          'Starbucks 9F (S)',
          'Yogibo Store (N)',
          'BIRTHDAY BAR (N)',
          'Tom & Jerry · Info',
          '10F LUCUA Dining ↑',
        ]),
      { texts: ['LUCUA 9F', 'LOFT', 'LUCUA HALL', 'baseyard tokyo'] },
    )
    .addPanel(
      'esc-9f-to-8f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '8F', '無印良品・どんぐり共和国', 'MUJI · Donguri · Francfranc', 'down'),
      { texts: ['8F', 'MUJI'] },
    )
    .addPanel(
      'esc-9f-to-10f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '10F', 'ルクアダイニング・レストラン街', 'LUCUA Dining · 10F Restaurants', 'up'),
      { texts: ['10F', 'LUCUA Dining'] },
    )
    .addPanel(
      'esc-9f-self',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '9F', 'ロフト・ルクアホール・ベースヤード', 'LOFT · LUCUA HALL · baseyard', 'up'),
      { texts: ['9F', 'LOFT'] },
    )

  // --- Register 4th Packed Atlas: 6F Lower & 10F Upper Escalator Transfer Blades ---
  atlasTransfer
    .addPanel(
      'esc-6f-to-7f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '7F', 'ワイアードカフェ・アーバンリサーチ', 'WIRED CAFE · URBAN RESEARCH', 'up'),
      { texts: ['7F', 'WIRED CAFE'] },
    )
    .addPanel(
      'esc-6f-self',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '6F', 'プラザ・サンリオハウス', 'PLAZA · sanrio house', 'down'),
      { texts: ['6F', 'PLAZA'] },
    )
    .addPanel(
      'esc-10f-to-9f',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '9F', 'ロフト・ルクアホール・ベースヤード', 'LOFT · LUCUA HALL · baseyard', 'down'),
      { texts: ['9F', 'LOFT'] },
    )
    .addPanel(
      'esc-10f-self',
      2.4,
      0.44,
      (c, w, h) => drawUpperEscalatorBlade(c, w, h, '10F', 'ルクアダイニング・レストラン街', 'LUCUA Dining · 10F Restaurants', 'up'),
      { texts: ['10F', 'LUCUA Dining'] },
    )

  // Create independently culled groups for 6F transfer, 7F, 8F, 9F, and 10F transfer
  const floor6Group = new T.Group()
  floor6Group.name = 'LUCUA East 6F->7F Escalator Wells'
  const floor10Group = new T.Group()
  floor10Group.name = 'LUCUA East 9F->10F Escalator Landings'
  scene.add(floor6Group, floor10Group)
  const batch6 = new Batch(floor6Group)
  const batch10 = new Batch(floor10Group)

  const floorLayers = new Map<
    LucuaEastUpperFloorY,
    { mainGroup: T.Group; detailGroup: T.Group; main: Batch; detail: Batch }
  >()
  for (const y of [26, 29.5, 33] as const) {
    const mainGroup = new T.Group()
    mainGroup.name = `LUCUA East y=${y} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `LUCUA East y=${y} Details`
    scene.add(mainGroup, detailGroup)
    floorLayers.set(y, {
      mainGroup,
      detailGroup,
      main: new Batch(mainGroup),
      detail: new Batch(detailGroup),
    })

    registerStandardShopPanels(
      floorAtlases[y],
      lucuaEastUpperShops.filter((s) => s.y === y),
    )
  }

  // Build 7F, 8F, 9F interiors, ceilings, perimeter walls, shops, fixtures & hero showpieces
  for (const y of [26, 29.5, 33] as const) {
    const { main, detail } = floorLayers.get(y)!
    const atlas = floorAtlases[y]

    buildUpperFloorInlay(main, y)
    buildUpperCeilingAndLighting(main, detail, y)
    buildUpperPerimeterWalls(main, y)

    for (const s of lucuaEastUpperShops.filter((shop) => shop.y === y)) {
      if (HERO_SKIP_STANDARD.has(s.theme)) continue
      buildUpperStandardShop(main, detail, atlas, s)
    }

    buildUpperFixtures(
      main,
      detail,
      lucuaEastUpperFixtures.filter((f) => f.y === y),
      atlas,
    )

    if (y === 26) {
      build7fUrbanResearchAndWiredLandmarks(main, detail, atlas)
      // 7F Atrium bridge portal wayfinding header strictly above 2.45 m (clears y=27.22 test ray!)
      main.block(20.42, 28.86, -68.4, 0.1, 0.56, 3.7, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('portal-7f-bridge', 20.5, 28.86, -68.4, halfPi)
      // 7F Floor Guide board near Carillon Lift East Foyer (x = 115.62, z = -78.8)
      main.block(115.62, 27.6, -78.8, 0.08, 1.38, 2.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('guide-7f', 115.55, 27.6, -78.8, -halfPi)
    } else if (y === 29.5) {
      build8fFlagshipLandmarks(main, detail, atlas)
      main.block(115.62, 31.1, -78.8, 0.08, 1.38, 2.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('guide-8f', 115.55, 31.1, -78.8, -halfPi)
    } else {
      build9fLoftShowstopperLandmarks(main, detail, atlas)
      main.block(115.62, 34.85, -78.8, 0.08, 1.38, 2.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('guide-9f', 115.55, 34.85, -78.8, -halfPi)
    }
  }

  // Attach all 8 paired escalator well collars, upper balustrades & bilingual hanging blades
  // Flush 6F transfer stamps first, then 10F transfer stamps so atlasTransfer emits 2 independently culled meshes from 1 texture!
  for (const e of lucuaEastUpperEscalators.filter((esc) => esc.fromY === 22)) {
    buildUpperEscalatorWell(
      batch6,
      floorLayers.get(26)!.main,
      e,
      LUCUA_EAST_CEIL_Y[22],
      26,
      LUCUA_EAST_UPPER_CEIL_Y[26],
      atlasTransfer,
      atlas7f,
      'esc-6f-to-7f',
      'esc-6f-self',
      'esc-7f-to-6f',
      'esc-7f-self',
    )
  }
  atlasTransfer.flush(floor6Group, 95)

  for (const e of lucuaEastUpperEscalators.filter((esc) => esc.fromY === 26)) {
    buildUpperEscalatorWell(
      floorLayers.get(26)!.main,
      floorLayers.get(29.5)!.main,
      e,
      LUCUA_EAST_UPPER_CEIL_Y[26],
      29.5,
      LUCUA_EAST_UPPER_CEIL_Y[29.5],
      atlas7f,
      atlas8f,
      'esc-7f-to-8f',
      'esc-7f-self',
      'esc-8f-to-7f',
      'esc-8f-self',
    )
  }

  for (const e of lucuaEastUpperEscalators.filter((esc) => esc.fromY === 29.5)) {
    buildUpperEscalatorWell(
      floorLayers.get(29.5)!.main,
      floorLayers.get(33)!.main,
      e,
      LUCUA_EAST_UPPER_CEIL_Y[29.5],
      33,
      LUCUA_EAST_UPPER_CEIL_Y[33],
      atlas8f,
      atlas9f,
      'esc-8f-to-9f',
      'esc-8f-self',
      'esc-9f-to-8f',
      'esc-9f-self',
    )
  }

  for (const e of lucuaEastUpperEscalators.filter((esc) => esc.fromY === 33)) {
    buildUpperEscalatorWell(
      floorLayers.get(33)!.main,
      batch10,
      e,
      LUCUA_EAST_UPPER_CEIL_Y[33],
      39,
      43.2,
      atlas9f,
      atlasTransfer,
      'esc-9f-to-10f',
      'esc-9f-self',
      'esc-10f-to-9f',
      'esc-10f-self',
    )
  }
  atlasTransfer.flush(floor10Group, 95)

  // Finish all geometry batches, flush 7F–9F atlases & register strict per-floor culling
  batch6.finish(95)
  batch10.finish(95)
  updaters.push(
    oscFloorVisibility({
      floorY: LUCUA_EAST_6F_Y,
      x0: 42,
      x1: 106,
      z0: -76,
      z1: -67,
      pad: 65,
      dy: 4.8,
      detailPad: 45,
      detailDy: 3.6,
    }).attach(floor6Group),
    oscFloorVisibility({
      floorY: LUCUA_EAST_10F_Y,
      x0: 38,
      x1: 98,
      z0: -70,
      z1: -61,
      pad: 65,
      dy: 4.8,
      detailPad: 45,
      detailDy: 3.6,
    }).attach(floor10Group),
  )

  for (const y of [26, 29.5, 33] as const) {
    const { mainGroup, detailGroup, main, detail } = floorLayers.get(y)!
    main.finish(95)
    detail.finish(65)
    floorAtlases[y].flush(mainGroup, 95)
    // 9F uses dy=6.8, detailDy=5.6 for the 6.0 m loft ceiling!
    const dy = y === 33 ? 6.8 : 4.8
    const detailDy = y === 33 ? 5.6 : 3.6
    updaters.push(
      oscFloorVisibility({
        floorY: y,
        x0: 20.0,
        x1: 116.0,
        z0: -103.5,
        z1: -52.0,
        pad: 65,
        dy,
        detailPad: 45,
        detailDy,
      }).attach(mainGroup, detailGroup),
    )
  }

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
