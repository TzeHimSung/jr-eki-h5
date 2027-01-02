import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
import { addPlenumBulkhead, archPlasterMat } from '../../station/plenumKit.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import type { Ink } from '../../signage/index.ts'
import {
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { NORTH_TOWER_C_RING, northWing } from './gfoCoreLayout.ts'
import {
  GFO_IC_1F_ARRIVAL_COURT_BOX,
  GFO_IC_1F_CEILING,
  GFO_IC_1F_OVAL_CENTER,
  GFO_IC_1F_STRESSED_BOX,
  GFO_IC_1F_Y,
  GFO_IC_1F_ZONE_BOX,
  GFO_IC_20F_CEILING,
  GFO_IC_20F_INSET_BOX,
  GFO_IC_20F_OVAL_CENTER,
  GFO_IC_20F_Y,
  GFO_IC_20F_ZONES,
  GFO_IC_2F_Y,
  GFO_IC_LIFT_HOLE_UV,
  gfoIc1fFixtures,
  gfoIc20fFixtures,
  gfoIc2fFixtures,
  icBoxToRingUV,
  icNorthToWorld,
  type GfoIcFixtureSpec,
} from './gfoInterContinentalLayout.ts'

// ============================================================================
// Phase 5A — InterContinental Hotel Osaka 4K Architectural & Interior Art
//   (1F Grand Arrival Lobby & STRESSED Patisserie + 2F Shuttle Portal Surround
//    + 20F Sky Lobby "Water & Light", 3-60 Lounge, NOKA Roast & Grill,
//      Pierre Michelin 1-Star French & adee Lounge & Bar)
//
// 4K Rendering, Shader, VRAM & Coplanar Guardrails:
//   - ZERO new custom onBeforeCompile WebGL shaders (`resident === 124`):
//     strictly uses MeshStandardMaterial + procedural CanvasTexture +
//     oscRetailPbr() + 2 packed FrontSide OscSignAtlas sheets (<= 2048x1600).
//   - ZERO DoubleSide materials on ANY mesh (strictly FrontSide everywhere!).
//   - Strictly disjoint vertical strata (>= 10 mm on floor inlays, >= 40 mm on
//     ceiling coffers) -> ZERO coplanar faces or Z-fighting!
//   - Every chair, stool & table leg grounded cleanly to y + 0.03..0.048!
//   - Pale bleached amber oak in STRESSED (desaturated, never orange!).
//   - Every ceiling coffer & troffer strictly clear of interContinentalLift!
//   - Clean resource lifecycle via onResetArt() + releaseDrawingSurface().
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const sides = [-1, 1] as const

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 36)
const orbGeo = new T.SphereGeometry(0.5, 14, 10)
const rockGeo = new T.DodecahedronGeometry(0.5, 1)
const leafClusterGeo = new T.DodecahedronGeometry(0.5, 0)
const torusUnitGeo = new T.TorusGeometry(1, 0.036, 12, 64)
const torusGlowGeo = new T.TorusGeometry(1, 0.022, 10, 64)

const ownedGeos: T.BufferGeometry[] = []

function trackGeo<G extends T.BufferGeometry>(g: G): G {
  ownedGeos.push(g)
  return g
}

// ----------------------------------------------------------------------------
// 1. Cached Procedural PBR Material Palette (Strictly FrontSide, Disposed Cleanly)
// ----------------------------------------------------------------------------

interface IcMats {
  readonly darkCobble: T.MeshStandardMaterial
  readonly paleLimestone: T.MeshStandardMaterial
  readonly frostedBacklit: T.MeshStandardMaterial
  readonly splitGranite: T.MeshStandardMaterial
  readonly darkEmperador: T.MeshStandardMaterial
  readonly brassTintedGlass: T.MeshStandardMaterial
  readonly paleBleachedOak: T.MeshStandardMaterial
  readonly travertineHoriz: T.MeshStandardMaterial
  readonly creamLightbox: T.MeshStandardMaterial
  readonly creamMarble: T.MeshStandardMaterial
  readonly walnutRich: T.MeshStandardMaterial
  readonly waveCarpet360: T.MeshStandardMaterial
  readonly espressoVelvet: T.MeshStandardMaterial
  readonly royalPurpleVelvet: T.MeshStandardMaterial
  readonly amberBacklit: T.MeshStandardMaterial
  readonly splitLimestone: T.MeshStandardMaterial
  readonly pierreTerrazzo: T.MeshStandardMaterial
  readonly ivoryFabric: T.MeshStandardMaterial
  readonly vermilionCove: T.MeshStandardMaterial
  readonly blackGoldMarble: T.MeshStandardMaterial
  readonly adeeDarkRug: T.MeshStandardMaterial
  readonly backlitOnyx: T.MeshStandardMaterial
  readonly crushedCrystal: T.MeshStandardMaterial
  readonly blackLeather: T.MeshStandardMaterial
  readonly mapleCrimson: T.MeshStandardMaterial
  readonly mapleAutumn: T.MeshStandardMaterial
  readonly boulderStone: T.MeshStandardMaterial
  readonly acrylicRibbedLed: T.MeshStandardMaterial
  readonly warmSoffit: T.MeshStandardMaterial
  readonly darkSoffit: T.MeshStandardMaterial
  readonly stripeFabric: T.MeshStandardMaterial
  readonly hearthGlow: T.MeshStandardMaterial
}

let cachedMats: IcMats | null = null

function makeDarkCobbleTex() {
  const rng = random(55101)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#252729'
    c.fillRect(0, 0, 256, 256)
    const tones = ['#2c2f32', '#34383b', '#272a2d', '#3a3e42', '#2e3135']
    const s = 16
    for (let r = 0; r < 16; r++) {
      const off = (r % 2) * 8
      for (let col = -1; col < 17; col++) {
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(col * s + off + 1.2, r * s + 1.2, s - 2.4, s - 2.4)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(9, 10)
  return tex
}

function makeFrostedBacklitTex() {
  const tex = canvas(256, 256, (c) => {
    // Warm cream-gold upward gradient matching 1f_intercontinental_entrance_takeuchi_02.jpg!
    const gr = c.createLinearGradient(0, 256, 0, 0)
    gr.addColorStop(0, '#fff4d4')
    gr.addColorStop(0.28, '#f0e2be')
    gr.addColorStop(0.68, '#b8b6a8')
    gr.addColorStop(1, '#7a7c75')
    c.fillStyle = gr
    c.fillRect(0, 0, 256, 256)
    // Vertical frosted-glass mullion bands & staggered horizontal transoms
    for (let i = 0; i < 6; i++) {
      const x = i * (256 / 6)
      c.fillStyle = '#2b2d2c'
      c.fillRect(x, 0, 6, 256)
      const hy = 56 + ((i * 73) % 140)
      c.fillRect(x, hy, 256 / 6, 4)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 1)
  return tex
}

function makePaleBleachedOakTex() {
  const rng = random(55102)
  // Desaturated pale bleached amber oak (NEVER oversaturated orange!)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#c4ac8a'
    c.fillRect(0, 0, 256, 256)
    const shades = ['#c8b190', '#bfa683', '#d0ba9a', '#b89f7c', '#c5ad8c']
    const rows = 10
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      c.fillStyle = shades[Math.floor(rng() * shades.length)]
      c.fillRect(0, r * rh + 1, 256, rh - 1.8)
      c.fillStyle = 'rgba(72, 54, 36, 0.14)'
      c.fillRect(0, r * rh, 256, 1.2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(8, 10)
  return tex
}

function makeTravertineHorizTex() {
  const rng = random(55103)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#d3c1a6'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 4) {
      const v = rng()
      c.fillStyle =
        v < 0.35
          ? 'rgba(164, 138, 102, 0.24)'
          : v < 0.68
            ? 'rgba(235, 224, 205, 0.22)'
            : 'rgba(132, 108, 76, 0.16)'
      c.fillRect(0, y, 256, 2 + rng() * 3)
    }
    // Clean horizontal ashlar slab joints
    c.fillStyle = 'rgba(92, 76, 56, 0.22)'
    for (let y = 64; y < 256; y += 64) c.fillRect(0, y, 256, 1.5)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

function makeCreamMarbleTex() {
  const rng = random(55104)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#dfd4c1'
    c.fillRect(0, 0, 256, 256)
    const tones = ['#e3d9c7', '#d8cbb6', '#e8dfd0', '#d4c6af']
    const s = 64
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        c.fillStyle = tones[(r * 3 + col) % tones.length]
        c.fillRect(col * s + 1, r * s + 1, s - 2, s - 2)
      }
    }
    c.strokeStyle = 'rgba(176, 158, 132, 0.24)'
    c.lineWidth = 1.6
    for (let i = 0; i < 18; i++) {
      c.beginPath()
      const sx = rng() * 256
      const sy = rng() * 256
      c.moveTo(sx, sy)
      c.bezierCurveTo(sx + 40, sy - 16, sx + 90, sy + 20, sx + 140, sy - 6)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(10, 12)
  return tex
}

function makeWaveCarpet360Tex() {
  // Iconic 3-60 organic water-wave ripple carpet (20f_intercontinental_lounge_360_01.jpg!)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#cfc5b4'
    c.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 12; row++) {
      const baseY = row * 22 + 8
      c.strokeStyle = row % 3 === 0 ? '#5c4b3a' : row % 3 === 1 ? '#b8964c' : '#3a342e'
      c.lineWidth = row % 2 === 0 ? 5.2 : 3.4
      c.beginPath()
      c.moveTo(0, baseY)
      c.bezierCurveTo(64, baseY - 14, 128, baseY + 16, 192, baseY - 10)
      c.bezierCurveTo(224, baseY + 6, 240, baseY - 4, 256, baseY)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(5, 4)
  return tex
}

function makeSplitLimestoneTex() {
  const rng = random(55105)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#5c5244'
    c.fillRect(0, 0, 256, 256)
    const tones = ['#8c7d68', '#786a56', '#9e8e76', '#695c4a', '#a99980']
    for (let r = 0; r < 14; r++) {
      let x = 0
      const rh = 256 / 14
      while (x < 256) {
        const w = 26 + Math.floor(rng() * 52)
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(x + 1.5, r * rh + 1.5, w - 3, rh - 3)
        c.fillStyle = 'rgba(28, 22, 16, 0.34)'
        c.fillRect(x + 1.5, (r + 1) * rh - 3.2, w - 3, 2.2)
        x += w
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

function makeBlackGoldMarbleTex() {
  const rng = random(55106)
  // Polished Nero Portoro black-and-gold veined marble for adee (20f_intercontinental_adee_bar_01.jpg!)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#141518'
    c.fillRect(0, 0, 256, 256)
    const s = 64
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        c.fillStyle = (r + col) % 2 === 0 ? '#181a1e' : '#131519'
        c.fillRect(col * s + 1, r * s + 1, s - 2, s - 2)
      }
    }
    for (let i = 0; i < 24; i++) {
      c.strokeStyle = i % 3 === 0 ? 'rgba(218, 178, 102, 0.56)' : 'rgba(224, 226, 232, 0.34)'
      c.lineWidth = i % 3 === 0 ? 1.8 : 1.1
      c.beginPath()
      const sx = rng() * 256
      const sy = rng() * 256
      c.moveTo(sx, sy)
      c.bezierCurveTo(sx + 50, sy - 26, sx + 95, sy + 28, sx + 165, sy - 14)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 7)
  return tex
}

function makeBacklitOnyxTex() {
  const tex = canvas(256, 256, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 256)
    gr.addColorStop(0, '#ffdfa0')
    gr.addColorStop(0.5, '#f0b858')
    gr.addColorStop(1, '#d89236')
    c.fillStyle = gr
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = 'rgba(255, 248, 224, 0.45)'
    c.lineWidth = 4
    for (let y = 18; y < 256; y += 26) {
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(85, y - 10, 170, y + 12, 256, y - 4)
      c.stroke()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

function makeCrushedCrystalTex() {
  const rng = random(55107)
  // Shimmering crushed-ice crystal disk underside (20f_intercontinental_skylobby_lpa_03.jpg & adee_bar_01.jpg!)
  const tex = canvas(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 128, 12, 128, 128, 128)
    gr.addColorStop(0, '#fff7df')
    gr.addColorStop(0.65, '#e8d8b8')
    gr.addColorStop(1, '#a8b8cc')
    c.fillStyle = gr
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
      const x = rng() * 256
      const y = rng() * 256
      const sz = 2 + rng() * 5
      c.fillStyle =
        i % 4 === 0
          ? 'rgba(255, 255, 255, 0.85)'
          : i % 4 === 1
            ? 'rgba(255, 226, 158, 0.72)'
            : i % 4 === 2
              ? 'rgba(176, 206, 242, 0.65)'
              : 'rgba(120, 108, 92, 0.45)'
      c.fillRect(x, y, sz, sz)
    }
  })
  return tex
}

function makeStripeFabricTex() {
  const tex = canvas(128, 128, (c) => {
    c.fillStyle = '#ddd6c8'
    c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 16) {
      c.fillStyle = '#3c3530'
      c.fillRect(x, 0, 5, 128)
      c.fillStyle = '#8e8476'
      c.fillRect(x + 8, 0, 3, 128)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

function icMats(): IcMats {
  if (cachedMats) return cachedMats
  const std = (name: string, opts: T.MeshStandardMaterialParameters) =>
    new T.MeshStandardMaterial({ name, side: T.FrontSide, ...opts })

  cachedMats = {
    darkCobble: std('IC Dark Granite Cobble', {
      map: makeDarkCobbleTex(),
      roughness: 0.72,
      metalness: 0.08,
      emissive: 0x101214,
      emissiveIntensity: 0.16,
    }),
    paleLimestone: std('IC Pale Limestone', {
      color: 0xd8d1c4,
      roughness: 0.54,
      metalness: 0.04,
      emissive: 0x2c2822,
      emissiveIntensity: 0.2,
    }),
    frostedBacklit: std('IC 1F Curved Backlit Frosted Glass', {
      map: makeFrostedBacklitTex(),
      roughness: 0.32,
      metalness: 0.08,
      emissive: 0xffe4b6,
      emissiveIntensity: 0.48,
    }),
    splitGranite: std('IC 1F Split Granite Fin', {
      color: 0x3b3e40,
      roughness: 0.82,
      metalness: 0.08,
      emissive: 0x121315,
      emissiveIntensity: 0.14,
    }),
    darkEmperador: std('IC Dark Emperador Marble', {
      color: 0x382820,
      roughness: 0.22,
      metalness: 0.14,
      emissive: 0x160f0c,
      emissiveIntensity: 0.16,
    }),
    brassTintedGlass: std('IC Brass Tinted Portal Glass', {
      color: 0x7b6a44,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      roughness: 0.14,
      metalness: 0.34,
      emissive: 0x322916,
      emissiveIntensity: 0.24,
    }),
    paleBleachedOak: std('IC STRESSED Pale Bleached Oak', {
      map: makePaleBleachedOakTex(),
      roughness: 0.38,
      metalness: 0.04,
      emissive: 0x282118,
      emissiveIntensity: 0.18,
    }),
    travertineHoriz: std('IC Horizontal Roman Travertine', {
      map: makeTravertineHorizTex(),
      roughness: 0.48,
      metalness: 0.04,
      emissive: 0x2c241b,
      emissiveIntensity: 0.2,
    }),
    creamLightbox: std('IC STRESSED Cream Lightbox', {
      color: 0xfff2cf,
      roughness: 0.44,
      metalness: 0.02,
      emissive: 0xffe2a4,
      emissiveIntensity: 0.62,
    }),
    creamMarble: std('IC 20F Cream Polished Marble', {
      map: makeCreamMarbleTex(),
      roughness: 0.18,
      metalness: 0.1,
      emissive: 0x2e2922,
      emissiveIntensity: 0.2,
    }),
    walnutRich: std('IC Rich Espresso Walnut', {
      color: 0x4b2f1f,
      roughness: 0.32,
      metalness: 0.08,
      emissive: 0x180e08,
      emissiveIntensity: 0.16,
    }),
    waveCarpet360: std('IC 3-60 Water Wave Carpet', {
      map: makeWaveCarpet360Tex(),
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x24201b,
      emissiveIntensity: 0.18,
    }),
    espressoVelvet: std('IC 3-60 Deep Espresso Velvet', {
      color: 0x4a2a19,
      roughness: 0.86,
      metalness: 0.02,
      emissive: 0x180d07,
      emissiveIntensity: 0.18,
    }),
    royalPurpleVelvet: std('IC 3-60 Royal Purple Velvet', {
      color: 0x561d58,
      roughness: 0.84,
      metalness: 0.04,
      emissive: 0x200a22,
      emissiveIntensity: 0.24,
    }),
    amberBacklit: std('IC 20F Glowing Amber Backlit Panel', {
      color: 0xffc65c,
      roughness: 0.34,
      metalness: 0.04,
      emissive: 0xf49d28,
      emissiveIntensity: 0.62,
    }),
    splitLimestone: std('IC Split Rough Limestone', {
      map: makeSplitLimestoneTex(),
      roughness: 0.86,
      metalness: 0.04,
      emissive: 0x221c15,
      emissiveIntensity: 0.18,
    }),
    pierreTerrazzo: std('IC Pierre Pale Stone Terrazzo', {
      color: 0xbcb6aa,
      roughness: 0.42,
      metalness: 0.06,
      emissive: 0x24221e,
      emissiveIntensity: 0.18,
    }),
    ivoryFabric: std('IC Pierre Ivory Banquette Fabric', {
      color: 0xe6dfd2,
      roughness: 0.82,
      metalness: 0.02,
      emissive: 0x36332c,
      emissiveIntensity: 0.22,
    }),
    vermilionCove: std('IC Pierre Vermilion Accent Cove', {
      color: 0xc2281c,
      roughness: 0.48,
      metalness: 0.04,
      emissive: 0xd82e1e,
      emissiveIntensity: 0.68,
    }),
    blackGoldMarble: std('IC adee Black Gold Marble', {
      map: makeBlackGoldMarbleTex(),
      roughness: 0.14,
      metalness: 0.16,
      emissive: 0x0d0e11,
      emissiveIntensity: 0.16,
    }),
    adeeDarkRug: std('IC adee Dark Velvet Rug', {
      color: 0x362b2c,
      roughness: 0.92,
      metalness: 0.02,
      emissive: 0x130e0f,
      emissiveIntensity: 0.16,
    }),
    backlitOnyx: std('IC adee Backlit Translucent Onyx', {
      map: makeBacklitOnyxTex(),
      roughness: 0.26,
      metalness: 0.06,
      emissive: 0xf2ae46,
      emissiveIntensity: 0.64,
    }),
    crushedCrystal: std('IC adee Crushed Ice Crystal Disk', {
      map: makeCrushedCrystalTex(),
      roughness: 0.2,
      metalness: 0.26,
      emissive: 0xf2e2c2,
      emissiveIntensity: 0.62,
    }),
    blackLeather: std('IC adee Matte Black Leather', {
      color: 0x1b1c1f,
      roughness: 0.44,
      metalness: 0.08,
      emissive: 0x0a0b0d,
      emissiveIntensity: 0.14,
    }),
    mapleCrimson: std('IC Pierre Red Maple Crimson Foliage', {
      color: 0xa6261d,
      roughness: 0.72,
      metalness: 0.02,
      emissive: 0x380c08,
      emissiveIntensity: 0.26,
    }),
    mapleAutumn: std('IC Pierre Red Maple Autumn Foliage', {
      color: 0xc85426,
      roughness: 0.72,
      metalness: 0.02,
      emissive: 0x3e190a,
      emissiveIntensity: 0.24,
    }),
    boulderStone: std('IC Pierre Natural Sculptural Boulder', {
      color: 0x52514c,
      roughness: 0.9,
      metalness: 0.04,
      emissive: 0x161614,
      emissiveIntensity: 0.16,
    }),
    acrylicRibbedLed: std('IC 20F Ribbed Backlit Acrylic LED Column', {
      color: 0xfff6e2,
      roughness: 0.22,
      metalness: 0.06,
      emissive: 0xffe4b4,
      emissiveIntensity: 0.72,
    }),
    warmSoffit: std('IC Warm Ivory Architectural Soffit', {
      color: 0xe6dfd2,
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x423d35,
      emissiveIntensity: 0.24,
    }),
    darkSoffit: std('IC Dark Atmospheric Dining Soffit', {
      color: 0x26201c,
      roughness: 0.78,
      metalness: 0.06,
      emissive: 0x100d0b,
      emissiveIntensity: 0.14,
    }),
    stripeFabric: std('IC Reception Striped Guest Chair Fabric', {
      map: makeStripeFabricTex(),
      roughness: 0.82,
      metalness: 0.02,
      emissive: 0x24221e,
      emissiveIntensity: 0.18,
    }),
    hearthGlow: std('IC NOKA Wood-Fired Hearth Glow', {
      color: 0xffb454,
      roughness: 0.35,
      metalness: 0.02,
      emissive: 0xf47a24,
      emissiveIntensity: 0.78,
    }),
  }

  return cachedMats
}

onResetArt(() => {
  for (const g of ownedGeos) g.dispose()
  ownedGeos.length = 0
  if (!cachedMats) return
  for (const mat of Object.values(cachedMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      mat.map.dispose()
      releaseDrawingSurface(mat.map.image)
    }
    mat.dispose()
  }
  cachedMats = null
})

// ----------------------------------------------------------------------------
// 2. Geometry & Coordinate Helpers (Strictly FrontSide, World-Meter Tiled UVs)
// ----------------------------------------------------------------------------

function ellipseRing(cu: number, cv: number, rx: number, rz: number, segs = 48): Point[] {
  const pts: Point[] = []
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * pi * 2
    pts.push([cu + Math.cos(a) * rx, cv + Math.sin(a) * rz])
  }
  return pts
}

function makeUpShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, -v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, -v))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

function makeDownShape(
  ring: readonly Point[],
  holes: readonly (readonly Point[])[] = [],
  tileMeters = 3.0,
): T.ShapeGeometry {
  const shape = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, v)))
  for (const h of holes) shape.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, v))))
  const geo = trackGeo(new T.ShapeGeometry(shape))
  if (tileMeters > 0) {
    const uv = geo.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters)
    uv.needsUpdate = true
  }
  return geo
}

function makeNorthGroup(scene: T.Scene, name: string): T.Group {
  const g = new T.Group()
  g.name = name
  g.position.set(northWing.x, 0, northWing.z)
  g.rotation.y = northWing.yaw
  scene.add(g)
  return g
}

function towerCWorldBounds() {
  let x0 = Infinity
  let x1 = -Infinity
  let z0 = Infinity
  let z1 = -Infinity
  for (const [u, v] of [...NORTH_TOWER_C_RING, [-26, -138] as Point, [28, -180] as Point]) {
    const [x, z] = icNorthToWorld(u, v)
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  return { x0, x1, z0, z1 }
}

const TOWER_C_WORLD_AABB = towerCWorldBounds()

// ----------------------------------------------------------------------------
// 3. Grounded Furniture Primitives (Every Leg Grounded Cleanly to y + floorOff!)
// ----------------------------------------------------------------------------

function addGroundedArmchair(
  detail: Batch,
  u: number,
  y: number,
  v: number,
  yaw: number,
  seatMat: T.Material,
  frameMat: T.Material,
  floorOff = 0.036,
  seatH = 0.44,
) {
  const legH = seatH - 0.06
  const legCy = y + floorOff + legH * 0.5
  for (const [lu, lv] of [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ]) {
    const [xu, xv] = localPoint(u, v, yaw, lu, lv)
    detail.block(xu, legCy, xv, 0.046, legH, 0.046, 0x2c221c, frameMat, yaw)
  }
  // Cushion seat
  detail.block(u, y + seatH, v, 0.56, 0.1, 0.54, 0xffffff, seatMat, yaw)
  // Backrest (-v in chair local space)
  const [bu, bv] = localPoint(u, v, yaw, 0, -0.24)
  detail.block(bu, y + seatH + 0.24, bv, 0.56, 0.42, 0.08, 0xffffff, seatMat, yaw)
  // Armrests
  for (const sgn of sides) {
    const [au, av] = localPoint(u, v, yaw, sgn * 0.25, -0.02)
    detail.block(au, y + seatH + 0.13, av, 0.07, 0.22, 0.48, 0xffffff, seatMat, yaw)
  }
}

function addGroundedHighStool(
  detail: Batch,
  u: number,
  y: number,
  v: number,
  yaw: number,
  seatMat: T.Material,
  floorOff = 0.036,
  seatH = 0.74,
) {
  const legH = seatH - 0.06
  const legCy = y + floorOff + legH * 0.5
  // Grounded circular base plate resting cleanly at y + floorOff
  detail.block(u, y + floorOff + 0.012, v, 0.36, 0.024, 0.36, 0x24262a, steel, 0, 0, 0, cylGeo)
  // Vertical central steel stem (CylinderGeometry vertical by default!)
  detail.block(u, legCy, v, 0.06, legH, 0.06, 0x2a2c30, steel, 0, 0, 0, cylGeo)
  // Brushed bronze footrest ring
  detail.block(u, y + floorOff + 0.24, v, 0.34, 0.022, 0.34, 0xb89660, steel, 0, 0, 0, cylGeo)
  // Seat cushion
  detail.block(u, y + seatH, v, 0.4, 0.07, 0.4, 0xffffff, seatMat, yaw)
  // Low curved lumbar back
  const [bu, bv] = localPoint(u, v, yaw, 0, -0.17)
  detail.block(bu, y + seatH + 0.14, bv, 0.38, 0.22, 0.06, 0xffffff, seatMat, yaw)
}

function addGroundedDiningTable(
  main: Batch,
  detail: Batch,
  u: number,
  y: number,
  v: number,
  w: number,
  d: number,
  topMat: T.Material,
  round = false,
  floorOff = 0.036,
  h = 0.76,
) {
  const legH = h - 0.06 - floorOff
  const legCy = y + floorOff + legH * 0.5
  // Base plate grounded at y + floorOff
  if (round) {
    detail.block(u, y + floorOff + 0.014, v, 0.56, 0.028, 0.56, 0x22201e, steel, 0, 0, 0, cylGeo)
    detail.block(u, legCy, v, 0.12, legH, 0.12, 0x282420, steel, 0, 0, 0, cylGeo)
    main.block(u, y + h - 0.025, v, w, 0.055, d, 0xffffff, topMat, 0, 0, 0, fineCylGeo)
  } else {
    detail.block(u, y + floorOff + 0.014, v, Math.min(0.58, w * 0.5), 0.028, Math.min(0.58, d * 0.5), 0x22201e, steel)
    detail.block(u, legCy, v, 0.11, legH, 0.11, 0x282420, steel)
    main.block(u, y + h - 0.025, v, w, 0.055, d, 0xffffff, topMat)
  }
  // Warm candle votive on tabletop
  detail.block(u, y + h + 0.038, v, 0.075, 0.072, 0.075, 0xffe4a0, glow, 0, 0, 0, cylGeo)
}

// ----------------------------------------------------------------------------
// 4. Custom 4K Canvas Signage Painters (Multi-Line, Crisp, ZERO Squished Text!)
// ----------------------------------------------------------------------------

function drawIcGoldCrest(c: Ink, w: number, h: number) {
  // Brushed-gold diamond "I" emblem + INTERCONTINENTAL. OSAKA over dark transparent-feeling backing
  const gr = c.createLinearGradient(0, 0, 0, h)
  gr.addColorStop(0, '#444642')
  gr.addColorStop(0.55, '#59584d')
  gr.addColorStop(1, '#78725f')
  c.fillStyle = gr
  c.fillRect(0, 0, w, h)

  // Subtle vertical backlit glass strips behind the emblem
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 200, 0.18)' : 'rgba(30, 32, 30, 0.25)'
    c.fillRect((i / 12) * w, 0, w / 24, h)
  }

  // Iconic golden diamond-lozenge InterContinental "I" crest at top center
  const cx = w * 0.5
  const cy = h * 0.27
  const rx = h * 0.11
  const ry = h * 0.17
  c.strokeStyle = '#f2d38a'
  c.lineWidth = Math.max(5, h * 0.024)
  c.beginPath()
  c.moveTo(cx, cy - ry)
  c.quadraticCurveTo(cx + rx * 1.15, cy, cx, cy + ry)
  c.quadraticCurveTo(cx - rx * 1.15, cy, cx, cy - ry)
  c.closePath()
  c.stroke()
  c.fillStyle = '#f2d38a'
  c.fillRect(cx - rx * 0.22, cy - ry * 0.55, rx * 0.44, ry * 1.1)
  c.fillRect(cx - rx * 0.46, cy - ry * 0.56, rx * 0.92, ry * 0.14)
  c.fillRect(cx - rx * 0.46, cy + ry * 0.42, rx * 0.92, ry * 0.14)

  // Crisp serif-style gold wordmark
  label(c, 'INTERCONTINENTAL.', cx, h * 0.62, h * 0.2, '#f5d996', 740, 'center', w * 0.9)
  label(c, 'O S A K A', cx, h * 0.84, h * 0.115, '#e8ca82', 640, 'center', w * 0.48)
}

function drawGoldLuxuryFascia(c: Ink, w: number, h: number, title: string, sub: string, bg = '#231d19') {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c8a66a'
  c.lineWidth = Math.max(4, h * 0.04)
  c.strokeRect(h * 0.08, h * 0.1, w - h * 0.16, h - h * 0.2)
  label(c, title, w * 0.5, h * 0.4, h * 0.34, '#f6e2b4', 760, 'center', w * 0.88)
  label(c, sub, w * 0.5, h * 0.76, h * 0.19, '#d6c4a4', 580, 'center', w * 0.88)
}

function drawMultiLineDirectory(
  c: Ink,
  w: number,
  h: number,
  header: string,
  sub: string,
  rows: readonly (readonly [string, string])[],
) {
  c.fillStyle = '#1d1916'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#c8a668'
  c.lineWidth = Math.max(4, w * 0.014)
  c.strokeRect(10, 10, w - 20, h - 20)

  // Top gold accent rule
  c.fillStyle = '#c8a668'
  c.fillRect(w * 0.08, h * 0.18, w * 0.84, 3)

  label(c, header, w * 0.5, h * 0.08, h * 0.052, '#f4d998', 780, 'center', w * 0.86)
  label(c, sub, w * 0.5, h * 0.14, h * 0.034, '#d8cbb4', 600, 'center', w * 0.86)

  const startY = h * 0.25
  const stepY = (h * 0.68) / Math.max(1, rows.length)
  for (let i = 0; i < rows.length; i++) {
    const [badge, text] = rows[i]
    const ry = startY + i * stepY
    c.fillStyle = '#362d26'
    c.fillRect(w * 0.08, ry - stepY * 0.34, w * 0.18, stepY * 0.66)
    label(c, badge, w * 0.17, ry, stepY * 0.36, '#f4d690', 760, 'center', w * 0.16)
    label(c, text, w * 0.3, ry, stepY * 0.34, '#f0e8da', 560, 'left', w * 0.62)
  }
}

// ----------------------------------------------------------------------------
// 5. Build 1F: Grand Arrival Lobby + Walk-In STRESSED Patisserie (y = 0)
// ----------------------------------------------------------------------------

function buildFloor1(scene: T.Scene, pbr: OscRetailPbrPalette, mats: IcMats): (p: Pos) => void {
  const mainG = makeNorthGroup(scene, 'InterContinental 1F Arrival & STRESSED')
  const detailG = makeNorthGroup(scene, 'InterContinental 1F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const Y = GFO_IC_1F_Y // 0

  const atlas = new OscSignAtlas({
    name: 'InterContinental 1F-2F Signage Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    theme: 'grandFront',
  })

  atlas.addPanel('ic1f-crest', 3.4, 1.85, drawIcGoldCrest, {
    texts: ['INTERCONTINENTAL.', 'OSAKA'],
  })
  atlas.addPanel(
    'ic1f-shuttle',
    3.1,
    0.72,
    (c, w, h) =>
      drawGoldLuxuryFascia(c, w, h, '20F SKY LOBBY · EXPRESS SHUTTLE', 'インターコンチネンタルホテル大阪 20F ロビー直通', '#211b17'),
    { texts: ['20F SKY LOBBY', 'EXPRESS SHUTTLE'] },
  )
  atlas.addPanel(
    'ic1f-stressed-fascia',
    4.8,
    0.85,
    (c, w, h) => drawGoldLuxuryFascia(c, w, h, 'STRESSED', 'PATISSERIE · パティスリー ストレス · INTERCONTINENTAL OSAKA', '#30241c'),
    { texts: ['STRESSED', 'PATISSERIE'] },
  )
  atlas.addPanel(
    'ic1f-stressed-menu',
    1.1,
    1.55,
    (c, w, h) =>
      drawMultiLineDirectory(c, w, h, 'STRESSED', 'PATISSERIE & CAFE', [
        ['CAKE', 'Seasonal Gateaux & Tarts'],
        ['MACA', 'Artisan French Macarons'],
        ['BAKE', 'Butter Croissants & Brioche'],
        ['CAFE', 'Single-Origin Espresso & Tea'],
        ['GIFT', 'Signature Chocolate Boxes'],
      ]),
    { texts: ['STRESSED', 'PATISSERIE & CAFE'] },
  )

  // ---- 1. Disjoint 1F Floor Inlays (>= 10 mm vertical separation, 0 Z-fighting!) ----
  // Pale limestone arrival surround apron (top at y = 0.018)
  main.block(
    (GFO_IC_1F_ARRIVAL_COURT_BOX.u0 + GFO_IC_1F_ARRIVAL_COURT_BOX.u1) * 0.5,
    Y + 0.009,
    (GFO_IC_1F_ARRIVAL_COURT_BOX.v0 + GFO_IC_1F_ARRIVAL_COURT_BOX.v1) * 0.5,
    GFO_IC_1F_ARRIVAL_COURT_BOX.u1 - GFO_IC_1F_ARRIVAL_COURT_BOX.u0,
    0.018,
    GFO_IC_1F_ARRIVAL_COURT_BOX.v1 - GFO_IC_1F_ARRIVAL_COURT_BOX.v0,
    0xffffff,
    mats.paleLimestone,
  )
  // Dark charcoal granite cobble arrival court (inset inside limestone apron, top at y = 0.030 -> 12 mm above apron!)
  main.block(-14.0, Y + 0.024, -160.2, 14.8, 0.012, 26.0, 0xffffff, mats.darkCobble)
  // Pale limestone guide runner inside cobble court (top y = 0.042 -> 12 mm strictly above 0.030 cobble!)
  detail.block(-14.2, Y + 0.037, -158.0, 1.35, 0.01, 16.0, 0xffffff, mats.paleLimestone)

  // Walk-In STRESSED Patisserie pale bleached amber oak wood plank floor (disjoint in u/v, top at y = 0.026!)
  main.block(
    (GFO_IC_1F_STRESSED_BOX.u0 + GFO_IC_1F_STRESSED_BOX.u1) * 0.5,
    Y + 0.013,
    (GFO_IC_1F_STRESSED_BOX.v0 + GFO_IC_1F_STRESSED_BOX.v1) * 0.5,
    GFO_IC_1F_STRESSED_BOX.u1 - GFO_IC_1F_STRESSED_BOX.u0,
    0.026,
    GFO_IC_1F_STRESSED_BOX.v1 - GFO_IC_1F_STRESSED_BOX.v0,
    0xffffff,
    mats.paleBleachedOak,
  )

  // ---- 2. 1F Arrival & STRESSED Ceiling Soffit + GIANT GLOWING OVAL CEILING COFFER ----
  // Punched cleanly over BOTH interContinentalLift shaft AND the giant oval skylight aperture!
  const ceilRing = icBoxToRingUV(GFO_IC_1F_ZONE_BOX)
  const liftHole = icBoxToRingUV(GFO_IC_LIFT_HOLE_UV)
  const ovalHole = ellipseRing(GFO_IC_1F_OVAL_CENTER.u, GFO_IC_1F_OVAL_CENTER.v, GFO_IC_1F_OVAL_CENTER.rx, GFO_IC_1F_OVAL_CENTER.rz, 48)
  const ceilGeo = makeDownShape(ceilRing, [liftHole, ovalHole], 4.0)
  main.block(0, GFO_IC_1F_CEILING.ceilingY, 0, 1, 1, 1, 0xffffff, mats.warmSoffit, 0, halfPi, 0, ceilGeo)

  // Plenum bulkheads (y = 5.262..5.84) sealing the 53.2 m south edge (v = -138) and
  // 41.0 m west edge (u = -26) of GFO_IC_1F_ZONE_BOX up to the 2F structural slab
  // (strictly miter-trimmed at (-26, -138) so zero coplanar corner overlap!).
  const icPlaster = archPlasterMat()
  addPlenumBulkhead(main, {
    x0: GFO_IC_1F_ZONE_BOX.u0,
    z0: GFO_IC_1F_ZONE_BOX.v1,
    x1: GFO_IC_1F_ZONE_BOX.u1,
    z1: GFO_IC_1F_ZONE_BOX.v1,
    yLo: GFO_IC_1F_CEILING.ceilingY + 0.002,
    yHi: 5.84,
    thickness: 0.14,
    color: 0xf0e8da,
    material: icPlaster,
    trim: true,
    trimColor: 0x8e724a,
  })
  addPlenumBulkhead(main, {
    x0: GFO_IC_1F_ZONE_BOX.u0,
    z0: GFO_IC_1F_ZONE_BOX.v0,
    x1: GFO_IC_1F_ZONE_BOX.u0,
    z1: GFO_IC_1F_ZONE_BOX.v1 - 0.095,
    yLo: GFO_IC_1F_CEILING.ceilingY + 0.002,
    yHi: 5.84,
    thickness: 0.14,
    color: 0xf0e8da,
    material: icPlaster,
    trim: true,
    trimColor: 0x8e724a,
  })

  // Recessed glowing oval dome backing cleanly above soffit (y = 5.38 vs soffit 5.26 -> 120 mm separation!)
  const ovalCapGeo = makeDownShape(ovalHole, [], 4.0)
  main.block(0, 5.38, 0, 1, 1, 1, 0xfff3d8, glow, 0, halfPi, 0, ovalCapGeo)

  // Smooth glowing ivory oval bezel rim around the giant skylight aperture (y = 5.22..5.34)
  const ovalOuter = ellipseRing(GFO_IC_1F_OVAL_CENTER.u, GFO_IC_1F_OVAL_CENTER.v, GFO_IC_1F_OVAL_CENTER.rx + 0.22, GFO_IC_1F_OVAL_CENTER.rz + 0.22, 48)
  const ovalInner = ellipseRing(GFO_IC_1F_OVAL_CENTER.u, GFO_IC_1F_OVAL_CENTER.v, GFO_IC_1F_OVAL_CENTER.rx - 0.14, GFO_IC_1F_OVAL_CENTER.rz - 0.14, 48)
  const ovalRimGeo = makeDownShape(ovalOuter, [ovalInner], 2.0)
  main.block(0, 5.22, 0, 1, 1, 1, 0xffe8bc, glow, 0, halfPi, 0, ovalRimGeo)
  // Vertical curved skirt lining the 1F oval skylight well (y = 5.24..5.38)
  for (let i = 0; i < ovalHole.length; i++) {
    const [u0, v0] = ovalHole[i]
    const [u1, v1] = ovalHole[(i + 1) % ovalHole.length]
    const len = Math.hypot(u1 - u0, v1 - v0)
    const yaw = Math.atan2(v0 - v1, u1 - u0)
    detail.block((u0 + u1) * 0.5, 5.31, (v0 + v1) * 0.5, len + 0.03, 0.14, 0.05, 0xfff0d0, glow, yaw)
  }

  // Recessed warm pin-downlights across Arrival Lobby soffit (strictly clear of lift hole & oval!)
  for (const du of [-22, -18, -10, -2]) {
    for (const dv of [-172, -166, -155, -148, -142]) {
      if (du > -8.2 && du < -3.8 && dv > -162.5 && dv < -157.5) continue
      const ex = (du - GFO_IC_1F_OVAL_CENTER.u) / (GFO_IC_1F_OVAL_CENTER.rx + 0.5)
      const ez = (dv - GFO_IC_1F_OVAL_CENTER.v) / (GFO_IC_1F_OVAL_CENTER.rz + 0.5)
      if (ex * ex + ez * ez < 1.0) continue
      detail.dot(du, GFO_IC_1F_CEILING.ceilingY - 0.02, dv, 0.16, 0.02, 0.16, 0xffe8ba, glow, true)
    }
  }

  // ---- 3. Giant Suspended Cream-and-Bronze Lightbox Canopies over STRESSED (1f_intercontinental_stressed_01.jpg!) ----
  const lightboxCenters: readonly [u: number, v: number, w: number, d: number, y0: number, h: number][] = [
    [12.4, -171.2, 7.6, 2.0, 3.62, 0.72], // over pastry showcase
    [12.4, -162.8, 7.4, 2.1, 3.68, 0.72], // over sofa & north café tables
    [12.4, -155.0, 6.8, 2.0, 3.68, 0.72], // over south café tables
  ]
  for (const [lu, lv, lw, ld, ly, lh] of lightboxCenters) {
    // Glowing cream acrylic lightbox body (y in [ly, ly + lh], u in [lu-lw/2, lu+lw/2], v in [lv-ld/2, lv+ld/2])
    main.block(lu, ly + lh * 0.5, lv, lw, lh, ld, 0xffffff, mats.creamLightbox)
    // 4 hollow outer-perimeter brushed-bronze edge bars strictly OUTSIDE creamLightbox (ZERO coplanar Z-fighting!)
    const barT = 0.045
    const barH = 0.05
    for (const fy of [ly + 0.032, ly + lh - 0.032]) {
      for (const sgn of sides) {
        detail.block(lu, fy, lv + sgn * (ld * 0.5 + barT * 0.5 + 0.006), lw + barT * 2 + 0.012, barH, barT, 0x8e724a, pbr.brushedBronze)
        detail.block(lu + sgn * (lw * 0.5 + barT * 0.5 + 0.006), fy, lv, barT, barH, ld + 0.004, 0x8e724a, pbr.brushedBronze)
      }
    }
    // 3 proud brushed-bronze wraparound rib dividers strictly clear of creamLightbox & perimeter bars
    for (let k = -1; k <= 1; k++) {
      const rx = lu + k * (lw / 3)
      detail.block(rx, ly - 0.016, lv, 0.055, 0.024, ld + 0.02, 0x6f5838, pbr.brushedBronze)
      for (const sgn of sides) {
        detail.block(rx, ly + lh * 0.5, lv + sgn * (ld * 0.5 + 0.018), 0.055, lh - 0.14, 0.024, 0x6f5838, pbr.brushedBronze)
      }
    }
    // Four slim bronze suspension rods up to 1F soffit y = 5.26
    for (const su of sides) {
      for (const sv of sides) {
        detail.pipe(
          lu + su * (lw * 0.42),
          ly + lh,
          lv + sv * (ld * 0.36),
          lu + su * (lw * 0.42),
          GFO_IC_1F_CEILING.ceilingY,
          lv + sv * (ld * 0.36),
          0.02,
          0x7c6342,
          steel,
        )
      }
    }
  }

  // ---- 4. Build All 1F Fixtures ----
  for (const fx of gfoIc1fFixtures) {
    if (fx.kind === 'arrivalCurvedScreen') {
      // Sweeping curved backlit frosted-glass screen wall w/ vertical dark split-granite fins!
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, 0.18, 0xffffff, mats.frostedBacklit, fx.yaw)
      // Base recessed warm uplight trough & dark granite plinth
      detail.block(fx.u, Y + 0.09, fx.v, fx.w + 0.02, 0.14, 0.34, 0x26282a, mats.splitGranite, fx.yaw)
      const [gu, gv] = localPoint(fx.u, fx.v, fx.yaw, 0, 0.14)
      detail.block(gu, Y + 0.18, gv, fx.w - 0.04, 0.04, 0.06, 0xffe8b4, glow, fx.yaw)
      // Rhythmic vertical dark split-granite architectural fins proud of glass face
      const fins = Math.max(3, Math.round(fx.w / 0.52))
      for (let i = 0; i <= fins; i++) {
        const t = fx.w * (i / fins - 0.5)
        const [fu, fv] = localPoint(fx.u, fx.v, fx.yaw, t, 0.11)
        detail.block(fu, Y + fx.height * 0.5, fv, 0.075, fx.height - 0.06, 0.22, 0xffffff, mats.splitGranite, fx.yaw)
      }
      // Mount iconic brushed-gold "I / INTERCONTINENTAL. OSAKA" crest on center-west curve segment!
      if (fx.variant === 4) {
        const [su, sv] = localPoint(fx.u, fx.v, fx.yaw, 0, 0.25)
        atlas.stamp('ic1f-crest', su, Y + 2.85, sv, fx.yaw, { w: 3.1, h: 1.7 })
      }
    } else if (fx.kind === 'arrivalMarblePortal') {
      // Dark veined emperador marble entrance portal surround & brass-tinted glass doors!
      main.block(fx.u, Y + fx.height * 0.5, fx.v - 0.16, fx.w, fx.height, 0.42, 0xffffff, mats.darkEmperador)
      // Left & right sculpted marble portal piers
      for (const sgn of sides) {
        main.block(fx.u + sgn * (fx.w * 0.5 - 0.52), Y + fx.height * 0.5, fx.v + 0.18, 1.04, fx.height, 0.62, 0xffffff, mats.darkEmperador)
      }
      // Heavy dark emperador lintel header
      main.block(fx.u, Y + fx.height - 0.58, fx.v + 0.18, fx.w, 1.16, 0.62, 0xffffff, mats.darkEmperador)
      // Brass-tinted glass double vestibule doors + slim champagne-bronze stiles
      main.block(fx.u, Y + 1.9, fx.v + 0.14, fx.w - 2.15, 3.74, 0.06, 0xffffff, mats.brassTintedGlass)
      for (const du of [-1.4, -0.02, 0.02, 1.4]) {
        detail.block(fx.u + du, Y + 1.9, fx.v + 0.18, 0.055, 3.76, 0.09, 0xb89660, pbr.brushedBronze)
      }
      // Subtle recessed warm portal threshold uplight
      detail.block(fx.u, Y + 3.82, fx.v + 0.22, fx.w - 2.1, 0.04, 0.18, 0xffe4aa, glow)
    } else if (fx.kind === 'arrivalBellPodium') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0x24262a, pbr.darkCharcoalFrame, fx.yaw)
      detail.block(fx.u, Y + fx.height + 0.02, fx.v, fx.w + 0.06, 0.04, fx.d + 0.06, 0xffffff, mats.darkEmperador, fx.yaw)
    } else if (fx.kind === 'arrivalConciergeDesk') {
      // Dark emperador marble & walnut 1F Bell/Concierge Desk (open rear staff pocket at u = -23.1!)
      main.block(fx.u + 0.42, Y + 0.56, fx.v, 0.96, 1.08, fx.d, 0xffffff, mats.darkEmperador)
      main.block(fx.u + 0.42, Y + 1.11, fx.v, 1.08, 0.06, fx.d + 0.08, 0xffffff, mats.walnutRich)
      // Warm amber under-counter toe-kick glow
      detail.block(fx.u + 0.9, Y + 0.08, fx.v, 0.04, 0.06, fx.d - 0.4, 0xffe0a2, glow)
      // Desk brass bell & leather blotter + twin warm brass concierge lamps
      for (const dv of [-2.0, 2.0]) {
        detail.block(fx.u + 0.42, Y + 1.36, fx.v + dv, 0.12, 0.42, 0.12, 0xb8965c, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(fx.u + 0.42, Y + 1.56, fx.v + dv, 0.28, 0.18, 0.28, 0xffe8b4, glow, 0, 0, 0, cylGeo)
      }
    } else if (fx.kind === 'arrivalLuggageTrolley') {
      // Classic luxury hotel polished-brass birdcage luggage trolley w/ burgundy carpet deck
      detail.block(fx.u, Y + 0.18, fx.v, fx.w, 0.12, fx.d, 0x6b202a, solid, fx.yaw)
      for (const su of sides) {
        const [pu, pv] = localPoint(fx.u, fx.v, fx.yaw, su * (fx.w * 0.44), 0)
        detail.pipe(pu, Y + 0.2, pv, pu, Y + 1.78, pv, 0.028, 0xd4b26e, pbr.brushedBronze)
      }
      detail.block(fx.u, Y + 1.78, fx.v, fx.w * 0.92, 0.045, 0.05, 0xd4b26e, pbr.brushedBronze, fx.yaw)
      // Two neat leather suitcases on trolley
      detail.block(fx.u - 0.15, Y + 0.48, fx.v, 0.46, 0.48, 0.34, 0x3b2820, mats.walnutRich, fx.yaw)
      detail.block(fx.u + 0.28, Y + 0.42, fx.v, 0.38, 0.36, 0.28, 0x5c4230, mats.walnutRich, fx.yaw)
    } else if (fx.kind === 'arrivalShuttleSurround') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.darkEmperador)
      // Horizontal champagne-bronze reveal bands
      for (const ry of [1.2, 2.8, 4.4]) {
        detail.block(fx.u, Y + ry, fx.v, fx.w + 0.04, 0.045, fx.d + 0.04, 0xb8965e, pbr.brushedBronze)
      }
      // Overhead Express Shuttle fascia facing -u west, strictly above grandFrontLiftArt 1F header (y=3.42..4.06)
      // and strictly proud west of lift crown (u=-7.46) with zero overlap!
      if (fx.variant === 1) {
        main.block(-7.64, Y + 4.62, -160.0, 0.3, 0.8, 4.4, 0xffffff, mats.darkEmperador)
        atlas.stamp('ic1f-shuttle', -7.81, Y + 4.62, -160.0, -halfPi, { w: 3.1, h: 0.6 })
      }
    } else if (fx.kind === 'stressedTravertinePier') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.travertineHoriz)
      detail.block(fx.u, Y + 0.08, fx.v, fx.w + 0.04, 0.1, fx.d + 0.04, 0x5a4836, pbr.brushedBronze)
      if (fx.variant === 0) {
        // STRESSED Patisserie main portal lintel header facing -u west & +v south
        main.block(2.2, Y + 4.42, -159.8, 0.42, 1.48, 19.0, 0xffffff, mats.travertineHoriz)
        atlas.stamp('ic1f-stressed-fascia', 1.96, Y + 4.35, -159.8, -halfPi, { w: 4.8, h: 0.85 })
      }
      if (fx.variant === 1) {
        atlas.stamp('ic1f-stressed-menu', fx.u, Y + 1.85, fx.v + fx.d * 0.5 + 0.025, 0, { w: 0.86, h: 1.24 })
      }
    } else if (fx.kind === 'stressedBackWall') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.travertineHoriz)
      // Two illuminated back-wall patisserie display shelves w/ colorful macaron & gift canisters
      for (const sy of [1.85, 2.55]) {
        detail.block(fx.u - 1.4, Y + sy, fx.v + 0.5, 11.2, 0.06, 0.34, 0x8e724a, pbr.brushedBronze)
        detail.block(fx.u - 1.4, Y + sy - 0.04, fx.v + 0.44, 10.8, 0.024, 0.08, 0xffe4a8, glow)
        for (let k = -5; k <= 5; k++) {
          const tinCol = k % 3 === 0 ? 0xd94858 : k % 3 === 1 ? 0xe8c456 : 0x6ba682
          detail.block(fx.u - 1.4 + k * 0.92, Y + sy + 0.16, fx.v + 0.5, 0.22, 0.26, 0.22, tinCol, solid, 0, 0, 0, cylGeo)
        }
      }
      atlas.stamp('ic1f-stressed-fascia', fx.u - 1.4, Y + 3.85, fx.v + fx.d * 0.5 + 0.025, 0, { w: 4.8, h: 0.85 })
    } else if (fx.kind === 'stressedShowcaseCounter') {
      // Illuminated multi-tier glass pastry, cake & macaron showcase counter (front at v = -170.7, rear cavity clear for staff!)
      const frontV = fx.v + fx.d * 0.5 - 0.55
      main.block(fx.u, Y + 0.44, frontV, fx.w, 0.84, 1.08, 0xffffff, mats.travertineHoriz)
      detail.block(fx.u, Y + 0.07, frontV + 0.55, fx.w - 0.2, 0.06, 0.05, 0xffe4aa, glow)
      // Glass vitrine housing (strictly FrontSide pbr.clearGlass)
      main.block(fx.u, Y + 1.12, frontV, fx.w - 0.24, 0.52, 0.96, 0xffffff, pbr.clearGlass)
      detail.block(fx.u, Y + 1.38, frontV, fx.w - 0.16, 0.04, 1.0, 0xa88a58, pbr.brushedBronze)
      // Warm interior pastry shelf strip + colorful row of French cakes, tarts & macarons!
      detail.block(fx.u, Y + 1.34, frontV, fx.w - 0.5, 0.024, 0.24, 0xfff0cc, glow)
      detail.block(fx.u, Y + 1.06, frontV, fx.w - 0.5, 0.03, 0.72, 0xf2eee4, solid)
      const cakeCols = [0xf2c8c8, 0xf5e29e, 0x5c3624, 0xd94b5a, 0x9ac47e, 0xf8f0dc]
      for (let i = -8; i <= 8; i++) {
        const cu = fx.u + i * 0.72
        detail.block(cu, Y + 0.92, frontV + 0.06, 0.28, 0.14, 0.28, cakeCols[Math.abs(i) % cakeCols.length], solid, 0, 0, 0, cylGeo)
        detail.block(cu, Y + 1.14, frontV - 0.04, 0.24, 0.12, 0.24, cakeCols[(Math.abs(i) + 2) % cakeCols.length], solid, 0, 0, 0, cylGeo)
      }
      // Espresso machine on rear-east counter
      detail.block(fx.u + 4.8, Y + 1.12, fx.v - 0.95, 1.2, 0.56, 0.58, 0xb8bcc2, pbr.brushedAluminum)
    } else if (fx.kind === 'stressedDisplayShelf') {
      // Bronze frame & glass patisserie gift étagère
      for (const su of sides) {
        for (const sv of sides) {
          detail.block(fx.u + su * 0.64, Y + fx.height * 0.5, fx.v + sv * 0.34, 0.045, fx.height, 0.045, 0x8e724a, pbr.brushedBronze)
        }
      }
      for (const sy of [0.35, 0.92, 1.5, 2.08]) {
        detail.block(fx.u, Y + sy, fx.v, fx.w, 0.04, fx.d, 0xffffff, mats.walnutRich)
        detail.block(fx.u - 0.28, Y + sy + 0.16, fx.v, 0.32, 0.24, 0.28, 0xe8c474, solid)
        detail.block(fx.u + 0.28, Y + sy + 0.15, fx.v, 0.3, 0.22, 0.26, 0xd49a6a, solid)
      }
    } else if (fx.kind === 'stressedSofa') {
      // Taupe-linen high-back lounge sofa grounded cleanly on dark walnut legs to y + 0.03!
      for (const su of [-2.3, 0, 2.3]) {
        for (const sv of [-0.52, 0.52]) {
          detail.block(fx.u + su, Y + 0.11, fx.v + sv, 0.06, 0.16, 0.06, 0x3b2618, mats.walnutRich)
        }
      }
      main.block(fx.u, Y + 0.38, fx.v, fx.w, 0.38, fx.d, 0x8a7d72, solid)
      main.block(fx.u, Y + 0.78, fx.v - 0.52, fx.w, 0.52, 0.26, 0x8a7d72, solid)
      for (const sgn of sides) {
        main.block(fx.u + sgn * (fx.w * 0.5 - 0.12), Y + 0.62, fx.v, 0.24, 0.44, fx.d, 0x8a7d72, solid)
      }
    } else if (fx.kind === 'stressedCafeTable') {
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v, 1.05, 1.05, mats.walnutRich, false, 0.03, 0.74)
      addGroundedArmchair(detail, fx.u - 0.78, Y, fx.v, halfPi, mats.ivoryFabric, mats.walnutRich, 0.03, 0.44)
      addGroundedArmchair(detail, fx.u + 0.78, Y, fx.v, -halfPi, mats.ivoryFabric, mats.walnutRich, 0.03, 0.44)
      addGroundedArmchair(detail, fx.u, Y, fx.v - 0.78, 0, mats.ivoryFabric, mats.walnutRich, 0.03, 0.44)
      addGroundedArmchair(detail, fx.u, Y, fx.v + 0.78, pi, mats.ivoryFabric, mats.walnutRich, 0.03, 0.44)
    } else if (fx.kind === 'stressedWindowBar') {
      // Long bleached-walnut high-top counter overlooking east greenery + grounded bar stools!
      main.block(fx.u + 0.24, Y + 1.02, fx.v, 0.76, 0.08, fx.d, 0xffffff, mats.walnutRich)
      for (let dv = -6.2; dv <= 6.2; dv += 3.1) {
        detail.block(fx.u + 0.24, Y + 0.51, fx.v + dv, 0.12, 0.96, 0.12, 0x26282c, steel)
        detail.block(fx.u + 0.24, Y + 0.044, fx.v + dv, 0.52, 0.028, 0.52, 0x24262a, steel)
      }
      for (let dv = -5.6; dv <= 5.6; dv += 1.6) {
        addGroundedHighStool(detail, fx.u - 0.36, Y, fx.v + dv, halfPi, mats.walnutRich, 0.03, 0.74)
      }
    }
  }

  atlas.flush(mainG, 180)
  main.finish(180)
  detail.finish(110)

  return oscFloorVisibility({
    floorY: Y,
    ...TOWER_C_WORLD_AABB,
    pad: 75,
    dy: 5.5,
    detailPad: 48,
    detailDy: 4.5,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 6. Build 2F: Subtle Bronze & Marble Express Shuttle Portal Surround (y = 6)
// ----------------------------------------------------------------------------

function buildFloor2(scene: T.Scene, pbr: OscRetailPbrPalette, mats: IcMats): (p: Pos) => void {
  const mainG = makeNorthGroup(scene, 'InterContinental 2F Express Shuttle Portal')
  const detailG = makeNorthGroup(scene, 'InterContinental 2F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const Y = GFO_IC_2F_Y // 6

  const atlas = new OscSignAtlas({
    name: 'InterContinental 2F Shuttle Atlas',
    atlasWidth: 1024,
    maxAtlasHeight: 1024,
    pxPerMeter: 170,
    theme: 'grandFront',
  })

  atlas.addPanel(
    'ic2f-header',
    3.1,
    0.72,
    (c, w, h) =>
      drawGoldLuxuryFascia(c, w, h, 'INTERCONTINENTAL OSAKA · 20F SKY LOBBY', 'ホテル直通エレベーター (1F · 2F · 20F)', '#211b17'),
    { texts: ['INTERCONTINENTAL OSAKA', '20F SKY LOBBY'] },
  )
  atlas.addPanel(
    'ic2f-dir',
    0.78,
    1.45,
    (c, w, h) =>
      drawMultiLineDirectory(c, w, h, 'INTERCONTINENTAL', 'OSAKA · EXPRESS SHUTTLE', [
        ['20F', 'Sky Lobby · Reception'],
        ['20F', '3-60 Lounge · NOKA'],
        ['20F', 'Pierre · adee Bar'],
        ['2F', 'Grand Front Bridge'],
        ['1F', 'Arrival · STRESSED'],
      ]),
    { texts: ['INTERCONTINENTAL', '20F Sky Lobby'] },
  )

  // Subtle inlaid travertine & bronze welcome mat directly outside -u shuttle doors (top y = 6.024!)
  main.block(-9.6, Y + 0.012, -160.0, 3.9, 0.024, 4.4, 0xffffff, mats.travertineHoriz)
  detail.block(-9.6, Y + 0.027, -162.12, 3.85, 0.008, 0.08, 0xb89660, pbr.brushedBronze)
  detail.block(-9.6, Y + 0.027, -157.88, 3.85, 0.008, 0.08, 0xb89660, pbr.brushedBronze)

  for (const fx of gfoIc2fFixtures) {
    if (fx.kind === 'shuttle2fSurround') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.darkEmperador)
      for (const ry of [1.2, 2.8, 4.4]) {
        detail.block(fx.u, Y + ry, fx.v, fx.w + 0.04, 0.045, fx.d + 0.04, 0xb8965e, pbr.brushedBronze)
      }
      if (fx.variant === 1) {
        // Portal header lintel strictly above grandFrontLiftArt 2F header (Y+3.42..Y+4.06) and proud west of crown!
        main.block(-7.64, Y + 4.62, -160.0, 0.3, 0.8, 4.4, 0xffffff, mats.darkEmperador)
        detail.block(-7.75, Y + 4.2, -160.0, 0.05, 0.036, 4.3, 0xffe2a4, glow)
        atlas.stamp('ic2f-header', -7.81, Y + 4.62, -160.0, -halfPi, { w: 3.1, h: 0.6 })
      }
    } else if (fx.kind === 'shuttle2fDirectoryStele') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.darkEmperador)
      detail.block(fx.u, Y + fx.height + 0.02, fx.v, fx.w + 0.04, 0.04, fx.d + 0.04, 0xb8965e, pbr.brushedBronze)
      atlas.stamp('ic2f-dir', fx.u - fx.w * 0.5 - 0.02, Y + 1.25, fx.v, -halfPi, { w: 0.76, h: 1.4 })
    }
  }

  atlas.flush(mainG, 160)
  main.finish(160)
  detail.finish(95)

  return oscFloorVisibility({
    floorY: Y,
    ...TOWER_C_WORLD_AABB,
    pad: 65,
    dy: 5.2,
    detailPad: 42,
    detailDy: 4.2,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 7. Build 20F: Sky Lobby "Water & Light", 3-60, NOKA, Pierre & adee (y = 76)
// ----------------------------------------------------------------------------

function buildFloor20(scene: T.Scene, pbr: OscRetailPbrPalette, mats: IcMats): (p: Pos) => void {
  const mainG = makeNorthGroup(scene, 'InterContinental 20F Sky Lobby & Dining')
  const detailG = makeNorthGroup(scene, 'InterContinental 20F Detail')
  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const Y = GFO_IC_20F_Y // 76

  const atlas = new OscSignAtlas({
    name: 'InterContinental 20F Sky Lobby Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    theme: 'grandFront',
  })

  atlas.addPanel(
    'ic20-dir',
    0.9,
    1.55,
    (c, w, h) =>
      drawMultiLineDirectory(c, w, h, '20F SKY LOBBY', 'INTERCONTINENTAL OSAKA', [
        ['RECP', 'Front Desk · Concierge'],
        ['3-60', 'Lounge 3-60 (SW View)'],
        ['NOKA', 'NOKA Roast & Grill (E)'],
        ['PIER', 'Pierre French Dining (NW)'],
        ['ADEE', 'adee Lounge & Bar (NE)'],
        ['21-32', 'Guest Rooms (Keycard)'],
      ]),
    { texts: ['20F SKY LOBBY', 'INTERCONTINENTAL OSAKA'] },
  )
  atlas.addPanel(
    'ic20-guest-lifts',
    4.6,
    0.72,
    (c, w, h) =>
      drawGoldLuxuryFascia(c, w, h, '21F–32F GUEST ROOMS ONLY', 'ご宿泊のお客様専用エレベーター · KEYCARD REQUIRED', '#1f1a17'),
    { texts: ['21F-32F GUEST ROOMS ONLY', 'KEYCARD REQUIRED'] },
  )
  atlas.addPanel(
    'ic20-360-sign',
    1.5,
    1.1,
    (c, w, h) => drawGoldLuxuryFascia(c, w, h, '3-60', 'LOUNGE · スリーシクスティ', '#36322d'),
    { texts: ['3-60', 'LOUNGE'] },
  )
  atlas.addPanel(
    'ic20-noka-sign',
    3.2,
    0.72,
    (c, w, h) => drawGoldLuxuryFascia(c, w, h, 'NOKA ROAST & GRILL', 'ノカ ロースト＆グリル · ALL-DAY DINING', '#2b1e16'),
    { texts: ['NOKA ROAST & GRILL'] },
  )
  atlas.addPanel(
    'ic20-pierre-sign',
    2.4,
    0.72,
    (c, w, h) => drawGoldLuxuryFascia(c, w, h, 'Pierre', 'FRENCH RESTAURANT · ピエール · MICHELIN', '#1e1916'),
    { texts: ['Pierre', 'FRENCH RESTAURANT'] },
  )
  atlas.addPanel(
    'ic20-adee-sign',
    2.4,
    0.72,
    (c, w, h) => drawGoldLuxuryFascia(c, w, h, 'adee', 'LOUNGE & BAR · アディ', '#141518'),
    { texts: ['adee', 'LOUNGE & BAR'] },
  )

  // ---- 1. 20F Floor Finishes (Strictly >= 12 mm vertical separation, ZERO Z-fighting!) ----
  // Base 20F Cream Polished Marble Floor across NORTH_TOWER_C_RING at y = 76.020
  const floorGeo = makeUpShape(NORTH_TOWER_C_RING, [], 3.2)
  main.block(0, Y + 0.02, 0, 1, 1, 1, 0xffffff, mats.creamMarble, 0, -halfPi, 0, floorGeo)

  // Subtle reflected pale-gold inlaid concentric oval floor rings mirroring the triple-oval skylight (y = 76.032!)
  const ov = GFO_IC_20F_OVAL_CENTER
  for (const [rx, rz] of [
    [ov.outerRx - 0.15, ov.outerRz - 0.15],
    [ov.midRx, ov.midRz],
    [ov.innerRx, ov.innerRz],
  ]) {
    const rOut = ellipseRing(ov.u, ov.v, rx + 0.07, rz + 0.07, 48)
    const rIn = ellipseRing(ov.u, ov.v, rx - 0.07, rz - 0.07, 48)
    const ringGeo = makeUpShape(rOut, [rIn], 2.0)
    detail.block(0, Y + 0.032, 0, 1, 1, 1, 0xc8a974, pbr.brushedBronze, 0, -halfPi, 0, ringGeo)
  }

  // Disjoint Venue Floor Inlays (top at y = 76.036 -> 16 mm strictly above 76.020 marble base!)
  const z360 = GFO_IC_20F_ZONES.lounge360Carpet
  main.block((z360.u0 + z360.u1) * 0.5, Y + 0.028, (z360.v0 + z360.v1) * 0.5, z360.u1 - z360.u0, 0.016, z360.v1 - z360.v0, 0xffffff, mats.waveCarpet360)

  const zPierre = GFO_IC_20F_ZONES.pierreFloor
  main.block((zPierre.u0 + zPierre.u1) * 0.5, Y + 0.028, (zPierre.v0 + zPierre.v1) * 0.5, zPierre.u1 - zPierre.u0, 0.016, zPierre.v1 - zPierre.v0, 0xffffff, mats.pierreTerrazzo)

  const zAdee = GFO_IC_20F_ZONES.adeeBlackMarble
  main.block((zAdee.u0 + zAdee.u1) * 0.5, Y + 0.028, (zAdee.v0 + zAdee.v1) * 0.5, zAdee.u1 - zAdee.u0, 0.016, zAdee.v1 - zAdee.v0, 0xffffff, mats.blackGoldMarble)

  // adee dark velvet cocktail lounge rug (top at y = 76.048 -> 12 mm strictly above black marble!)
  const zRug = GFO_IC_20F_ZONES.adeeLoungeRug
  main.block((zRug.u0 + zRug.u1) * 0.5, Y + 0.042, (zRug.v0 + zRug.v1) * 0.5, zRug.u1 - zRug.u0, 0.012, zRug.v1 - zRug.v0, 0xffffff, mats.adeeDarkRug)

  // Perimeter low sleek dark-bronze window sill curbs inset cleanly inside NORTH_TOWER_C_RING
  const box = GFO_IC_20F_INSET_BOX
  detail.block(box.u0 - 0.14, Y + 0.07, (box.v0 + box.v1) * 0.5, 0.18, 0.1, box.v1 - box.v0, 0x36302a, pbr.darkCharcoalFrame)
  detail.block(box.u1 + 0.14, Y + 0.07, (box.v0 + box.v1) * 0.5, 0.18, 0.1, box.v1 - box.v0, 0x36302a, pbr.darkCharcoalFrame)
  detail.block((box.u0 + box.u1) * 0.5, Y + 0.07, box.v0 - 0.14, box.u1 - box.u0, 0.1, 0.18, 0x36302a, pbr.darkCharcoalFrame)
  detail.block((box.u0 + box.u1) * 0.5, Y + 0.07, box.v1 + 0.14, box.u1 - box.u0, 0.1, 0.18, 0x36302a, pbr.darkCharcoalFrame)

  // ---- 2. 20F Ceiling + TRIPLE CONCENTRIC OVAL RECESSED GLOWING COFFERS ----
  // Outer ceiling soffit at y = 81.48 punched cleanly over interContinentalLift shaft AND outer oval!
  const liftHole = icBoxToRingUV(GFO_IC_LIFT_HOLE_UV)
  const outerOvalRing = ellipseRing(ov.u, ov.v, ov.outerRx, ov.outerRz, 56)
  const midOvalRing = ellipseRing(ov.u, ov.v, ov.midRx, ov.midRz, 48)
  const innerOvalRing = ellipseRing(ov.u, ov.v, ov.innerRx, ov.innerRz, 40)

  const mainCeilGeo = makeDownShape(NORTH_TOWER_C_RING, [liftHole, outerOvalRing], 4.0)
  main.block(0, GFO_IC_20F_CEILING.ceilingY, 0, 1, 1, 1, 0xffffff, mats.warmSoffit, 0, halfPi, 0, mainCeilGeo)

  // Upper solid cap above the oval recess (y = 81.56 -> 80 mm above soffit, seals ceiling 100%!)
  const ovalCapGeo = makeDownShape(outerOvalRing, [], 4.0)
  main.block(0, GFO_IC_20F_CEILING.ceilingTopY, 0, 1, 1, 1, 0xf2e8d4, mats.warmSoffit, 0, halfPi, 0, ovalCapGeo)

  // Triple Concentric Oval Recessed Glowing Ceiling Coffers (>= 60 mm vertical separation each!)
  // Ring 1 (Outer): y = 81.36 + warm recessed cove glow halo at y = 81.42
  const ring1Geo = makeDownShape(
    ellipseRing(ov.u, ov.v, ov.outerRx - 0.34, ov.outerRz - 0.34, 52),
    [midOvalRing],
    3.0,
  )
  main.block(0, GFO_IC_20F_CEILING.outerOvalY, 0, 1, 1, 1, 0xffffff, mats.warmSoffit, 0, halfPi, 0, ring1Geo)
  const cove1Geo = makeDownShape(outerOvalRing, [ellipseRing(ov.u, ov.v, ov.outerRx - 0.56, ov.outerRz - 0.56, 52)], 2.0)
  main.block(0, 81.42, 0, 1, 1, 1, 0xfff0cc, glow, 0, halfPi, 0, cove1Geo)

  // Ring 2 (Middle): y = 81.22 + warm recessed cove glow halo at y = 81.28
  const ring2Geo = makeDownShape(
    ellipseRing(ov.u, ov.v, ov.midRx - 0.3, ov.midRz - 0.3, 44),
    [innerOvalRing],
    3.0,
  )
  main.block(0, GFO_IC_20F_CEILING.midOvalY, 0, 1, 1, 1, 0xffffff, mats.warmSoffit, 0, halfPi, 0, ring2Geo)
  const cove2Geo = makeDownShape(midOvalRing, [ellipseRing(ov.u, ov.v, ov.midRx - 0.52, ov.midRz - 0.52, 44)], 2.0)
  main.block(0, 81.28, 0, 1, 1, 1, 0xfff0cc, glow, 0, halfPi, 0, cove2Geo)

  // Ring 3 (Inner): y = 81.08 + warm recessed cove glow halo at y = 81.14
  const ring3Geo = makeDownShape(ellipseRing(ov.u, ov.v, ov.innerRx - 0.28, ov.innerRz - 0.28, 36), [], 3.0)
  main.block(0, GFO_IC_20F_CEILING.innerOvalY, 0, 1, 1, 1, 0xffffff, mats.warmSoffit, 0, halfPi, 0, ring3Geo)
  const cove3Geo = makeDownShape(innerOvalRing, [ellipseRing(ov.u, ov.v, ov.innerRx - 0.5, ov.innerRz - 0.5, 36)], 2.0)
  main.block(0, 81.14, 0, 1, 1, 1, 0xfff0cc, glow, 0, halfPi, 0, cove3Geo)
  // Sculptural vertical cove skirts sealing all three concentric oval steps from any low viewing angle!
  for (const [ringPts, skirtY, skirtH] of [
    [outerOvalRing, 81.42, 0.12],
    [midOvalRing, 81.29, 0.14],
    [innerOvalRing, 81.15, 0.14],
  ] as const) {
    for (let i = 0; i < ringPts.length; i++) {
      const [u0, v0] = ringPts[i]
      const [u1, v1] = ringPts[(i + 1) % ringPts.length]
      const len = Math.hypot(u1 - u0, v1 - v0)
      const yaw = Math.atan2(v0 - v1, u1 - u0)
      detail.block((u0 + u1) * 0.5, skirtY, (v0 + v1) * 0.5, len + 0.03, skirtH, 0.05, 0xfff0cc, glow, yaw)
    }
  }

  // Signature Central Cylindrical Hanging Crystal-Rod Drum Chandelier beneath Inner Oval (skylobby_lpa_01.jpg!)
  detail.block(ov.u, 80.98, ov.v, 2.25, 0.1, 2.25, 0xd8c8a8, pbr.brushedAluminum, 0, 0, 0, fineCylGeo)
  detail.block(ov.u, 80.18, ov.v, 2.05, 1.48, 2.05, 0xffffff, pbr.clearGlass, 0, 0, 0, fineCylGeo)
  detail.block(ov.u, 79.42, ov.v, 2.15, 0.14, 2.15, 0xfff2d2, glow, 0, 0, 0, fineCylGeo)
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * pi * 2
    detail.pipe(
      ov.u + Math.cos(a) * 0.96,
      79.48,
      ov.v + Math.sin(a) * 0.96,
      ov.u + Math.cos(a) * 0.96,
      80.96,
      ov.v + Math.sin(a) * 0.96,
      0.018,
      0xffecc4,
      glow,
    )
  }

  // ---- 3. Mood-Darkened Architectural Ceilings & Hero Chandeliers for Pierre & adee ----
  // Pierre Dark Walnut Soffit Drop (y = 81.32 -> 160 mm cleanly below 81.48 main soffit!)
  main.block(-3.8, 81.38, -170.8, 20.6, 0.12, 12.2, 0xffffff, mats.darkSoffit)

  // Pierre TRIPLE FLOATING METALLIC RING CHANDELIERS (20f_intercontinental_skylobby_lpa_04.jpg!)
  // TorusGeometry lies in XY by default -> rx = halfPi rotates cleanly horizontal in XZ!
  const pierreRings: readonly [u: number, v: number, r: number, y: number][] = [
    [-5.8, -170.5, 2.05, 79.62],
    [-1.4, -171.2, 1.58, 79.88],
    [2.4, -170.8, 1.24, 80.12],
  ]
  for (const [ru, rv, rr, ry] of pierreRings) {
    // Sleek polished dark-chrome metallic ring band (horizontal XZ plane!)
    main.block(ru, ry + 0.06, rv, rr, rr, 1.8, 0xd4d8de, pbr.brushedAluminum, 0, halfPi, 0, torusUnitGeo)
    // Crisp glowing warm-white underside LED ring halo (strictly below metal band -> 0 overlap!)
    main.block(ru, ry - 0.035, rv, rr, rr, 1.0, 0xfff4da, glow, 0, halfPi, 0, torusGlowGeo)
    // Four ultra-slim steel suspension wires up to Pierre dark soffit (y = 81.32)
    for (let k = 0; k < 4; k++) {
      const a = (k * halfPi) + pi * 0.25
      detail.pipe(ru + Math.cos(a) * rr, ry + 0.08, rv + Math.sin(a) * rr, ru + Math.cos(a) * rr, 81.32, rv + Math.sin(a) * rr, 0.012, 0x7a7e86, steel)
    }
  }

  // adee Dark Espresso Timber Soffit Drop (y = 81.32 -> 160 mm cleanly below 81.48 main soffit!)
  main.block(18.4, 81.38, -166.4, 18.2, 0.12, 20.8, 0xffffff, mats.darkSoffit)

  // adee DUAL GIANT CIRCULAR CRUSHED-ICE CRYSTAL DISK CHANDELIERS (skylobby_lpa_03.jpg & adee_bar_01.jpg!)
  const adeeDisks: readonly [u: number, v: number, diam: number, y: number][] = [
    [18.2, -166.2, 4.5, 80.02], // Hero giant crystal disk chandelier!
    [13.4, -172.8, 2.75, 79.72], // Secondary floating crystal disk chandelier!
  ]
  for (const [du, dv, diam, dy] of adeeDisks) {
    // Recessed warm champagne-gold oval ceiling cove halo directly above disk
    detail.block(du, 81.28, dv, diam * 0.92, 0.04, diam * 0.92, 0xffe4aa, glow, 0, 0, 0, fineCylGeo)
    // Brushed-chrome upper saucer dome rim
    main.block(du, dy + 0.22, dv, diam, 0.24, diam, 0xd8dce0, pbr.brushedAluminum, 0, 0, 0, fineCylGeo)
    // Shimmering crushed-ice crystal disk diffuser belly
    main.block(du, dy, dv, diam - 0.16, 0.22, diam - 0.16, 0xffffff, mats.crushedCrystal, 0, 0, 0, fineCylGeo)
    // Crisp bright crystal underside sparkle core
    detail.block(du, dy - 0.12, dv, diam * 0.72, 0.04, diam * 0.72, 0xfff6e0, glow, 0, 0, 0, fineCylGeo)
    // Four slim chrome suspension rods up to y = 81.32
    for (let k = 0; k < 4; k++) {
      const a = k * halfPi + pi * 0.25
      const r = diam * 0.28
      detail.pipe(du + Math.cos(a) * r, dy + 0.34, dv + Math.sin(a) * r, du + Math.cos(a) * r, 81.32, dv + Math.sin(a) * r, 0.018, 0x9ca2aa, steel)
    }
  }

  // ---- 4. Build All 20F Fixtures & Hero Vignettes ----
  for (const fx of gfoIc20fFixtures) {
    if (fx.kind === 'ic20WindowPier') {
      // Floor-to-ceiling perimeter structural pier (travertine / walnut / rough split-limestone)
      const pierMat =
        fx.variant === 1 ? mats.walnutRich : fx.variant === 2 ? mats.splitLimestone : mats.travertineHoriz
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, pierMat)
      // Signature VERTICAL RIBBED BACKLIT ACRYLIC LED COLUMNS mounted on interior pier face (skylobby_lpa_01.jpg!)
      const inwardU = fx.front === '+u' ? fx.w * 0.5 + 0.06 : fx.front === '-u' ? -(fx.w * 0.5 + 0.06) : 0
      const inwardV = fx.front === '+v' ? fx.d * 0.5 + 0.06 : fx.front === '-v' ? -(fx.d * 0.5 + 0.06) : 0
      detail.block(fx.u + inwardU, Y + 2.68, fx.v + inwardV, 0.11, 2.75, 0.11, 0xffffff, mats.acrylicRibbedLed)
      // Subtle bronze top & bottom sconce caps on each LED column
      detail.block(fx.u + inwardU, Y + 1.28, fx.v + inwardV, 0.14, 0.06, 0.14, 0x8a7048, pbr.brushedBronze)
      detail.block(fx.u + inwardU, Y + 4.08, fx.v + inwardV, 0.14, 0.06, 0.14, 0x8a7048, pbr.brushedBronze)
    } else if (fx.kind === 'ic20ReceptionDesk') {
      // Cantilevered dark-walnut Reception & Concierge Desk (skylobby_lpa_01.jpg!)
      // Front desk at du in [-0.08, 0.96], rear credenza at du in [-1.48, -0.92], staff pocket du = -0.55,
      // and guest chairs at du = +1.24 (east back +1.52 <= collider +1.55) -> 0 grid margin protrusion!
      main.block(fx.u + 0.44, Y + 0.52, fx.v, 0.78, 0.96, fx.d, 0xffffff, mats.walnutRich)
      main.block(fx.u + 0.44, Y + 1.05, fx.v, 1.04, 0.1, fx.d + 0.16, 0xffffff, mats.walnutRich)
      // Warm glowing travertine recessed plinth under cantilevered desk
      detail.block(fx.u + 0.36, Y + 0.24, fx.v, 0.64, 0.42, fx.d - 1.2, 0xffffff, mats.travertineHoriz)
      detail.block(fx.u + 0.72, Y + 0.09, fx.v, 0.04, 0.08, fx.d - 1.4, 0xffe4a2, glow)
      // Rear slatted walnut concierge credenza
      main.block(fx.u - 1.2, Y + 0.46, fx.v, 0.56, 0.88, fx.d - 0.6, 0xffffff, mats.walnutRich)
      // Three striped-fabric guest chairs cleanly grounded inside reception footprint (skylobby_lpa_01.jpg!)
      for (const dv of [-2.4, 0, 2.4]) {
        addGroundedArmchair(detail, fx.u + 1.24, Y, fx.v + dv, -halfPi, mats.stripeFabric, mats.walnutRich, 0.036, 0.44)
      }
    } else if (fx.kind === 'ic20AmberDisplayScreen') {
      // Iconic glowing golden-amber backlit shelving display screen (skylobby_lpa_01.jpg!)
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, 0.18, 0xffffff, mats.amberBacklit)
      // Crisp walnut outer frame & 4x3 cubby grid dividers w/ sculptural ceramic vessels
      for (const su of [-1.75, -0.58, 0.58, 1.75]) {
        detail.block(fx.u + su, Y + fx.height * 0.5, fx.v, 0.08, fx.height + 0.04, fx.d, 0xffffff, mats.walnutRich)
      }
      for (const sy of [0.1, 0.78, 1.44, 2.1, 2.68]) {
        detail.block(fx.u, Y + sy, fx.v, fx.w + 0.06, 0.07, fx.d, 0xffffff, mats.walnutRich)
      }
      for (const [cu, cy] of [
        [-1.16, 1.04],
        [0, 1.7],
        [1.16, 1.04],
        [-1.16, 2.34],
        [1.16, 2.34],
      ]) {
        detail.block(fx.u + cu, Y + cy, fx.v, 0.24, 0.36, 0.24, 0x262220, solid, 0, 0, 0, cylGeo)
      }
    } else if (fx.kind === 'ic20LobbyLoungeSet') {
      // Sky Lobby waiting vignette: low walnut coffee table + taupe sofa + twin armchairs
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v, 1.5, 0.86, mats.walnutRich, false, 0.036, 0.48)
      addGroundedArmchair(detail, fx.u + 0.92, Y, fx.v - 0.38, -halfPi, mats.ivoryFabric, mats.walnutRich, 0.036, 0.42)
      addGroundedArmchair(detail, fx.u + 0.92, Y, fx.v + 0.38, -halfPi, mats.ivoryFabric, mats.walnutRich, 0.036, 0.42)
      addGroundedArmchair(detail, fx.u - 0.92, Y, fx.v, halfPi, mats.espressoVelvet, mats.walnutRich, 0.036, 0.42)
    } else if (fx.kind === 'ic20DirectoryPedestal') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.darkEmperador, fx.yaw)
      detail.block(fx.u, Y + fx.height + 0.02, fx.v, fx.w + 0.04, 0.04, fx.d + 0.04, 0xb8965e, pbr.brushedBronze, fx.yaw)
      const [su, sv] = localPoint(fx.u, fx.v, fx.yaw, fx.w * 0.5 + 0.02, 0)
      atlas.stamp('ic20-dir', su, Y + 1.24, sv, fx.yaw + halfPi, { w: 0.86, h: 1.48 })
    } else if (fx.kind === 'ic20GuestLiftHall') {
      // Decorative Non-Passable 21F-32F Guest-Only Elevator Hall w/ 4 Brushed-Bronze Doors!
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.travertineHoriz)
      // Four recessed brushed-bronze elevator portals facing +v south into the Sky Lobby
      const frontV = fx.v + fx.d * 0.5
      for (let i = 0; i < 4; i++) {
        const du = fx.u - 3.6 + i * 2.4
        // Dark emperador portal surround
        detail.block(du, Y + 1.38, frontV + 0.04, 1.66, 2.72, 0.08, 0xffffff, mats.darkEmperador)
        // Twin brushed-bronze doors w/ center seam
        for (const sgn of sides) {
          detail.block(du + sgn * 0.34, Y + 1.32, frontV + 0.08, 0.65, 2.52, 0.04, 0x9c825a, pbr.brushedBronze)
        }
        // Subtle glowing gold floor lantern above each guest lift door
        detail.block(du, Y + 2.84, frontV + 0.08, 0.42, 0.14, 0.05, 0xffe4a8, glow)
      }
      // Header fascia ("21F-32F GUEST ROOMS ONLY")
      atlas.stamp('ic20-guest-lifts', fx.u, Y + 3.82, frontV + 0.04, 0, { w: 4.6, h: 0.72 })
    } else if (fx.kind === 'ic20GuestLiftStanchion') {
      // Keycard reader posts & velvet-rope bronze stanchions guarding 21F-32F Guest Elevators
      const posts = 6
      for (let i = 0; i < posts; i++) {
        const pu = fx.u + fx.w * (i / (posts - 1) - 0.5)
        detail.block(pu, Y + 0.046, fx.v, 0.3, 0.032, 0.3, 0xa88a58, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(pu, Y + 0.54, fx.v, 0.055, 0.96, 0.055, 0xb8965e, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(pu, Y + 1.04, fx.v, 0.09, 0.09, 0.09, 0xd4b26e, pbr.brushedBronze, 0, 0, 0, orbGeo)
        if (i < posts - 1) {
          const nextU = fx.u + fx.w * ((i + 1) / (posts - 1) - 0.5)
          detail.pipe(pu, Y + 0.88, fx.v, nextU, Y + 0.88, fx.v, 0.024, 0x5c1f2c, solid)
        }
      }
      // Glowing keycard reader pillar at center
      detail.block(fx.u, Y + 0.62, fx.v + 0.14, 0.24, 1.18, 0.24, 0x262422, pbr.darkCharcoalFrame)
      detail.block(fx.u, Y + 1.08, fx.v + 0.27, 0.14, 0.14, 0.03, 0x62d4ff, glow)
    } else if (fx.kind === 'lounge360BoothWall') {
      // Deep-espresso high-back velvet privacy booth banquette (20f_intercontinental_lounge_360_01.jpg!)
      main.block(fx.u - 0.82, Y + fx.height * 0.5, fx.v, 0.28, fx.height, fx.d, 0xffffff, mats.espressoVelvet)
      for (const sgn of sides) {
        main.block(fx.u, Y + fx.height * 0.5, fx.v + sgn * (fx.d * 0.5 - 0.12), fx.w, fx.height, 0.22, 0xffffff, mats.espressoVelvet)
      }
      // Caramel-tan leather banquette seat + small round cocktail table inside booth
      main.block(fx.u - 0.34, Y + 0.28, fx.v, 0.72, 0.48, fx.d - 0.46, 0x9c6e44, solid)
      addGroundedDiningTable(main, detail, fx.u + 0.48, Y, fx.v, 0.72, 0.72, mats.walnutRich, true, 0.036, 0.68)
    } else if (fx.kind === 'lounge360PurpleTable') {
      // Royal-purple velvet armchairs around square dark-walnut lounge table (lounge_360_01.jpg!)
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v, 1.12, 0.96, mats.walnutRich, false, 0.036, 0.72)
      addGroundedArmchair(detail, fx.u - 0.82, Y, fx.v, halfPi, mats.royalPurpleVelvet, mats.walnutRich, 0.036, 0.44)
      addGroundedArmchair(detail, fx.u + 0.82, Y, fx.v, -halfPi, mats.royalPurpleVelvet, mats.walnutRich, 0.036, 0.44)
      addGroundedArmchair(detail, fx.u, Y, fx.v - 0.78, 0, mats.royalPurpleVelvet, mats.walnutRich, 0.036, 0.44)
      addGroundedArmchair(detail, fx.u, Y, fx.v + 0.78, pi, mats.royalPurpleVelvet, mats.walnutRich, 0.036, 0.44)
    } else if (fx.kind === 'lounge360DriftwoodCenter') {
      // Sculptural live-edge driftwood glass centerpiece table w/ tall purple orchid floral display!
      main.block(fx.u, Y + 0.46, fx.v, 1.35, 0.78, 0.82, 0x5c3a22, mats.walnutRich, fx.yaw, 0, 0, rockGeo)
      main.block(fx.u, Y + 0.88, fx.v, fx.w, 0.055, fx.d, 0xffffff, pbr.clearGlass, fx.yaw)
      // Tall clear cylinder vase + vibrant royal-purple & ivory orchid blooms
      detail.block(fx.u, Y + 1.18, fx.v, 0.24, 0.56, 0.24, 0xffffff, pbr.clearGlass, 0, 0, 0, cylGeo)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * pi * 2
        detail.block(
          fx.u + Math.cos(a) * 0.22,
          Y + 1.48 + (i % 2) * 0.14,
          fx.v + Math.sin(a) * 0.22,
          0.22,
          0.22,
          0.22,
          i % 2 === 0 ? 0x7b3296 : 0xf4eff8,
          solid,
          a,
          0,
          0,
          leafClusterGeo,
        )
      }
    } else if (fx.kind === 'lounge360AmberBar') {
      // Warm glowing golden-amber backlit translucent screen & veined-marble 3-60 Lounge Bar!
      // Front bar at u = +2.9, rear bottle wall at u = +5.4 -> open barista pocket at u = +4.75!
      main.block(fx.u - 1.1, Y + 0.54, fx.v, 0.88, 1.04, fx.d, 0xffffff, mats.darkEmperador)
      main.block(fx.u - 1.1, Y + 1.08, fx.v, 0.96, 0.06, fx.d + 0.08, 0xffffff, mats.creamMarble)
      // Tall glowing golden-amber backlit canopy & translucent glass bottle shelves (lounge_360_01.jpg!)
      main.block(fx.u + 1.2, Y + 3.45, fx.v, 0.36, 2.25, fx.d - 0.4, 0xffffff, mats.amberBacklit)
      main.block(fx.u + 1.2, Y + 1.15, fx.v, 0.58, 2.2, fx.d - 0.2, 0xffffff, mats.walnutRich)
      for (const sy of [1.55, 2.05, 2.55]) {
        detail.block(fx.u + 0.88, Y + sy, fx.v, 0.34, 0.04, fx.d - 0.8, 0xffffff, pbr.clearGlass)
        for (let k = -6; k <= 6; k++) {
          const bCol = k % 3 === 0 ? 0xd99238 : k % 3 === 1 ? 0x3b86b8 : 0xc84246
          detail.block(fx.u + 0.88, Y + sy + 0.16, fx.v + k * 0.48, 0.09, 0.28, 0.09, bCol, solid, 0, 0, 0, cylGeo)
        }
      }
      atlas.stamp('ic20-360-sign', fx.u - 1.56, Y + 2.25, fx.v - 3.6, -halfPi, { w: 1.45, h: 1.05 })
    } else if (fx.kind === 'nokaShowKitchen') {
      // NOKA Roast & Grill Walk-In Open Show Kitchen (hearth glow, smoked-stone hood, marble prep island!)
      // Rear hearth wall at u = +10.0, front marble chef island at u = +14.8 -> open chef aisle at u = +12.2!
      main.block(fx.u - 2.6, Y + 2.2, fx.v, 1.05, 4.35, fx.d, 0xffffff, mats.darkEmperador)
      // Glowing wood-fired roast hearth alcove w/ dark-brick oven lintel & iron grill grate bars!
      main.block(fx.u - 2.04, Y + 1.45, fx.v, 0.24, 1.45, 4.6, 0xffffff, mats.hearthGlow)
      detail.block(fx.u - 2.0, Y + 0.72, fx.v, 0.56, 0.1, 4.9, 0x262422, pbr.darkCharcoalFrame)
      detail.block(fx.u - 1.9, Y + 2.25, fx.v, 0.38, 0.16, 4.9, 0x262422, pbr.darkCharcoalFrame)
      for (const sgn of sides) {
        detail.block(fx.u - 1.9, Y + 1.48, fx.v + sgn * 2.38, 0.38, 1.36, 0.18, 0x262422, pbr.darkCharcoalFrame)
      }
      for (const gy of [1.05, 1.38, 1.72]) {
        detail.block(fx.u - 1.87, Y + gy, fx.v, 0.036, 0.032, 4.54, 0x1d1c1b, steel)
      }
      for (let gv = -1.8; gv <= 1.81; gv += 0.6) {
        detail.block(fx.u - 1.82, Y + 1.48, fx.v + gv, 0.032, 1.34, 0.032, 0x1d1c1b, steel)
      }
      // Sculptural smoked-stone & dark-bronze overhead exhaust hood canopy
      main.block(fx.u, Y + 3.88, fx.v, fx.w - 0.4, 1.42, fx.d - 0.6, 0x2a2624, pbr.darkCharcoalFrame)
      detail.block(fx.u, Y + 3.16, fx.v, fx.w - 0.6, 0.04, fx.d - 0.8, 0xffe4a8, glow)
      // Front cream-marble culinary prep & carving island facing +u east into dining room
      main.block(fx.u + 2.35, Y + 0.52, fx.v, 1.15, 0.98, fx.d - 0.6, 0xffffff, mats.walnutRich)
      main.block(fx.u + 2.35, Y + 1.04, fx.v, 1.32, 0.08, fx.d - 0.4, 0xffffff, mats.creamMarble)
      // Copper chafing vessels & plated roast displays on island
      for (const dv of [-2.8, -1.0, 1.0, 2.8]) {
        detail.block(fx.u + 2.35, Y + 1.2, fx.v + dv, 0.54, 0.24, 0.54, 0xb87644, pbr.brushedBronze, 0, 0, 0, cylGeo)
      }
      atlas.stamp('ic20-noka-sign', fx.u - 3.15, Y + 3.85, fx.v, -halfPi, { w: 3.2, h: 0.72 })
    } else if (fx.kind === 'nokaHostPodium') {
      main.block(fx.u - 0.42, Y + 0.56, fx.v, 0.78, 1.08, fx.d, 0xffffff, mats.walnutRich)
      main.block(fx.u - 0.42, Y + 1.12, fx.v, 0.88, 0.06, fx.d + 0.08, 0xffffff, mats.creamMarble)
      atlas.stamp('ic20-noka-sign', fx.u - 0.83, Y + 0.74, fx.v, -halfPi, { w: 1.85, h: 0.44 })
    } else if (fx.kind === 'nokaDiningTable') {
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v, 1.15, 1.15, mats.walnutRich, false, 0.036, 0.75)
      addGroundedArmchair(detail, fx.u - 0.82, Y, fx.v, halfPi, mats.walnutRich, mats.walnutRich, 0.036, 0.45)
      addGroundedArmchair(detail, fx.u + 0.82, Y, fx.v, -halfPi, mats.walnutRich, mats.walnutRich, 0.036, 0.45)
      addGroundedArmchair(detail, fx.u, Y, fx.v - 0.82, 0, mats.walnutRich, mats.walnutRich, 0.036, 0.45)
      addGroundedArmchair(detail, fx.u, Y, fx.v + 0.82, pi, mats.walnutRich, mats.walnutRich, 0.036, 0.45)
    } else if (fx.kind === 'nokaRoundTable') {
      // Round walnut dining table overlooking HEP FIVE Ferris wheel (20f_intercontinental_noka_01.jpg!)
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v, 1.48, 1.48, mats.walnutRich, true, 0.036, 0.75)
      for (let i = 0; i < 4; i++) {
        const a = i * halfPi + pi * 0.25
        addGroundedArmchair(detail, fx.u + Math.cos(a) * 0.96, Y, fx.v + Math.sin(a) * 0.96, -a - halfPi, mats.walnutRich, mats.walnutRich, 0.036, 0.45)
      }
    } else if (fx.kind === 'pierrePortalPier') {
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.splitLimestone)
      atlas.stamp('ic20-pierre-sign', fx.u, Y + 2.65, fx.v + fx.d * 0.5 + 0.025, 0, { w: 2.15, h: 0.64 })
    } else if (fx.kind === 'pierreHostDesk') {
      main.block(fx.u, Y + 0.56, fx.v + 0.42, fx.w, 1.08, 0.72, 0xffffff, mats.walnutRich)
      detail.block(fx.u, Y + 1.12, fx.v + 0.42, fx.w + 0.08, 0.05, 0.8, 0xffffff, mats.pierreTerrazzo)
    } else if (fx.kind === 'pierreVermilionWall') {
      // Dramatic dark-walnut east feature wall w/ WARM VERMILION-CRIMSON RECESSED PERIMETER LIGHT COVE (skylobby_lpa_04.jpg!)
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.walnutRich)
      // Glowing recessed vermilion-crimson light cove backing facing -u west into Pierre
      main.block(fx.u - 0.36, Y + 2.65, fx.v, 0.14, 2.55, 6.2, 0xffffff, mats.vermilionCove)
      // Dark walnut/crimson floating center feature panel strictly proud of cove so ONLY a warm vermilion perimeter halo radiates
      main.block(fx.u - 0.47, Y + 2.65, fx.v, 0.05, 2.05, 5.64, 0x3a1c16, mats.walnutRich)
      // Outer dark recessed border frame strictly outside the glowing cove aperture
      detail.block(fx.u - 0.45, Y + 3.99, fx.v, 0.1, 0.14, 6.48, 0x3b1812, mats.walnutRich)
      detail.block(fx.u - 0.45, Y + 1.31, fx.v, 0.1, 0.14, 6.48, 0x3b1812, mats.walnutRich)
      detail.block(fx.u - 0.45, Y + 2.65, fx.v - 3.17, 0.1, 2.54, 0.14, 0x3b1812, mats.walnutRich)
      detail.block(fx.u - 0.45, Y + 2.65, fx.v + 3.17, 0.1, 2.54, 0.14, 0x3b1812, mats.walnutRich)
    } else if (fx.kind === 'pierreMapleBoulder') {
      // Iconic sculptural natural dark boulder & delicate red-maple bonsai centerpiece (skylobby_lpa_04.jpg!)
      main.block(fx.u, Y + 0.54, fx.v, 1.95, 1.06, 1.58, 0xffffff, mats.boulderStone, fx.yaw, 0, 0, rockGeo)
      main.block(fx.u + 0.48, Y + 0.34, fx.v + 0.25, 0.95, 0.62, 0.85, 0xffffff, mats.boulderStone, fx.yaw + 0.7, 0, 0, rockGeo)
      // Subtle warm grazing uplight hidden at boulder base
      detail.dot(fx.u - 0.6, Y + 0.06, fx.v + 0.7, 0.22, 0.04, 0.22, 0xffe4aa, glow, true)
      // Graceful curved Japanese maple bonsai trunk & spreading branches
      detail.pipe(fx.u, Y + 0.96, fx.v, fx.u + 0.14, Y + 1.85, fx.v - 0.08, 0.055, 0x453224, solid)
      detail.pipe(fx.u + 0.14, Y + 1.85, fx.v - 0.08, fx.u - 0.42, Y + 2.52, fx.v + 0.28, 0.032, 0x453224, solid)
      detail.pipe(fx.u + 0.14, Y + 1.85, fx.v - 0.08, fx.u + 0.58, Y + 2.48, fx.v - 0.24, 0.032, 0x453224, solid)
      detail.pipe(fx.u + 0.14, Y + 1.85, fx.v - 0.08, fx.u + 0.05, Y + 2.86, fx.v + 0.12, 0.028, 0x453224, solid)
      // Sculpted layered crimson & autumn-gold maple foliage cloud clusters (strictly FrontSide 3D clusters!)
      const foliagePts: readonly [du: number, dy: number, dv: number, s: number, crimson: boolean][] = [
        [-0.48, 2.58, 0.32, 0.76, true],
        [-0.12, 2.74, 0.18, 0.84, false],
        [0.48, 2.54, -0.22, 0.78, true],
        [0.14, 2.94, 0.04, 0.74, true],
        [-0.28, 2.28, -0.24, 0.66, false],
        [0.36, 2.22, 0.34, 0.64, true],
      ]
      for (const [du, dy, dv, sc, isCrimson] of foliagePts) {
        main.block(
          fx.u + du,
          Y + dy,
          fx.v + dv,
          sc,
          sc * 0.56,
          sc,
          0xffffff,
          isCrimson ? mats.mapleCrimson : mats.mapleAutumn,
          du * 2.1,
          0,
          0,
          leafClusterGeo,
        )
      }
    } else if (fx.kind === 'pierreCommunalTable') {
      // Live-edge dark walnut communal chef's table w/ grounded ivory dining chairs (pierre_dining_02.jpg!)
      main.block(fx.u, Y + 0.74, fx.v, fx.w - 0.5, 0.08, 1.02, 0xffffff, mats.walnutRich)
      for (const su of [-1.9, 1.9]) {
        detail.block(fx.u + su, Y + 0.38, fx.v, 0.14, 0.68, 0.78, 0x26201c, mats.walnutRich)
      }
      for (const du of [-1.6, -0.55, 0.55, 1.6]) {
        addGroundedArmchair(detail, fx.u + du, Y, fx.v - 0.82, 0, mats.ivoryFabric, mats.walnutRich, 0.036, 0.44)
        addGroundedArmchair(detail, fx.u + du, Y, fx.v + 0.82, pi, mats.ivoryFabric, mats.walnutRich, 0.036, 0.44)
      }
    } else if (fx.kind === 'pierreWindowTable') {
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v, 1.05, 0.92, mats.walnutRich, false, 0.036, 0.75)
      addGroundedArmchair(detail, fx.u - 0.78, Y, fx.v, halfPi, mats.ivoryFabric, mats.walnutRich, 0.036, 0.44)
      addGroundedArmchair(detail, fx.u + 0.78, Y, fx.v, -halfPi, mats.ivoryFabric, mats.walnutRich, 0.036, 0.44)
    } else if (fx.kind === 'pierreCurvedBanquette') {
      // Sculptural curved ivory-cream wrap-around banquette pod w/ dark walnut round table (skylobby_lpa_04.jpg!)
      const segs = 7
      const arcR = 1.48
      for (let i = 0; i < segs; i++) {
        const a = pi * (0.14 + (i / (segs - 1)) * 0.72)
        const bu = fx.u + Math.cos(a) * arcR
        const bv = fx.v + Math.sin(a) * arcR * 0.82
        const segYaw = -a + halfPi
        main.block(bu, Y + 0.62, bv, 0.74, 1.18, 0.24, 0xffffff, mats.ivoryFabric, segYaw)
        main.block(fx.u + Math.cos(a) * (arcR - 0.34), Y + 0.26, fx.v + Math.sin(a) * (arcR * 0.82 - 0.32), 0.72, 0.44, 0.54, 0xffffff, mats.ivoryFabric, segYaw)
      }
      // Round dark-walnut fine dining table & twin ivory tub chairs
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v - 0.12, 1.32, 1.32, mats.walnutRich, true, 0.036, 0.75)
      addGroundedArmchair(detail, fx.u - 0.76, Y, fx.v - 0.95, 0.45, mats.ivoryFabric, mats.walnutRich, 0.036, 0.44)
      addGroundedArmchair(detail, fx.u + 0.76, Y, fx.v - 0.95, -0.45, mats.ivoryFabric, mats.walnutRich, 0.036, 0.44)
    } else if (fx.kind === 'adeeStackedStoneWall') {
      // Rough-hewn stacked-stone architectural wall w/ recessed square light niches (skylobby_lpa_03.jpg!)
      main.block(fx.u, Y + fx.height * 0.5, fx.v, fx.w, fx.height, fx.d, 0xffffff, mats.splitLimestone)
      // Rhythmic projecting stone relief blocks creating dramatic shadow checkerboard
      for (let r = 0; r < 5; r++) {
        for (let k = -4; k <= 4; k++) {
          if ((r + k) % 2 !== 0) continue
          detail.block(fx.u + 0.45, Y + 0.8 + r * 0.92, fx.v + k * 1.12, 0.14, 0.62, 0.76, 0xffffff, mats.splitLimestone)
        }
      }
      // Grazing warm top cove wash along stacked-stone wall
      detail.block(fx.u + 0.5, Y + 5.24, fx.v, 0.14, 0.06, fx.d - 0.4, 0xffe4aa, glow)
      atlas.stamp('ic20-adee-sign', fx.u + 0.46, Y + 2.85, fx.v + fx.d * 0.5 - 1.2, halfPi, { w: 2.2, h: 0.66 })
    } else if (fx.kind === 'adeeHostPodium') {
      main.block(fx.u - 0.25, Y + 0.56, fx.v, 0.68, 1.08, fx.d, 0xffffff, mats.blackGoldMarble)
      detail.block(fx.u - 0.25, Y + 1.12, fx.v, 0.76, 0.05, fx.d + 0.08, 0xb89660, pbr.brushedBronze)
    } else if (fx.kind === 'adeeOnyxBar') {
      // Glowing Backlit Translucent Onyx Bar Counter & Illuminated Back-Bar (skylobby_lpa_03.jpg & adee_bar_01.jpg!)
      // Front onyx counter at u = +22.2, rear back-bar at u = +25.7 -> open bartender aisle at u = +24.4!
      main.block(fx.u - 1.4, Y + 0.52, fx.v, 0.82, 0.98, fx.d - 0.6, 0xffffff, mats.backlitOnyx)
      main.block(fx.u - 1.45, Y + 1.05, fx.v, 1.14, 0.09, fx.d - 0.3, 0xffffff, mats.blackGoldMarble)
      // Glowing recessed foot-rail light strip under onyx bar
      detail.block(fx.u - 1.84, Y + 0.08, fx.v, 0.05, 0.06, fx.d - 0.8, 0xffe6a8, glow)
      // Grounded black-leather high swivel bar stools facing the onyx bar!
      for (let dv = -4.6; dv <= 4.6; dv += 1.54) {
        addGroundedHighStool(detail, fx.u - 2.38, Y, fx.v + dv, halfPi, mats.blackLeather, 0.036, 0.76)
      }
      // Illuminated multi-tier back-bar liquor showcase against rough-stone east piers
      main.block(fx.u + 1.95, Y + 0.54, fx.v, 0.82, 1.04, fx.d - 0.4, 0xffffff, mats.blackGoldMarble)
      for (const sy of [1.45, 2.02, 2.58]) {
        detail.block(fx.u + 2.05, Y + sy, fx.v, 0.42, 0.045, fx.d - 1.0, 0xffe4a8, glow)
        for (let k = -9; k <= 9; k++) {
          const bCol = k % 3 === 0 ? 0xe09634 : k % 3 === 1 ? 0x2e7a56 : 0xb83834
          detail.block(fx.u + 2.05, Y + sy + 0.16, fx.v + k * 0.52, 0.09, 0.28, 0.09, bCol, solid, 0, 0, 0, cylGeo)
        }
      }
    } else if (fx.kind === 'adeeCommunalBarTable') {
      // Long high-top veined-marble communal bar table w/ backlit floor runner & grounded stools (adee_bar_01.jpg!)
      main.block(fx.u, Y + 0.98, fx.v, 1.02, 0.12, fx.d, 0xffffff, mats.blackGoldMarble)
      for (const sv of [-2.8, 0, 2.8]) {
        detail.block(fx.u, Y + 0.5, fx.v + sv, 0.48, 0.92, 0.32, 0xffffff, mats.splitLimestone)
      }
      // Luminous backlit glass runner embedded along floor beneath communal table (top y = 76.046!)
      detail.block(fx.u, Y + 0.042, fx.v, 0.62, 0.012, fx.d - 0.4, 0xffe8b4, glow)
      for (let dv = -2.8; dv <= 2.8; dv += 1.4) {
        addGroundedHighStool(detail, fx.u - 0.86, Y, fx.v + dv, halfPi, mats.blackLeather, 0.036, 0.74)
        addGroundedHighStool(detail, fx.u + 0.86, Y, fx.v + dv, -halfPi, mats.blackLeather, 0.036, 0.74)
      }
    } else if (fx.kind === 'adeeLoungeCluster') {
      // Low matte-black leather lounge armchairs around round walnut cocktail table (skylobby_lpa_03.jpg!)
      const floorOff = fx.variant === 0 ? 0.048 : 0.036
      addGroundedDiningTable(main, detail, fx.u, Y, fx.v, 1.18, 1.18, mats.walnutRich, true, floorOff, 0.54)
      for (let i = 0; i < 4; i++) {
        const a = i * halfPi + fx.yaw + pi * 0.25
        addGroundedArmchair(detail, fx.u + Math.cos(a) * 0.98, Y, fx.v + Math.sin(a) * 0.98, -a - halfPi, mats.blackLeather, mats.blackLeather, floorOff, 0.4)
      }
    }
  }

  atlas.flush(mainG, 220)
  main.finish(220)
  detail.finish(125)

  return oscFloorVisibility({
    floorY: Y,
    ...TOWER_C_WORLD_AABB,
    pad: 80,
    dy: 6.4,
    detailPad: 55,
    detailDy: 5.2,
  }).attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// 8. Public Entry Point
// ----------------------------------------------------------------------------

export function gfoInterContinentalArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const mats = icMats()
  const updates = [
    buildFloor1(scene, pbr, mats),
    buildFloor2(scene, pbr, mats),
    buildFloor20(scene, pbr, mats),
  ]
  return (p: Pos) => {
    for (const fn of updates) fn(p)
  }
}
