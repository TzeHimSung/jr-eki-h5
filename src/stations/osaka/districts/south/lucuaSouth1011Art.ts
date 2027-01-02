import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel, warm } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { rampPoint, type Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  addOscHoarding,
  drawOscFascia,
  OSC_PALETTE,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import {
  LUCUA_1011_CEILINGS,
  LUCUA_1011_FLOORS,
  LUCUA_1011_LIFT_ZONES,
  LUCUA_1011_MAIN_RECT,
  LUCUA_1011_SE_CURVED_CEIL_POLY,
  LUCUA_1011_SE_STEPPED_WING,
  LUCUA_1011_SOUTH_BAY,
  LUCUA_1011_SW_ALCOVE,
  LUCUA_10F_Y,
  LUCUA_11F_TO_12F_CEIL_HOLES,
  LUCUA_11F_Y,
  lucua1011EscalatorWellBox,
  lucua1011Fixtures,
  lucua1011Hoardings,
  lucua1011Shops,
  lucuaSouth1011Escalators,
  lucuaSouth1011Ramps,
  subtractLucua1011Rects,
  type Bounds2D,
  type Lucua1011EscalatorSpec,
  type Lucua1011FixtureSpec,
  type Lucua1011FloorY,
  type Lucua1011HoardingSpec,
  type Lucua1011ShopSpec,
  type LucuaFaceDir,
} from './lucuaSouth1011Layout.ts'

// ============================================================================
// Phase 5 — LUCUA SOUTH 10F–11F ("LUCUA キャラクターズワールド")
// 4K Procedural Art Builder + 8F->10F "9F 改装中" Hoarding Pass-Through Shafts
// & 10F->11F Paired Escalators.
//
// Quality, VRAM & Contract Guarantees:
//   - Exactly 3 packed OscSignAtlas sheets (<= 3 budget; each <= 2048 x 1600,
//     FrontSide only, <= 12% aspect error, 1 draw call per sheet).
//   - Strict oscFloorVisibility(dy=6.4, detailDy=5.2) on 10F & 11F so the
//     5.48 m ceiling never pops out, plus floorY=29.5 (dy=5.5) for 9F shafts.
//   - Crisp disjoint warm-grey #C8C5BF floor inlays across 11F walkways to
//     override environment.ts localFinish(39) dark stone cleanly (0 coplanar).
//   - Shared oscRetailPbr() + cached LUCUA 10F-11F PBR materials disposed
//     cleanly on onResetArt() + releaseDrawingSurface().
//   - Zero DoubleSide, zero coplanar overlaps, zero floating furniture legs,
//     recessed behind-counter staff (0 waist clipping), zero forbidden bare
//     numbers (36-46 / 56-58), zero duplicated English on JP escalator blades.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const orbGeo = new T.SphereGeometry(0.5, 14, 12)

// ----------------------------------------------------------------------------
// 1. Bespoke Cached LUCUA SOUTH 10F-11F PBR Materials (Disposed on resetArt)
// ----------------------------------------------------------------------------

interface Lucua1011Mats {
  readonly floor10fWarmTile: T.MeshStandardMaterial
  readonly floor11fWarmGray: T.MeshStandardMaterial
  readonly jojoDarkConcrete: T.MeshStandardMaterial
  readonly jojoObsidian: T.MeshStandardMaterial
  readonly jojoCrimsonAlcove: T.MeshStandardMaterial
  readonly iggyYellowLacquer: T.MeshStandardMaterial
  readonly iggyCheckTile: T.MeshStandardMaterial
  readonly iggyCrimsonCove: T.MeshStandardMaterial
  readonly namcoRedPortal: T.MeshStandardMaterial
  readonly gundamBlueprintNavy: T.MeshStandardMaterial
  readonly gundamPedestalSlate: T.MeshStandardMaterial
  readonly gundamCyanAccent: T.MeshStandardMaterial
  readonly darkCeil11f: T.MeshStandardMaterial
  readonly chiikawaBrick: T.MeshStandardMaterial
  readonly chiikawaPastelFloor: T.MeshStandardMaterial
  readonly chiikawaArchCream: T.MeshStandardMaterial
  readonly sanrioPastelMural: T.MeshStandardMaterial
  readonly tamashiiDrumSlate: T.MeshStandardMaterial
  readonly evaNervPanel: T.MeshStandardMaterial
  readonly naganoPureWhite: T.MeshStandardMaterial
  readonly naganoSkyBlue: T.MeshStandardMaterial
  readonly strictGCobalt: T.MeshStandardMaterial
  readonly hoardingGypsum9f: T.MeshStandardMaterial
  readonly hoardingTrimGray9f: T.MeshStandardMaterial
  readonly bandaiOrange: T.MeshStandardMaterial
  readonly ichibanRed: T.MeshStandardMaterial
  readonly gachaSky: T.MeshStandardMaterial
}

let cachedMats: Lucua1011Mats | null = null

function makeStoneTileTex(seed: number, baseHex: string, shades: readonly string[], grout: string, rep = 8) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    const cells = 4
    const step = 256 / cells
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        c.fillStyle = shades[Math.floor(rng() * shades.length)]
        c.fillRect(col * step + 1.5, r * step + 1.5, step - 3, step - 3)
      }
    }
    c.fillStyle = grout
    for (let i = 0; i < cells; i++) {
      c.fillRect(0, i * step, 256, 1.5)
      c.fillRect(i * step, 0, 1.5, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rep, rep)
  return tex
}

function makeMottledConcreteTex() {
  const rng = random(5101)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#4a4947'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1600; i++) {
      const v = 56 + Math.floor(rng() * 34)
      c.fillStyle = `rgba(${v},${v - 1},${v - 3},0.28)`
      c.fillRect(rng() * 256, rng() * 256, 6 + rng() * 14, 5 + rng() * 12)
    }
    c.fillStyle = 'rgba(28, 28, 30, 0.25)'
    c.fillRect(0, 127, 256, 1.5)
    c.fillRect(127, 0, 1.5, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 4)
  return tex
}

function makeIggyCheckTileTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#faf6ee'
    c.fillRect(0, 0, 256, 256)
    const step = 32
    // Crisp black-white checkered waist band along upper third (matching 10f_lucua_south_jojo_iggy_cafe_202611.jpg!)
    for (let r = 2; r < 4; r++) {
      for (let col = 0; col < 8; col++) {
        c.fillStyle = (r + col) % 2 === 0 ? '#181a1e' : '#faf6ee'
        c.fillRect(col * step, r * step, step, step)
      }
    }
    // Warm square ceramic tile grout grid
    c.fillStyle = 'rgba(130, 122, 110, 0.34)'
    for (let i = 0; i < 8; i++) {
      c.fillRect(0, i * step, 256, 1.5)
      c.fillRect(i * step, 0, 1.5, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

function makeChiikawaBrickTex() {
  const rng = random(5112)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#e6ded4'
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    const bw = 64
    const tones = ['#9e7460', '#a87d68', '#8f6654', '#b08670']
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (bw / 2)
      for (let col = -1; col < 5; col++) {
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(col * bw + shift + 2.5, r * rh + 2.5, bw - 5, rh - 5)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(5, 2)
  return tex
}

function makeSanrioCeilingMuralTex() {
  const tex = canvas(512, 512, (c) => {
    const grad = c.createLinearGradient(0, 0, 512, 512)
    grad.addColorStop(0, '#eadce8')
    grad.addColorStop(0.5, '#f6e8f2')
    grad.addColorStop(1, '#d8eefa')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 512)
    // Playful original pastel ribbons, clouds, stars & hearts (matching Sanrio Hello Stage pastel ceiling mood!)
    const accents = ['#f498c0', '#8ad2f5', '#f8d668', '#b8a2f0', '#96e0c2']
    const rng = random(5118)
    for (let i = 0; i < 48; i++) {
      const cx = rng() * 512
      const cy = rng() * 512
      const r = 10 + rng() * 24
      c.fillStyle = accents[i % accents.length]
      c.globalAlpha = 0.45
      if (i % 3 === 0) {
        c.beginPath()
        c.arc(cx, cy, r, 0, pi * 2)
        c.fill()
      } else if (i % 3 === 1) {
        // 4-point sparkle star
        c.beginPath()
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * pi * 2
          const rad = k % 2 === 0 ? r : r * 0.38
          if (k === 0) c.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad)
          else c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad)
        }
        c.closePath()
        c.fill()
      } else {
        // Pastel bow / ribbon band
        c.fillRect(cx - r, cy - r * 0.28, r * 2, r * 0.56)
      }
    }
    c.globalAlpha = 1
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

function makeEvaNervPanelTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#ecece8'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = 'rgba(136, 138, 134, 0.42)'
    c.lineWidth = 2
    // Angular futuristic NERV chamfer panel joints
    c.beginPath()
    c.moveTo(0, 72)
    c.lineTo(96, 72)
    c.lineTo(128, 104)
    c.lineTo(256, 104)
    c.moveTo(0, 198)
    c.lineTo(148, 198)
    c.lineTo(176, 170)
    c.lineTo(256, 170)
    c.moveTo(128, 0)
    c.lineTo(128, 256)
    c.stroke()
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

function makeStrictGLouverTex() {
  const tex = canvas(128, 128, (c) => {
    c.fillStyle = '#1448a8'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#0a2254'
    for (let x = 4; x < 128; x += 8) {
      c.fillRect(x, 6, 3, 116)
    }
    c.fillStyle = 'rgba(140, 200, 255, 0.25)'
    c.fillRect(0, 0, 128, 4)
    c.fillRect(0, 124, 128, 4)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 1)
  return tex
}

function makeHoarding9fGypsumTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#edeae3'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#d4d0c7'
    for (let x = 0; x < 256; x += 64) c.fillRect(x, 0, 2, 256)
    c.fillStyle = 'rgba(184, 185, 188, 0.38)'
    c.fillRect(0, 176, 256, 24)
    c.fillStyle = 'rgba(0, 95, 99, 0.30)'
    c.fillRect(0, 200, 256, 6)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

function getLucua1011Mats(): Lucua1011Mats {
  if (cachedMats) return cachedMats
  cachedMats = {
    floor10fWarmTile: new T.MeshStandardMaterial({
      name: 'LUCUA SOUTH 10F Warm-Beige Stone Tile',
      map: makeStoneTileTex(5100, '#e2ddd4', ['#e6e1d8', '#dfd9cf', '#dad4c9', '#eae5dc'], 'rgba(155, 148, 138, 0.26)', 10),
      roughness: 0.34,
      metalness: 0.05,
      emissive: 0x3b3832,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    floor11fWarmGray: new T.MeshStandardMaterial({
      name: 'LUCUA SOUTH 11F Bright Warm-Gray Corridor Tile',
      map: makeStoneTileTex(5110, '#c8c5bf', ['#ccc9c3', '#c4c1bb', '#d0cdc7', '#bfbcb6'], 'rgba(116, 114, 110, 0.28)', 12),
      roughness: 0.44,
      metalness: 0.05,
      emissive: 0x3a3936,
      emissiveIntensity: 0.34,
      side: T.FrontSide,
    }),
    jojoDarkConcrete: new T.MeshStandardMaterial({
      name: 'LUCUA 10F JOJO WORLD Mottled Dark Concrete',
      map: makeMottledConcreteTex(),
      roughness: 0.62,
      metalness: 0.08,
      emissive: 0x1c1b1a,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    jojoObsidian: new T.MeshStandardMaterial({
      name: 'LUCUA 10F JOJO WORLD Matte Obsidian',
      color: 0x15161a,
      roughness: 0.42,
      metalness: 0.22,
      emissive: 0x0b0c10,
      emissiveIntensity: 0.18,
      side: T.FrontSide,
    }),
    jojoCrimsonAlcove: new T.MeshStandardMaterial({
      name: 'LUCUA 10F JOJO WORLD Crimson Gothic Alcove',
      color: 0xa3121e,
      roughness: 0.46,
      metalness: 0.1,
      emissive: 0x4c070d,
      emissiveIntensity: 0.38,
      side: T.FrontSide,
    }),
    iggyYellowLacquer: new T.MeshStandardMaterial({
      name: 'LUCUA 10F IGGY CAFE Canary Yellow Lacquer',
      color: 0xf5c829,
      roughness: 0.26,
      metalness: 0.08,
      emissive: 0x453506,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    iggyCheckTile: new T.MeshStandardMaterial({
      name: 'LUCUA 10F IGGY CAFE Checkered Square Tile',
      map: makeIggyCheckTileTex(),
      roughness: 0.3,
      metalness: 0.06,
      emissive: 0x3b3832,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    iggyCrimsonCove: new T.MeshStandardMaterial({
      name: 'LUCUA 10F IGGY CAFE Crimson Ceiling Cove',
      color: 0xd9383a,
      roughness: 0.42,
      metalness: 0.06,
      emissive: 0x561012,
      emissiveIntensity: 0.34,
      side: T.FrontSide,
    }),
    namcoRedPortal: new T.MeshStandardMaterial({
      name: 'LUCUA 10F namco Saturated Red Portal',
      color: 0xe21b22,
      roughness: 0.28,
      metalness: 0.06,
      emissive: 0x520608,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    gundamBlueprintNavy: new T.MeshStandardMaterial({
      name: 'LUCUA 10F GUNDAM HEAD LAB Steel-Navy Blueprint Backing',
      color: 0x1c2b42,
      roughness: 0.42,
      metalness: 0.24,
      emissive: 0x0b1524,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    gundamPedestalSlate: new T.MeshStandardMaterial({
      name: 'LUCUA 10F GUNDAM HEAD LAB Beveled Slate Pedestal',
      color: 0x25272b,
      roughness: 0.46,
      metalness: 0.28,
      emissive: 0x121316,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    gundamCyanAccent: new T.MeshStandardMaterial({
      name: 'LUCUA 10F GUNDAM CARD GAME Ice-Cyan Header Frame',
      color: 0x8cf0f5,
      roughness: 0.22,
      metalness: 0.1,
      emissive: 0x3c949c,
      emissiveIntensity: 0.46,
      side: T.FrontSide,
    }),
    darkCeil11f: new T.MeshStandardMaterial({
      name: 'LUCUA SOUTH 11F Modern Dark-Charcoal Ceiling',
      color: 0x2b2d30,
      roughness: 0.82,
      metalness: 0.06,
      emissive: 0x131417,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    chiikawaBrick: new T.MeshStandardMaterial({
      name: 'LUCUA 11F Chiikawa Park Red-Brown Brick Wainscot',
      map: makeChiikawaBrickTex(),
      roughness: 0.78,
      metalness: 0.03,
      emissive: 0x2c1f19,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    chiikawaPastelFloor: new T.MeshStandardMaterial({
      name: 'LUCUA 11F Chiikawa Park Pastel Cream Floor',
      map: makeStoneTileTex(5114, '#f5ece6', ['#f8f0ea', '#f2e6df', '#f6ece7', '#efe4dc'], 'rgba(182, 168, 158, 0.24)', 6),
      roughness: 0.38,
      metalness: 0.04,
      emissive: 0x423a35,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    chiikawaArchCream: new T.MeshStandardMaterial({
      name: 'LUCUA 11F Chiikawa Bear-Ear Warm Cream Arch',
      color: 0xfff8e6,
      roughness: 0.34,
      metalness: 0.04,
      emissive: 0x4c4434,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    sanrioPastelMural: new T.MeshStandardMaterial({
      name: 'LUCUA 11F Sanrio Hello Stage Pastel Ceiling Mural',
      map: makeSanrioCeilingMuralTex(),
      roughness: 0.62,
      metalness: 0.03,
      emissive: 0x443c48,
      emissiveIntensity: 0.34,
      side: T.FrontSide,
    }),
    tamashiiDrumSlate: new T.MeshStandardMaterial({
      name: 'LUCUA 11F TAMASHII NATIONS Dark-Slate Drum Soffit',
      color: 0x222428,
      roughness: 0.42,
      metalness: 0.26,
      emissive: 0x101114,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    evaNervPanel: new T.MeshStandardMaterial({
      name: 'LUCUA 11F EVANGELION STORE NERV Chamfered Panel',
      map: makeEvaNervPanelTex(),
      roughness: 0.46,
      metalness: 0.14,
      emissive: 0x3b3b38,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    naganoPureWhite: new T.MeshStandardMaterial({
      name: 'LUCUA 11F Nagano Market Pure-White Gallery Finish',
      color: 0xf5f6f7,
      roughness: 0.34,
      metalness: 0.04,
      emissive: 0x424446,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    naganoSkyBlue: new T.MeshStandardMaterial({
      name: 'LUCUA 11F Nagano Market Sky-Blue Trim',
      color: 0x7ecdf2,
      roughness: 0.28,
      metalness: 0.08,
      emissive: 0x224f68,
      emissiveIntensity: 0.36,
      side: T.FrontSide,
    }),
    strictGCobalt: new T.MeshStandardMaterial({
      name: 'LUCUA 11F STRICT-G Cobalt Perforated Metal Fascia',
      map: makeStrictGLouverTex(),
      roughness: 0.34,
      metalness: 0.44,
      emissive: 0x0a2458,
      emissiveIntensity: 0.34,
      side: T.FrontSide,
    }),
    hoardingGypsum9f: new T.MeshStandardMaterial({
      name: 'Daimaru 9F Renovation Hoarding Gypsum',
      map: makeHoarding9fGypsumTex(),
      roughness: 0.84,
      metalness: 0.03,
      emissive: 0x3c3a36,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    hoardingTrimGray9f: new T.MeshStandardMaterial({
      name: 'Daimaru 9F Renovation Hoarding Dark Gray Trim',
      color: 0x4a4d52,
      roughness: 0.46,
      metalness: 0.36,
      emissive: 0x16181a,
      emissiveIntensity: 0.16,
      side: T.FrontSide,
    }),
    bandaiOrange: new T.MeshStandardMaterial({
      name: 'LUCUA 10F BANDAI CANDY Vibrant Orange',
      color: 0xf07818,
      roughness: 0.34,
      metalness: 0.06,
      emissive: 0x4a2204,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    ichibanRed: new T.MeshStandardMaterial({
      name: 'LUCUA 10F Ichiban Kuji Crisp Red',
      color: 0xd91e2a,
      roughness: 0.34,
      metalness: 0.06,
      emissive: 0x48080c,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    gachaSky: new T.MeshStandardMaterial({
      name: 'LUCUA 11F Gacha World Bright Sky Blue',
      color: 0x1fa2e8,
      roughness: 0.3,
      metalness: 0.08,
      emissive: 0x083450,
      emissiveIntensity: 0.3,
      side: T.FrontSide,
    }),
  }
  return cachedMats
}

onResetArt(() => {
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
// 2. Reusable 2D Canvas Painters (Packed into 3 Per-Floor OscSignAtlas Sheets)
// ----------------------------------------------------------------------------

function drawLucuaEscBlade(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jp: string,
  en: string,
  dir: 'up' | 'down',
  isLucuaTarget: boolean,
) {
  c.fillStyle = isLucuaTarget ? '#22242a' : '#2c2520'
  c.fillRect(0, 0, w, h)
  c.fillStyle = isLucuaTarget ? '#e85a1c' : '#d6b87c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  const badgeW = Math.round(h * 0.96)
  c.fillStyle = isLucuaTarget ? '#333640' : '#4e3f35'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.16), badgeW, Math.round(h * 0.68))
  c.strokeStyle = isLucuaTarget ? '#e85a1c' : '#d6b87c'
  c.lineWidth = Math.max(2, Math.round(h * 0.03))
  c.strokeRect(Math.round(h * 0.1), Math.round(h * 0.16), badgeW, Math.round(h * 0.68))
  label(c, floorCode, h * 0.1 + badgeW / 2, h * 0.52, h * 0.42, '#ffffff', 800, 'center', badgeW * 0.86)
  const tx = h * 0.22 + badgeW
  const textMaxW = w - tx - h * 0.96
  label(c, jp, tx, h * 0.38, h * 0.26, '#fffaf2', 720, 'left', textMaxW)
  label(c, en, tx, h * 0.74, h * 0.175, isLucuaTarget ? '#d4dae4' : '#dcd0bc', 540, 'left', textMaxW)
  drawArrow(
    c,
    w - h * 0.48,
    h * 0.52,
    h * 0.46,
    dir === 'up' ? 'upRight' : 'downRight',
    isLucuaTarget ? '#ff7c40' : '#e9c882',
  )
}

function drawLucuaFloorGuide(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jpTitle: string,
  enTitle: string,
  items: readonly string[],
) {
  c.fillStyle = '#f5f4f0'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#1e2026'
  c.fillRect(0, 0, w, h * 0.21)
  c.fillStyle = '#e85a1c'
  c.fillRect(0, h * 0.21, w, Math.max(4, Math.round(h * 0.022)))
  label(c, 'LUCUA SOUTH', w * 0.5, h * 0.074, h * 0.048, '#ff8d52', 740, 'center', w * 0.88)
  label(c, `${floorCode}  FLOOR GUIDE`, w * 0.5, h * 0.15, h * 0.068, '#ffffff', 800, 'center', w * 0.88)
  label(c, jpTitle, w * 0.5, h * 0.28, h * 0.052, '#222428', 740, 'center', w * 0.9)
  label(c, enTitle, w * 0.5, h * 0.335, h * 0.034, '#626670', 600, 'center', w * 0.9)
  const startY = h * 0.39
  const step = (h * 0.56) / Math.max(1, items.length)
  for (let i = 0; i < items.length; i++) {
    const ry = startY + i * step
    c.fillStyle = i % 2 === 0 ? '#eae8e2' : '#dfddd7'
    c.fillRect(w * 0.06, ry, w * 0.88, step * 0.8)
    label(c, items[i], w * 0.5, ry + step * 0.42, step * 0.4, '#1f2228', 660, 'center', w * 0.82)
  }
}

function drawComingSoonTeaser(c: Ink, w: number, h: number, floorCode: '10F' | '11F') {
  // Sleek dark-navy & crisp off-white LUCUA SOUTH teaser panel (matching 10f_13f_lucua_south_coming_soon_hoarding_202612.jpg mood)
  c.fillStyle = '#141c2c'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e85a1c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.045)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.045)), w, Math.max(4, Math.round(h * 0.045)))
  // Subtle geometric grid stars / horizon accents
  c.strokeStyle = 'rgba(140, 210, 245, 0.22)'
  c.lineWidth = 2
  c.strokeRect(w * 0.04, h * 0.1, w * 0.92, h * 0.8)
  label(c, `LUCUA SOUTH  ${floorCode}  ·  CHARACTERS WORLD`, w * 0.5, h * 0.26, h * 0.11, '#8cd6f5', 700, 'center', w * 0.84)
  label(c, 'coming soon', w * 0.5, h * 0.54, h * 0.28, '#ffffff', 820, 'center', w * 0.8)
  label(c, 'NEW CHARACTER EXPERIENCE AREA OPENING SOON', w * 0.5, h * 0.78, h * 0.095, '#d6dce6', 580, 'center', w * 0.86)
}

function drawRenovation9fNotice(c: Ink, w: number, h: number) {
  // Authentic 2026 Daimaru 9F renovation hoarding palette: #EDEAE3, #4A4D52, #B8B9BC, #005F63
  c.fillStyle = '#edeae3'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#4a4d52'
  c.fillRect(0, 0, w, h * 0.16)
  c.fillStyle = '#005f63'
  c.fillRect(0, h * 0.16, w, h * 0.045)
  label(c, '大丸梅田店   DAIMARU UMEDA', w * 0.5, h * 0.085, h * 0.085, '#f6f5f0', 740, 'center', w * 0.86)
  c.fillStyle = '#b8b9bc'
  c.fillRect(w * 0.05, h * 0.27, w * 0.9, h * 0.27)
  label(c, '9F  改装中', w * 0.5, h * 0.41, h * 0.18, '#26282c', 820, 'center', w * 0.82)
  label(c, '2027年春 リニューアル予定', w * 0.5, h * 0.66, h * 0.105, '#005f63', 740, 'center', w * 0.88)
  label(
    c,
    '9F Under Renovation · Reopening Spring 2027',
    w * 0.5,
    h * 0.8,
    h * 0.078,
    '#4a4d52',
    620,
    'center',
    w * 0.88,
  )
  label(
    c,
    'エスカレーターは 10F ルクア サウスへ直通運転しております  /  Direct to 10F',
    w * 0.5,
    h * 0.92,
    h * 0.054,
    '#5c6066',
    540,
    'center',
    w * 0.9,
  )
}

function drawRenovation9fPortalHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#edeae3'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#005f63'
  c.fillRect(0, 0, w, Math.max(5, Math.round(h * 0.1)))
  c.fillStyle = '#b8b9bc'
  c.fillRect(w * 0.04, h * 0.18, w * 0.92, h * 0.36)
  label(c, '9F 改装中  →  10F ルクア サウス直通', w * 0.5, h * 0.37, h * 0.24, '#26282c', 820, 'center', w * 0.88)
  label(
    c,
    '9F Under Renovation · Reopening Spring 2027 · Direct to 10F LUCUA SOUTH',
    w * 0.5,
    h * 0.76,
    h * 0.15,
    '#005f63',
    660,
    'center',
    w * 0.9,
  )
}

// --- 10F Hero Painters ---

function drawJojoMarquee(c: Ink, w: number, h: number) {
  c.fillStyle = '#15161a'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#a3121e'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.05)))
  c.fillRect(0, h - Math.max(3, Math.round(h * 0.05)), w, Math.max(3, Math.round(h * 0.05)))
  c.shadowColor = 'rgba(255, 252, 245, 0.9)'
  c.shadowBlur = 14
  label(c, 'THE★JOJO WORLD', w * 0.5, h * 0.44, h * 0.52, '#ffffff', 820, 'center', w * 0.88)
  c.shadowBlur = 0
  label(c, 'OSAKA · LUCUA SOUTH 10F', w * 0.5, h * 0.82, h * 0.18, '#e8b85c', 680, 'center', w * 0.72)
}

function drawJojoArtBackdrop(c: Ink, w: number, h: number) {
  // Original procedural dramatic crimson/obsidian/gold geometric star-burst exhibition mural
  c.fillStyle = '#14151a'
  c.fillRect(0, 0, w, h)
  // Dynamic diagonal crimson rays
  c.fillStyle = '#a3121e'
  c.beginPath()
  c.moveTo(0, h * 0.15)
  c.lineTo(w * 0.65, 0)
  c.lineTo(w, h * 0.45)
  c.lineTo(w * 0.35, h)
  c.closePath()
  c.fill()
  // Striking golden geometric diagonal slashes & 5-point star emblems
  c.strokeStyle = '#f2c84b'
  c.lineWidth = Math.max(4, h * 0.018)
  c.beginPath()
  c.moveTo(w * 0.08, 0)
  c.lineTo(w * 0.92, h)
  c.moveTo(w * 0.84, 0)
  c.lineTo(w * 0.16, h)
  c.stroke()
  // Crisp stylized geometric silhouette diamonds representing gothic exhibition art
  const hues = ['#32b8e8', '#e8488a', '#f4c83c', '#7660e8']
  for (let i = 0; i < 4; i++) {
    const cx = w * (0.18 + i * 0.21)
    const cy = h * (i % 2 === 0 ? 0.54 : 0.6)
    c.fillStyle = hues[i]
    c.beginPath()
    c.moveTo(cx, cy - h * 0.22)
    c.lineTo(cx + w * 0.072, cy)
    c.lineTo(cx, cy + h * 0.22)
    c.lineTo(cx - w * 0.072, cy)
    c.closePath()
    c.fill()
    c.strokeStyle = '#ffffff'
    c.lineWidth = Math.max(2, h * 0.009)
    c.stroke()
  }
  // Top crisp dark exhibition title banner (zero overlap with bottom plinth blocks!)
  c.fillStyle = 'rgba(18, 19, 24, 0.84)'
  c.fillRect(w * 0.12, h * 0.05, w * 0.76, h * 0.18)
  c.fillStyle = '#f2c84b'
  c.fillRect(w * 0.12, h * 0.225, w * 0.76, Math.max(3, Math.round(h * 0.012)))
  label(c, 'JOJO WORLD OSAKA', w * 0.5, h * 0.142, h * 0.125, '#ffffff', 860, 'center', w * 0.7)
}

function drawIggyMarquee(c: Ink, w: number, h: number) {
  c.fillStyle = '#faf6ee'
  c.fillRect(0, 0, w, h)
  // Bold canary-yellow outer frame with crisp charcoal border & checkered side strips
  c.fillStyle = '#f5c829'
  c.fillRect(w * 0.025, h * 0.06, w * 0.95, h * 0.88)
  c.strokeStyle = '#181a1e'
  c.lineWidth = Math.max(4, Math.round(h * 0.045))
  c.strokeRect(w * 0.025, h * 0.06, w * 0.95, h * 0.88)
  const sq = Math.max(8, Math.round(h * 0.15))
  for (let r = 0; r < 4; r++) {
    c.fillStyle = r % 2 === 0 ? '#181a1e' : '#ffffff'
    c.fillRect(w * 0.055, h * 0.18 + r * sq, sq, sq)
    c.fillRect(w * 0.945 - sq, h * 0.18 + r * sq, sq, sq)
  }
  // High-contrast white inner pill with bold dark charcoal IGGY CAFE lettering (photo match!)
  c.fillStyle = '#ffffff'
  c.fillRect(w * 0.15, h * 0.14, w * 0.7, h * 0.54)
  c.strokeStyle = '#181a1e'
  c.lineWidth = Math.max(3, Math.round(h * 0.036))
  c.strokeRect(w * 0.15, h * 0.14, w * 0.7, h * 0.54)
  label(c, 'IGGY CAFE', w * 0.5, h * 0.43, h * 0.44, '#181a1e', 880, 'center', w * 0.64)
  label(c, 'SWEETS · GELATO · DRINKS', w * 0.5, h * 0.82, h * 0.16, '#181a1e', 780, 'center', w * 0.72)
}

function drawNamcoHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#f6f6f6'
  c.fillRect(0, 0, w, h)
  // Subtle cool-white backlight top/bottom trim
  c.fillStyle = '#e21b22'
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.08)), w, Math.max(4, Math.round(h * 0.08)))
  label(c, 'namco', w * 0.44, h * 0.5, h * 0.66, '#e21b22', 900, 'center', w * 0.6)
  // Bandai Namco emblem box
  c.fillStyle = '#ffffff'
  c.strokeStyle = '#e21b22'
  c.lineWidth = Math.max(3, Math.round(h * 0.04))
  c.fillRect(w * 0.74, h * 0.22, w * 0.18, h * 0.52)
  c.strokeRect(w * 0.74, h * 0.22, w * 0.18, h * 0.52)
  label(c, 'BANDAI', w * 0.83, h * 0.39, h * 0.17, '#1e2024', 820, 'center', w * 0.16)
  label(c, 'NAMCO', w * 0.83, h * 0.58, h * 0.17, '#e21b22', 820, 'center', w * 0.16)
}

function drawNamcoCraneStrip(c: Ink, w: number, h: number) {
  c.fillStyle = '#fafafa'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e21b22'
  c.fillRect(0, 0, w, Math.max(2, Math.round(h * 0.1)))
  label(c, 'namco', w * 0.5, h * 0.56, h * 0.64, '#e21b22', 880, 'center', w * 0.78)
}

function drawGundamHeadPlaque(c: Ink, w: number, h: number) {
  c.fillStyle = '#d4d6da'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#25272b'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.1)))
  c.fillRect(0, h - Math.max(3, Math.round(h * 0.1)), w, Math.max(3, Math.round(h * 0.1)))
  label(c, 'GUNDAM HEAD LAB', w * 0.5, h * 0.54, h * 0.56, '#1c1e22', 860, 'center', w * 0.88)
}

function drawGundamBlueprintWall(c: Ink, w: number, h: number) {
  // Technical steel-navy schematic blueprint wall (matching 10f_lucua_south_gundam_head_lab_202612.webp)
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#142236')
  grad.addColorStop(0.5, '#1c2f4a')
  grad.addColorStop(1, '#122034')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Crisp cyan technical grid lines
  c.strokeStyle = 'rgba(120, 210, 255, 0.18)'
  c.lineWidth = 1.5
  for (let x = 0; x < w; x += Math.round(w / 18)) {
    c.beginPath()
    c.moveTo(x, 0)
    c.lineTo(x, h)
    c.stroke()
  }
  for (let y = 0; y < h; y += Math.round(h / 10)) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(w, y)
    c.stroke()
  }
  // Left & Right technical callout boxes + geometric mecha schematic wireframes
  for (const bx of [w * 0.05, w * 0.67]) {
    c.strokeStyle = '#7cd6ff'
    c.lineWidth = 2.5
    c.strokeRect(bx, h * 0.14, w * 0.28, h * 0.72)
    c.strokeStyle = 'rgba(140, 224, 255, 0.55)'
    c.beginPath()
    c.arc(bx + w * 0.14, h * 0.52, h * 0.22, 0, pi * 2)
    c.stroke()
    c.strokeRect(bx + w * 0.07, h * 0.36, w * 0.14, h * 0.32)
  }
  label(c, 'RX-78F00/E  HEAD UNIT', w * 0.19, h * 0.24, h * 0.068, '#b8e8ff', 760, 'center', w * 0.24)
  label(c, 'REAL-TIME DIAGNOSTIC · LAB 10F', w * 0.81, h * 0.24, h * 0.06, '#b8e8ff', 720, 'center', w * 0.24)
  label(c, 'GUNDAM HEAD LAB', w * 0.5, h * 0.16, h * 0.09, '#ffffff', 800, 'center', w * 0.42)
}

function drawGundamStoryStand(c: Ink, w: number, h: number) {
  c.fillStyle = '#242a36'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#3874c8'
  c.fillRect(w * 0.08, h * 0.44, w * 0.84, h * 0.48)
  c.strokeStyle = '#8ce4ff'
  c.lineWidth = 2
  c.strokeRect(w * 0.06, h * 0.04, w * 0.88, h * 0.92)
  label(c, 'GUNDAM HEAD LAB', w * 0.5, h * 0.12, h * 0.055, '#ffffff', 820, 'center', w * 0.82)
  label(c, 'STORY & ARCHIVE', w * 0.5, h * 0.19, h * 0.045, '#8ce4ff', 700, 'center', w * 0.8)
  label(c, 'RX-78F00/E  EXHIBITION', w * 0.5, h * 0.3, h * 0.036, '#d6dce6', 580, 'center', w * 0.8)
  label(c, 'LUCUA SOUTH 10F', w * 0.5, h * 0.37, h * 0.034, '#b8d4ee', 560, 'center', w * 0.8)
}

function drawGundamCardHeader(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, '#8cf0f5')
  grad.addColorStop(0.5, '#d2fcff')
  grad.addColorStop(1, '#8cf0f5')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#18242e'
  c.lineWidth = Math.max(4, Math.round(h * 0.05))
  c.strokeRect(4, 4, w - 8, h - 8)
  // Angular reticle emblem left of title
  c.strokeStyle = '#162028'
  c.lineWidth = Math.max(3, Math.round(h * 0.04))
  const rx = w * 0.16
  const ry = h * 0.5
  c.strokeRect(rx - h * 0.24, ry - h * 0.24, h * 0.48, h * 0.48)
  c.beginPath()
  c.moveTo(rx - h * 0.36, ry)
  c.lineTo(rx + h * 0.36, ry)
  c.moveTo(rx, ry - h * 0.34)
  c.lineTo(rx, ry + h * 0.34)
  c.stroke()
  label(c, 'GUNDAM CARD GAME', w * 0.56, h * 0.4, h * 0.36, '#141c24', 860, 'center', w * 0.68)
  label(c, 'ガンダムカードゲーム公式ショップ', w * 0.56, h * 0.76, h * 0.2, '#1f4458', 720, 'center', w * 0.68)
}

function drawGundamCardGrid(c: Ink, w: number, h: number) {
  c.fillStyle = '#eff6fa'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#7ae4f0'
  c.lineWidth = Math.max(6, Math.round(w * 0.025))
  c.strokeRect(4, 4, w - 8, h - 8)
  label(c, 'GUNDAM CARD GALLERY', w * 0.5, h * 0.09, h * 0.055, '#18242e', 820, 'center', w * 0.84)
  const cols = 6
  const rows = 5
  const padX = w * 0.08
  const padY = h * 0.17
  const cw = (w - padX * 2) / cols
  const ch = (h * 0.76) / rows
  const cardHues = ['#1d4e98', '#c82834', '#228a68', '#d8a428', '#5c3c98', '#2286b8']
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      c.fillStyle = cardHues[(r * 3 + col) % cardHues.length]
      c.fillRect(padX + col * cw + 3, padY + r * ch + 3, cw - 6, ch - 6)
      c.fillStyle = 'rgba(255,255,255,0.28)'
      c.fillRect(padX + col * cw + 6, padY + r * ch + 6, cw - 12, ch * 0.42)
    }
  }
}

// --- 11F Hero Painters ---

function drawChiikawaMarquee(c: Ink, w: number, h: number) {
  c.fillStyle = '#242528'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#fff8e6'
  c.lineWidth = Math.max(3, Math.round(h * 0.04))
  c.strokeRect(6, 6, w - 12, h - 12)
  c.shadowColor = 'rgba(255, 248, 224, 0.92)'
  c.shadowBlur = 14
  label(c, 'Chiikawa Park Store', w * 0.5, h * 0.42, h * 0.42, '#fffdf6', 840, 'center', w * 0.88)
  c.shadowBlur = 0
  label(c, 'ちいかわパークストア  ·  LUCUA SOUTH 11F', w * 0.5, h * 0.78, h * 0.18, '#f8d2dc', 700, 'center', w * 0.88)
}

function drawChiikawaScreen(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#a8daf8')
  grad.addColorStop(0.5, '#d8f0ff')
  grad.addColorStop(1, '#fce0ec')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Cute original pastel round bear/cat/rabbit ear silhouettes (pure geometry!)
  const circles: readonly [number, number, string][] = [
    [w * 0.24, h * 0.52, '#d0e8fc'],
    [w * 0.5, h * 0.48, '#ffffff'],
    [w * 0.76, h * 0.52, '#fcecb8'],
  ]
  for (const [cx, cy, col] of circles) {
    c.fillStyle = col
    c.beginPath()
    c.arc(cx, cy, h * 0.24, 0, pi * 2)
    c.fill()
    c.beginPath()
    c.arc(cx - h * 0.16, cy - h * 0.2, h * 0.08, 0, pi * 2)
    c.arc(cx + h * 0.16, cy - h * 0.2, h * 0.08, 0, pi * 2)
    c.fill()
  }
  label(c, 'NOW OPEN!', w * 0.5, h * 0.78, h * 0.18, '#e85a94', 860, 'center', w * 0.7)
}

function drawSanrioStageMarquee(c: Ink, w: number, h: number) {
  // Matte-black front stage plinth w/ vivid multi-color LED Sanrio Hello Stage marquee!
  c.fillStyle = '#1a1b1e'
  c.fillRect(0, 0, w, h)
  const bandGrad = c.createLinearGradient(0, 0, w, 0)
  bandGrad.addColorStop(0, '#44b8f8')
  bandGrad.addColorStop(0.35, '#ff72b6')
  bandGrad.addColorStop(0.7, '#ffd844')
  bandGrad.addColorStop(1, '#58d8a8')
  c.fillStyle = bandGrad
  c.fillRect(w * 0.04, h * 0.08, w * 0.92, h * 0.46)
  label(c, 'Sanrio', w * 0.5, h * 0.33, h * 0.38, '#ffffff', 900, 'center', w * 0.78)
  label(c, 'Hello Stage  ·  サンリオ ハローステージ', w * 0.5, h * 0.78, h * 0.22, '#f6d8ea', 780, 'center', w * 0.88)
}

function drawTamashiiDrumSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#222428'
  c.fillRect(0, 0, w, h)
  // Signature glowing red flame emblem left
  c.strokeStyle = '#e82430'
  c.lineWidth = Math.max(4, Math.round(h * 0.055))
  const ex = w * 0.11
  const ey = h * 0.5
  c.beginPath()
  c.arc(ex, ey, h * 0.28, 0.2, pi * 1.8)
  c.moveTo(ex - h * 0.18, ey - h * 0.32)
  c.lineTo(ex, ey + h * 0.08)
  c.lineTo(ex + h * 0.18, ey - h * 0.32)
  c.stroke()
  c.shadowColor = 'rgba(255, 255, 255, 0.85)'
  c.shadowBlur = 10
  label(c, 'TAMASHII NATIONS STORE', w * 0.56, h * 0.38, h * 0.36, '#ffffff', 840, 'center', w * 0.78)
  c.shadowBlur = 0
  label(c, 'O S A K A   ·   COLLECTOR GALLERY', w * 0.56, h * 0.76, h * 0.2, '#d8dde6', 680, 'center', w * 0.72)
}

function drawTamashiiCoreScreen(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#0f1624')
  grad.addColorStop(0.5, '#1b2c48')
  grad.addColorStop(1, '#301424')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Stylized geometric figure showcase cards (pure original vectors)
  const cardCols = ['#1e64c8', '#e68c22', '#d82838']
  for (let i = 0; i < 3; i++) {
    const cx = w * (0.12 + i * 0.28)
    c.fillStyle = cardCols[i]
    c.fillRect(cx, h * 0.18, w * 0.22, h * 0.62)
    c.strokeStyle = '#ffffff'
    c.lineWidth = 3
    c.strokeRect(cx, h * 0.18, w * 0.22, h * 0.62)
    c.fillStyle = 'rgba(255,255,255,0.22)'
    c.beginPath()
    c.arc(cx + w * 0.11, h * 0.44, h * 0.14, 0, pi * 2)
    c.fill()
  }
  label(c, 'TAMASHII NATIONS', w * 0.5, h * 0.1, h * 0.085, '#ffffff', 820, 'center', w * 0.84)
  label(c, 'S.H.Figuarts · METAL BUILD · SOUL OF CHOGOKIN', w * 0.5, h * 0.9, h * 0.068, '#8ce0ff', 680, 'center', w * 0.88)
}

function drawEvaWallSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#ecece8'
  c.fillRect(0, 0, w, h)
  // Subtle technical chamfer lines
  c.strokeStyle = '#c4c4be'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(0, h * 0.22)
  c.lineTo(w * 0.28, h * 0.22)
  c.lineTo(w * 0.34, h * 0.36)
  c.lineTo(w, h * 0.36)
  c.stroke()
  // Bold NERV-inspired crisp serif typography + green OSAKA
  label(c, 'EVANGELION', w * 0.5, h * 0.3, h * 0.2, '#14161a', 780, 'center', w * 0.84)
  label(c, 'STORE', w * 0.5, h * 0.52, h * 0.18, '#14161a', 740, 'center', w * 0.6)
  label(c, 'OSAKA', w * 0.5, h * 0.72, h * 0.14, '#1f8a4c', 800, 'center', w * 0.5)
  label(c, 'OFFICIAL STORE · LUCUA SOUTH 11F', w * 0.5, h * 0.89, h * 0.068, '#585c62', 600, 'center', w * 0.84)
}

function drawEvaMonitor(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, h)
  grad.addColorStop(0, '#2a0e46')
  grad.addColorStop(0.5, '#b82488')
  grad.addColorStop(1, '#3a1a78')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Geometric tactical hex/waveform display
  c.strokeStyle = '#ff9c38'
  c.lineWidth = 3
  c.beginPath()
  for (let x = 0; x <= w; x += Math.round(w / 12)) {
    const py = h * 0.5 + Math.sin(x * 0.08) * h * 0.24
    if (x === 0) c.moveTo(x, py)
    else c.lineTo(x, py)
  }
  c.stroke()
  label(c, 'TOKYO-01 // OSAKA', w * 0.5, h * 0.22, h * 0.16, '#ffd668', 780, 'center', w * 0.82)
}

function drawNaganoPopWall(c: Ink, w: number, h: number) {
  c.fillStyle = '#f5f6f7'
  c.fillRect(0, 0, w, h)
  const hues = ['#7ecdf2', '#f8b4cc', '#fae078', '#9ae2b8', '#c6b4f6']
  const cols = 6
  const rows = 3
  const cw = w / cols
  const ch = h / rows
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      c.fillStyle = hues[(r * 2 + col) % hues.length]
      c.fillRect(col * cw + 6, r * ch + 6, cw - 12, ch - 12)
      // Cute white round bear silhouette badge inside each pastel tile
      const cx = col * cw + cw / 2
      const cy = r * ch + ch * 0.54
      const rad = Math.min(cw, ch) * 0.26
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(cx, cy, rad, 0, pi * 2)
      c.arc(cx - rad * 0.72, cy - rad * 0.78, rad * 0.34, 0, pi * 2)
      c.arc(cx + rad * 0.72, cy - rad * 0.78, rad * 0.34, 0, pi * 2)
      c.fill()
    }
  }
}

function drawNaganoHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#f5f6f7'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#7ecdf2'
  c.fillRect(0, h - Math.max(5, Math.round(h * 0.1)), w, Math.max(5, Math.round(h * 0.1)))
  label(c, 'ナガノマーケット UMEDA', w * 0.5, h * 0.42, h * 0.4, '#24303c', 820, 'center', w * 0.86)
  label(c, 'NAGANO MARKET OFFICIAL STORE · LUCUA SOUTH 11F', w * 0.5, h * 0.78, h * 0.17, '#4c88a8', 660, 'center', w * 0.86)
}

// ----------------------------------------------------------------------------
// 3. Floor Inlays & Ceilings (10F Bright Gallery / 11F Dark-Charcoal Ceiling
//    + Bright #C8C5BF Floor Inlays; Strictly Disjoint -> 0 Coplanar!)
// ----------------------------------------------------------------------------

function build1011FloorInlays(main: Batch, y: Lucua1011FloorY) {
  const m = getLucua1011Mats()
  const inlayY = y + 0.012
  const h = 0.014

  const liftExclusions: Bounds2D[] = [
    {
      x0: LUCUA_1011_LIFT_ZONES.eastApron.x0 - 0.2,
      x1: LUCUA_1011_LIFT_ZONES.eastShaft.x1 + 0.2,
      z0: LUCUA_1011_LIFT_ZONES.eastApron.z0 - 0.2,
      z1: LUCUA_1011_LIFT_ZONES.eastApron.z1 + 0.2,
    },
    {
      x0: LUCUA_1011_LIFT_ZONES.southExtApron.x0 - 0.2,
      x1: LUCUA_1011_LIFT_ZONES.southExtApron.x1 + 0.2,
      z0: LUCUA_1011_LIFT_ZONES.southExtApron.z0 - 0.2,
      z1: LUCUA_1011_LIFT_ZONES.southExtShaft.z1 + 0.2,
    },
  ]

  const wells: Bounds2D[] = [
    ...lucuaSouth1011Escalators.filter((e) => e.toY === y).map((e) => lucua1011EscalatorWellBox(e, 0.14)),
    ...liftExclusions,
  ]

  if (y === 33) {
    // 10F: Bright warm-beige stone corridor spine + JOJO dark concrete + namco red portal threshold + Bandai orange/red accents!
    const jojoZone: Bounds2D = { x0: -61.6, x1: -10.0, z0: 63.8, z1: 77.6 }
    const namcoZone: Bounds2D = { x0: -61.6, x1: 4.5, z0: 87.4, z1: 96.4 }
    const gundamZone: Bounds2D = { x0: 36.0, x1: 56.8, z0: 63.8, z1: 74.6 }

    const warmStrips = subtractLucua1011Rects(
      [
        { x0: -61.6, x1: 56.8, z0: 63.8, z1: 103.2 },
        { x0: 16.4, x1: 37.8, z0: 103.42, z1: 106.4 },
        { x0: 38.1, x1: 56.0, z0: 103.42, z1: 114.6 },
      ],
      [...wells, jojoZone, namcoZone, gundamZone],
    )
    for (const r of warmStrips) {
      main.block((r.x0 + r.x1) / 2, inlayY, (r.z0 + r.z1) / 2, r.x1 - r.x0, h, r.z1 - r.z0, 0xffffff, m.floor10fWarmTile)
    }

    // NW JOJO WORLD mottled dark concrete floor
    for (const r of subtractLucua1011Rects([jojoZone], wells)) {
      main.block((r.x0 + r.x1) / 2, inlayY, (r.z0 + r.z1) / 2, r.x1 - r.x0, h, r.z1 - r.z0, 0xffffff, m.jojoDarkConcrete)
    }
    // Central-West namco bright white/grey tiled arcade floor + red threshold accent
    for (const r of subtractLucua1011Rects([namcoZone], wells)) {
      main.block((r.x0 + r.x1) / 2, inlayY, (r.z0 + r.z1) / 2, r.x1 - r.x0, h, r.z1 - r.z0, 0xf2f2f0, m.floor10fWarmTile)
    }
    // Far-NE GUNDAM HEAD LAB sleek polished grey-slate deck
    main.block(46.4, inlayY, 69.2, 20.8, h, 10.8, 0xbec2c8, m.floor11fWarmGray)
    // Vibrant Bandai Candy orange floor band (#F07818) & Ichiban Kuji red floor stripe (#D91E2A) cleanly inset
    main.block(33.2, inlayY + 0.004, 78.8, 0.72, 0.008, 4.4, 0xffffff, m.bandaiOrange)
    main.block(32.5, inlayY + 0.004, 92.2, 0.72, 0.008, 5.4, 0xffffff, m.ichibanRed)
  } else {
    // 11F (CRITICAL!): Crisp disjoint warm-grey #C8C5BF floor inlays over ALL 11F walkways to mask dark localFinish(39)!
    const chiikawaZone: Bounds2D = { x0: -15.6, x1: 5.0, z0: 72.6, z1: 84.6 }
    const naganoZone: Bounds2D = { x0: -61.5, x1: -47.0, z0: 73.2, z1: 93.8 }

    const grayCorridors = subtractLucua1011Rects(
      [
        { x0: -61.8, x1: 57.1, z0: 63.7, z1: 103.3 },
        { x0: -49.4, x1: 15.8, z0: 103.42, z1: 111.1 },
        { x0: -61.8, x1: -49.7, z0: 103.42, z1: 118.9 },
        { x0: 16.3, x1: 37.9, z0: 103.42, z1: 105.2 },
        { x0: 38.1, x1: 56.2, z0: 103.42, z1: 114.6 },
        { x0: 40.4, x1: 54.4, z0: 114.66, z1: 118.4 },
      ],
      [...wells, chiikawaZone, naganoZone],
    )
    for (const r of grayCorridors) {
      main.block((r.x0 + r.x1) / 2, inlayY, (r.z0 + r.z1) / 2, r.x1 - r.x0, h, r.z1 - r.z0, 0xffffff, m.floor11fWarmGray)
    }
    // Chiikawa Park pastel cream/blush interior floor
    main.block(-5.3, inlayY, 78.6, 20.6, h, 12.0, 0xffffff, m.chiikawaPastelFloor)
    // Nagano Market Umeda crisp pure-white gallery floor
    main.block(-54.25, inlayY, 83.5, 14.5, h, 20.6, 0xffffff, m.naganoPureWhite)
  }
}

function build1011CeilingAndLighting(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  y: Lucua1011FloorY,
) {
  const pbr = oscRetailPbr()
  const m = getLucua1011Mats()
  const ceil = LUCUA_1011_CEILINGS[y]
  const ceilH = ceil.top - ceil.underside
  const ceilMidY = (ceil.underside + ceil.top) / 2

  // Cut holes in 10F ceiling for 10F->11F escalators, and in 11F ceiling for 11F->12F escalators!
  const upHoles: readonly Bounds2D[] =
    y === 33
      ? lucuaSouth1011Escalators.filter((e) => e.fromY === 33).map((e) => lucua1011EscalatorWellBox(e, 0.12))
      : LUCUA_11F_TO_12F_CEIL_HOLES

  const mainCeilRects = subtractLucua1011Rects([LUCUA_1011_MAIN_RECT], upHoles)
  const ceilMat = y === 33 ? pbr.matteWhiteCeiling : m.darkCeil11f
  const ceilTint = y === 33 ? 0xf2f0ec : 0xffffff

  for (const r of mainCeilRects) {
    main.block(
      (r.x0 + r.x1) / 2,
      ceilMidY,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      ceilH,
      r.z1 - r.z0,
      ceilTint,
      ceilMat,
    )
  }

  for (const r of [LUCUA_1011_SOUTH_BAY, LUCUA_1011_SW_ALCOVE, LUCUA_1011_SE_STEPPED_WING]) {
    main.block(
      (r.x0 + r.x1) / 2,
      ceilMidY,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      ceilH,
      r.z1 - r.z0,
      ceilTint,
      ceilMat,
    )
  }

  // Smooth disjoint 13-vertex ExtrudeGeometry ceiling cap over SE Curved Glass Overlook (0 coplanar!)
  const shape = new T.Shape(LUCUA_1011_SE_CURVED_CEIL_POLY.map(([x, z]) => new T.Vector2(x, -z)))
  const capGeo = new T.ExtrudeGeometry(shape, { depth: ceilH, bevelEnabled: false })
  capGeo.rotateX(-halfPi)
  const capMesh = new T.Mesh(capGeo, ceilMat)
  capMesh.name = `LUCUA SOUTH ${y === 33 ? '10F' : '11F'} SE Curved Ceiling`
  capMesh.position.y = ceil.underside
  capMesh.userData.drawDistance = 105
  mainGroup.add(capMesh)

  const inAny = (x: number, z: number, boxes: readonly Bounds2D[]) =>
    boxes.some((b) => x >= b.x0 - 0.6 && x <= b.x1 + 0.6 && z >= b.z0 - 0.6 && z <= b.z1 + 0.6)

  if (y === 33) {
    // 10F: Bright gallery downlights + crisp linear white track spots (skipping holes & IGGY crimson cove)
    const skip10: readonly Bounds2D[] = [
      ...upHoles,
      { x0: -22.6, x1: -9.8, z0: 63.8, z1: 73.2 },
    ]
    for (let x = -54; x <= 50; x += 6.5) {
      for (const lz of [70.0, 78.6, 88.8, 97.2, 104.8]) {
        if (inAny(x, lz, skip10)) continue
        detail.block(x, ceil.underside - 0.02, lz, 0.26, 0.024, 0.26, 0xfff6e6, glow, 0, 0, 0, discGeo)
      }
    }
    // Crisp continuous warm-white linear coves along 10F grand promenades
    main.block(-12.0, ceil.underside - 0.024, 97.2, 72.0, 0.03, 0.18, 0xfff5e4, glow)
    main.block(44.2, ceil.underside - 0.024, 91.0, 0.18, 0.03, 32.0, 0xfff5e4, glow)

    // IGGY CAFE dropped crimson ceiling cove (#D9383A, strictly below 38.48 -> 0 coplanar!)
    main.block(-16.2, ceil.underside - 0.56, 68.4, 12.6, 0.1, 8.8, 0xffffff, m.iggyCrimsonCove)
    for (const [lx, lz] of [
      [-20.0, 66.8],
      [-16.2, 66.8],
      [-12.4, 66.8],
      [-18.8, 70.6],
      [-13.4, 70.6],
    ] as const) {
      detail.block(lx, ceil.underside - 0.63, lz, 0.22, 0.024, 0.22, 0xfff8e6, glow, 0, 0, 0, discGeo)
    }

    // JOJO WORLD obsidian dropped soffit frame with crisp crimson diagonal LED accent line
    main.block(-46.0, ceil.underside - 0.42, 71.2, 28.0, 0.1, 13.6, 0xffffff, m.jojoObsidian)
    detail.block(-46.0, ceil.underside - 0.49, 77.8, 26.0, 0.026, 0.06, 0xe82430, glow)
  } else {
    // 11F: Continuous warm-white linear LED coves contrasting against the dark-charcoal #2B2D30 ceiling!
    // Strictly split/positioned outside the 3 11F->12F escalator holes!
    main.block(-7.0, ceil.underside - 0.024, 71.2, 74.0, 0.032, 0.2, 0xfff4de, glow) // North E-W linear LED cove
    main.block(-45.4, ceil.underside - 0.024, 87.0, 0.2, 0.032, 29.0, 0xfff4de, glow) // West N-S linear LED cove
    main.block(-20.2, ceil.underside - 0.024, 86.8, 0.2, 0.032, 28.0, 0xfff4de, glow) // West-Central linear LED cove
    main.block(12.0, ceil.underside - 0.024, 86.6, 36.0, 0.032, 0.2, 0xfff4de, glow) // Mid-East E-W cove (clear of wells!)
    main.block(14.0, ceil.underside - 0.024, 97.4, 56.0, 0.032, 0.2, 0xfff4de, glow) // South-East E-W cove
    main.block(31.6, ceil.underside - 0.024, 88.0, 0.2, 0.032, 29.0, 0xfff4de, glow) // East Esc Foot N-S cove
    main.block(43.8, ceil.underside - 0.024, 99.0, 0.2, 0.032, 24.0, 0xfff4de, glow) // East Lift -> SE Overlook cove

    // Recessed warm pinpoint downlights across 11F dark ceiling
    for (let x = -54; x <= 50; x += 7.0) {
      for (const lz of [71.2, 86.6, 97.4, 103.6]) {
        if (inAny(x, lz, upHoles)) continue
        detail.block(x, ceil.underside - 0.02, lz, 0.22, 0.024, 0.22, 0xfff2d6, glow, 0, 0, 0, discGeo)
      }
    }

    // Sanrio Hello Stage pastel ribbon/star full-ceiling mural soffit (strictly below 44.48 -> 0 coplanar!)
    main.block(3.8, ceil.underside - 0.56, 107.8, 21.0, 0.08, 6.0, 0xffffff, m.sanrioPastelMural)
    // Nagano Market Umeda crisp pure-white gallery ceiling soffit (strictly below 44.48!)
    main.block(-54.2, ceil.underside - 0.56, 83.5, 14.2, 0.08, 20.0, 0xffffff, m.naganoPureWhite)
    for (const [lx, lz] of [
      [-57.0, 77.2],
      [-51.4, 77.2],
      [-57.0, 83.5],
      [-51.4, 83.5],
      [-57.0, 89.8],
      [-51.4, 89.8],
    ] as const) {
      detail.block(lx, ceil.underside - 0.62, lz, 0.24, 0.024, 0.24, 0xfffbf4, glow, 0, 0, 0, discGeo)
    }
  }

  // Curved-glass SE Overlook warm accent downlights following the arc
  for (const [lx, lz] of [
    [42.0, 109.5],
    [48.5, 111.5],
    [53.8, 106.5],
    [53.0, 113.5],
    [45.5, 117.2],
  ] as const) {
    detail.block(lx, ceil.underside - 0.02, lz, 0.24, 0.024, 0.24, 0xfff0d4, glow, 0, 0, 0, discGeo)
  }

  // 10F & 11F Recessed Slotted Linear HVAC Diffusers + Directional Track Lighting
  // (strictly disjoint Y tiers below ceiling underside & glow coves [u-0.040, u-0.008] -> 0 coplanar!)
  const diffY = ceil.underside - 0.055 // [u-0.065, u-0.045]
  const trimY = ceil.underside - 0.072 // [u-0.076, u-0.068]
  const railY = ceil.underside - 0.102 // [u-0.120, u-0.084]
  const canY = ceil.underside - 0.16
  const lensY = ceil.underside - 0.2
  const heroDrops: readonly Bounds2D[] =
    y === 33
      ? [
          { x0: -60.5, x1: -9.5, z0: 63.5, z1: 78.5 }, // JOJO + IGGY dropped soffits
        ]
      : [
          { x0: -7.0, x1: 14.6, z0: 104.5, z1: 111.2 }, // Sanrio pastel mural soffit
          { x0: -61.8, x1: -46.8, z0: 73.2, z1: 93.8 }, // Nagano pure-white soffit
        ]
  const avoidCeil = [...upHoles, ...heroDrops]
  const diffZs = y === 33 ? [82.6, 93.4] : [75.8, 92.2]
  for (let x = -46; x <= 40; x += 8.5) {
    for (const dz of diffZs) {
      if (inAny(x, dz, avoidCeil) || inAny(x - 1.6, dz, avoidCeil) || inAny(x + 1.6, dz, avoidCeil)) continue
      detail.block(x, diffY, dz, 3.0, 0.02, 0.14, 0x202226, pbr.darkCharcoalFrame)
      detail.block(x, trimY, dz, 3.08, 0.008, 0.18, 0xcad0d6, pbr.brushedAluminum)
    }
  }
  const trackRuns: readonly [x0: number, x1: number, z: number][] =
    y === 33
      ? [
          [-44.0, -18.0, 86.2],
          [-2.0, 16.4, 86.2],
          [-44.0, -17.0, 99.6],
          [0.0, 34.0, 99.6],
          [2.0, 36.0, 74.2],
        ]
      : [
          [-41.5, -24.5, 78.0],
          [-14.5, 14.0, 78.0],
          [-41.5, -24.5, 94.6],
          [2.0, 29.0, 94.6],
        ]
  for (const [tx0, tx1, tz] of trackRuns) {
    const tcx = (tx0 + tx1) / 2
    const tw = tx1 - tx0
    detail.block(tcx, railY, tz, tw, 0.036, 0.052, 0x1e2024, pbr.darkCharcoalFrame)
    for (let sx = tx0 + 1.5; sx <= tx1 - 1.4; sx += 3.6) {
      detail.block(sx, canY, tz, 0.086, 0.064, 0.086, 0x222428, pbr.darkCharcoalFrame, 0, 0, 0.16, cylGeo)
      detail.block(sx, lensY, tz, 0.066, 0.012, 0.066, 0xfff3d8, glow, 0, 0, 0, discGeo)
    }
  }
}

// ----------------------------------------------------------------------------
// 4. Escalator Architecture + Authentic 2026 "9F 改装中" Hoarding Shafts
// ----------------------------------------------------------------------------

function build1011Escalator(
  lowerBatch: Batch,
  upperBatch: Batch,
  hoardingBatch: Batch | null,
  e: Lucua1011EscalatorSpec,
  lowerCeilY: number,
  upperCeilY: number,
  atlasLower: OscSignAtlas,
  atlasUpper: OscSignAtlas,
  atlasHoarding: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const m = getLucua1011Mats()
  const ramp = lucuaSouth1011Ramps.find(
    (r) =>
      r.from.y === e.fromY &&
      Math.abs(r.from.x - e.from[0]) < 0.05 &&
      Math.abs(r.to.x - e.to[0]) < 0.05,
  )
  if (!ramp) return

  const angle = Math.atan2(ramp.dx, ramp.dz)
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

  // A. For 8F -> 10F: Authentic "9F 改装中" Hoarding Pass-Through Shaft!
  //    Exact #334 heights: side y ∈ [28.70, 32.96], foot end-header y ∈ [29.66, 32.96],
  //    head collar y ∈ [32.16, 32.96] -> strictly clears ride & headroom probes (0 grid obstructions!)
  if (e.fromY === 26 && hoardingBatch) {
    const shaftY0 = 28.7
    const shaftY1 = 32.96
    const shaftH = shaftY1 - shaftY0
    const shaftMidY = (shaftY0 + shaftY1) / 2
    const wallT = 0.1
    const wallLen = ramp.length + 0.28

    for (const s of [-1, 1]) {
      const vCore = s * (ramp.w + 0.14)
      const pMid = rampPoint(ramp, ramp.length / 2, vCore)
      const outwardRot = angle + (s > 0 ? halfPi : -halfPi)
      addOscHoarding(hoardingBatch, {
        x: pMid.x,
        y: shaftY0,
        z: pMid.z,
        length: wallLen,
        height: shaftH,
        rotY: outwardRot,
        depth: wallT,
        variant: 'renovation',
        brand: '大丸梅田店  DAIMARU UMEDA',
        title: '9F 改装中',
        subtitle: '2027年春リニューアル予定',
        note: '9F UNDER RENOVATION · REOPENING SPRING 2027',
        sides: 'front',
        signCount: 2,
      })

      // Inward-facing matte warm-white gypsum lining + dark-gray trim + bilingual teal/gray notices
      const vInner = s * (ramp.w + 0.064)
      const inwardRot = angle + (s > 0 ? -halfPi : halfPi)
      place(hoardingBatch, ramp.length / 2, shaftY0 + 0.07, vInner, 0.018, 0.14, wallLen - 0.04, 0xffffff, m.hoardingTrimGray9f)
      place(hoardingBatch, ramp.length / 2, shaftY1 - 0.07, vInner, 0.018, 0.14, wallLen - 0.04, 0xffffff, m.hoardingTrimGray9f)
      place(hoardingBatch, ramp.length / 2, shaftMidY, vInner + s * 0.014, 0.012, shaftH - 0.3, wallLen - 0.04, 0xffffff, m.hoardingGypsum9f)
      for (const frac of [0.3, 0.7]) {
        const gp = rampPoint(ramp, ramp.length * frac, s * (ramp.w + 0.036))
        const gy = frac < 0.5 ? 29.5 : 30.95
        atlasHoarding.stamp('9f-hoarding-notice', gp.x, gy, gp.z, inwardRot)
      }
    }

    // Foot end-header strictly >= 8F ceiling top 29.80 (y ∈ [29.82, 32.96] -> 0 coplanar w/ 8F ceil & 3.82 m headroom!)
    const headY0 = 29.82
    const trimH = 0.12
    const panelY0 = headY0 + trimH + 0.004
    const panelH = shaftY1 - panelY0
    const endSpan = ramp.w * 2 + 0.38
    place(hoardingBatch, -0.14, headY0 + trimH / 2, 0, endSpan + 0.04, trimH, 0.16, 0xffffff, m.hoardingTrimGray9f)
    place(hoardingBatch, -0.14, panelY0 + panelH / 2, 0, endSpan, panelH, 0.12, 0xffffff, m.hoardingGypsum9f)
    const hpOut = rampPoint(ramp, -0.228, 0)
    atlasHoarding.stamp('9f-shaft-header', hpOut.x, panelY0 + 0.72, hpOut.z, angle + pi)

    // Head end plenum collar strictly BELOW 10F floor (y ∈ [32.16, 32.96], 0 intrusion onto 10F!)
    place(hoardingBatch, ramp.length + 0.14, 32.56, 0, endSpan, 0.8, 0.12, 0xffffff, m.hoardingGypsum9f)
  } else {
    // B. 10F -> 11F clean brushed-aluminum & warm-white LUCUA SOUTH ceiling plenum collar
    const t = 0.1
    const yLo = lowerCeilY - 0.02
    const yHi = e.toY - 0.02
    const apronH = Math.max(0.18, yHi - yLo)
    const yMid = (yLo + yHi) / 2
    const spanU = ramp.length + t * 2
    const spanV = ramp.w * 2 + t * 2
    for (const s of [-1, 1]) {
      place(lowerBatch, ramp.length / 2, yMid, s * (ramp.w + 0.09), t, apronH, spanU, 0xf2f0ec, pbr.matteWhiteCeiling)
      place(lowerBatch, ramp.length / 2, yLo + 0.024, s * (ramp.w + 0.16), 0.12, 0.048, spanU + 0.18, 0xffffff, pbr.brushedAluminum)
      place(lowerBatch, ramp.length / 2, yLo + 0.075, s * (ramp.w + 0.02), 0.022, 0.032, ramp.length - 0.3, warm, glow)
    }
    for (const u of [-0.09, ramp.length + 0.09]) {
      place(lowerBatch, u, yMid, 0, spanV, apronH, t, 0xf2f0ec, pbr.matteWhiteCeiling)
    }
  }

  // Yellow safety comb approach strips at both landings (disjoint at y + 0.012!)
  const lowTargetBatch = e.fromY === 26 && hoardingBatch ? hoardingBatch : lowerBatch
  place(lowTargetBatch, -0.92, e.fromY + 0.012, 0, ramp.w * 1.86, 0.012, 0.24, 0xe8b92e, steel)
  place(upperBatch, ramp.length + 0.92, e.toY + 0.012, 0, ramp.w * 1.86, 0.012, 0.24, 0xe8b92e, steel)

  // Clean bilingual hanging directional blades (never overlapping stacked flights!)
  const bladeW = 2.56
  const bladeH = 0.44
  const lowSignY = e.fromY === 26 ? 26 + 3.06 : e.fromY + 3.42
  const upSignY = e.toY + 3.42

  const lowP = rampPoint(ramp, -1.25, 0)
  const upP = rampPoint(ramp, ramp.length + 1.25, 0)

  lowTargetBatch.block(lowP.x, lowSignY, lowP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const lowRodH = Math.max(0.14, lowerCeilY - (lowSignY + bladeH / 2 + 0.03))
  for (const s of [-0.9, 0.9]) {
    const rp = rampPoint(ramp, -1.25, s)
    lowTargetBatch.block(rp.x, lowSignY + bladeH / 2 + 0.03 + lowRodH / 2, rp.z, 0.03, lowRodH, 0.03, 0xffffff, pbr.brushedAluminum)
  }
  const lowFrontP = rampPoint(ramp, -1.25 - 0.062, 0)
  const lowBackP = rampPoint(ramp, -1.25 + 0.062, 0)
  atlasLower.stamp(`esc-${e.id}-up`, lowFrontP.x, lowSignY, lowFrontP.z, angle + pi)
  atlasLower.stamp(`esc-${e.id}-low-back`, lowBackP.x, lowSignY, lowBackP.z, angle)

  upperBatch.block(upP.x, upSignY, upP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const upRodH = Math.max(0.14, upperCeilY - (upSignY + bladeH / 2 + 0.03))
  for (const s of [-0.9, 0.9]) {
    const rp = rampPoint(ramp, ramp.length + 1.25, s)
    upperBatch.block(rp.x, upSignY + bladeH / 2 + 0.03 + upRodH / 2, rp.z, 0.03, upRodH, 0.03, 0xffffff, pbr.brushedAluminum)
  }
  const upFrontP = rampPoint(ramp, ramp.length + 1.25 + 0.062, 0)
  const upBackP = rampPoint(ramp, ramp.length + 1.25 - 0.062, 0)
  atlasUpper.stamp(`esc-${e.id}-down`, upFrontP.x, upSignY, upFrontP.z, angle)
  atlasUpper.stamp(`esc-${e.id}-up-back`, upBackP.x, upSignY, upBackP.z, angle + pi)
}

// ----------------------------------------------------------------------------
// 5. Shaded Character-World Retail Boutiques & Official "coming soon" Hoardings
// ----------------------------------------------------------------------------

function faceRot(dir: LucuaFaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function buildGroundedChair(
  detail: Batch,
  x: number,
  y0: number,
  z: number,
  backDirX: -1 | 1,
  frameMat: T.Material,
  seatColor: number,
  seatMat: T.Material,
) {
  // Four strictly grounded legs starting at y0 (h = 0.44 -> center y0 + 0.22!)
  for (const lx of [-0.18, 0.18]) {
    for (const lz of [-0.18, 0.18]) {
      detail.block(x + lx, y0 + 0.22, z + lz, 0.034, 0.44, 0.034, 0xffffff, frameMat)
    }
  }
  detail.block(x, y0 + 0.465, z, 0.44, 0.05, 0.44, seatColor, seatMat)
  detail.block(x + backDirX * 0.2, y0 + 0.67, z, 0.048, 0.36, 0.42, seatColor, seatMat)
}

function build1011Shop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  s: Lucua1011ShopSpec,
) {
  const pbr = oscRetailPbr()
  const m = getLucua1011Mats()
  const y0 = s.y
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0
  const h = s.height

  // Special flagship architectural treatments for EVANGELION STORE, STRICT-G & GACHA WORLD!
  if (s.theme === 'evaNerv') {
    // EVANGELION STORE OSAKA (11f_lucua_south_evangelion_store_osaka_202611.jpg):
    // Futuristic NERV chamfered white/silver wall, backlit pale-amber glass cylinder, matte-black monitor stack!
    main.block(cx, y0 + h / 2, cz - 0.14, w - 0.12, h - 0.08, d - 0.36, 0xffffff, m.evaNervPanel)
    main.block(cx, y0 + h - 0.04, cz, w - 0.04, 0.08, d - 0.04, 0x181a1e, pbr.darkCharcoalFrame)
    // Sleek flanking matte-black architectural chamfers on South facade
    main.block(s.x0 + 0.22, y0 + h / 2, s.z1 - 0.1, 0.38, h - 0.16, 0.14, 0x181a1e, pbr.darkCharcoalFrame)
    main.block(s.x1 - 0.22, y0 + h / 2, s.z1 - 0.1, 0.38, h - 0.16, 0.14, 0x181a1e, pbr.darkCharcoalFrame)
    // Right-side NERV crisp typographic mural wall (EVANGELION STORE / green OSAKA!, +0.024 m proud of wall face s.z1 - 0.32!)
    atlas.stamp('11f-eva-wall', cx + 4.4, y0 + 2.15, s.z1 - 0.296, 0)
    // Iconic Center Backlit Pale-Amber Glass Cylinder Column (#E8E2B8) at x = cx - 0.2!
    const cylX = cx - 0.2
    const cylZ = s.z1 - 0.42
    main.block(cylX, y0 + 0.09, cylZ, 1.56, 0.18, 1.56, 0x202226, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(cylX, y0 + 0.19, cylZ, 1.38, 0.03, 1.38, 0xfff4c2, glow, 0, 0, 0, discGeo)
    main.block(cylX, y0 + 3.68, cylZ, 1.56, 0.18, 1.56, 0x202226, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(cylX, y0 + 3.57, cylZ, 1.38, 0.03, 1.38, 0xfff4c2, glow, 0, 0, 0, discGeo)
    // Stylized futuristic white/teal geometric sculpture silhouette suspended inside amber glass cylinder
    detail.block(cylX, y0 + 1.15, cylZ, 0.32, 1.18, 0.22, 0xf6f8fa, m.naganoPureWhite)
    detail.block(cylX, y0 + 1.98, cylZ, 0.44, 0.68, 0.24, 0xf6f8fa, m.naganoPureWhite)
    detail.block(cylX, y0 + 1.98, cylZ + 0.13, 0.14, 0.18, 0.04, 0x1f8a4c, steel)
    detail.block(cylX, y0 + 2.52, cylZ, 0.3, 0.34, 0.3, 0x76b8ec, steel, 0, 0, 0, orbGeo)
    // Translucent pale-amber glass cylinder shell via shared oscRetailPbr().frostedGlass (0 extra shader programs!)
    main.block(cylX, y0 + 1.88, cylZ, 1.44, 3.36, 1.44, 0xe8e2b8, pbr.frostedGlass, 0, 0, 0, cylGeo)
    // Left Matte-Black Staggered Monitor Stack + Collector Glass Case
    main.block(cx - 4.4, y0 + 2.55, s.z1 - 0.14, 2.2, 1.18, 0.12, 0x16181c, pbr.darkCharcoalFrame)
    atlas.stamp('11f-eva-monitor', cx - 4.4, y0 + 2.55, s.z1 - 0.056, 0)
    main.block(cx - 3.6, y0 + 1.62, s.z1 - 0.1, 2.1, 1.06, 0.12, 0x16181c, pbr.darkCharcoalFrame)
    atlas.stamp('11f-eva-monitor', cx - 3.6, y0 + 1.62, s.z1 - 0.016, 0)
    // Left illuminated white display vitrine w/ bright orange/blue/green merchandise books
    main.block(cx - 8.4, y0 + 1.5, s.z1 - 0.18, 3.6, 2.6, 0.03, 0xc8e4f0, pbr.clearGlass)
    for (const [idx, sy] of [0.85, 1.55, 2.25].entries()) {
      detail.block(cx - 8.4, y0 + sy, s.z1 - 0.36, 3.2, 0.04, 0.28, 0xf6f6f4, m.naganoPureWhite)
      for (let k = 0; k < 4; k++) {
        detail.block(cx - 9.6 + k * 0.8, y0 + sy + 0.18, s.z1 - 0.36, 0.36, 0.28, 0.12, [0xe85a1c, 0x1e64c8, 0x1f8a4c, 0x7c38a8][(idx + k) % 4], steel)
      }
    }
    // High crisp top fascia band
    main.block(cx, y0 + 3.68, s.z1 - 0.06, w - 0.2, 0.56, 0.1, 0xffffff, m.evaNervPanel)
    atlas.stamp(`shop-${s.id}-south`, cx, y0 + 3.68, s.z1 + 0.018, 0)
    return
  }

  if (s.theme === 'strictG') {
    // STRICT-G (11f_lucua_south_strict_g_gundam_202611.jpg):
    // Industrial matte-black surround + cobalt-blue perforated metal fascia (#1448A8) + backlit white apparel bays + mirrored mecha vitrine!
    // Recess back structural volume strictly behind front apparel bay & mecha vitrine (z >= s.z0 + 0.72 -> 0 coplanar!)
    main.block(cx, y0 + h / 2, (s.z0 + 0.72 + s.z1 - 0.06) / 2, w - 0.14, h - 0.08, d - 0.78, 0x1a1c20, pbr.darkCharcoalFrame)
    // Signature cobalt-blue perforated metal grille header (#1448A8)
    main.block(cx, y0 + 3.32, s.z0 + 0.08, w - 0.04, 0.64, 0.14, 0xffffff, m.strictGCobalt)
    atlas.stamp(`shop-${s.id}-north`, cx, y0 + 3.32, s.z0 - 0.018, pi)
    // Backlit white apparel bay (west 2/3) with dark jackets & display totes
    main.block(cx - 1.15, y0 + 1.52, s.z0 + 0.38, w * 0.62, 2.74, 0.06, 0xf2f4f6, m.naganoPureWhite)
    detail.block(cx - 1.15, y0 + 2.82, s.z0 + 0.24, w * 0.58, 0.026, 0.04, 0xfffdf8, glow)
    detail.block(cx - 1.15, y0 + 2.24, s.z0 + 0.22, w * 0.54, 0.036, 0.036, 0xc8cdd4, pbr.brushedAluminum)
    for (let i = 0; i < 5; i++) {
      const gx = s.x0 + 0.72 + i * 0.86
      detail.block(gx, y0 + 1.66, s.z0 + 0.22, 0.44, 0.88, 0.08, i === 0 ? 0x1a2848 : i === 4 ? 0xd8d8d4 : 0x181a1e, steel)
    }
    main.block(cx - 1.15, y0 + 1.52, s.z0 + 0.06, w * 0.62, 2.76, 0.024, 0xc2dce8, pbr.clearGlass)
    // Tall Mirrored LED Edge-Lit Mecha Showcase Vitrine on East Side!
    const vx = s.x1 - 1.25
    main.block(vx, y0 + 1.52, s.z0 + 0.62, 1.9, 2.78, 0.08, 0x1c2026, pbr.darkCharcoalFrame)
    main.block(vx, y0 + 0.07, s.z0 + 0.34, 1.9, 0.14, 0.48, 0x202226, pbr.darkCharcoalFrame)
    for (const sx of [-0.84, 0.84]) {
      detail.block(vx + sx, y0 + 1.52, s.z0 + 0.1, 0.028, 2.66, 0.028, 0xffffff, glow)
    }
    // Stylized geometric mecha display silhouette standing cleanly atop vitrine base (y0 + 0.142)!
    detail.block(vx - 0.18, y0 + 0.24, s.z0 + 0.34, 0.26, 0.19, 0.3, 0xd91e2a, steel)
    detail.block(vx + 0.18, y0 + 0.24, s.z0 + 0.34, 0.26, 0.19, 0.3, 0xd91e2a, steel)
    detail.block(vx - 0.18, y0 + 0.8, s.z0 + 0.34, 0.24, 0.92, 0.22, 0xf4f4f0, m.naganoPureWhite)
    detail.block(vx + 0.18, y0 + 0.8, s.z0 + 0.34, 0.24, 0.92, 0.22, 0xf4f4f0, m.naganoPureWhite)
    detail.block(vx, y0 + 1.62, s.z0 + 0.34, 0.72, 0.66, 0.3, 0x1866c4, steel)
    detail.block(vx, y0 + 1.3, s.z0 + 0.34, 0.54, 0.22, 0.26, 0xd91e2a, steel)
    detail.block(vx, y0 + 2.16, s.z0 + 0.34, 0.34, 0.34, 0.3, 0xf4f4f0, m.naganoPureWhite)
    main.block(vx, y0 + 1.52, s.z0 + 0.04, 1.92, 2.78, 0.024, 0xc8e4f0, pbr.clearGlass)
    return
  }

  // Standard & Gacha/Bandai Character Boutiques (zero blown-out glow slabs, crisp OscSignAtlas fascias!)
  const isGacha = s.theme === 'gachaWorld'
  const isDark = s.theme === 'bsideSticker' || s.theme === 'bandaiGallery' || s.theme === 'restroomPortal'
  const bodyMat = isGacha
    ? m.naganoPureWhite
    : isDark
      ? pbr.darkCharcoalFrame
      : s.theme === 'bandaiCandy' || s.theme === 'nishimuraCoop'
        ? pbr.warmOak
        : pbr.champagneLimestone

  const bodyTint =
    s.theme === 'nuikorePastel'
      ? 0xeaf6fc
      : s.theme === 'ichibanKuji'
        ? 0xf8f6f4
        : s.theme === 'sukiPlace'
          ? 0xfbf2ec
          : s.theme === 'characolle'
            ? 0xfff0f4
            : 0xffffff

  // Recessed core volume (disjoint from fascia & crown!)
  main.block(cx, y0 + h / 2, cz, Math.max(0.4, w - 0.14), h - 0.08, Math.max(0.4, d - 0.14), bodyTint, bodyMat)
  const crownMat = isGacha
    ? m.gachaSky
    : s.theme === 'bandaiCandy'
      ? m.bandaiOrange
      : s.theme === 'ichibanKuji'
        ? m.ichibanRed
        : isDark
          ? pbr.brushedAluminum
          : pbr.brushedBronze
  main.block(cx, y0 + h - 0.036, cz, w - 0.04, 0.072, d - 0.04, 0xffffff, crownMat)

  const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
  for (const face of faces) {
    const rotY = faceRot(face)
    const isZ = face === 'north' || face === 'south'
    const span = isZ ? w : d
    const outX = face === 'east' ? s.x1 : face === 'west' ? s.x0 : cx
    const outZ = face === 'south' ? s.z1 : face === 'north' ? s.z0 : cz
    const nx = face === 'east' ? 1 : face === 'west' ? -1 : 0
    const nz = face === 'south' ? 1 : face === 'north' ? -1 : 0

    const fasciaY = y0 + Math.min(3.32, h - 0.42)
    const fasciaH = 0.58
    main.block(
      isZ ? cx : outX - nx * 0.06,
      fasciaY,
      isZ ? outZ - nz * 0.06 : cz,
      isZ ? span - 0.02 : 0.1,
      fasciaH,
      isZ ? 0.1 : span - 0.02,
      0xffffff,
      crownMat,
    )
    detail.block(
      isZ ? cx : outX - nx * 0.02,
      fasciaY - fasciaH / 2 - 0.02,
      isZ ? outZ - nz * 0.02 : cz,
      isZ ? span - 0.4 : 0.024,
      0.026,
      isZ ? 0.024 : span - 0.4,
      0xfff4d8,
      glow,
    )
    atlas.stamp(
      `shop-${s.id}-${face}`,
      isZ ? cx : outX + nx * 0.018,
      fasciaY,
      isZ ? outZ + nz * 0.018 : cz,
      rotY,
    )

    if (isGacha) {
      // Dense DOUBLE-TIERED glowing capsule-toy banks!
      const bankCount = Math.max(3, Math.floor((span - 0.6) / 0.92))
      const step = (span - 0.6) / bankCount
      const capCols = [0xe82c38, 0xf6c828, 0x269ae8, 0xf46aa4, 0x36c26e, 0x9c5ce8]
      for (let i = 0; i < bankCount; i++) {
        const off = -span / 2 + 0.3 + (i + 0.5) * step
        const gx = isZ ? cx + off : outX - nx * 0.05
        const gz = isZ ? outZ - nz * 0.05 : cz + off
        // Lower white machine cabinet pedestal
        main.block(gx, y0 + 0.24, gz, isZ ? step - 0.08 : 0.14, 0.48, isZ ? 0.14 : step - 0.08, 0xf4f6f8, m.naganoPureWhite)
        // Two stacked transparent acrylic capsule drums (lower tier y0+0.92, upper tier y0+1.84!)
        for (const [tier, ty] of [0.94, 1.84].entries()) {
          main.block(
            gx + nx * 0.01,
            y0 + ty,
            gz + nz * 0.01,
            isZ ? step - 0.14 : 0.12,
            0.76,
            isZ ? 0.12 : step - 0.14,
            0xd4eef8,
            pbr.clearGlass,
          )
          // Divider shelf + chrome coin dial (strictly below clearGlass bottom ty - 0.38 -> 0 coplanar!)
          detail.block(
            gx,
            y0 + ty - 0.415,
            gz,
            isZ ? step - 0.1 : 0.15,
            0.056,
            isZ ? 0.15 : step - 0.1,
            0x7ecdf2,
            m.gachaSky,
          )
          // Colorful capsule toy orbs packed inside each tier!
          for (let k = 0; k < 3; k++) {
            const co = (k - 1) * 0.18
            const ox = isZ ? gx + co : gx - nx * 0.01
            const oz = isZ ? gz - nz * 0.01 : gz + co
            detail.block(ox, y0 + ty - 0.14 + (k % 2) * 0.14, oz, 0.16, 0.16, 0.16, capCols[(i + tier * 2 + k) % capCols.length], steel, 0, 0, 0, orbGeo)
          }
        }
      }
      // On 11f-gacha-south, also dress the East (+X) return face visible beside #31-33 / TAMASHII!
      if (s.id === '11f-gacha-south' && face === s.front) {
        const ex = s.x1 - 0.05
        main.block(ex, fasciaY, cz, 0.1, fasciaH, d - 0.36, 0xffffff, m.gachaSky)
        detail.block(s.x1 - 0.008, fasciaY - fasciaH / 2 - 0.02, cz, 0.024, 0.04, d - 0.44, 0xffe03b, steel)
        const eCount = 3
        const eStep = (d - 0.64) / eCount
        for (let i = 0; i < eCount; i++) {
          const ez = s.z0 + 0.32 + (i + 0.5) * eStep
          main.block(ex, y0 + 0.24, ez, 0.14, 0.48, eStep - 0.08, 0xf4f6f8, m.naganoPureWhite)
          for (const [tier, ty] of [0.94, 1.84].entries()) {
            main.block(ex + 0.01, y0 + ty, ez, 0.12, 0.76, eStep - 0.14, 0xd4eef8, pbr.clearGlass)
            detail.block(ex, y0 + ty - 0.415, ez, 0.15, 0.056, eStep - 0.1, 0x7ecdf2, m.gachaSky)
            for (let k = 0; k < 3; k++) {
              detail.block(ex - 0.01, y0 + ty - 0.14 + (k % 2) * 0.14, ez + (k - 1) * 0.18, 0.16, 0.16, 0.16, capCols[(i + tier * 2 + k + 1) % capCols.length], steel, 0, 0, 0, orbGeo)
            }
          }
        }
      }
      continue
    }

    // Standard Character Boutique Bays (Bandai Candy / Nuikore / Ichiban Kuji / Suki / Characolle / B-SIDE / Nishimura)
    const bayCount = Math.max(1, Math.min(4, Math.floor((span - 0.4) / 2.6)))
    const bayW = (span - 0.36) / bayCount
    const pillarH = Math.max(0.4, fasciaY - fasciaH / 2 - 0.04 - y0)
    for (let i = 0; i <= bayCount; i++) {
      const off = -span / 2 + 0.18 + i * bayW
      const px = isZ ? cx + off : outX - nx * 0.05
      const pz = isZ ? outZ - nz * 0.05 : cz + off
      main.block(
        px,
        y0 + pillarH / 2,
        pz,
        isZ ? 0.16 : 0.1,
        pillarH - 0.02,
        isZ ? 0.1 : 0.16,
        0xffffff,
        isDark ? pbr.darkCharcoalFrame : pbr.brushedAluminum,
      )
    }

    const itemCols =
      s.theme === 'bandaiCandy'
        ? [0xf07818, 0xf6d244, 0xe83842, 0x3898e8]
        : s.theme === 'nuikorePastel'
          ? [0x92d4f4, 0xf8b4cc, 0xfff0b2, 0xb8e6c8]
          : s.theme === 'ichibanKuji'
            ? [0xd91e2a, 0xf6d244, 0xffffff, 0x2468c8]
            : s.theme === 'bsideSticker'
              ? [0xffda2b, 0xe62432, 0x32c8e8, 0xf46aa4]
              : [0xe8986c, 0x62b488, 0xf6c864, 0x769ce8]

    for (let i = 0; i < bayCount; i++) {
      const bo = -span / 2 + 0.18 + (i + 0.5) * bayW
      const bx = isZ ? cx + bo : outX - nx * 0.05
      const bz = isZ ? outZ - nz * 0.05 : cz + bo
      const vw = Math.max(1.0, bayW - 0.24)
      // Shaded warm showcase backdrop + top LED strip + 3 merchandise shelves!
      main.block(
        bx - nx * 0.032,
        y0 + 1.38,
        bz - nz * 0.032,
        isZ ? vw : 0.03,
        2.56,
        isZ ? 0.03 : vw,
        isDark ? 0x26282e : 0xf4f0e8,
        isDark ? pbr.darkCharcoalFrame : pbr.champagneLimestone,
      )
      detail.block(
        bx - nx * 0.008,
        y0 + 2.62,
        bz - nz * 0.008,
        isZ ? vw - 0.16 : 0.02,
        0.026,
        isZ ? 0.02 : vw - 0.16,
        0xfff4da,
        glow,
      )
      for (const [tier, sy] of [0.68, 1.34, 2.0].entries()) {
        detail.block(
          bx + nx * 0.004,
          y0 + sy,
          bz + nz * 0.004,
          isZ ? vw - 0.2 : 0.06,
          0.04,
          isZ ? 0.06 : vw - 0.2,
          s.theme === 'bandaiCandy' || s.theme === 'nishimuraCoop' ? 0xffffff : 0xf2f0ea,
          s.theme === 'bandaiCandy' || s.theme === 'nishimuraCoop' ? pbr.warmOak : pbr.matteWhiteCeiling,
        )
        const count = Math.min(4, Math.max(2, Math.floor(vw / 0.65)))
        for (let k = 0; k < count; k++) {
          const io = ((k + 0.5) / count - 0.5) * (vw - 0.42)
          const ix = isZ ? bx + io : bx + nx * 0.012
          const iz = isZ ? bz + nz * 0.012 : bz + io
          const isPlush = s.theme === 'nuikorePastel' || s.theme === 'nishimuraCoop'
          detail.block(
            ix,
            y0 + sy + 0.16,
            iz,
            isZ ? 0.24 : 0.08,
            0.26,
            isZ ? 0.08 : 0.24,
            itemCols[(i + tier + k) % itemCols.length],
            steel,
            0,
            0,
            0,
            isPlush ? orbGeo : undefined,
          )
        }
      }
      main.block(
        bx + nx * 0.036,
        y0 + 1.38,
        bz + nz * 0.036,
        isZ ? vw : 0.02,
        2.58,
        isZ ? 0.02 : vw,
        0xc2dce8,
        pbr.clearGlass,
      )
    }
  }
}

function build1011Hoarding(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  h: Lucua1011HoardingSpec,
) {
  const pbr = oscRetailPbr()
  const y0 = h.y
  const cx = (h.x0 + h.x1) / 2
  const cz = (h.z0 + h.z1) / 2
  const w = h.x1 - h.x0
  const d = h.z1 - h.z0

  // Recessed matte dark construction infill behind hoarding faces (>= 0.22 m inset -> 0 coplanar!)
  if (w > 0.6 && d > 0.6) {
    main.block(cx, y0 + h.height / 2, cz, w - 0.44, h.height - 0.06, d - 0.44, 0x26282e, pbr.darkCharcoalFrame)
  }

  for (const face of h.faces) {
    const isZ = face === 'north' || face === 'south'
    const rotY = faceRot(face)
    const span = Math.max(0.8, (isZ ? w : d) - 0.16)
    const wallX = face === 'east' ? h.x1 - 0.07 : face === 'west' ? h.x0 + 0.07 : cx
    const wallZ = face === 'south' ? h.z1 - 0.07 : face === 'north' ? h.z0 + 0.07 : cz
    const nx = face === 'east' ? 1 : face === 'west' ? -1 : 0
    const nz = face === 'south' ? 1 : face === 'north' ? -1 : 0

    // Official LUCUA SOUTH modular architectural hoarding via shared addOscHoarding()
    addOscHoarding(main, {
      x: wallX,
      y: y0,
      z: wallZ,
      length: span,
      height: h.height,
      rotY,
      depth: 0.12,
      variant: 'comingSoon',
      brand: `LUCUA SOUTH  ${h.floorLabel}`,
      title: 'coming soon',
      subtitle: 'LUCUA CHARACTERS WORLD · NEW SHOP OPENING SOON',
      note: 'OSAKA STATION CITY  SOUTH GATE BUILDING',
      sides: 'front',
      signCount: h.teaserFace === face ? 0 : undefined,
    })

    // Continuous warm-white top LED light-cove reveal tucked cleanly below cornice!
    detail.block(
      wallX + nx * 0.076,
      y0 + h.height - 0.17,
      wallZ + nz * 0.076,
      isZ ? span - 0.3 : 0.024,
      0.026,
      isZ ? 0.024 : span - 0.3,
      0xfff6e4,
      glow,
    )

    // Sleek dark-navy LUCUA SOUTH architectural teaser graphic board on hero facing walls!
    if (h.teaserFace === face && span >= 7.0) {
      const boardW = 4.6
      const boardH = 1.84
      const boardY = y0 + 2.38
      main.block(
        wallX + nx * 0.08,
        boardY,
        wallZ + nz * 0.08,
        isZ ? boardW + 0.08 : 0.028,
        boardH + 0.08,
        isZ ? 0.028 : boardW + 0.08,
        0x141c2c,
        pbr.darkCharcoalFrame,
      )
      atlas.stamp(
        `${h.floorLabel.toLowerCase()}-coming-soon-teaser`,
        wallX + nx * 0.108,
        boardY,
        wallZ + nz * 0.108,
        rotY,
      )
    }
  }
}

// ----------------------------------------------------------------------------
// 6. Hero Walk-In Showpiece Fixtures (10F & 11F — Matched to All 12 Photos!)
// ----------------------------------------------------------------------------

function build1011Fixture(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  f: Lucua1011FixtureSpec,
) {
  const pbr = oscRetailPbr()
  const m = getLucua1011Mats()
  const y0 = f.y
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0
  const h = f.height

  if (f.kind === 'expressCore') {
    // southLocalLift express core wrapped cleanly as LUCUA Characters World feature pillar!
    const coreMat = y0 === 33 ? pbr.champagneLimestone : pbr.darkCharcoalFrame
    main.block(cx, y0 + 0.1, cz, w, 0.2, d, 0x222428, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.202 + (h - 0.362) / 2, cz, w - 0.04, h - 0.362, d - 0.04, 0xffffff, coreMat)
    main.block(cx, y0 + h - 0.08, cz, w, 0.16, d, 0xe85a1c, m.bandaiOrange)
    for (const sy of [1.2, 2.8, 4.2]) {
      detail.block(cx, y0 + sy, cz, w + 0.02, 0.04, d + 0.02, 0xffffff, pbr.brushedAluminum)
    }
  } else if (f.kind === 'perimeterWall') {
    const wallMat = y0 === 33 ? pbr.matteWhiteCeiling : pbr.darkCharcoalFrame
    main.block(cx, y0 + 0.08, cz, w, 0.16, d, 0x26292e, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.162 + (h - 0.162) / 2, cz, w, h - 0.162, d, y0 === 33 ? 0xf2f0ec : 0x2e3036, wallMat)
  } else if (f.kind === 'column') {
    const colMat = y0 === 33 ? pbr.matteWhiteCeiling : pbr.darkCharcoalFrame
    main.block(cx, y0 + 0.09, cz, w, 0.18, d, 0x222428, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.182 + (h - 0.322) / 2, cz, w - 0.04, h - 0.322, d - 0.04, y0 === 33 ? 0xf2f0ec : 0x32353c, colMat)
    main.block(cx, y0 + h - 0.07, cz, w, 0.14, d, 0xffffff, pbr.brushedAluminum)
  } else if (f.kind === 'guideMonolith') {
    main.block(cx, y0 + 0.06, cz, w, 0.12, d, 0x222428, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.122 + (h - 0.122) / 2, cz, w - 0.06, h - 0.122, d - 0.06, 0x24262c, pbr.darkCharcoalFrame)
    const tag = y0 === 33 ? '10f-guide-monolith' : '11f-guide-monolith'
    if (f.front === 'south' || f.front === 'north') {
      atlas.stamp(tag, cx, y0 + 1.18, f.z1 - 0.004, 0)
      atlas.stamp(tag, cx, y0 + 1.18, f.z0 + 0.004, pi)
    } else {
      atlas.stamp(tag, f.x1 - 0.004, y0 + 1.18, cz, halfPi)
      atlas.stamp(tag, f.x0 + 0.004, y0 + 1.18, cz, -halfPi)
    }
  } else if (f.kind === 'panoramicBench') {
    const isLongX = w > d
    const legOffs = isLongX ? [-w / 2 + 0.45, 0, w / 2 - 0.45] : [-d / 2 + 0.45, 0, d / 2 - 0.45]
    for (const o of legOffs) {
      for (const s of [-0.34, 0.34]) {
        const lx = isLongX ? cx + o : cx + s
        const lz = isLongX ? cz + s : cz + o
        main.block(lx, y0 + 0.2, lz, 0.09, 0.4, 0.09, 0xffffff, pbr.darkCharcoalFrame)
      }
    }
    main.block(cx, y0 + 0.44, cz, w - 0.04, 0.08, d - 0.04, 0xffffff, pbr.warmOak)
    main.block(cx, y0 + 0.53, cz, w - 0.12, 0.1, d - 0.12, 0xd8d6d0, pbr.champagneLimestone)
    detail.block(
      cx,
      y0 + 0.67,
      cz,
      isLongX ? w - 0.6 : 0.16,
      0.18,
      isLongX ? 0.16 : d - 0.6,
      0xffffff,
      pbr.warmOak,
    )
  } else if (f.kind === 'jojoNorthWall') {
    // 10F NW THE★JOJO WORLD matte obsidian exhibition wall w/ recessed crimson gothic arches!
    // Recess back structural wall strictly behind pedestals (z <= f.z1 - 0.88 -> 0 coplanar!)
    main.block(cx, y0 + h / 2, (f.z0 + f.z1 - 0.88) / 2, w, h, d - 0.88, 0xffffff, m.jojoObsidian)
    for (let i = 0; i < 4; i++) {
      const ax = f.x0 + 3.2 + i * 6.2
      main.block(ax, y0 + 1.85, f.z1 - 0.72, 3.2, 3.1, 0.14, 0xffffff, m.jojoCrimsonAlcove)
      detail.block(ax, y0 + 3.36, f.z1 - 0.6, 3.0, 0.03, 0.03, 0xff2838, glow)
      // Stylized geometric golden pedestal & diamond sculpture standing cleanly in front of crimson alcove!
      detail.block(ax, y0 + 0.42, f.z1 - 0.32, 1.1, 0.84, 0.56, 0x1c1e24, m.jojoObsidian)
      detail.block(ax, y0 + 1.56, f.z1 - 0.32, 0.52, 1.32, 0.42, [0xf2c84b, 0x32b8e8, 0xe8488a, 0x9068f0][i], steel, 0.25, 0.15)
    }
  } else if (f.kind === 'jojoCrimsonAlcove') {
    // Dramatic crimson-lit recessed gothic alcove facing East (matching right side of 10f_lucua_south_jojo_world_entrance_202611.jpg!)
    main.block(cx - 0.3, y0 + h / 2, cz, w - 0.6, h, d, 0xffffff, m.jojoObsidian)
    main.block(f.x1 - 0.48, y0 + 2.0, cz, 0.24, 3.8, d - 0.8, 0xffffff, m.jojoCrimsonAlcove)
    // Stepped dark gothic podium + vertical crimson neon framing lines + dramatic amber-lit angular sculpture!
    main.block(f.x1 - 0.72, y0 + 0.16, cz, 1.1, 0.32, 3.6, 0x181a1e, m.jojoObsidian)
    main.block(f.x1 - 0.72, y0 + 0.44, cz, 0.86, 0.24, 2.8, 0x24262c, m.jojoObsidian)
    for (const sz of [-1.75, 1.75]) {
      detail.block(f.x1 - 0.18, y0 + 2.0, cz + sz, 0.035, 3.7, 0.035, 0xff2230, glow)
    }
    detail.block(f.x1 - 0.72, y0 + 1.56, cz, 0.62, 1.85, 0.68, 0xf27824, steel, 0.18)
    detail.block(f.x1 - 0.72, y0 + 2.74, cz, 0.38, 0.42, 0.38, 0xf8c848, steel, 0, 0, 0, orbGeo)
  } else if (f.kind === 'jojoHeroMonolith') {
    // Iconic JOJO exhibition backdrop wall + star-studded plinth & sculpted 3D geometric J-O-J-O letters!
    main.block(cx, y0 + h / 2, cz - 0.16, w, h, 0.42, 0xffffff, m.jojoObsidian)
    atlas.stamp('10f-jojo-art-panel', cx, y0 + 1.98, cz + 0.08, 0)
    atlas.stamp('10f-jojo-art-panel', cx, y0 + 1.98, cz - 0.4, pi)
    // Dark star-studded front plinth (grounded at y0)
    main.block(cx, y0 + 0.22, f.z1 - 0.24, w - 0.4, 0.44, 0.48, 0x2c2e34, m.jojoObsidian)
    // Four sleek low metallic/gold sculptural plinth accents (strictly below mural art & top title!)
    for (let i = 0; i < 4; i++) {
      const lx = f.x0 + 1.45 + i * 1.7
      detail.block(lx, y0 + 0.72, f.z1 - 0.24, 0.56, 0.54, 0.22, i % 2 === 0 ? 0xf6f4ee : 0xf2c84b, pbr.brushedAluminum)
    }
  } else if (f.kind === 'jojoMerchWall') {
    main.block(cx, y0 + h / 2, cz, w, h, d - 0.16, 0xffffff, m.jojoObsidian)
    for (const sy of [0.64, 1.32, 2.0]) {
      detail.block(cx, y0 + sy, f.z1 - 0.1, w - 0.6, 0.05, 0.32, 0x26282e, pbr.darkCharcoalFrame)
      for (let i = 0; i < 7; i++) {
        const bx = f.x0 + 0.9 + i * ((w - 1.8) / 6)
        detail.block(bx, y0 + sy + 0.16, f.z1 - 0.1, 0.44, 0.26, 0.22, [0xa3121e, 0xf2c84b, 0x5c38a8, 0x2288b8][i % 4], steel)
      }
    }
  } else if (f.kind === 'iggyKitchenWall') {
    // IGGY CAFE checkered white tile wall + canary-yellow doorway + glowing IGGY CAFE marquee!
    main.block(cx, y0 + h / 2, cz, w, h, d - 0.18, 0xffffff, m.iggyCheckTile)
    // Bright canary-yellow kitchen service frame on east half
    main.block(cx + 3.2, y0 + 1.65, f.z1 - 0.1, 3.2, 3.3, 0.16, 0xffffff, m.iggyYellowLacquer)
    main.block(cx + 3.2, y0 + 1.55, f.z1 - 0.04, 2.2, 2.6, 0.06, 0x38322c, pbr.darkCharcoalFrame)
    // Glowing IGGY CAFE marquee mounted proud on the checkered tile wall!
    atlas.stamp('10f-iggy-marquee', cx - 1.8, y0 + 2.55, f.z1 - 0.04, 0)
  } else if (f.kind === 'iggyCounter') {
    // Keep collider [67.4, 69.2] intact; recess visual yellow counter to front [68.25, 69.2] so barista at z=67.82 has 0 waist clipping!
    const cD = 0.92
    const cCz = f.z1 - cD / 2
    main.block(cx, y0 + 0.46, cCz, w, 0.92, cD, 0xd8d6d0, pbr.travertine)
    main.block(cx, y0 + 0.96, cCz, w + 0.04, 0.08, cD + 0.04, 0xffffff, m.iggyYellowLacquer)
    // Clear glass gelato & pastry dome vitrine on east end
    main.block(cx + 1.45, y0 + 1.24, cCz, 2.8, 0.48, cD - 0.14, 0xd4eef8, pbr.clearGlass)
    detail.block(cx + 1.45, y0 + 1.45, cCz, 2.5, 0.024, 0.04, 0xfff8e0, glow)
    for (let i = 0; i < 4; i++) {
      detail.block(cx + 0.45 + i * 0.65, y0 + 1.1, cCz, 0.34, 0.18, 0.32, [0xf6e4b4, 0xe84862, 0x76c4a0, 0x5c3622][i], steel, 0, 0, 0, cylGeo)
    }
  } else if (f.kind === 'iggyCafeTable') {
    // Grounded canary-yellow cafe table + twin charcoal chairs (every leg strictly at y0!)
    main.block(cx, y0 + 0.025, cz, 0.48, 0.05, 0.48, 0x1e2024, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
    main.block(cx, y0 + 0.39, cz, 0.08, 0.68, 0.08, 0x1e2024, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.745, cz, 0.8, 0.05, 0.8, 0xffffff, m.iggyYellowLacquer, 0, 0, 0, discGeo)
    for (const sx of [-0.62, 0.62]) {
      buildGroundedChair(detail, cx + sx, y0, cz, sx > 0 ? 1 : -1, pbr.darkCharcoalFrame, 0x26282e, pbr.darkCharcoalFrame)
    }
  } else if (f.kind === 'namcoPortalPier') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.namcoRedPortal)
  } else if (f.kind === 'namcoCraneIsland') {
    // Illuminated white/glass crane-game cabinets (UFO Catchers) packed w/ colorful plush orbs on N, S & East (+X) faces!
    const endCapW = 0.74
    const bodySpan = Math.max(2.0, w - 0.16 - endCapW)
    const pairs = Math.max(1, Math.round(bodySpan / 2.25))
    const cw = bodySpan / pairs
    const plushCols = [0xf8b4cc, 0x8ad2f5, 0xfae078, 0xa2e6b8, 0xd8a8f4, 0xf89a68]
    for (let i = 0; i < pairs; i++) {
      const mx = f.x0 + 0.08 + (i + 0.5) * cw
      // Grounded silver-grey cabinet base (y0 .. y0 + 0.86)
      main.block(mx, y0 + 0.43, cz, cw - 0.08, 0.86, d - 0.1, 0xcad0d6, pbr.brushedAluminum)
      // Glowing neon control-panel accent bands on North & South faces
      for (const sz of [-1, 1]) {
        detail.block(mx, y0 + 0.72, cz + sz * (d / 2 - 0.03), cw - 0.24, 0.08, 0.04, sz > 0 ? 0xff4898 : 0x38d0f8, glow)
      }
      // Central structural spine inside showcase + bright white crane ceiling canopy
      main.block(mx, y0 + 1.44, cz, cw - 0.18, 1.12, 0.18, 0xf6f6f6, m.naganoPureWhite)
      main.block(mx, y0 + 2.18, cz, cw - 0.08, 0.36, d - 0.08, 0xf8f8f6, m.naganoPureWhite)
      detail.block(mx, y0 + 1.98, cz, cw - 0.24, 0.024, d - 0.24, 0xffffff, glow)
      // Crane gantry & hanging claws + colorful plush clusters on both North & South showcase beds!
      for (const sz of [-1, 1]) {
        const bz = cz + sz * (d / 2 - 0.56)
        main.block(mx, y0 + 1.44, cz + sz * (d / 2 - 0.08), cw - 0.14, 1.12, 0.024, 0xd4eef8, pbr.clearGlass)
        atlas.stamp('10f-namco-crane-strip', mx, y0 + 2.18, cz + sz * (d / 2 - 0.02), sz > 0 ? 0 : pi)
        detail.block(mx, y0 + 1.78, bz, 0.04, 0.32, 0.04, 0xd0d4da, pbr.brushedAluminum)
        detail.block(mx, y0 + 1.58, bz, 0.22, 0.12, 0.22, 0xe2e6ec, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        for (let k = 0; k < 3; k++) {
          const px = mx + (k - 1) * Math.min(0.48, (cw - 0.5) / 3)
          detail.block(px, y0 + 1.02, bz, 0.28, 0.3, 0.26, plushCols[(i * 2 + k + (sz > 0 ? 0 : 3)) % plushCols.length], steel, 0, 0, 0, orbGeo)
        }
      }
    }
    // Twin East-facing (+X) illuminated glass crane cabinets directly facing visitors entering the East red portal!
    const exCenter = f.x1 - endCapW / 2
    const eStep = (d - 0.16) / 2
    for (let eIdx = 0; eIdx < 2; eIdx++) {
      const ez = f.z0 + 0.08 + (eIdx + 0.5) * eStep
      main.block(exCenter, y0 + 0.43, ez, endCapW - 0.08, 0.86, eStep - 0.08, 0xcad0d6, pbr.brushedAluminum)
      detail.block(f.x1 - 0.03, y0 + 0.72, ez, 0.04, 0.08, eStep - 0.24, eIdx === 0 ? 0x38d0f8 : 0xff4898, glow)
      main.block(f.x1 - endCapW + 0.12, y0 + 1.44, ez, 0.12, 1.12, eStep - 0.14, 0xf6f6f6, m.naganoPureWhite)
      main.block(exCenter, y0 + 2.18, ez, endCapW - 0.08, 0.36, eStep - 0.08, 0xf8f8f6, m.naganoPureWhite)
      detail.block(exCenter, y0 + 1.98, ez, endCapW - 0.22, 0.024, eStep - 0.24, 0xffffff, glow)
      main.block(f.x1 - 0.06, y0 + 1.44, ez, 0.024, 1.12, eStep - 0.14, 0xd4eef8, pbr.clearGlass)
      atlas.stamp('10f-namco-crane-strip', f.x1 - 0.012, y0 + 2.18, ez, halfPi, { w: 1.42, h: 0.22 })
      detail.block(exCenter + 0.06, y0 + 1.78, ez, 0.04, 0.32, 0.04, 0xd0d4da, pbr.brushedAluminum)
      detail.block(exCenter + 0.06, y0 + 1.58, ez, 0.22, 0.12, 0.22, 0xe2e6ec, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      for (let k = 0; k < 3; k++) {
        const pz = ez + (k - 1) * 0.38
        detail.block(exCenter + 0.06, y0 + 1.02, pz, 0.26, 0.3, 0.26, plushCols[(eIdx * 3 + k) % plushCols.length], steel, 0, 0, 0, orbGeo)
      }
    }
  } else if (f.kind === 'namcoWestBank') {
    // West perimeter wall of illuminated crane cabinets facing East into namco arcade!
    main.block(cx - 0.4, y0 + h / 2, cz, w - 0.8, h, d, 0xc8ced4, pbr.brushedAluminum)
    const count = 5
    const step = (d - 0.4) / count
    for (let i = 0; i < count; i++) {
      const mz = f.z0 + 0.2 + (i + 0.5) * step
      main.block(f.x1 - 0.34, y0 + 0.44, mz, 0.64, 0.88, step - 0.1, 0xcad0d6, pbr.brushedAluminum)
      main.block(f.x1 - 0.08, y0 + 1.48, mz, 0.024, 1.14, step - 0.16, 0xd4eef8, pbr.clearGlass)
      main.block(f.x1 - 0.34, y0 + 2.24, mz, 0.66, 0.38, step - 0.08, 0xf8f8f6, m.naganoPureWhite)
      atlas.stamp('10f-namco-crane-strip', f.x1 + 0.014, y0 + 2.24, mz, halfPi)
      detail.block(f.x1 - 0.36, y0 + 1.04, mz, 0.3, 0.32, 0.3, [0xf8b4cc, 0x8ad2f5, 0xfae078, 0xa2e6b8, 0xd8a8f4][i], steel, 0, 0, 0, orbGeo)
    }
  } else if (f.kind === 'gundamBlueprintWall') {
    main.block(cx, y0 + h / 2, cz, w, h, d - 0.14, 0xffffff, m.gundamBlueprintNavy)
    atlas.stamp('10f-gundam-blueprint', cx, y0 + 1.72, f.z1 - 0.04, 0)
  } else if (f.kind === 'gundamHeadPedestal') {
    // 2.2 m Procedural White/Red/Yellow/Blue Angular Mecha-Head Bust Sculpture on Beveled Matte-Black Octagonal Pedestal!
    // Matches 10f_lucua_south_gundam_head_lab_202612.webp!
    main.block(cx, y0 + 0.28, cz, w - 0.1, 0.56, d - 0.2, 0xffffff, m.gundamPedestalSlate)
    main.block(cx, y0 + 0.58, cz, w - 0.5, 0.06, d - 0.5, 0xd8dce2, pbr.brushedAluminum)
    atlas.stamp('10f-gundam-head-plaque', cx, y0 + 0.28, f.z1 - 0.08, 0)

    // Dark ribbed power cables coiled at neck base
    for (const sx of [-1.25, 1.25]) {
      detail.block(cx + sx, y0 + 0.72, cz + 0.35, 0.64, 0.22, 0.42, 0x1c1e22, m.gundamPedestalSlate, 0, 0, 0, cylGeo)
    }
    // Lower white tapered chin & jaw cheek armor
    main.block(cx, y0 + 1.15, cz + 0.1, 1.85, 0.96, 1.7, 0xf6f6f4, m.naganoPureWhite)
    // Iconic crimson angular chin guard (#C82228)
    main.block(cx, y0 + 0.96, cz + 1.0, 0.48, 0.56, 0.34, 0xc82228, m.ichibanRed)
    // Faceplate vent slits (two crisp dark charcoal horizontal bars)
    detail.block(cx, y0 + 1.38, cz + 0.98, 0.56, 0.06, 0.08, 0x1e2024, pbr.darkCharcoalFrame)
    detail.block(cx, y0 + 1.24, cz + 0.98, 0.46, 0.06, 0.08, 0x1e2024, pbr.darkCharcoalFrame)
    // Heavy flanking white cheek armor pods with dark horizontal vent slots
    for (const sx of [-1, 1]) {
      main.block(cx + sx * 1.12, y0 + 1.54, cz + 0.08, 0.54, 1.28, 1.56, 0xf6f6f4, m.naganoPureWhite)
      for (const vy of [1.2, 1.48, 1.76]) {
        detail.block(cx + sx * 1.16, y0 + vy, cz + 0.88, 0.26, 0.07, 0.06, 0x222428, pbr.darkCharcoalFrame)
      }
    }
    // Deep recessed dark-charcoal eye-mask brow + LUMINOUS YELLOW TWIN OPTIC VISORS!
    main.block(cx, y0 + 1.74, cz + 0.74, 1.56, 0.42, 0.56, 0x1a1c20, pbr.darkCharcoalFrame)
    detail.block(cx - 0.36, y0 + 1.74, cz + 1.03, 0.46, 0.2, 0.08, 0xf8ea4c, glow, 0, 0, -0.14)
    detail.block(cx + 0.36, y0 + 1.74, cz + 1.03, 0.46, 0.2, 0.08, 0xf8ea4c, glow, 0, 0, 0.14)
    // Helmet dome & upper central sensor crest tower
    main.block(cx, y0 + 2.18, cz - 0.05, 2.04, 0.62, 1.88, 0xf6f6f4, m.naganoPureWhite)
    main.block(cx, y0 + 2.66, cz - 0.05, 0.58, 0.58, 1.42, 0xf6f6f4, m.naganoPureWhite)
    detail.block(cx, y0 + 2.68, cz + 0.68, 0.36, 0.3, 0.08, 0xe84862, glow)
    // Bold angular crimson forehead crest gem (#C82228)
    main.block(cx, y0 + 2.24, cz + 0.96, 0.44, 0.56, 0.28, 0xc82228, m.ichibanRed)
    // Twin golden-yellow vulcan cannon ports on brow
    for (const sx of [-0.72, 0.72]) {
      detail.block(cx + sx, y0 + 2.18, cz + 0.86, 0.2, 0.2, 0.2, 0xf2c828, steel, 0, 0, 0, orbGeo)
    }
    // Iconic dramatic white V-fin antenna sweeping diagonally upward-outward!
    for (const sx of [-1, 1]) {
      main.block(cx + sx * 1.18, y0 + 2.48, cz + 0.96, 2.1, 0.2, 0.12, 0xfafaf8, m.naganoPureWhite, 0, 0, sx * 0.42)
    }
  } else if (f.kind === 'gundamStoryStand') {
    main.block(cx, y0 + h / 2, cz, w, h, d - 0.14, 0xbec2c8, pbr.brushedAluminum)
    atlas.stamp('10f-gundam-story', cx, y0 + 1.32, f.z1 - 0.04, 0)
  } else if (f.kind === 'gundamCardWall') {
    // Keep collider [63.8, 66.8] intact; recess center counter so staff at (25.4, 33, 65.86) stands cleanly behind desk!
    // Back white modular wall with black grid seams ([63.8, 65.4])
    main.block(cx, y0 + h / 2, f.z0 + 0.8, w, h, 1.56, 0xf6f6f4, m.naganoPureWhite)
    // Glowing ice-cyan overhead header canopy (#8CF0F5) protruding forward cleanly above staff!
    main.block(cx, y0 + 3.36, f.z1 - 0.38, w - 0.2, 0.82, 0.68, 0xffffff, m.gundamCyanAccent)
    atlas.stamp('10f-gundam-card-header', cx, y0 + 3.36, f.z1 - 0.012, 0)
    // Left & right full-height white product rack wings + center low service counter ([66.26, 66.78])!
    main.block(f.x0 + 2.5, y0 + 1.38, f.z1 - 0.56, 4.9, 2.76, 1.04, 0xf4f5f6, m.naganoPureWhite)
    main.block(f.x1 - 2.5, y0 + 1.38, f.z1 - 0.56, 4.9, 2.76, 1.04, 0xf4f5f6, m.naganoPureWhite)
    main.block(cx, y0 + 0.5, f.z1 - 0.26, 4.2, 1.0, 0.48, 0xf6f6f4, m.naganoPureWhite)
    detail.block(cx, y0 + 1.02, f.z1 - 0.26, 4.24, 0.04, 0.52, 0xffffff, m.gundamCyanAccent)
  } else if (f.kind === 'gundamCardDisplay') {
    // Illuminated upright card gallery display monolith w/ glowing ice-cyan rim
    main.block(cx, y0 + h / 2, cz, w - 0.06, h, d - 0.14, 0xf4f6f8, m.naganoPureWhite)
    atlas.stamp('10f-gundam-card-grid', cx, y0 + 1.18, f.z1 - 0.04, 0)
    atlas.stamp('10f-gundam-card-grid', cx, y0 + 1.18, f.z0 + 0.04, pi)
  } else if (f.kind === 'gundamCardTable') {
    // Grounded white tournament play table + twin grounded modern chairs!
    for (const lx of [-w / 2 + 0.24, w / 2 - 0.24]) {
      for (const lz of [-0.36, 0.36]) {
        main.block(cx + lx, y0 + 0.36, cz + lz, 0.05, 0.72, 0.05, 0x26282e, pbr.darkCharcoalFrame)
      }
    }
    main.block(cx, y0 + 0.745, cz, w - 0.28, 0.05, 0.96, 0xf6f6f4, m.naganoPureWhite)
    // Twin playmats on tabletop
    detail.block(cx - 0.55, y0 + 0.78, cz, 0.72, 0.014, 0.48, 0x1e4c8a, steel)
    detail.block(cx + 0.55, y0 + 0.78, cz, 0.72, 0.014, 0.48, 0xc82834, steel)
    for (const sx of [-0.62, 0.62]) {
      buildGroundedChair(detail, cx + sx, y0, cz - 0.64, -1, pbr.brushedAluminum, 0xf4f5f6, m.naganoPureWhite)
      buildGroundedChair(detail, cx + sx, y0, cz + 0.64, 1, pbr.brushedAluminum, 0xf4f5f6, m.naganoPureWhite)
    }
  } else if (f.kind === 'chiikawaBackWall') {
    // 11F Chiikawa Park Store: Red-brown brick wainscot (#9E7460) + pastel blush upper panel + glowing welcome screen!
    main.block(cx, y0 + 1.05, cz, w, 2.1, d, 0xffffff, m.chiikawaBrick)
    main.block(cx, y0 + 2.104 + (h - 2.104) / 2, cz, w, h - 2.104, d, 0xfce8ee, m.chiikawaPastelFloor)
    main.block(f.x1 - 0.06, y0 + 2.12, cz, 0.14, 0.08, d - 0.1, 0xf4d4dc, m.chiikawaArchCream)
    // Glowing blue welcome screen mounted proud on East face
    main.block(f.x1 - 0.04, y0 + 2.38, cz, 0.08, 1.56, 3.08, 0x222428, pbr.darkCharcoalFrame)
    atlas.stamp('11f-chiikawa-screen', f.x1 + 0.022, y0 + 2.38, cz, halfPi)
  } else if (f.kind === 'chiikawaNorthShelf') {
    main.block(cx, y0 + 0.6, cz, w, 1.2, d, 0xffffff, m.chiikawaBrick)
    main.block(cx, y0 + 1.204 + (h - 1.204) / 2, cz, w, h - 1.204, d, 0xfff8f4, m.chiikawaArchCream)
    const plushCols = [0xffffff, 0xa8d8f8, 0xfce6a8, 0xf8c2d8]
    for (const sy of [1.45, 2.05]) {
      detail.block(cx, y0 + sy, f.z1 - 0.12, w - 0.6, 0.05, 0.34, 0xfff4ea, m.chiikawaArchCream)
      for (let i = 0; i < 10; i++) {
        const px = f.x0 + 0.9 + i * ((w - 1.8) / 9)
        detail.block(px, y0 + sy + 0.16, f.z1 - 0.12, 0.26, 0.28, 0.24, plushCols[i % 4], steel, 0, 0, 0, orbGeo)
      }
    }
  } else if (f.kind === 'chiikawaArchPier') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.chiikawaArchCream)
  } else if (f.kind === 'chiikawaPodiums') {
    // Three pastel pink cylindrical podiums side-by-side along Z right behind East bear-ear arch, facing +X!
    // Matches 11f_lucua_south_chiikawa_park_store_202611.webp!
    const podiumData: readonly [number, number, number, 'cat' | 'bear' | 'rabbit'][] = [
      [f.z0 + 0.92, 0xf68cb8, 0xd8eefc, 'cat'],
      [cz, 0xf68cb8, 0xfdfdfd, 'bear'],
      [f.z1 - 0.92, 0xf68cb8, 0xfce6a4, 'rabbit'],
    ]
    for (const [pz, baseCol, bodyCol, species] of podiumData) {
      // Grounded pastel pink cylindrical podium
      main.block(cx, y0 + 0.34, pz, 1.24, 0.68, 1.24, baseCol, steel, 0, 0, 0, cylGeo)
      main.block(cx, y0 + 0.695, pz, 1.28, 0.03, 1.28, 0xfff6f8, m.chiikawaArchCream, 0, 0, 0, discGeo)
      // Cute chubby pastel geometric mascot body facing +X straight through the East bear-ear arch!
      detail.block(cx, y0 + 1.24, pz, 0.9, 0.96, 0.92, bodyCol, m.naganoPureWhite, 0, 0, 0, orbGeo)
      if (species === 'bear') {
        for (const so of [-0.3, 0.3]) {
          detail.block(cx, y0 + 1.72, pz + so, 0.24, 0.24, 0.24, bodyCol, m.naganoPureWhite, 0, 0, 0, orbGeo)
        }
      } else if (species === 'cat') {
        // Blue brow cap + pointed pastel-blue cat ears
        detail.block(cx + 0.06, y0 + 1.56, pz, 0.72, 0.32, 0.78, 0x5ca4e4, steel, 0, 0, 0, orbGeo)
        for (const so of [-0.26, 0.26]) {
          detail.block(cx, y0 + 1.78, pz + so, 0.2, 0.32, 0.22, 0x5ca4e4, steel, 0.14)
        }
      } else {
        for (const so of [-0.18, 0.18]) {
          detail.block(cx, y0 + 1.94, pz + so, 0.18, 0.56, 0.18, bodyCol, m.naganoPureWhite, 0, 0, 0, cylGeo)
        }
      }
      // Glossy dark eyes, tiny mouth & rosy cheeks facing +X (East)!
      for (const ez of [-0.16, 0.16]) {
        detail.block(cx + 0.43, y0 + 1.32, pz + ez, 0.05, 0.085, 0.07, 0x1c1a18, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
        detail.block(cx + 0.42, y0 + 1.2, pz + ez * 1.65, 0.04, 0.065, 0.1, 0xf684a4, steel, 0, 0, 0, orbGeo)
      }
      detail.block(cx + 0.45, y0 + 1.21, pz, 0.04, 0.07, 0.09, 0x261e1c, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
    }
  } else if (f.kind === 'sanrioStagePlinth') {
    // Matte-black front stage plinth (#1A1B1E) w/ vivid multi-color LED Sanrio Hello Stage marquee + framed rainbow capsule columns!
    main.block(cx, y0 + 0.54, cz, w, 1.08, d - 0.16, 0x1a1b1e, pbr.darkCharcoalFrame)
    detail.block(cx, y0 + 0.06, f.z0 + 0.02, w - 0.1, 0.04, 0.04, 0xfff8f0, glow)
    atlas.stamp('11f-sanrio-marquee', cx, y0 + 0.58, f.z0 + 0.056, pi)
    atlas.stamp('11f-sanrio-marquee', cx, y0 + 0.58, f.z1 - 0.056, 0)
    // Twin framed cylindrical rainbow-capsule columns (4 vertical charcoal cage ribs + 3 dense grounded capsule tiers!)
    const capCols = [0xff5898, 0x48b8f8, 0xfce044, 0x58d888, 0xc078f8, 0xff8848]
    for (const sx of [-1.25, 1.25]) {
      const dx = cx + sx
      main.block(dx, y0 + 1.72, cz, 1.06, 1.24, 1.06, 0xd8eef8, pbr.clearGlass, 0, 0, 0, cylGeo)
      main.block(dx, y0 + 2.36, cz, 1.14, 0.08, 1.14, 0x1a1b1e, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
      // Four slender matte-black vertical frame struts anchoring top lid solidly to stage plinth!
      for (const a of [pi / 4, (3 * pi) / 4, (5 * pi) / 4, (7 * pi) / 4]) {
        main.block(dx + Math.cos(a) * 0.53, y0 + 1.71, cz + Math.sin(a) * 0.53, 0.04, 1.24, 0.04, 0x1a1b1e, pbr.darkCharcoalFrame)
      }
      // Three dense grounded layers of colorful toy capsules stacked from plinth top (y0 + 1.19)!
      for (const [tier, ty, rad, cnt] of [
        [0, 1.19, 0.3, 7],
        [1, 1.38, 0.28, 6],
        [2, 1.57, 0.22, 5],
      ] as const) {
        detail.block(dx, y0 + ty, cz, 0.22, 0.22, 0.22, capCols[(tier * 2) % capCols.length], steel, 0, 0, 0, orbGeo)
        for (let k = 0; k < cnt; k++) {
          const a = (k / cnt) * pi * 2 + tier * 0.45
          detail.block(dx + Math.cos(a) * rad, y0 + ty, cz + Math.sin(a) * rad, 0.22, 0.22, 0.22, capCols[(k + tier * 2 + 1) % capCols.length], steel, 0, 0, 0, orbGeo)
        }
      }
    }
  } else if (f.kind === 'sanrioBackWall') {
    // Matte off-white Sanrio retail back bays (zero glare hotspot!), raised pink neon bar, centered marquee & grounded plush shelves!
    main.block(cx, y0 + h / 2, cz, w, h, d - 0.14, 0xf6f4f2, pbr.matteWhiteCeiling)
    detail.block(cx, y0 + 3.88, f.z0 + 0.04, w - 0.4, 0.05, 0.04, 0xff82c0, glow)
    // Align hero wall marquee directly above stage plinth (-1.6) + second marquee over East bay (+8.6)!
    atlas.stamp('11f-sanrio-marquee', -1.6, y0 + 3.16, f.z0 + 0.044, pi)
    atlas.stamp('11f-sanrio-marquee', 8.6, y0 + 3.16, f.z0 + 0.044, pi)
    const plushCols = [0xff98c4, 0x8cd6f8, 0xfce474, 0xc2a8f8, 0xf2b4d8]
    for (const sy of [0.82, 1.48, 2.14]) {
      // Soft pastel-pink trimmed display shelf clearly visible against matte white wall
      main.block(cx, y0 + sy, f.z0 + 0.14, w - 1.0, 0.055, 0.36, 0xf0d2e2, pbr.champagneLimestone)
      for (let i = 0; i < 14; i++) {
        const px = f.x0 + 1.0 + i * ((w - 2.0) / 13)
        detail.block(px, y0 + sy + 0.165, f.z0 + 0.14, 0.28, 0.3, 0.26, plushCols[(i + Math.round(sy)) % plushCols.length], steel, 0, 0, 0, orbGeo)
      }
    }
  } else if (f.kind === 'tamashiiCoreWall') {
    // TAMASHII NATIONS curved-edge feature core wall w/ glowing collector display screen!
    main.block(cx, y0 + h / 2, cz, w, h, d - 0.16, 0xdddad2, pbr.champagneLimestone)
    main.block(cx, y0 + 2.05, f.z0 + 0.06, w - 0.6, 2.1, 0.12, 0x16181e, pbr.darkCharcoalFrame)
    atlas.stamp('11f-tamashii-core', cx, y0 + 2.05, f.z0 - 0.026, pi)
  } else if (f.kind === 'tamashiiStatueMecha') {
    // Hero white/blue/red/yellow mecha display figure on sleek chamfered white/black plinth!
    main.block(cx, y0 + 0.16, cz, w - 0.08, 0.32, d - 0.08, 0xf4f4f0, m.naganoPureWhite)
    main.block(cx, y0 + 0.34, cz, w - 0.34, 0.04, d - 0.34, 0x1c1e24, pbr.darkCharcoalFrame)
    detail.block(cx - 0.2, y0 + 0.88, cz, 0.24, 0.96, 0.24, 0xf4f4f0, m.naganoPureWhite)
    detail.block(cx + 0.2, y0 + 0.88, cz, 0.24, 0.96, 0.24, 0xf4f4f0, m.naganoPureWhite)
    detail.block(cx, y0 + 1.62, cz, 0.72, 0.62, 0.34, 0x1866c4, steel)
    detail.block(cx - 0.48, y0 + 1.5, cz - 0.18, 0.24, 0.98, 0.12, 0xd91e2a, m.ichibanRed)
    detail.block(cx, y0 + 2.16, cz, 0.34, 0.34, 0.3, 0xf4f4f0, m.naganoPureWhite)
    detail.block(cx, y0 + 2.34, cz - 0.14, 0.64, 0.08, 0.06, 0xf6d238, steel)
  } else if (f.kind === 'tamashiiStatueHero') {
    // Dynamic orange/gold abstract collector statue on sleek dark oval plinth!
    main.block(cx, y0 + 0.12, cz, w - 0.1, 0.24, d - 0.1, 0x1e2024, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
    detail.block(cx, y0 + 0.86, cz, 0.58, 1.08, 0.48, 0xf07818, m.bandaiOrange, 0.22)
    detail.block(cx, y0 + 1.44, cz, 0.48, 0.42, 0.34, 0x1a56b8, steel)
    detail.block(cx, y0 + 1.84, cz, 0.34, 0.42, 0.34, 0xf8d228, glow, 0, 0, 0, orbGeo)
  } else if (f.kind === 'tamashiiVitrineSouth' || f.kind === 'tamashiiAlcoveWall') {
    // Collector glass vitrines with vibrant CYAN (#38D4F8) & CRIMSON (#E62834) vertical edge LEDs!
    const isZ = w > d
    const span = isZ ? w : d
    const nx = f.front === 'east' ? 1 : f.front === 'west' ? -1 : 0
    const nz = f.front === 'south' ? 1 : f.front === 'north' ? -1 : 0
    const outX = f.front === 'east' ? f.x1 : f.front === 'west' ? f.x0 : cx
    const outZ = f.front === 'south' ? f.z1 : f.front === 'north' ? f.z0 : cz
    // Recess dark structural core strictly behind the display shelves (0.56 m back from front face -> 0 coplanar!)
    main.block(
      cx - nx * 0.28,
      y0 + h / 2,
      cz - nz * 0.28,
      isZ ? w - 0.14 : Math.max(0.4, w - 0.58),
      h,
      isZ ? Math.max(0.4, d - 0.58) : d - 0.14,
      0x1c1e24,
      pbr.darkCharcoalFrame,
    )
    const bays = Math.max(2, Math.floor((span - 0.6) / 2.2))
    const step = (span - 0.4) / bays
    for (let i = 0; i < bays; i++) {
      const off = -span / 2 + 0.2 + (i + 0.5) * step
      const bx = isZ ? cx + off : outX - nx * 0.06
      const bz = isZ ? outZ - nz * 0.06 : cz + off
      const ledCol = i % 2 === 0 ? 0x38d4f8 : 0xe62834
      // Glowing vertical edge LED bars framing each collector vitrine
      for (const s of [-step / 2 + 0.12, step / 2 - 0.12]) {
        detail.block(isZ ? bx + s : bx + nx * 0.02, y0 + 1.56, isZ ? bz + nz * 0.02 : bz + s, 0.032, 2.52, 0.032, ledCol, glow)
      }
      // Illuminated collector figure plinths strictly in front of recessed core & behind front glass!
      detail.block(bx - nx * 0.22, y0 + 0.96, bz - nz * 0.22, isZ ? step - 0.4 : 0.34, 0.04, isZ ? 0.34 : step - 0.4, 0xf2f4f8, m.naganoPureWhite)
      detail.block(bx - nx * 0.22, y0 + 1.26, bz - nz * 0.22, 0.28, 0.48, 0.28, ledCol, steel, 0, 0, 0, cylGeo)
      main.block(bx + nx * 0.03, y0 + 1.56, bz + nz * 0.03, isZ ? step - 0.2 : 0.024, 2.56, isZ ? 0.024 : step - 0.2, 0xc2dce8, pbr.clearGlass)
    }
  } else if (f.kind === 'naganoPodium') {
    // Central sky-blue circular podium (#7ECDF2) w/ glossy white round sculptural bear statue!
    // Matches 11f_lucua_south_nagano_market_umeda_202611.jpg!
    main.block(cx, y0 + 0.28, cz, 2.46, 0.56, 2.46, 0xffffff, m.naganoSkyBlue, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.575, cz, 2.5, 0.03, 2.5, 0xe8f8ff, m.naganoPureWhite, 0, 0, 0, discGeo)
    // Glossy white chubby sculptural bear statue
    detail.block(cx, y0 + 1.48, cz, 1.56, 1.66, 1.56, 0xfafbfc, m.naganoPureWhite, 0, 0, 0, orbGeo)
    for (const ez of [-0.5, 0.5]) {
      detail.block(cx, y0 + 2.24, cz + ez, 0.34, 0.34, 0.34, 0xfafbfc, m.naganoPureWhite, 0, 0, 0, orbGeo)
      detail.block(cx + 0.72, y0 + 1.56, cz + ez * 0.44, 0.08, 0.09, 0.09, 0x1e1e20, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
    }
    detail.block(cx + 0.76, y0 + 1.44, cz, 0.08, 0.08, 0.14, 0x1e1e20, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
  } else if (f.kind === 'naganoDrawerIsland') {
    // Rounded white 3-drawer island with sky-blue edge-lit bear-ear arched backboard (#7ECDF2)!
    main.block(cx, y0 + 0.56, cz, w - 0.08, 1.12, d - 0.08, 0xfafbfc, m.naganoPureWhite)
    // Crisp horizontal drawer reveal grooves on North & South faces
    for (const sy of [0.34, 0.68, 0.98]) {
      detail.block(cx, y0 + sy, cz, w - 0.24, 0.024, d - 0.02, 0xd4dae0, pbr.brushedAluminum)
    }
    // Arched pure-white bear-ear backboard framed in glowing sky-blue LED!
    main.block(cx, y0 + 1.54, cz, w - 0.4, 0.84, 0.16, 0xfafbfc, m.naganoPureWhite)
    detail.block(cx, y0 + 1.98, cz, w - 0.36, 0.06, 0.18, 0x7ecdf2, glow)
    for (const ex of [-w / 2 + 0.75, w / 2 - 0.75]) {
      detail.block(cx + ex, y0 + 2.08, cz, 0.44, 0.44, 0.18, 0x7ecdf2, glow, 0, 0, 0, cylGeo)
      detail.block(cx + ex, y0 + 2.08, cz, 0.28, 0.28, 0.2, 0xfafbfc, m.naganoPureWhite, 0, 0, 0, cylGeo)
    }
  } else if (f.kind === 'naganoBackWall') {
    // Ultra-clean white gallery back wall + colorful pastel pop-art mural + sky-blue display plinths!
    main.block(cx, y0 + h / 2, cz, w - 0.14, h, d, 0xfafbfc, m.naganoPureWhite)
    atlas.stamp('11f-nagano-header', f.x1 - 0.04, y0 + 3.45, cz, halfPi)
    atlas.stamp('11f-nagano-pop', f.x1 - 0.04, y0 + 1.85, cz - 4.4, halfPi)
    atlas.stamp('11f-nagano-pop', f.x1 - 0.04, y0 + 1.85, cz + 4.4, halfPi)
  }
}

// ----------------------------------------------------------------------------
// 7. Overhead Hero Architecture Overlays (Walk-Under Portals & Cantilevered Drums!)
// ----------------------------------------------------------------------------

function build10fHeroPortals(main: Batch, detail: Batch, atlas10f: OscSignAtlas) {
  const m = getLucua1011Mats()
  const y0 = LUCUA_10F_Y

  // 1. THE★JOJO WORLD OSAKA overhead glowing white serif marquee beam spanning [-34.6, -23.0] at z = 76.2 (clears 10f-col-nw1 [-22.6,-21.8]!)
  main.block(-28.8, y0 + 3.55, 76.2, 11.6, 0.74, 0.26, 0xffffff, m.jojoObsidian)
  detail.block(-28.8, y0 + 3.16, 76.2, 11.6, 0.036, 0.28, 0xe82430, glow)
  atlas10f.stamp('10f-jojo-marquee', -28.8, y0 + 3.55, 76.356, 0)
  atlas10f.stamp('10f-jojo-marquee', -28.8, y0 + 3.55, 76.044, pi)
  // Twin obsidian ceiling suspension rods (3.92 -> 38.48)
  for (const sx of [-33.4, -24.2]) {
    main.block(sx, y0 + 4.7, 76.2, 0.12, 1.56, 0.12, 0x15161a, m.jojoObsidian)
  }

  // 2. Central-West namco Chunky Red Squared Portal Headers + White Backlit namco Wordmarks!
  // East grand portal (x = 4.5, spanning z ∈ [87.2, 96.0], open walk-through z ∈ [88.0, 95.2]!)
  main.block(4.5, y0 + 3.82, 91.6, 0.82, 0.62, 8.8, 0xffffff, m.namcoRedPortal)
  main.block(4.5, y0 + 4.54, 91.6, 0.76, 0.82, 8.8, 0xf6f6f6, m.naganoPureWhite)
  atlas10f.stamp('10f-namco-header', 4.91, y0 + 4.54, 91.6, halfPi)
  atlas10f.stamp('10f-namco-header', 4.09, y0 + 4.54, 91.6, -halfPi)
  // Crisp red floor portal threshold strip directly beneath East portal (y0 + 0.022, strictly disjoint from inlay!)
  detail.block(4.5, y0 + 0.024, 91.6, 0.54, 0.008, 7.1, 0xffffff, m.namcoRedPortal)

  // North portal (z = 87.2, spanning x ∈ [-22.4, -12.6], open walk-through x ∈ [-21.6, -13.4]!)
  main.block(-17.5, y0 + 3.82, 87.2, 9.8, 0.62, 0.82, 0xffffff, m.namcoRedPortal)
  main.block(-17.5, y0 + 4.54, 87.2, 9.8, 0.82, 0.76, 0xf6f6f6, m.naganoPureWhite)
  atlas10f.stamp('10f-namco-header', -17.5, y0 + 4.54, 86.79, pi)
  atlas10f.stamp('10f-namco-header', -17.5, y0 + 4.54, 87.61, 0)
  detail.block(-17.5, y0 + 0.024, 87.2, 8.1, 0.008, 0.54, 0xffffff, m.namcoRedPortal)
}

function build11fHeroPortals(main: Batch, detail: Batch, atlas11f: OscSignAtlas) {
  const m = getLucua1011Mats()
  const pbr = oscRetailPbr()
  const y0 = LUCUA_11F_Y

  // 1. ちいかわパークストア Iconic Glowing Warm-White Bear-Ear Arched Portals (East & South!)
  // East Portal (x = 4.6, spanning z ∈ [75.8, 81.8], open walk-through z ∈ [76.5, 81.1]!)
  main.block(4.6, y0 + 3.55, 78.8, 0.76, 0.36, 6.0, 0xffffff, m.chiikawaArchCream)
  detail.block(4.6, y0 + 3.35, 78.8, 0.78, 0.04, 4.6, 0xfff4c2, glow)
  // Twin sculpted glowing round bear ears crowning the arch!
  for (const ez of [76.6, 81.0]) {
    main.block(4.6, y0 + 3.92, ez, 0.68, 0.86, 0.86, 0xffffff, m.chiikawaArchCream, 0, 0, halfPi, cylGeo)
    detail.block(4.6, y0 + 3.92, ez, 0.72, 0.52, 0.52, 0xfff4c2, glow, 0, 0, halfPi, cylGeo)
  }
  // Glowing Chiikawa Park Store marquee suspended above the bear-ear arch!
  main.block(4.6, y0 + 4.68, 78.8, 0.24, 0.84, 3.6, 0x242528, pbr.darkCharcoalFrame)
  atlas11f.stamp('11f-chiikawa-marquee', 4.745, y0 + 4.68, 78.8, halfPi)
  atlas11f.stamp('11f-chiikawa-marquee', 4.455, y0 + 4.68, 78.8, -halfPi)

  // South Portal (z = 84.2, spanning x ∈ [-9.4, -2.6], open walk-through x ∈ [-8.7, -3.3]!)
  main.block(-6.0, y0 + 3.55, 84.2, 6.8, 0.36, 0.76, 0xffffff, m.chiikawaArchCream)
  detail.block(-6.0, y0 + 3.35, 84.2, 5.4, 0.04, 0.78, 0xfff4c2, glow)
  for (const ex of [-8.4, -3.6]) {
    main.block(ex, y0 + 3.92, 84.2, 0.86, 0.86, 0.68, 0xffffff, m.chiikawaArchCream, halfPi, 0, 0, cylGeo)
    detail.block(ex, y0 + 3.92, 84.2, 0.52, 0.52, 0.72, 0xfff4c2, glow, halfPi, 0, 0, cylGeo)
  }
  main.block(-6.0, y0 + 4.68, 84.2, 3.6, 0.84, 0.24, 0x242528, pbr.darkCharcoalFrame)
  atlas11f.stamp('11f-chiikawa-marquee', -6.0, y0 + 4.68, 84.345, 0)
  atlas11f.stamp('11f-chiikawa-marquee', -6.0, y0 + 4.68, 84.055, pi)

  // 2. TAMASHII NATIONS STORE OSAKA Dramatic Curved Dark-Slate Cantilevered Drum Soffit (#222428)!
  // Dark slate underside studded w/ 6 warm recessed downlights + upper architectural white cove halo ABOVE drum (zero white pancake glare!)
  main.block(-27.8, y0 + 4.28, 106.8, 8.6, 0.52, 8.6, 0xffffff, m.tamashiiDrumSlate, 0, 0, 0, cylGeo)
  detail.block(-27.8, y0 + 4.56, 106.8, 8.92, 0.036, 8.92, 0xfff4e0, glow, 0, 0, 0, discGeo)
  // Recessed warm downlights under dark slate drum soffit (y0 + 4.00)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * pi * 2
    detail.block(-27.8 + Math.cos(a) * 2.8, y0 + 4.0, 106.8 + Math.sin(a) * 2.8, 0.22, 0.024, 0.22, 0xfff2d8, glow, 0, 0, 0, discGeo)
  }
  // Glowing white TAMASHII NATIONS STORE OSAKA + red flame emblem fascia hugged cleanly onto North drum rim!
  main.block(-27.8, y0 + 4.28, 102.62, 4.8, 0.72, 0.14, 0x222428, m.tamashiiDrumSlate)
  atlas11f.stamp('11f-tamashii-drum', -27.8, y0 + 4.28, 102.52, pi, { w: 4.6, h: 0.64 })
}

// ----------------------------------------------------------------------------
// 8. Public Scene Builder Entrypoint
// ----------------------------------------------------------------------------

export function lucuaSouth1011Art(scene: T.Scene): (p: Pos) => void {
  const updaters: ((p: Pos) => void)[] = []

  // Exactly 3 packed OscSignAtlas sheets (<= 3 budget; each <= 2048 x 1600, FrontSide, 1 draw call each!)
  const atlas10f = new OscSignAtlas({
    name: 'LUCUA SOUTH 10F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 148,
    theme: 'osc',
  })
  const atlas11f = new OscSignAtlas({
    name: 'LUCUA SOUTH 11F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 145,
    theme: 'osc',
  })
  const atlasHoarding9f = new OscSignAtlas({
    name: 'Daimaru 9F Renovation Shaft Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1024,
    pxPerMeter: 170,
    theme: 'daimaru',
  })

  const atlasByY: Record<Lucua1011FloorY, OscSignAtlas> = {
    33: atlas10f,
    39: atlas11f,
  }

  // --- Register Shop Fascias into 10F / 11F Atlases ---
  for (const s of lucua1011Shops) {
    const atlas = atlasByY[s.y]
    const wX = s.x1 - s.x0
    const wZ = s.z1 - s.z0
    const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
    for (const face of faces) {
      const span = face === 'north' || face === 'south' ? wX : wZ
      const signW = Math.max(2.6, Math.min(6.0, span - 0.6))
      const signH = 0.56
      const id = `shop-${s.id}-${face}`
      if (atlas.hasPanel(id)) continue
      atlas.addPanel(
        id,
        signW,
        signH,
        (c, cw, ch) =>
          drawOscFascia(c, cw, ch, {
            title: s.name,
            sub: s.sub,
            bg: s.fasciaBg,
            fg: s.fasciaFg,
            subColor: s.fasciaSub,
            accent: s.accent,
          }),
        { texts: [s.name, s.jp] },
      )
    }
  }

  // --- Register 10F Hero & Guide Panels ---
  atlas10f
    .addPanel('10f-jojo-marquee', 9.2, 0.72, drawJojoMarquee, {
      texts: ['THE★JOJO WORLD', 'OSAKA', 'LUCUA SOUTH 10F'],
    })
    .addPanel('10f-jojo-art-panel', 7.6, 3.2, drawJojoArtBackdrop, {
      texts: ['JOJO WORLD OSAKA'],
    })
    .addPanel('10f-iggy-marquee', 4.2, 0.84, drawIggyMarquee, {
      texts: ['IGGY CAFE', 'SWEETS · GELATO · DRINKS'],
    })
    .addPanel('10f-namco-header', 7.2, 0.76, drawNamcoHeader, {
      texts: ['namco', 'BANDAI NAMCO'],
    })
    .addPanel('10f-namco-crane-strip', 1.8, 0.28, drawNamcoCraneStrip, {
      texts: ['namco'],
    })
    .addPanel('10f-gundam-head-plaque', 4.2, 0.44, drawGundamHeadPlaque, {
      texts: ['GUNDAM HEAD LAB'],
    })
    .addPanel('10f-gundam-blueprint', 11.2, 3.0, drawGundamBlueprintWall, {
      texts: ['GUNDAM HEAD LAB', 'RX-78F00/E'],
    })
    .addPanel('10f-gundam-story', 1.44, 2.36, drawGundamStoryStand, {
      texts: ['GUNDAM HEAD LAB', 'STORY & ARCHIVE', 'LUCUA SOUTH 10F'],
    })
    .addPanel('10f-gundam-card-header', 7.4, 0.76, drawGundamCardHeader, {
      texts: ['GUNDAM CARD GAME', 'ガンダムカードゲーム公式ショップ'],
    })
    .addPanel('10f-gundam-card-grid', 2.04, 1.96, drawGundamCardGrid, {
      texts: ['GUNDAM CARD GALLERY'],
    })
    .addPanel('10f-coming-soon-teaser', 4.6, 1.84, (c, w, h) => drawComingSoonTeaser(c, w, h, '10F'), {
      texts: ['LUCUA SOUTH 10F', 'coming soon'],
    })
    .addPanel(
      '10f-guide-monolith',
      1.06,
      1.52,
      (c, w, h) =>
        drawLucuaFloorGuide(c, w, h, '10F', 'ルクア キャラクターズワールド', 'JOJO WORLD · namco · GUNDAM · BANDAI', [
          'THE★JOJO WORLD OSAKA / IGGY CAFE (北西)',
          'namco クレーンゲームエリア (中央西)',
          'GUNDAM HEAD LAB (北東)',
          'ガンダムカードゲーム公式ショップ (東扶梯北)',
          'BANDAI CANDY / ぬいこれ / 一番くじ (東)',
          '南東パノラマガラス休憩コーナー (南東)',
        ]),
      { texts: ['LUCUA SOUTH', '10F', 'FLOOR GUIDE', 'JOJO WORLD', 'namco', 'GUNDAM HEAD LAB'] },
    )

  // --- Register 11F Hero & Guide Panels ---
  atlas11f
    .addPanel('11f-chiikawa-marquee', 3.4, 0.76, drawChiikawaMarquee, {
      texts: ['Chiikawa Park Store', 'ちいかわパークストア'],
    })
    .addPanel('11f-chiikawa-screen', 2.96, 1.48, drawChiikawaScreen, {
      texts: ['NOW OPEN!', 'ちいかわパークストア'],
    })
    .addPanel('11f-sanrio-marquee', 5.2, 0.92, drawSanrioStageMarquee, {
      texts: ['Sanrio Hello Stage', 'サンリオ ハローステージ'],
    })
    .addPanel('11f-tamashii-drum', 5.0, 0.68, drawTamashiiDrumSign, {
      texts: ['TAMASHII NATIONS STORE OSAKA'],
    })
    .addPanel('11f-tamashii-core', 5.0, 1.96, drawTamashiiCoreScreen, {
      texts: ['TAMASHII NATIONS', 'COLLECTOR GALLERY'],
    })
    .addPanel('11f-eva-wall', 4.2, 2.4, drawEvaWallSign, {
      texts: ['EVANGELION STORE', 'OSAKA'],
    })
    .addPanel('11f-eva-monitor', 2.0, 0.98, drawEvaMonitor, {
      texts: ['EVANGELION STORE OSAKA'],
    })
    .addPanel('11f-nagano-pop', 6.4, 2.5, drawNaganoPopWall, {
      texts: ['ナガノマーケット UMEDA'],
    })
    .addPanel('11f-nagano-header', 7.4, 0.76, drawNaganoHeader, {
      texts: ['ナガノマーケット UMEDA', 'NAGANO MARKET'],
    })
    .addPanel('11f-coming-soon-teaser', 4.6, 1.84, (c, w, h) => drawComingSoonTeaser(c, w, h, '11F'), {
      texts: ['LUCUA SOUTH 11F', 'coming soon'],
    })
    .addPanel(
      '11f-guide-monolith',
      1.06,
      1.52,
      (c, w, h) =>
        drawLucuaFloorGuide(c, w, h, '11F', 'ルクア キャラクターズワールド', 'CHIIKAWA · SANRIO · TAMASHII · EVA · NAGANO', [
          'ちいかわパークストア (中央)',
          'サンリオ ハローステージ / STRICT-G (南中央)',
          'TAMASHII NATIONS STORE OSAKA (南西)',
          'EVANGELION STORE OSAKA (北中央)',
          'ナガノマーケット UMEDA / SUKI PLACE (西)',
          'ガチャワールド / B-SIDE LABEL / にしむらゆうじ',
        ]),
      { texts: ['LUCUA SOUTH', '11F', 'FLOOR GUIDE', 'Chiikawa', 'Sanrio', 'TAMASHII'] },
    )

  // --- Register 9F Renovation Hoarding Shaft Panels ---
  atlasHoarding9f
    .addPanel('9f-hoarding-notice', 2.6, 1.12, drawRenovation9fNotice, {
      texts: ['9F 改装中', '2027年春リニューアル予定', '9F Under Renovation', 'Reopening Spring 2027'],
    })
    .addPanel('9f-shaft-header', 3.2, 0.84, drawRenovation9fPortalHeader, {
      texts: ['9F 改装中', '10F ルクア サウス直通', 'Under Renovation', 'Reopening Spring 2027'],
    })

  // --- Register All 6 Paired Escalator Blades Across the 3 Atlases ---
  const escAtlasForY = (y: 26 | 33 | 39): OscSignAtlas =>
    y === 26 ? atlasHoarding9f : atlasByY[y]

  for (const e of lucuaSouth1011Escalators) {
    const lowAtlas = escAtlasForY(e.fromY)
    const upAtlas = escAtlasForY(e.toY)
    lowAtlas.addPanel(
      `esc-${e.id}-up`,
      2.56,
      0.44,
      (c, w, h) => drawLucuaEscBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up', true),
      { texts: [e.toFloor, e.upJp, e.upEn] },
    )
    lowAtlas.addPanel(
      `esc-${e.id}-low-back`,
      2.56,
      0.44,
      (c, w, h) => drawLucuaEscBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down', e.fromY >= 33),
      { texts: [e.fromFloor] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-down`,
      2.56,
      0.44,
      (c, w, h) => drawLucuaEscBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down', e.fromY >= 33),
      { texts: [e.fromFloor, e.downJp, e.downEn] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-up-back`,
      2.56,
      0.44,
      (c, w, h) => drawLucuaEscBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up', true),
      { texts: [e.toFloor] },
    )
  }

  // --- Build Scene Groups & Batches per Floor + 9F Renovation Shafts ---
  const makeFloor = (labelName: string) => {
    const mainGroup = new T.Group()
    mainGroup.name = `${labelName} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `${labelName} Details`
    scene.add(mainGroup, detailGroup)
    return { mainGroup, detailGroup, main: new Batch(mainGroup), detail: new Batch(detailGroup) }
  }

  const floor10 = makeFloor('LUCUA SOUTH 10F')
  const floor11 = makeFloor('LUCUA SOUTH 11F')
  const hoardingShafts9f = makeFloor('Daimaru 9F Renovation Shafts')

  const floorPackByY: Record<Lucua1011FloorY, ReturnType<typeof makeFloor>> = {
    33: floor10,
    39: floor11,
  }

  for (const y of LUCUA_1011_FLOORS) {
    const pack = floorPackByY[y]
    const atlas = atlasByY[y]
    build1011FloorInlays(pack.main, y)
    build1011CeilingAndLighting(pack.mainGroup, pack.main, pack.detail, y)
    for (const s of lucua1011Shops) {
      if (s.y === y) build1011Shop(pack.main, pack.detail, atlas, s)
    }
    for (const h of lucua1011Hoardings) {
      if (h.y === y) build1011Hoarding(pack.main, pack.detail, atlas, h)
    }
    for (const f of lucua1011Fixtures) {
      if (f.y === y) build1011Fixture(pack.main, pack.detail, atlas, f)
    }
  }

  // Hero walk-under portals & cantilevered showpieces
  build10fHeroPortals(floor10.main, floor10.detail, atlas10f)
  build11fHeroPortals(floor11.main, floor11.detail, atlas11f)

  // All 6 paired escalators + 8F->10F "9F 改装中" hoarding pass-through shafts!
  const ceilYByFloor: Record<26 | 33 | 39, number> = {
    26: 29.66,
    33: LUCUA_1011_CEILINGS[33].underside,
    39: LUCUA_1011_CEILINGS[39].underside,
  }
  for (const e of lucuaSouth1011Escalators) {
    build1011Escalator(
      e.fromY === 26 ? hoardingShafts9f.main : floorPackByY[e.fromY].main,
      floorPackByY[e.toY].main,
      e.fromY === 26 ? hoardingShafts9f.main : null,
      e,
      ceilYByFloor[e.fromY],
      ceilYByFloor[e.toY],
      escAtlasForY(e.fromY),
      escAtlasForY(e.toY),
      atlasHoarding9f,
    )
  }

  // Finish Batches, Flush 3 Atlases (1 draw call each!) & Attach Strict oscFloorVisibility
  const finishFloor = (
    pack: ReturnType<typeof makeFloor>,
    atlas: OscSignAtlas,
    floorY: number,
    dy: number,
    detailDy: number,
  ) => {
    pack.main.finish(105)
    pack.detail.finish(70)
    atlas.flush(pack.mainGroup, 105)
    updaters.push(
      oscFloorVisibility({
        floorY,
        x0: -63.0,
        x1: 59.0,
        z0: 63.0,
        z1: 120.0,
        pad: 65,
        dy,
        detailPad: 45,
        detailDy,
      }).attach(pack.mainGroup, pack.detailGroup),
    )
  }

  // 10F & 11F use dy=6.4, detailDy=5.2 so the 5.48 m tall ceiling never pops out!
  finishFloor(floor10, atlas10f, LUCUA_10F_Y, 6.4, 5.2)
  finishFloor(floor11, atlas11f, LUCUA_11F_Y, 6.4, 5.2)
  // 9F Renovation Shafts visible continuously from 8F (y=26) through 8F->10F ride to 10F (y=33)!
  finishFloor(hoardingShafts9f, atlasHoarding9f, 29.5, 5.5, 4.8)

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
