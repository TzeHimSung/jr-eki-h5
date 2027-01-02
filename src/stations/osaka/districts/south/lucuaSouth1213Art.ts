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
  LUCUA_1213_CEILINGS,
  LUCUA_1213_FLOORS,
  LUCUA_1213_LIFT_ZONES,
  LUCUA_1213_MAIN_RECT,
  LUCUA_1213_SE_CURVED_CEIL_POLY,
  LUCUA_1213_SE_STEPPED_WING,
  LUCUA_1213_SOUTH_BAY,
  LUCUA_1213_SW_ALCOVE,
  LUCUA_12F_Y,
  LUCUA_13F_Y,
  lucua1213EscalatorWellBox,
  lucuaSouth1213Escalators,
  lucuaSouth1213Fixtures,
  lucuaSouth1213Ramps,
  lucuaSouth1213Shops,
  subtractLucua1213Rects,
  type Bounds2D,
  type Lucua1213EscalatorSpec,
  type Lucua1213FaceDir,
  type Lucua1213FixtureSpec,
  type Lucua1213FloorY,
  type Lucua1213ShopSpec,
} from './lucuaSouth1213Layout.ts'

// ============================================================================
// Phase 5 — LUCUA SOUTH 12F–13F ("LUCUA キャラクターズワールド") Flagship
// Character Worlds, Official 2026-12-15 Hoardings & 8 Paired Escalators
// (11F->12F, 12F->13F, & 13F->14F East + South Dock into sunLayout.ts).
//
// Quality, VRAM & Contract Guarantees:
//   - Strictly 3 packed OscSignAtlas sheets (<= 3 budget; each <= 2048 x 1600,
//     FrontSide only, <= 12% aspect error, 1 draw call per sheet).
//   - Strict oscFloorVisibility per floor:
//       * 12F (y=45): dy=6.4, detailDy=5.2 (covers 11F->12F & 12F->13F cleanly)
//       * 13F (y=51): dy=5.6, detailDy=4.5 (covers 13F->14F dock cleanly)
//   - Shared oscRetailPbr() + cached 12F–13F procedural PBR materials disposed
//     cleanly on onResetArt() + releaseDrawingSurface().
//   - Zero DoubleSide, zero coplanar overlaps, zero floating furniture legs,
//     recessed behind-counter staff (0 waist clipping), zero forbidden bare
//     numbers (36–46 / 56–58), zero CJK in English copy, zero duplicated
//     English on JP escalator blade lines, 100% original procedural art.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const heroCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const orbGeo = new T.SphereGeometry(0.5, 14, 12)
const coneGeo = new T.ConeGeometry(0.5, 1, 16)
const octGeo = new T.OctahedronGeometry(0.5, 0)

// ----------------------------------------------------------------------------
// 1. Cached Procedural PBR Material Palette for 12F–13F (Disposed on resetArt)
// ----------------------------------------------------------------------------

interface Lucua1213Mats {
  readonly charcoalCeiling12f: T.MeshStandardMaterial
  readonly warmGrayTile12f: T.MeshStandardMaterial
  readonly beigeGalleryTile13f: T.MeshStandardMaterial
  readonly jumpCrimson: T.MeshStandardMaterial
  readonly jumpFloorGray: T.MeshStandardMaterial
  readonly sunsunSky: T.MeshStandardMaterial
  readonly sunsunTurf: T.MeshStandardMaterial
  readonly sunsunBrick: T.MeshStandardMaterial
  readonly narumiyaPink: T.MeshStandardMaterial
  readonly narumiyaBlue: T.MeshStandardMaterial
  readonly starWarsFloor: T.MeshStandardMaterial
  readonly starWarsSteel: T.MeshStandardMaterial
  readonly legoYellow: T.MeshStandardMaterial
  readonly legoRed: T.MeshStandardMaterial
  readonly legoFloorGrid: T.MeshStandardMaterial
  readonly ultramanCrimson: T.MeshStandardMaterial
  readonly ultramanStarCeiling: T.MeshStandardMaterial
  readonly minecraftEmerald: T.MeshStandardMaterial
  readonly hinokiLattice: T.MeshStandardMaterial
  readonly sylvanianSage: T.MeshStandardMaterial
  readonly nintendoRed: T.MeshStandardMaterial
  readonly nintendoOakPlank: T.MeshStandardMaterial
  readonly pokemonWhiteGloss: T.MeshStandardMaterial
  readonly pokemonScarlet: T.MeshStandardMaterial
  readonly pokemonViolet: T.MeshStandardMaterial
  readonly pokemonCrystal: T.MeshStandardMaterial
  readonly onePieceYellow: T.MeshStandardMaterial
  readonly onePieceOrange: T.MeshStandardMaterial
  readonly capcomOak: T.MeshStandardMaterial
  readonly capcomCobalt: T.MeshStandardMaterial
  readonly capcomStone: T.MeshStandardMaterial
  readonly hpMidnightCeiling: T.MeshStandardMaterial
  readonly hpHerringboneWalnut: T.MeshStandardMaterial
  readonly hpMahogany: T.MeshStandardMaterial
  readonly hpBrick: T.MeshStandardMaterial
  readonly popMartWhite: T.MeshStandardMaterial
  readonly sqexObsidian: T.MeshStandardMaterial
  readonly comingSoonPanel: T.MeshStandardMaterial
  readonly lucuaOrangeTrim: T.MeshStandardMaterial
}

let cachedMats: Lucua1213Mats | null = null

function makeTileTex(seed: number, base: string, shades: readonly string[], grout: string, repX = 8, repY = 8) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    const n = 4
    const step = 256 / n
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        c.fillStyle = shades[Math.floor(rng() * shades.length)]
        c.fillRect(col * step + 1.5, r * step + 1.5, step - 3, step - 3)
      }
    }
    c.fillStyle = grout
    for (let i = 0; i < n; i++) {
      c.fillRect(0, i * step, 256, 1.5)
      c.fillRect(i * step, 0, 1.5, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeTurfTex() {
  const rng = random(51201)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#4e7d42'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = rng() < 0.5 ? 'rgba(62, 106, 52, 0.45)' : 'rgba(104, 152, 82, 0.36)'
      c.fillRect(rng() * 256, rng() * 256, 2 + rng() * 4, 2 + rng() * 5)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(10, 4)
  return tex
}

function makeBrickTex(seed: number, brickColors: readonly string[], mortar: string, repX = 3, repY = 2) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = mortar
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const cols = 4
    const rh = 256 / rows
    const cw = 256 / cols
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw / 2)
      for (let col = -1; col <= cols; col++) {
        c.fillStyle = brickColors[Math.floor(rng() * brickColors.length)]
        c.fillRect(col * cw + off + 2, r * rh + 2, cw - 4, rh - 4)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeStarWarsFloorTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#22252a'
    c.fillRect(0, 0, 256, 256)
    // Subtle dark architectural floor panels + bold white galactic chevron accents
    c.strokeStyle = 'rgba(255,255,255,0.06)'
    c.lineWidth = 2
    for (let i = 0; i <= 256; i += 64) {
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i, 256)
      c.stroke()
      c.beginPath()
      c.moveTo(0, i)
      c.lineTo(256, i)
      c.stroke()
    }
    c.fillStyle = '#e8ecf2'
    c.beginPath()
    c.moveTo(40, 118)
    c.lineTo(128, 72)
    c.lineTo(216, 118)
    c.lineTo(196, 134)
    c.lineTo(128, 98)
    c.lineTo(60, 134)
    c.closePath()
    c.fill()
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 7)
  return tex
}

function makeLegoFloorTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#9ea2a8'
    c.fillRect(0, 0, 256, 256)
    const cells = 4
    const s = 256 / cells
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        c.fillStyle = (r + col) % 2 === 0 ? '#aeb2b8' : '#7d828a'
        c.fillRect(col * s + 1.5, r * s + 1.5, s - 3, s - 3)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 3)
  return tex
}

function makeStarryCeilingTex() {
  const rng = random(51209)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#121622'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 160; i++) {
      const bright = 160 + Math.floor(rng() * 95)
      c.fillStyle = `rgba(${bright},${bright + 10},255,${0.25 + rng() * 0.6})`
      const sz = rng() < 0.85 ? 1.5 : 2.8
      c.fillRect(rng() * 256, rng() * 256, sz, sz)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 3)
  return tex
}

function makeVoxelEmeraldTex() {
  const rng = random(51211)
  const tex = canvas(128, 128, (c) => {
    const shades = ['#2ea84a', '#26943e', '#3ac058', '#228238', '#4ad466']
    const cell = 16
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        c.fillStyle = shades[Math.floor(rng() * shades.length)]
        c.fillRect(col * cell, r * cell, cell, cell)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeHinokiSlatTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#4e3c2c'
    c.fillRect(0, 0, 256, 256)
    const slats = 16
    const sw = 256 / slats
    for (let i = 0; i < slats; i++) {
      const grad = c.createLinearGradient(i * sw, 0, (i + 1) * sw, 0)
      grad.addColorStop(0, '#e6cea6')
      grad.addColorStop(0.55, '#dfc49b')
      grad.addColorStop(1, '#c5a87e')
      c.fillStyle = grad
      c.fillRect(i * sw + 1, 0, sw - 2.5, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(5, 2)
  return tex
}

function makePlankTex(seed: number, base: string, tones: readonly string[], repX = 10, repY = 6) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      const y = r * rh
      c.fillStyle = tones[r % tones.length]
      c.fillRect(0, y + 1, 256, rh - 2)
      for (let k = 0; k < 5; k++) {
        c.fillStyle = k % 2 ? 'rgba(90, 62, 34, 0.14)' : 'rgba(246, 226, 194, 0.12)'
        c.fillRect(0, y + 3 + rng() * (rh - 6), 256, 1.3)
      }
      const j = ((r * 79 + 31) % 192) + 24
      c.fillStyle = 'rgba(72, 52, 32, 0.34)'
      c.fillRect(j, y, 1.8, rh)
      c.fillRect(0, y, 256, 1.4)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeHerringboneWalnutTex() {
  const tones = ['#7d5333', '#6e472a', '#8c603c', '#633e24', '#855936']
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#4e311d'
    c.fillRect(0, 0, 256, 256)
    const step = 32
    for (let r = -2; r < 10; r++) {
      for (let col = -2; col < 10; col++) {
        const cx = col * step
        const cy = r * step
        c.save()
        c.translate(cx, cy)
        c.rotate((col % 2 === 0 ? 1 : -1) * (pi / 4))
        c.fillStyle = tones[Math.abs(r * 3 + col) % tones.length]
        c.fillRect(1, 1, step * 1.42 - 2, step * 0.56 - 2)
        c.restore()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(9, 6)
  return tex
}

function getMats(): Lucua1213Mats {
  if (cachedMats) return cachedMats
  cachedMats = {
    charcoalCeiling12f: new T.MeshStandardMaterial({
      name: 'LUCUA 12F Matte Charcoal Ceiling',
      color: 0x2b2d30,
      roughness: 0.86,
      metalness: 0.06,
      emissive: 0x16181a,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    warmGrayTile12f: new T.MeshStandardMaterial({
      name: 'LUCUA 12F Warm-Grey Corridor Floor Tile',
      map: makeTileTex(51202, '#c8c5bf', ['#ccc9c3', '#c5c2bc', '#cfccc6', '#c1beb8'], 'rgba(130,126,120,0.32)', 10, 6),
      roughness: 0.42,
      metalness: 0.05,
      emissive: 0x2f2e2c,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    beigeGalleryTile13f: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Pale Warm-Beige Gallery Stone Tile',
      map: makeTileTex(51301, '#e2dcd1', ['#e6e0d5', '#ded8cc', '#eae4da', '#dad3c7'], 'rgba(160,152,140,0.28)', 10, 6),
      roughness: 0.28,
      metalness: 0.06,
      emissive: 0x3b3832,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    jumpCrimson: new T.MeshStandardMaterial({
      name: 'LUCUA 12F JUMP SHOP Crimson',
      color: 0xd92027,
      roughness: 0.34,
      metalness: 0.08,
      emissive: 0x45080a,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    jumpFloorGray: new T.MeshStandardMaterial({
      name: 'LUCUA 12F JUMP SHOP Dark Concrete Floor',
      map: makeTileTex(51204, '#56595e', ['#5c5f64', '#505358', '#606369'], 'rgba(34,36,40,0.36)', 8, 6),
      roughness: 0.56,
      metalness: 0.06,
      emissive: 0x1a1c1e,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    sunsunSky: new T.MeshStandardMaterial({
      name: 'LUCUA 12F PUPPET SUNSUN Pastel Sky Blue',
      color: 0x88bfd4,
      roughness: 0.72,
      metalness: 0.02,
      emissive: 0x2a4452,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    sunsunTurf: new T.MeshStandardMaterial({
      name: 'LUCUA 12F PUPPET SUNSUN Meadow Turf',
      map: makeTurfTex(),
      roughness: 0.92,
      metalness: 0.01,
      emissive: 0x182b14,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    sunsunBrick: new T.MeshStandardMaterial({
      name: 'LUCUA 12F PUPPET SUNSUN Warm Brick Pedestal',
      map: makeBrickTex(51205, ['#a65032', '#98462a', '#b65c3a', '#8c3f26'], '#dfd6c8', 3, 2),
      roughness: 0.78,
      metalness: 0.02,
      emissive: 0x2c150c,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    narumiyaPink: new T.MeshStandardMaterial({
      name: 'LUCUA 12F NARUMIYA Bubble-Gum Pink',
      color: 0xf2a8c2,
      roughness: 0.54,
      metalness: 0.04,
      emissive: 0x482a36,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    narumiyaBlue: new T.MeshStandardMaterial({
      name: 'LUCUA 12F NARUMIYA Baby Blue',
      color: 0x8ed0ee,
      roughness: 0.48,
      metalness: 0.04,
      emissive: 0x264050,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    starWarsFloor: new T.MeshStandardMaterial({
      name: 'LUCUA 12F STAR WARS Chevron Charcoal Floor',
      map: makeStarWarsFloorTex(),
      roughness: 0.44,
      metalness: 0.14,
      emissive: 0x121418,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    starWarsSteel: new T.MeshStandardMaterial({
      name: 'LUCUA 12F STAR WARS Brushed Dark Steel',
      color: 0x2c3038,
      roughness: 0.36,
      metalness: 0.48,
      emissive: 0x141820,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    legoYellow: new T.MeshStandardMaterial({
      name: 'LUCUA 12F LEGO Gloss Yellow',
      color: 0xf6c916,
      roughness: 0.24,
      metalness: 0.06,
      emissive: 0x4a3a04,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    legoRed: new T.MeshStandardMaterial({
      name: 'LUCUA 12F LEGO Gloss Red',
      color: 0xd91d23,
      roughness: 0.24,
      metalness: 0.06,
      emissive: 0x46080a,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    legoFloorGrid: new T.MeshStandardMaterial({
      name: 'LUCUA 12F LEGO Modular Grey Grid Floor',
      map: makeLegoFloorTex(),
      roughness: 0.44,
      metalness: 0.05,
      emissive: 0x26282c,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    ultramanCrimson: new T.MeshStandardMaterial({
      name: 'LUCUA 12F ULTRAMAN Sweeping Crimson',
      color: 0xc81922,
      roughness: 0.28,
      metalness: 0.12,
      emissive: 0x44060a,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    ultramanStarCeiling: new T.MeshStandardMaterial({
      name: 'LUCUA 12F ULTRAMAN Starry Night Ceiling',
      map: makeStarryCeilingTex(),
      roughness: 0.72,
      metalness: 0.08,
      emissive: 0x141e34,
      emissiveIntensity: 0.34,
      side: T.FrontSide,
    }),
    minecraftEmerald: new T.MeshStandardMaterial({
      name: 'LUCUA 12F MINECRAFT Voxel Emerald Green',
      map: makeVoxelEmeraldTex(),
      roughness: 0.62,
      metalness: 0.04,
      emissive: 0x0e3418,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    hinokiLattice: new T.MeshStandardMaterial({
      name: 'LUCUA 12F Token Ranbu Pale Hinoki Lattice',
      map: makeHinokiSlatTex(),
      roughness: 0.56,
      metalness: 0.03,
      emissive: 0x352c1e,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    sylvanianSage: new T.MeshStandardMaterial({
      name: 'LUCUA 12F Sylvanian Cozy Sage Cottage Wood',
      color: 0x7a9c68,
      roughness: 0.7,
      metalness: 0.02,
      emissive: 0x1e2c18,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    nintendoRed: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Nintendo OSAKA Glossy Red',
      color: 0xe60012,
      roughness: 0.22,
      metalness: 0.08,
      emissive: 0x480208,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    nintendoOakPlank: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Nintendo OSAKA Light-Oak Plank Floor',
      map: makePlankTex(51302, '#c9b493', ['#ceb998', '#c3ad8c', '#d2be9e', '#bea785'], 10, 6),
      roughness: 0.48,
      metalness: 0.04,
      emissive: 0x32291e,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    pokemonWhiteGloss: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Pokemon Center Glossy White',
      color: 0xf7f7f5,
      roughness: 0.26,
      metalness: 0.05,
      emissive: 0x454542,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    pokemonScarlet: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Pokemon Center Scarlet Ribbon',
      color: 0xe51c23,
      roughness: 0.28,
      metalness: 0.08,
      emissive: 0x480608,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    pokemonViolet: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Pokemon Center Deep Violet Stripe',
      color: 0x6a2c91,
      roughness: 0.3,
      metalness: 0.08,
      emissive: 0x260d38,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    pokemonCrystal: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Pokemon Center Faceted Dark Crystal',
      color: 0x1c202c,
      roughness: 0.18,
      metalness: 0.64,
      emissive: 0x12182c,
      emissiveIntensity: 0.3,
      side: T.FrontSide,
    }),
    onePieceYellow: new T.MeshStandardMaterial({
      name: 'LUCUA 13F ONE PIECE Sunshine Yellow',
      color: 0xf7d117,
      roughness: 0.32,
      metalness: 0.05,
      emissive: 0x4c3f05,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    onePieceOrange: new T.MeshStandardMaterial({
      name: 'LUCUA 13F ONE PIECE Floor Border Orange',
      color: 0xf2921d,
      roughness: 0.38,
      metalness: 0.04,
      emissive: 0x442806,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    capcomOak: new T.MeshStandardMaterial({
      name: 'LUCUA 13F CAPCOM Blonde-Oak Honey Timber',
      map: makePlankTex(51304, '#d4b07a', ['#dab782', '#cca670', '#dfb988', '#c69e68'], 8, 5),
      roughness: 0.46,
      metalness: 0.04,
      emissive: 0x352818,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    capcomCobalt: new T.MeshStandardMaterial({
      name: 'LUCUA 13F CAPCOM CAFE Cobalt Banquette',
      color: 0x25488e,
      roughness: 0.72,
      metalness: 0.04,
      emissive: 0x0d1b3a,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    capcomStone: new T.MeshStandardMaterial({
      name: 'LUCUA 13F CAPCOM Dark Stone Pillar',
      map: makeTileTex(51305, '#3a3d42', ['#40444a', '#35383d', '#464a50'], 'rgba(22,24,28,0.45)', 3, 4),
      roughness: 0.68,
      metalness: 0.12,
      emissive: 0x14161a,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    hpMidnightCeiling: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Harry Potter Midnight-Navy Ceiling',
      color: 0x1c2b4a,
      roughness: 0.84,
      metalness: 0.04,
      emissive: 0x0d162c,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    hpHerringboneWalnut: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Harry Potter Herringbone Walnut Floor',
      map: makeHerringboneWalnutTex(),
      roughness: 0.42,
      metalness: 0.06,
      emissive: 0x24170c,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    hpMahogany: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Harry Potter Gothic Mahogany',
      color: 0x3b2316,
      roughness: 0.44,
      metalness: 0.08,
      emissive: 0x180d07,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    hpBrick: new T.MeshStandardMaterial({
      name: 'LUCUA 13F Harry Potter Aged Brick Pilaster',
      map: makeBrickTex(51306, ['#7a3c2c', '#6c3426', '#884432', '#5e2c20'], '#423630', 2, 4),
      roughness: 0.82,
      metalness: 0.02,
      emissive: 0x22100c,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    popMartWhite: new T.MeshStandardMaterial({
      name: 'LUCUA 13F POP MART Pure-White Gallery',
      color: 0xfafafa,
      roughness: 0.24,
      metalness: 0.04,
      emissive: 0x464648,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    sqexObsidian: new T.MeshStandardMaterial({
      name: 'LUCUA 13F SQUARE ENIX NEXUS Obsidian Hoarding',
      color: 0x141518,
      roughness: 0.42,
      metalness: 0.24,
      emissive: 0x0a0b0e,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    comingSoonPanel: new T.MeshStandardMaterial({
      name: 'LUCUA 12F Coming Soon Modular Panel',
      color: 0xe6e4e0,
      roughness: 0.78,
      metalness: 0.04,
      emissive: 0x3c3a36,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    lucuaOrangeTrim: new T.MeshStandardMaterial({
      name: 'LUCUA Characters World Vivid Orange Trim',
      color: 0xe85a1c,
      roughness: 0.34,
      metalness: 0.1,
      emissive: 0x481a06,
      emissiveIntensity: 0.28,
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
) {
  c.fillStyle = '#222428'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e85a1c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  const badgeW = Math.round(h * 0.94)
  c.fillStyle = '#343840'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.16), badgeW, Math.round(h * 0.68))
  c.strokeStyle = '#e85a1c'
  c.lineWidth = Math.max(2, Math.round(h * 0.03))
  c.strokeRect(Math.round(h * 0.1), Math.round(h * 0.16), badgeW, Math.round(h * 0.68))
  label(c, floorCode, h * 0.1 + badgeW / 2, h * 0.52, h * 0.4, '#ffffff', 800, 'center', badgeW * 0.86)
  const tx = h * 0.22 + badgeW
  const textMaxW = w - tx - h * 0.94
  label(c, jp, tx, h * 0.39, h * 0.26, '#ffffff', 720, 'left', textMaxW)
  label(c, en, tx, h * 0.74, h * 0.18, '#d4d8de', 560, 'left', textMaxW)
  drawArrow(c, w - h * 0.48, h * 0.52, h * 0.44, dir === 'up' ? 'upRight' : 'downRight', '#ff8c42')
}

function drawLucua13fCorridorBlade(c: Ink, w: number, h: number) {
  // Signature 13F matte-grey face + vivid LUCUA-orange trim blade (13f_lucua_south_tomica_corridor_202611.jpg!)
  c.fillStyle = '#e85a1c'
  c.fillRect(0, 0, w, h)
  const pad = Math.max(4, Math.round(h * 0.07))
  c.fillStyle = '#6c7076'
  c.fillRect(pad, pad, w - pad * 2, h - pad * 2)
  c.shadowColor = 'rgba(255, 130, 48, 0.55)'
  c.shadowBlur = 6
  label(c, 'LUCUA', w * 0.5, h * 0.3, h * 0.24, '#ff7a2e', 840, 'center', w * 0.8)
  label(c, 'キャラクターズワールド', w * 0.5, h * 0.68, h * 0.34, '#ffffff', 840, 'center', w * 0.88)
  c.shadowBlur = 0
}

function drawFloorGuide1213(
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
  c.fillStyle = '#202226'
  c.fillRect(0, 0, w, h * 0.2)
  c.fillStyle = '#e85a1c'
  c.fillRect(0, h * 0.2, w, Math.max(4, Math.round(h * 0.022)))
  label(c, 'LUCUA SOUTH', w * 0.5, h * 0.075, h * 0.05, '#ff8c42', 740, 'center', w * 0.86)
  label(c, `${floorCode}  FLOOR GUIDE`, w * 0.5, h * 0.15, h * 0.068, '#ffffff', 800, 'center', w * 0.88)
  label(c, jpTitle, w * 0.5, h * 0.275, h * 0.054, '#222428', 760, 'center', w * 0.9)
  label(c, enTitle, w * 0.5, h * 0.33, h * 0.036, '#646870', 580, 'center', w * 0.9)
  const startY = h * 0.385
  const step = (h * 0.56) / Math.max(1, items.length)
  for (let i = 0; i < items.length; i++) {
    const ry = startY + i * step
    c.fillStyle = i % 2 === 0 ? '#eae8e2' : '#e0ddd6'
    c.fillRect(w * 0.06, ry, w * 0.88, step * 0.82)
    label(c, items[i], w * 0.5, ry + step * 0.42, step * 0.42, '#202226', 660, 'center', w * 0.82)
  }
}

function drawJumpRibbon(c: Ink, w: number, h: number) {
  c.fillStyle = '#181a1e'
  c.fillRect(0, 0, w, h)
  // Signature crimson diagonal manga speed stripes + bold repeating JUMP SHOP
  c.fillStyle = '#d92027'
  c.fillRect(0, 0, w, Math.max(3, Math.round(h * 0.1)))
  c.fillRect(0, h - Math.max(3, Math.round(h * 0.1)), w, Math.max(3, Math.round(h * 0.1)))
  for (let i = -2; i < 14; i++) {
    c.fillStyle = 'rgba(217, 32, 39, 0.28)'
    c.beginPath()
    c.moveTo(i * (w / 10), h)
    c.lineTo(i * (w / 10) + h * 0.6, 0)
    c.lineTo(i * (w / 10) + h * 1.1, 0)
    c.lineTo(i * (w / 10) + h * 0.5, h)
    c.closePath()
    c.fill()
  }
  for (const fx of [0.18, 0.5, 0.82]) {
    label(c, 'JUMP SHOP', w * fx, h * 0.54, h * 0.54, '#ffffff', 860, 'center', w * 0.28)
  }
}

function drawJumpHeroSign(c: Ink, w: number, h: number) {
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d92027'
  c.fillRect(w * 0.03, h * 0.08, w * 0.94, h * 0.84)
  c.fillStyle = '#ffffff'
  c.fillRect(w * 0.05, h * 0.14, w * 0.9, h * 0.72)
  label(c, 'JUMP SHOP', w * 0.5, h * 0.47, h * 0.46, '#d92027', 900, 'center', w * 0.84)
  label(c, 'OSAKA UMEDA · LUCUA SOUTH 12F', w * 0.5, h * 0.78, h * 0.16, '#1a1c20', 700, 'center', w * 0.84)
}

function drawPuppetSunsunHero(c: Ink, w: number, h: number) {
  // Deepened pastel sky-blue bg (#5c8fa6) w/ crisp dark drop-shadow so white PUPPET SUNSUN STORE pops cleanly at 4K!
  c.fillStyle = '#5c8fa6'
  c.fillRect(0, 0, w, h)
  // Soft puffy painted white cloud accents in corners
  c.fillStyle = 'rgba(255,255,255,0.34)'
  for (const [cx, cy, r] of [
    [w * 0.08, h * 0.34, h * 0.22],
    [w * 0.11, h * 0.4, h * 0.18],
    [w * 0.92, h * 0.34, h * 0.22],
    [w * 0.89, h * 0.4, h * 0.18],
  ]) {
    c.beginPath()
    c.arc(cx, cy, r, 0, pi * 2)
    c.fill()
  }
  c.shadowColor = 'rgba(18, 36, 48, 0.78)'
  c.shadowBlur = 10
  c.shadowOffsetY = 3
  label(c, 'PUPPET SUNSUN', w * 0.5, h * 0.44, h * 0.46, '#ffffff', 900, 'center', w * 0.8)
  label(c, 'S T O R E', w * 0.5, h * 0.8, h * 0.22, '#ffffff', 820, 'center', w * 0.5)
  c.shadowBlur = 0
  c.shadowOffsetY = 0
}

function drawStarWarsMonolith(c: Ink, w: number, h: number) {
  // Iconic floor-mounted giant glowing LED STAR WARS silhouette monolith (magenta/purple/amber twin-sun gradient!)
  c.fillStyle = '#141518'
  c.fillRect(0, 0, w, h)
  const padX = w * 0.04
  const padY = h * 0.07
  const iw = w - padX * 2
  const ih = h - padY * 2
  const grad = c.createLinearGradient(padX, padY, padX + iw, padY + ih)
  grad.addColorStop(0, '#a87cf0')
  grad.addColorStop(0.35, '#df74c8')
  grad.addColorStop(0.68, '#b66ce6')
  grad.addColorStop(1, '#f09458')
  c.fillStyle = grad
  c.fillRect(padX, padY, iw, ih)
  // Twin desert suns glowing softly inside the magenta sky
  const drawSun = (sx: number, sy: number, sr: number, col: string) => {
    const sg = c.createRadialGradient(sx, sy, 2, sx, sy, sr * 1.9)
    sg.addColorStop(0, col)
    sg.addColorStop(0.55, col)
    sg.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = sg
    c.beginPath()
    c.arc(sx, sy, sr * 1.9, 0, pi * 2)
    c.fill()
  }
  drawSun(w * 0.68, h * 0.36, h * 0.08, '#c6f6ff')
  drawSun(w * 0.77, h * 0.56, h * 0.09, '#ffdf66')
  // Horizon silhouette band
  c.fillStyle = 'rgba(42, 22, 58, 0.42)'
  c.fillRect(padX, h * 0.68, iw, h * 0.25)
  // Bold matte-black beveled outline + iconic two-row block typography
  c.strokeStyle = '#111215'
  c.lineWidth = Math.max(8, Math.round(h * 0.045))
  c.strokeRect(padX, padY, iw, ih)
  c.shadowColor = 'rgba(18, 12, 28, 0.75)'
  c.shadowBlur = 12
  label(c, 'STAR', w * 0.5, h * 0.34, h * 0.42, '#fff8ff', 920, 'center', w * 0.84)
  label(c, 'WARS', w * 0.5, h * 0.72, h * 0.42, '#fff8ff', 920, 'center', w * 0.84)
  c.shadowBlur = 0
}

function drawLegoDrumPanel(c: Ink, w: number, h: number) {
  // Clean white backlit ring chandelier graphic w/ colorful LEGO Bauhaus motifs & red LEGO square badge!
  c.fillStyle = '#fcfcfa'
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#1e2024'
  c.lineWidth = Math.max(4, Math.round(h * 0.05))
  c.strokeRect(2, 2, w - 4, h - 4)
  // Colorful Bauhaus brick arcs on left
  c.fillStyle = '#006cb7'
  c.beginPath()
  c.arc(w * 0.2, h * 0.5, h * 0.32, halfPi, pi * 1.5)
  c.fill()
  c.fillStyle = '#f6c916'
  c.fillRect(w * 0.22, h * 0.22, h * 0.28, h * 0.56)
  c.fillStyle = '#2ea84a'
  c.beginPath()
  c.arc(w * 0.38, h * 0.5, h * 0.22, 0, pi * 2)
  c.fill()
  // Classic bright red square LEGO badge on right
  const bSize = h * 0.58
  const bx = w * 0.72 - bSize / 2
  const by = (h - bSize) / 2
  c.fillStyle = '#d91d23'
  c.fillRect(bx, by, bSize, bSize)
  label(c, 'LEGO', w * 0.72, h * 0.53, bSize * 0.42, '#ffffff', 900, 'center', bSize * 0.88)
}

function drawUltramanHero(c: Ink, w: number, h: number) {
  c.fillStyle = '#161820'
  c.fillRect(0, 0, w, h)
  // Sweeping crimson wing polygon matching 12f_lucua_south_ultraman_store_202611.webp!
  c.fillStyle = '#c81922'
  c.beginPath()
  c.moveTo(0, h * 0.92)
  c.quadraticCurveTo(w * 0.1, h * 0.14, w * 0.22, h * 0.1)
  c.lineTo(w * 0.96, h * 0.1)
  c.lineTo(w, h * 0.92)
  c.closePath()
  c.fill()
  c.fillStyle = '#00d8ff'
  c.fillRect(w * 0.16, h * 0.88, w * 0.82, Math.max(3, Math.round(h * 0.05)))
  c.shadowColor = 'rgba(210, 245, 255, 0.7)'
  c.shadowBlur = 10
  label(c, 'ULTRAMAN STORE', w * 0.54, h * 0.53, h * 0.52, '#ffffff', 880, 'center', w * 0.76)
  c.shadowBlur = 0
}

function drawComingSoonTeaser(c: Ink, w: number, h: number) {
  // Official dark-navy & architectural warm-grey LUCUA SOUTH coming soon teaser panel
  c.fillStyle = '#1b2434'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#e85a1c'
  c.fillRect(0, 0, w, Math.max(5, Math.round(h * 0.05)))
  c.strokeStyle = '#384864'
  c.lineWidth = Math.max(2, Math.round(h * 0.016))
  c.strokeRect(w * 0.04, h * 0.1, w * 0.92, h * 0.8)
  label(c, 'LUCUA SOUTH  12F', w * 0.5, h * 0.24, h * 0.11, '#ff9048', 760, 'center', w * 0.8)
  label(c, 'coming soon', w * 0.5, h * 0.52, h * 0.26, '#ffffff', 840, 'center', w * 0.84)
  label(c, 'LUCUA CHARACTERS WORLD · NEW SHOP OPENING SOON', w * 0.5, h * 0.78, h * 0.085, '#b8c4d6', 580, 'center', w * 0.86)
}

function drawNintendoPillHero(c: Ink, w: number, h: number) {
  // Glossy Nintendo red column graphic w/ crisp backlit white pill logo & OSAKA!
  c.fillStyle = '#e60012'
  c.fillRect(0, 0, w, h)
  const pillW = w * 0.78
  const pillH = h * 0.34
  const px = (w - pillW) / 2
  const py = h * 0.2
  const r = pillH / 2
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(6, Math.round(h * 0.04))
  c.shadowColor = 'rgba(255, 255, 255, 0.85)'
  c.shadowBlur = 12
  c.beginPath()
  c.moveTo(px + r, py)
  c.lineTo(px + pillW - r, py)
  c.arc(px + pillW - r, py + r, r, -halfPi, halfPi)
  c.lineTo(px + r, py + pillH)
  c.arc(px + r, py + r, r, halfPi, pi * 1.5)
  c.closePath()
  c.stroke()
  label(c, 'Nintendo', w * 0.5, py + pillH * 0.53, pillH * 0.62, '#ffffff', 900, 'center', pillW * 0.8)
  label(c, 'O S A K A', w * 0.5, h * 0.74, h * 0.2, '#ffffff', 780, 'center', w * 0.64)
  c.shadowBlur = 0
}

function drawPokemonWallBanner(c: Ink, w: number, h: number) {
  // Glossy white wall w/ scarlet-red top ribbon (#E51C23) + violet bottom stripe (#6A2C91) + split-orb emblem!
  c.fillStyle = '#fafaf8'
  c.fillRect(0, 0, w, h)
  const bandH = Math.max(8, Math.round(h * 0.095))
  c.fillStyle = '#e51c23'
  c.fillRect(0, 0, w, bandH)
  c.fillStyle = '#6a2c91'
  c.fillRect(0, h - bandH, w, bandH)
  // Abstract vibrant energy bursts on right side (original geometric homage!)
  const orbs: readonly [number, number, number, string][] = [
    [w * 0.68, h * 0.52, h * 0.26, '#ffd228'],
    [w * 0.78, h * 0.58, h * 0.2, '#4cc468'],
    [w * 0.86, h * 0.48, h * 0.21, '#f04e38'],
    [w * 0.92, h * 0.6, h * 0.16, '#4cb8f0'],
  ]
  for (const [ox, oy, orad, col] of orbs) {
    c.fillStyle = col
    c.beginPath()
    c.arc(ox, oy, orad, 0, pi * 2)
    c.fill()
  }
  // Minimalist split-orb emblem left of logo
  const cx = w * 0.11
  const cy = h * 0.5
  const r = h * 0.18
  c.fillStyle = '#e51c23'
  c.beginPath()
  c.arc(cx, cy, r, pi, pi * 2)
  c.fill()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(cx, cy, r, 0, pi)
  c.fill()
  c.strokeStyle = '#202226'
  c.lineWidth = Math.max(4, Math.round(r * 0.16))
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.stroke()
  c.beginPath()
  c.moveTo(cx - r, cy)
  c.lineTo(cx + r, cy)
  c.stroke()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(cx, cy, r * 0.34, 0, pi * 2)
  c.fill()
  c.stroke()
  label(c, 'Pokémon Center OSAKA', w * 0.17, h * 0.47, h * 0.19, '#1f2228', 800, 'left', w * 0.44)
  label(c, 'ポケモンセンターオーサカ · LUCUA SOUTH 13F', w * 0.17, h * 0.68, h * 0.1, '#6a2c91', 640, 'left', w * 0.44)
}

function drawOnePieceFascia(c: Ink, w: number, h: number) {
  c.fillStyle = '#f7d117'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#f2921d'
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.12)), w, Math.max(4, Math.round(h * 0.12)))
  // Carved nautical wood crest plaque at center
  c.fillStyle = '#4a321e'
  c.fillRect(w * 0.22, h * 0.14, w * 0.56, h * 0.68)
  c.strokeStyle = '#e6c47a'
  c.lineWidth = Math.max(3, Math.round(h * 0.04))
  c.strokeRect(w * 0.23, h * 0.18, w * 0.54, h * 0.6)
  // Minimalist straw-hat silhouette left of plaque
  c.fillStyle = '#f2c848'
  c.beginPath()
  c.ellipse(w * 0.12, h * 0.56, h * 0.46, h * 0.14, 0, 0, pi * 2)
  c.fill()
  c.beginPath()
  c.arc(w * 0.12, h * 0.52, h * 0.24, pi, pi * 2)
  c.fill()
  c.fillStyle = '#d62828'
  c.fillRect(w * 0.12 - h * 0.24, h * 0.46, h * 0.48, h * 0.08)
  label(c, 'MUGIWARA STORE', w * 0.5, h * 0.44, h * 0.34, '#fff8dc', 860, 'center', w * 0.5)
  label(c, 'ONE PIECE  麦わらストア 大阪店', w * 0.5, h * 0.71, h * 0.18, '#f7d117', 720, 'center', w * 0.5)
}

function drawOnePieceWantedStrip(c: Ink, w: number, h: number) {
  c.fillStyle = '#f0e2c0'
  c.fillRect(0, 0, w, h)
  const count = 8
  const pw = w / count
  for (let i = 0; i < count; i++) {
    const px = i * pw + 4
    c.fillStyle = '#f7ebd0'
    c.fillRect(px, 4, pw - 8, h - 8)
    c.strokeStyle = '#5a3d24'
    c.lineWidth = 2
    c.strokeRect(px + 2, 6, pw - 12, h - 12)
    label(c, 'GRAND LINE', px + (pw - 8) / 2, h * 0.24, h * 0.16, '#4a301a', 800, 'center', pw - 18)
    c.fillStyle = ['#c83828', '#2a6c44', '#d49a24', '#2c4c88'][i % 4]
    c.fillRect(px + pw * 0.18, h * 0.34, pw * 0.56, h * 0.38)
    label(c, 'ADVENTURE', px + (pw - 8) / 2, h * 0.84, h * 0.13, '#5a3d24', 700, 'center', pw - 18)
  }
}

function drawOnePieceBlockLetters(
  c: Ink,
  w: number,
  h: number,
  letters: readonly string[],
  colors: readonly string[],
) {
  // Bold carved 3D display block letters matching 13f_lucua_south_onepiece_mugiwara_store_2025.jpg!
  c.fillStyle = '#f4f0e4'
  c.fillRect(0, 0, w, h)
  const n = letters.length
  const pad = w * 0.015
  const cellW = (w - pad * (n + 1)) / n
  for (let i = 0; i < n; i++) {
    const cx = pad + i * (cellW + pad) + cellW / 2
    // Recessed warm-white/pale-shadow bay behind each colored sculptural letter
    c.fillStyle = '#e4dfd2'
    c.fillRect(cx - cellW * 0.46, h * 0.04, cellW * 0.92, h * 0.92)
    c.shadowColor = 'rgba(20, 18, 14, 0.42)'
    c.shadowBlur = 10
    c.shadowOffsetX = 4
    c.shadowOffsetY = 4
    label(c, letters[i], cx, h * 0.54, h * 0.88, colors[i], 940, 'center', cellW * 0.92)
    c.shadowBlur = 0
    c.shadowOffsetX = 0
    c.shadowOffsetY = 0
  }
}

function drawPopMartHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#fafafa'
  c.fillRect(0, 0, w, h)
  // Signature crisp red-box white-letter POP MART logo + minimal HELLO LUCUA SOUTH
  c.fillStyle = '#e60012'
  c.fillRect(w * 0.08, h * 0.2, w * 0.34, h * 0.6)
  label(c, 'POP MART', w * 0.25, h * 0.53, h * 0.38, '#ffffff', 900, 'center', w * 0.3)
  label(c, 'HELLO  LUCUA SOUTH', w * 0.7, h * 0.52, h * 0.3, '#181a1e', 840, 'center', w * 0.46)
}

function drawTomicaHeader(c: Ink, w: number, h: number) {
  c.fillStyle = '#c8cace'
  c.fillRect(0, 0, w, h)
  // Signature red TOMICA & yellow/blue PLARAIL badges matching 13f_lucua_south_tomica_corridor_202611.jpg!
  c.fillStyle = '#e02028'
  c.fillRect(w * 0.18, h * 0.14, w * 0.24, h * 0.44)
  label(c, 'トミカ', w * 0.3, h * 0.38, h * 0.3, '#ffffff', 900, 'center', w * 0.2)
  c.fillStyle = '#f5e042'
  c.fillRect(w * 0.44, h * 0.14, w * 0.38, h * 0.44)
  label(c, 'プラレール', w * 0.63, h * 0.38, h * 0.28, '#164ea6', 900, 'center', w * 0.34)
  label(c, 'TOMICA  PLARAIL  SHOP', w * 0.5, h * 0.78, h * 0.24, '#ffffff', 820, 'center', w * 0.8)
}

function drawSquareEnixNexusHoarding(c: Ink, w: number, h: number, mainPanel: boolean) {
  // Sleek matte obsidian-black (#141518) SQUARE ENIX NEXUS "2026.12.23 OPEN" hoarding!
  c.fillStyle = '#141518'
  c.fillRect(0, 0, w, h)
  // Vibrant neon-amber (#FFB020) & electric-cyan (#00D8FF) geometric nexus accent bars!
  const barH = Math.max(6, Math.round(h * 0.036))
  c.fillStyle = '#ffb020'
  c.fillRect(0, 0, w * 0.52, barH)
  c.fillStyle = '#00d8ff'
  c.fillRect(w * 0.52, 0, w * 0.48, barH)
  c.fillStyle = '#00d8ff'
  c.fillRect(0, h - barH, w * 0.48, barH)
  c.fillStyle = '#ffb020'
  c.fillRect(w * 0.48, h - barH, w * 0.52, barH)

  // Subtle geometric dark-slate nexus diamond prism lines (original procedural vector emblem!)
  c.strokeStyle = 'rgba(0, 216, 255, 0.28)'
  c.lineWidth = Math.max(2, Math.round(h * 0.008))
  const cx = w * 0.5
  const cy = h * 0.32
  const dr = Math.min(w, h) * (mainPanel ? 0.18 : 0.22)
  c.beginPath()
  c.moveTo(cx, cy - dr)
  c.lineTo(cx + dr * 1.4, cy)
  c.lineTo(cx, cy + dr)
  c.lineTo(cx - dr * 1.4, cy)
  c.closePath()
  c.stroke()
  c.strokeStyle = 'rgba(255, 176, 32, 0.38)'
  c.beginPath()
  c.moveTo(cx, cy - dr * 0.65)
  c.lineTo(cx + dr * 0.9, cy)
  c.lineTo(cx, cy + dr * 0.65)
  c.lineTo(cx - dr * 0.9, cy)
  c.closePath()
  c.stroke()

  if (mainPanel) {
    label(c, 'OFFICIAL GOODS SHOP', w * 0.5, h * 0.23, h * 0.082, '#a6b0bc', 640, 'center', w * 0.84)
    label(c, 'SQUARE ENIX NEXUS', w * 0.5, h * 0.43, h * 0.165, '#ffffff', 880, 'center', w * 0.88)
    // Vibrant neon-amber/cyan date pill
    c.fillStyle = '#ffb020'
    c.fillRect(w * 0.24, h * 0.58, w * 0.52, h * 0.16)
    label(c, '2026.12.23 OPEN', w * 0.5, h * 0.665, h * 0.115, '#121316', 900, 'center', w * 0.48)
    label(c, 'COMING SOON  ·  LUCUA SOUTH 13F', w * 0.5, h * 0.85, h * 0.075, '#00d8ff', 720, 'center', w * 0.84)
  } else {
    label(c, 'LUCUA SOUTH 13F', w * 0.5, h * 0.18, h * 0.08, '#00d8ff', 720, 'center', w * 0.84)
    label(c, 'SQUARE ENIX', w * 0.5, h * 0.37, h * 0.13, '#ffffff', 860, 'center', w * 0.86)
    label(c, 'NEXUS', w * 0.5, h * 0.51, h * 0.14, '#ffffff', 860, 'center', w * 0.8)
    c.fillStyle = '#ffb020'
    c.fillRect(w * 0.12, h * 0.64, w * 0.76, h * 0.14)
    label(c, '2026.12.23 OPEN', w * 0.5, h * 0.715, h * 0.095, '#121316', 880, 'center', w * 0.72)
    label(c, 'COMING SOON', w * 0.5, h * 0.87, h * 0.075, '#c4ccd6', 680, 'center', w * 0.8)
  }
}

function drawHpPoster(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#13203a')
  grad.addColorStop(0.55, '#1f355c')
  grad.addColorStop(1, '#3b2416')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#d4aa5a'
  c.lineWidth = Math.max(4, Math.round(w * 0.024))
  c.strokeRect(w * 0.06, h * 0.05, w * 0.88, h * 0.9)
  // Golden star & crescent ornament motifs
  c.fillStyle = '#f2d080'
  for (const [sx, sy, sr] of [
    [0.3, 0.34, 0.04],
    [0.5, 0.26, 0.065],
    [0.7, 0.34, 0.04],
    [0.42, 0.48, 0.03],
    [0.58, 0.48, 0.03],
  ]) {
    c.beginPath()
    c.arc(w * sx, h * sy, w * sr, 0, pi * 2)
    c.fill()
  }
  label(c, 'MAHOUDOKORO', w * 0.5, h * 0.64, h * 0.085, '#f2d080', 800, 'center', w * 0.82)
  label(c, 'WINTER COLLECTION', w * 0.5, h * 0.76, h * 0.056, '#ffffff', 660, 'center', w * 0.8)
  label(c, 'LUCUA SOUTH 13F', w * 0.5, h * 0.86, h * 0.048, '#c6d2e4', 580, 'center', w * 0.78)
}

// ----------------------------------------------------------------------------
// 3. Floor Inlays & Ceilings (12F Dark Charcoal / 13F Warm Gallery, 0 Coplanar!)
// ----------------------------------------------------------------------------

function buildFloorInlays1213(main: Batch, y: Lucua1213FloorY) {
  const m = getMats()
  const inlayY = y + 0.01
  const h = 0.012
  // Exclude incoming escalator wells & both lift shafts/aprons cleanly!
  const wells: Bounds2D[] = [
    ...lucuaSouth1213Escalators
      .filter((e) => e.toY === y)
      .map((e) => lucua1213EscalatorWellBox(e, 0.16)),
    {
      x0: LUCUA_1213_LIFT_ZONES.eastApron.x0 - 0.2,
      x1: LUCUA_1213_LIFT_ZONES.eastShaft.x1 + 0.2,
      z0: LUCUA_1213_LIFT_ZONES.eastApron.z0 - 0.2,
      z1: LUCUA_1213_LIFT_ZONES.eastApron.z1 + 0.2,
    },
    {
      x0: LUCUA_1213_LIFT_ZONES.southExtApron.x0 - 0.2,
      x1: LUCUA_1213_LIFT_ZONES.southExtApron.x1 + 0.2,
      z0: LUCUA_1213_LIFT_ZONES.southExtApron.z0 - 0.2,
      z1: LUCUA_1213_LIFT_ZONES.southExtShaft.z1 + 0.2,
    },
  ]

  const layZone = (box: Bounds2D, mat: T.Material, tint = 0xffffff) => {
    for (const r of subtractLucua1213Rects([box], wells)) {
      main.block(
        (r.x0 + r.x1) / 2,
        inlayY,
        (r.z0 + r.z1) / 2,
        r.x1 - r.x0,
        h,
        r.z1 - r.z0,
        tint,
        mat,
      )
    }
  }

  if (y === 45) {
    // 12F Disjoint Signature Flagship Floor Zones (strictly non-overlapping!)
    layZone({ x0: -18.0, x1: 8.2, z0: 74.0, z1: 91.6 }, m.jumpFloorGray) // JUMP SHOP dark-grey floor
    layZone({ x0: 21.4, x1: 56.2, z0: 65.1, z1: 70.6 }, m.sunsunTurf) // PUPPET SUNSUN green meadow turf!
    layZone({ x0: -61.6, x1: -50.2, z0: 73.0, z1: 102.2 }, m.starWarsFloor) // STAR WARS dark charcoal chevron floor!
    layZone({ x0: -44.2, x1: -23.2, z0: 95.0, z1: 102.3 }, m.legoFloorGrid) // LEGO modular grey tile grid!
    layZone({ x0: 18.4, x1: 31.6, z0: 83.1, z1: 91.4 }, m.warmGrayTile12f, 0xd8dce2) // ULTRAMAN bright silver-grey floor
    // Clean warm-grey corridor spine inlays (strictly outside flagship floor boxes!)
    layZone({ x0: -49.8, x1: 45.2, z0: 70.7, z1: 72.9 }, m.warmGrayTile12f)
    layZone({ x0: -49.8, x1: 42.6, z0: 92.9, z1: 94.8 }, m.warmGrayTile12f)
  } else {
    // 13F Disjoint Signature Flagship Floor Zones (strictly matching official 13F map!)
    // Nintendo OSAKA warm light-oak plank flooring (#C9B493) across SE flagship + curved glass!
    layZone({ x0: 17.9, x1: 37.8, z0: 97.0, z1: 117.5 }, m.nintendoOakPlank)
    layZone({ x0: 38.0, x1: 55.6, z0: 98.2, z1: 114.6 }, m.nintendoOakPlank)
    // Pokemon Center OSAKA bright glossy white tiled floor across NE mega hall!
    layZone({ x0: 6.0, x1: 55.4, z0: 65.1, z1: 92.2 }, m.pokemonWhiteGloss)
    // ONE PIECE bright orange floor border + glossy white interior!
    layZone({ x0: -12.6, x1: 13.8, z0: 105.4, z1: 106.2 }, m.onePieceOrange)
    layZone({ x0: -12.6, x1: 13.8, z0: 106.3, z1: 109.5 }, m.pokemonWhiteGloss)
    // CAPCOM STORE & CAFE UMEDA honey-wood plank flooring!
    layZone({ x0: -45.2, x1: -23.0, z0: 88.1, z1: 100.8 }, m.capcomOak)
    // Harry Potter Mahoudokoro rich herringbone walnut hardwood across SW L-shaped bay!
    layZone({ x0: -61.7, x1: -49.7, z0: 103.8, z1: 118.6 }, m.hpHerringboneWalnut)
    layZone({ x0: -49.6, x1: -21.2, z0: 103.8, z1: 109.7 }, m.hpHerringboneWalnut)
    // POP MART pure-white gallery floor!
    layZone({ x0: -45.2, x1: -23.0, z0: 68.1, z1: 80.6 }, m.popMartWhite)
    // Tomica Plarail Shop clean glossy white island floor!
    layZone({ x0: -13.6, x1: -1.6, z0: 72.8, z1: 91.6 }, m.pokemonWhiteGloss)
    // Pale warm-beige main corridor inlays (strictly outside all flagship floors!)
    layZone({ x0: -22.6, x1: -14.0, z0: 69.2, z1: 100.6 }, m.beigeGalleryTile13f)
    layZone({ x0: -1.2, x1: 5.6, z0: 69.2, z1: 104.8 }, m.beigeGalleryTile13f)
    layZone({ x0: 6.0, x1: 42.6, z0: 92.6, z1: 96.4 }, m.beigeGalleryTile13f)
    layZone({ x0: -49.8, x1: -45.6, z0: 71.8, z1: 102.8 }, m.beigeGalleryTile13f)
  }
}

function buildCeilingAndLighting1213(
  mainGroup: T.Group,
  main: Batch,
  detail: Batch,
  y: Lucua1213FloorY,
) {
  const pbr = oscRetailPbr()
  const m = getMats()
  const ceil = LUCUA_1213_CEILINGS[y]
  const ceilH = ceil.top - ceil.underside
  const ceilMidY = (ceil.underside + ceil.top) / 2

  // Cut exact holes for escalators rising FROM this floor!
  // (12F cuts E/S/W 12F->13F; 13F cuts ONLY E/S 13F->14F since West terminates at 13F!)
  const upHoles = lucuaSouth1213Escalators
    .filter((e) => e.fromY === y)
    .map((e) => lucua1213EscalatorWellBox(e, 0.12))

  const mainCeilRects = subtractLucua1213Rects([LUCUA_1213_MAIN_RECT], upHoles)
  const mainCeilMat = y === 45 ? m.charcoalCeiling12f : pbr.matteWhiteCeiling
  const mainCeilTint = y === 45 ? 0xffffff : 0xf2f0ec

  for (const r of mainCeilRects) {
    main.block(
      (r.x0 + r.x1) / 2,
      ceilMidY,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      ceilH,
      r.z1 - r.z0,
      mainCeilTint,
      mainCeilMat,
    )
  }

  for (const r of [LUCUA_1213_SOUTH_BAY, LUCUA_1213_SW_ALCOVE, LUCUA_1213_SE_STEPPED_WING]) {
    main.block(
      (r.x0 + r.x1) / 2,
      ceilMidY,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      ceilH,
      r.z1 - r.z0,
      mainCeilTint,
      mainCeilMat,
    )
  }

  // Smooth disjoint 13-vertex ExtrudeGeometry ceiling cap over SE Curved Glass Overlook (0 coplanar!)
  const shape = new T.Shape(LUCUA_1213_SE_CURVED_CEIL_POLY.map(([x, z]) => new T.Vector2(x, -z)))
  const capGeo = new T.ExtrudeGeometry(shape, { depth: ceilH, bevelEnabled: false })
  capGeo.rotateX(-halfPi)
  const capMesh = new T.Mesh(capGeo, mainCeilMat)
  capMesh.name = `LUCUA South ${y === 45 ? '12F' : '13F'} SE Curved Ceiling`
  capMesh.position.y = ceil.underside
  capMesh.userData.drawDistance = 105
  mainGroup.add(capMesh)

  const inAny = (x: number, z: number, boxes: readonly Bounds2D[]) =>
    boxes.some((b) => x >= b.x0 - 0.6 && x <= b.x1 + 0.6 && z >= b.z0 - 0.6 && z <= b.z1 + 0.6)

  if (y === 45) {
    // 12F Dark Charcoal Ceiling: continuous warm-white linear LED coves along corridors!
    const coveY = ceil.underside - 0.025
    main.block(-5.0, coveY, 71.4, 84.0, 0.032, 0.2, 0xfff0d4, glow)
    main.block(-5.0, coveY, 93.4, 84.0, 0.032, 0.2, 0xfff0d4, glow)
    main.block(-47.2, coveY, 85.0, 0.2, 0.032, 26.0, 0xfff0d4, glow)
    main.block(-20.2, coveY, 87.0, 0.2, 0.032, 28.0, 0xfff0d4, glow)
    main.block(14.4, coveY, 87.0, 0.2, 0.032, 28.0, 0xfff0d4, glow)
    main.block(43.8, coveY, 90.0, 0.2, 0.032, 32.0, 0xfff0d4, glow)

    // Themed dropped ceilings strictly below 50.48 (disjoint vertically & horizontally!)
    // JUMP SHOP crisp white recessed gallery ceiling
    main.block(-4.9, 50.36, 82.8, 26.0, 0.1, 17.4, 0xf6f6f4, pbr.matteWhiteCeiling)
    // PUPPET SUNSUN STORE sky-blue ceiling
    main.block(38.9, 50.36, 67.3, 35.6, 0.1, 6.8, 0xffffff, m.sunsunSky)
    // NARUMIYA HAPPY PARK pastel pink soffit
    main.block(-10.8, 50.36, 66.6, 14.4, 0.1, 5.2, 0xffffff, m.narumiyaPink)
    // STAR WARS dark-steel soffit w/ glowing pale-cyan light slot along east edge!
    main.block(-56.0, 50.36, 87.5, 11.4, 0.1, 29.4, 0xffffff, m.starWarsSteel)
    main.block(-50.25, 49.42, 87.5, 0.08, 0.14, 29.2, 0x9cf0ff, glow)
    // LEGO Store crisp white drop ceiling
    main.block(-33.7, 50.36, 99.2, 20.8, 0.1, 8.4, 0xfafaf8, pbr.matteWhiteCeiling)
    // ULTRAMAN STORE starry space ceiling
    main.block(25.0, 50.36, 86.6, 13.2, 0.1, 9.4, 0xffffff, m.ultramanStarCeiling)

    // Warm corridor downlights
    for (let x = -54; x <= 50; x += 7.0) {
      for (const lz of [71.4, 93.4, 102.0]) {
        if (inAny(x, lz, upHoles)) continue
        detail.block(x, ceil.underside - 0.02, lz, 0.24, 0.024, 0.24, 0xfff2d8, glow, 0, 0, 0, discGeo)
      }
    }
    // SE Curved Glass Overlook downlights
    for (const [lx, lz] of [
      [42.0, 109.5],
      [48.5, 111.5],
      [53.8, 106.5],
      [53.0, 113.5],
    ] as const) {
      detail.block(lx, ceil.underside - 0.02, lz, 0.24, 0.024, 0.24, 0xfff2d8, glow, 0, 0, 0, discGeo)
    }
  } else {
    // 13F Bright Warm-Off-White Gallery Ceiling (underside 55.45)
    // Recessed circular downlights across bright gallery corridors & mega flagships
    const hpZones: readonly Bounds2D[] = [
      { x0: -62.0, x1: -49.5, z0: 103.5, z1: 119.0 },
      { x0: -49.5, x1: -21.0, z0: 103.5, z1: 111.2 },
    ]
    for (let x = -54; x <= 52; x += 6.2) {
      for (const lz of [70.2, 79.0, 88.5, 94.2, 102.2, 108.5]) {
        if (inAny(x, lz, upHoles) || inAny(x, lz, hpZones)) continue
        detail.block(x, ceil.underside - 0.018, lz, 0.22, 0.024, 0.22, 0xfff8eb, glow, 0, 0, 0, discGeo)
      }
    }
    // Harry Potter Mahoudokoro deep midnight-navy matte ceiling (#1C2B4A) w/ warm pinpoint starlight downlights!
    main.block(-55.7, 55.37, 111.2, 12.1, 0.08, 15.2, 0xffffff, m.hpMidnightCeiling)
    main.block(-35.3, 55.37, 107.3, 28.2, 0.08, 7.4, 0xffffff, m.hpMidnightCeiling)
    for (const [px, pz] of [
      [-58.0, 106.5],
      [-53.0, 106.5],
      [-58.0, 113.0],
      [-53.0, 113.0],
      [-45.0, 106.8],
      [-38.5, 106.8],
      [-32.0, 106.8],
      [-25.5, 106.8],
    ] as const) {
      detail.block(px, 55.31, pz, 0.14, 0.02, 0.14, 0xffe6aa, glow, 0, 0, 0, discGeo)
    }

    // Tomica Plarail Shop iconic red & yellow ceiling cove accent ribbons (13f_lucua_south_tomica_corridor_202611.jpg!)
    main.block(-13.4, 55.35, 82.0, 0.16, 0.1, 18.0, 0xe02028, m.pokemonScarlet)
    main.block(-1.8, 55.35, 82.0, 0.16, 0.1, 18.0, 0xf5c818, m.onePieceYellow)

    // Nintendo OSAKA signature recessed glowing white circular ceiling ring cove around the red hero column!
    const colX = 27.5
    const colZ = 104.5
    const ringSegs = 24
    const ringR = 2.05
    for (let i = 0; i < ringSegs; i++) {
      const a = (i / ringSegs) * pi * 2
      const rx = colX + Math.cos(a) * ringR
      const rz = colZ + Math.sin(a) * ringR
      detail.block(rx, 55.36, rz, 0.56, 0.05, 0.18, 0xffffff, glow, -a + halfPi)
    }
    // Nintendo bright red upper cove stripe tracing the white perimeter walls & SE overlook header
    main.block(17.92, 55.28, 108.0, 0.08, 0.16, 20.4, 0xffffff, m.nintendoRed)
    main.block(27.8, 55.28, 117.48, 19.6, 0.16, 0.08, 0xffffff, m.nintendoRed)
    for (const [lx, lz] of [
      [43.0, 105.0],
      [49.5, 110.0],
      [53.5, 106.0],
      [52.5, 113.5],
    ] as const) {
      detail.block(lx, ceil.underside - 0.018, lz, 0.22, 0.024, 0.22, 0xfff8eb, glow, 0, 0, 0, discGeo)
    }
  }

  // 12F & 13F Recessed Slotted Linear HVAC Diffusers + Directional Track Lighting
  // (strictly disjoint Y tiers below ceiling underside & dropped coves -> 0 coplanar!)
  const diffY = ceil.underside - 0.055 // [u-0.065, u-0.045]
  const trimY = ceil.underside - 0.072 // [u-0.076, u-0.068]
  const railY = ceil.underside - 0.102 // [u-0.120, u-0.084]
  const canY = ceil.underside - 0.16
  const lensY = ceil.underside - 0.2
  const droppedAvoid: readonly Bounds2D[] =
    y === 45
      ? [
          { x0: -18.5, x1: -3.2, z0: 63.6, z1: 69.8 }, // Narumiya pink drop
          { x0: -62.0, x1: -49.8, z0: 72.5, z1: 102.5 }, // Star Wars steel drop
          { x0: -44.6, x1: -22.8, z0: 94.6, z1: 103.8 }, // LEGO white drop
          { x0: 18.0, x1: 32.0, z0: 81.5, z1: 91.8 }, // Ultraman star drop
        ]
      : [
          { x0: -62.2, x1: -49.2, z0: 103.2, z1: 119.2 }, // Harry Potter midnight drop
          { x0: -49.8, x1: -20.8, z0: 103.2, z1: 111.5 }, // Harry Potter south bay
          { x0: -14.2, x1: -1.0, z0: 72.4, z1: 91.6 }, // Tomica red/yellow cove ribbons
          { x0: 24.8, x1: 30.2, z0: 101.8, z1: 107.2 }, // Nintendo hero column ring
        ]
  const avoidAll = [...upHoles, ...droppedAvoid]
  const diffZs = y === 45 ? [74.4, 90.6] : [75.0, 91.4]
  for (let x = -46; x <= 44; x += 8.5) {
    for (const dz of diffZs) {
      if (inAny(x, dz, avoidAll) || inAny(x - 1.6, dz, avoidAll) || inAny(x + 1.6, dz, avoidAll)) continue
      detail.block(x, diffY, dz, 3.0, 0.02, 0.14, 0x202226, pbr.darkCharcoalFrame)
      detail.block(x, trimY, dz, 3.08, 0.008, 0.18, 0xcad0d6, pbr.brushedAluminum)
    }
  }
  const trackRuns: readonly [x0: number, x1: number, z: number][] =
    y === 45
      ? [
          [-46.0, -21.0, 74.2],
          [-2.0, 16.5, 74.2],
          [-20.0, 16.5, 95.8],
          [33.5, 48.0, 86.4],
        ]
      : [
          [-45.0, -20.0, 73.2],
          [4.0, 16.5, 73.2],
          [-45.0, -18.0, 96.4],
          [3.0, 22.0, 96.4],
          [33.0, 48.0, 96.4],
        ]
  for (const [tx0, tx1, tz] of trackRuns) {
    const tcx = (tx0 + tx1) / 2
    const tw = tx1 - tx0
    detail.block(tcx, railY, tz, tw, 0.036, 0.052, 0x1e2024, pbr.darkCharcoalFrame)
    for (let sx = tx0 + 1.5; sx <= tx1 - 1.4; sx += 3.6) {
      detail.block(sx, canY, tz, 0.086, 0.064, 0.086, 0x222428, pbr.darkCharcoalFrame, 0, 0, 0.16, cylGeo)
      detail.block(sx, lensY, tz, 0.066, 0.012, 0.066, 0xfff5de, glow, 0, 0, 0, discGeo)
    }
  }
}

// ----------------------------------------------------------------------------
// 4. Escalator Collars, Safety Combs & Bilingual Blades (11F->12F, 12F->13F, 13F->14F)
// ----------------------------------------------------------------------------

function buildEscalator1213(
  lowerBatch: Batch,
  upperBatch: Batch,
  e: Lucua1213EscalatorSpec,
  lowerCeilY: number,
  upperCeilY: number,
  atlasLower: OscSignAtlas,
  atlasUpper: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const m = getMats()
  const ramp = lucuaSouth1213Ramps.find(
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

  // Clean upper plenum collar strictly below upper floor (13F->14F strictly y ∈ [55.43, 55.98] < 56.0!)
  const t = 0.1
  const yLo = lowerCeilY - 0.02
  const yHi = e.toY - 0.02
  const apronH = Math.max(0.18, yHi - yLo)
  const yMid = (yLo + yHi) / 2
  const spanU = ramp.length + t * 2
  const spanV = ramp.w * 2 + t * 2
  const collarMat = e.fromY === 51 ? pbr.matteWhiteCeiling : pbr.darkCharcoalFrame
  const trimMat = e.fromY === 51 ? m.lucuaOrangeTrim : pbr.brushedAluminum

  for (const s of [-1, 1]) {
    place(lowerBatch, ramp.length / 2, yMid, s * (ramp.w + 0.09), t, apronH, spanU, 0xffffff, collarMat)
    place(lowerBatch, ramp.length / 2, yLo + 0.024, s * (ramp.w + 0.16), 0.12, 0.048, spanU + 0.18, 0xffffff, trimMat)
    place(lowerBatch, ramp.length / 2, yLo + 0.075, s * (ramp.w + 0.02), 0.022, 0.032, ramp.length - 0.3, warm, glow)
  }
  for (const u of [-0.09, ramp.length + 0.09]) {
    place(lowerBatch, u, yMid, 0, spanV, apronH, t, 0xffffff, collarMat)
  }

  // Yellow safety comb approach strips strictly above floor inlays (y + 0.024, h = 0.010 -> 0 coplanar!)
  place(lowerBatch, -0.92, e.fromY + 0.024, 0, ramp.w * 1.86, 0.01, 0.24, 0xe8b92e, steel)
  place(upperBatch, ramp.length + 0.92, e.toY + 0.024, 0, ramp.w * 1.86, 0.01, 0.24, 0xe8b92e, steel)

  // Crisp bilingual hanging directional blades (14F downward blades strictly at y = 59.06!)
  const bladeW = 2.48
  const bladeH = 0.44
  const lowSignY = e.fromY === 39 ? 42.45 : e.fromY === 45 ? 48.45 : 54.3
  const upSignY = e.toY === 45 ? 48.45 : e.toY === 51 ? 54.3 : 59.06

  const lowP = rampPoint(ramp, -1.25, 0)
  const upP = rampPoint(ramp, ramp.length + 1.25, 0)

  // Lower blade (boarding UP)
  lowerBatch.block(lowP.x, lowSignY, lowP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const lowRodH = Math.max(0.14, lowerCeilY - (lowSignY + bladeH / 2 + 0.03))
  for (const s of [-0.88, 0.88]) {
    const rp = rampPoint(ramp, -1.25, s)
    lowerBatch.block(rp.x, lowSignY + bladeH / 2 + 0.03 + lowRodH / 2, rp.z, 0.03, lowRodH, 0.03, 0xffffff, pbr.brushedAluminum)
  }
  const lowFrontP = rampPoint(ramp, -1.25 - 0.064, 0)
  const lowBackP = rampPoint(ramp, -1.25 + 0.064, 0)
  atlasLower.stamp(`esc-${e.id}-up`, lowFrontP.x, lowSignY, lowFrontP.z, angle + pi)
  atlasLower.stamp(`esc-back-${e.fromFloor}`, lowBackP.x, lowSignY, lowBackP.z, angle)

  // Upper blade (boarding DOWN)
  upperBatch.block(upP.x, upSignY, upP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const upRodH = Math.max(0.14, upperCeilY - (upSignY + bladeH / 2 + 0.03))
  for (const s of [-0.88, 0.88]) {
    const rp = rampPoint(ramp, ramp.length + 1.25, s)
    upperBatch.block(rp.x, upSignY + bladeH / 2 + 0.03 + upRodH / 2, rp.z, 0.03, upRodH, 0.03, 0xffffff, pbr.brushedAluminum)
  }
  const upFrontP = rampPoint(ramp, ramp.length + 1.25 + 0.064, 0)
  const upBackP = rampPoint(ramp, ramp.length + 1.25 - 0.064, 0)
  atlasUpper.stamp(`esc-${e.id}-down`, upFrontP.x, upSignY, upFrontP.z, angle)
  atlasUpper.stamp(`esc-back-${e.toFloor}`, upBackP.x, upSignY, upBackP.z, angle + pi)
}

// ----------------------------------------------------------------------------
// 5. Shaded Inline Retail Shopfront Builder (12F & 13F — Zero Blown-Out Glow!)
// ----------------------------------------------------------------------------

function faceRot(dir: Lucua1213FaceDir): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function buildInlineShop1213(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  s: Lucua1213ShopSpec,
) {
  const pbr = oscRetailPbr()
  const m = getMats()
  const y0 = s.y
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0
  const h = s.height

  const bodyMat =
    s.theme === 'narumiyaPink'
      ? m.narumiyaPink
      : s.theme === 'minecraftVoxel'
        ? pbr.darkCharcoalFrame
        : s.theme === 'tokenHinoki'
          ? m.hinokiLattice
          : s.theme === 'sylvanianCottage'
            ? pbr.champagneLimestone
            : s.theme === 'restroomDark' || s.theme === 'fantasyIndigo' || s.theme === 'popupColorful'
              ? pbr.darkCharcoalFrame
              : s.theme === 'acchiTimber'
                ? pbr.warmOak
                : pbr.matteWhiteCeiling

  const bodyTint =
    s.theme === 'sirotanWhite'
      ? 0xeef6fc
      : s.theme === 'nhkBright'
        ? 0xfafaf8
        : s.theme === 'anpanmanWarm'
          ? 0xfff4e4
          : 0xffffff

  // Recessed structural shell (disjoint from front piers & fascia!)
  main.block(cx, y0 + h / 2, cz, Math.max(0.4, w - 0.16), h - 0.1, Math.max(0.4, d - 0.16), bodyTint, bodyMat)
  const crownMat =
    s.theme === 'minecraftVoxel'
      ? m.minecraftEmerald
      : s.theme === 'sylvanianCottage'
        ? m.sylvanianSage
        : s.theme === 'tokenHinoki'
          ? m.jumpCrimson
          : s.theme === 'anpanmanWarm'
            ? m.onePieceOrange
            : s.theme === 'narumiyaPink'
              ? m.narumiyaBlue
              : pbr.darkCharcoalFrame
  main.block(cx, y0 + h - 0.045, cz, w - 0.04, 0.088, d - 0.04, 0xffffff, crownMat)

  const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
  for (const face of faces) {
    const rotY = faceRot(face)
    const isZ = face === 'north' || face === 'south'
    const span = isZ ? w : d
    const outX = face === 'east' ? s.x1 : face === 'west' ? s.x0 : cx
    const outZ = face === 'south' ? s.z1 : face === 'north' ? s.z0 : cz
    const nx = face === 'east' ? 1 : face === 'west' ? -1 : 0
    const nz = face === 'south' ? 1 : face === 'north' ? -1 : 0

    // Header fascia beam (y ∈ [y0 + 3.04, y0 + 3.74])
    const fasciaY = y0 + 3.38
    const fasciaH = 0.68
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
      fasciaY - fasciaH / 2 - 0.022,
      isZ ? outZ - nz * 0.02 : cz,
      isZ ? span - 0.4 : 0.024,
      0.026,
      isZ ? 0.024 : span - 0.4,
      0xfff0d4,
      glow,
    )
    atlas.stamp(
      `shop-${s.id}-${face}`,
      isZ ? cx : outX + nx * 0.022,
      fasciaY,
      isZ ? outZ + nz * 0.022 : cz,
      rotY,
    )

    // Flanking architectural jamb piers (y ∈ [y0, y0 + 3.0], disjoint from fascia!)
    const bayCount = Math.max(1, Math.min(4, Math.floor((span - 0.4) / 3.0)))
    const bayW = (span - 0.36) / bayCount
    const pierMat =
      s.theme === 'tokenHinoki'
        ? m.hinokiLattice
        : s.theme === 'sylvanianCottage'
          ? m.sylvanianSage
          : s.theme === 'minecraftVoxel'
            ? m.minecraftEmerald
            : s.theme === 'narumiyaPink'
              ? m.narumiyaPink
              : pbr.darkCharcoalFrame

    for (let i = 0; i <= bayCount; i++) {
      const off = -span / 2 + 0.18 + i * bayW
      const px = isZ ? cx + off : outX - nx * 0.05
      const pz = isZ ? outZ - nz * 0.05 : cz + off
      main.block(px, y0 + 1.5, pz, isZ ? 0.18 : 0.1, 2.98, isZ ? 0.1 : 0.18, 0xffffff, pierMat)
    }

    // Restroom portal gets clean red/blue restroom icons; retail shops get shaded display vitrines!
    if (s.theme === 'restroomDark') {
      detail.block(outX - nx * 0.01, y0 + 1.55, cz - 1.4, 0.05, 0.65, 0.45, 0xd8323c, steel)
      detail.block(outX - nx * 0.01, y0 + 1.55, cz + 1.4, 0.05, 0.65, 0.45, 0x2674cc, steel)
      continue
    }

    const merchCols =
      s.theme === 'minecraftVoxel'
        ? [0x2ea84a, 0x7c5432, 0x3ac8d4, 0x484c54]
        : s.theme === 'narumiyaPink'
          ? [0xf4a4c0, 0x8ed0ee, 0xfff094, 0xf8d8e8]
          : s.theme === 'tokenHinoki'
            ? [0xb83228, 0x24344c, 0xc8a464, 0xebe4d4]
            : s.theme === 'anpanmanWarm'
              ? [0xe52b2b, 0xf28c28, 0xf7d117, 0x48a8e8]
              : [0xe86438, 0x4aa8e0, 0xf2c848, 0x58b878]

    for (let i = 0; i < bayCount; i++) {
      const bo = -span / 2 + 0.18 + (i + 0.5) * bayW
      const bx = isZ ? cx + bo : outX - nx * 0.05
      const bz = isZ ? outZ - nz * 0.05 : cz + bo
      const vw = Math.max(1.0, bayW - 0.3)

      // Shaded showcase interior backdrop + slim top LED bar
      main.block(
        bx - nx * 0.032,
        y0 + 1.48,
        bz - nz * 0.032,
        isZ ? vw : 0.03,
        2.74,
        isZ ? 0.03 : vw,
        s.theme === 'minecraftVoxel' ? 0x242826 : 0xf2efe8,
        s.theme === 'tokenHinoki' ? pbr.champagneLimestone : pbr.matteWhiteCeiling,
      )
      detail.block(
        bx - nx * 0.008,
        y0 + 2.82,
        bz - nz * 0.008,
        isZ ? vw - 0.18 : 0.02,
        0.026,
        isZ ? 0.02 : vw - 0.18,
        0xfff2d8,
        glow,
      )
      // Grounded plinth + showcase items
      detail.block(
        bx + nx * 0.004,
        y0 + 0.24,
        bz + nz * 0.004,
        isZ ? vw - 0.2 : 0.06,
        0.48,
        isZ ? 0.06 : vw - 0.2,
        s.theme === 'tokenHinoki' ? 0x3b281c : 0xeae4d8,
        s.theme === 'tokenHinoki' ? pbr.walnut : pbr.travertine,
      )
      for (let k = 0; k < 3; k++) {
        const io = ((k + 0.5) / 3 - 0.5) * (vw - 0.55)
        const ix = isZ ? bx + io : bx + nx * 0.012
        const iz = isZ ? bz + nz * 0.012 : bz + io
        const col = merchCols[(i + k) % merchCols.length]
        if (s.theme === 'minecraftVoxel') {
          detail.block(ix, y0 + 0.78, iz, 0.34, 0.34, 0.34, col, steel)
          detail.block(ix, y0 + 1.42, iz, 0.28, 0.28, 0.28, merchCols[(i + k + 1) % 4], steel)
        } else if (s.theme === 'tokenHinoki') {
          // Horizontal illuminated katana exhibition stand silhouette inside vitrine
          detail.block(ix, y0 + 1.24, iz, isZ ? 0.62 : 0.04, 0.04, isZ ? 0.04 : 0.62, 0xd8dce2, pbr.brushedAluminum)
          detail.block(ix, y0 + 1.14, iz, isZ ? 0.52 : 0.05, 0.06, isZ ? 0.05 : 0.52, col, pbr.walnut)
        } else {
          detail.block(ix, y0 + 0.92, iz, 0.28, 0.34, 0.26, col, steel, 0, 0, 0, orbGeo)
          detail.block(ix, y0 + 1.66, iz, isZ ? 0.34 : 0.05, 0.42, isZ ? 0.05 : 0.34, merchCols[(i + k + 1) % 4], steel)
        }
      }
      // Clear front glass
      main.block(
        bx + nx * 0.036,
        y0 + 1.48,
        bz + nz * 0.036,
        isZ ? vw : 0.02,
        2.76,
        isZ ? 0.02 : vw,
        0xc4dce6,
        pbr.clearGlass,
      )
    }
  }
}

// ----------------------------------------------------------------------------
// 6. Hero Showpiece Architecture Overlays (12F & 13F Overhead Portals & Chandeliers)
// ----------------------------------------------------------------------------

function buildGroundedChair(
  detail: Batch,
  cx: number,
  y0: number,
  cz: number,
  backDirZ: number,
  legMat: T.Material,
  seatColor: number,
  seatMat: T.Material,
) {
  for (const lx of [-0.15, 0.15]) {
    for (const lz of [-0.15, 0.15]) {
      detail.block(cx + lx, y0 + 0.22, cz + lz, 0.034, 0.44, 0.034, 0xffffff, legMat)
    }
  }
  detail.block(cx, y0 + 0.455, cz, 0.4, 0.05, 0.4, seatColor, seatMat)
  detail.block(cx, y0 + 0.67, cz + backDirZ * 0.18, 0.38, 0.38, 0.05, seatColor, seatMat)
}

function build12fHeroPortals(main: Batch, detail: Batch, atlas12f: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const m = getMats()
  const y0 = LUCUA_12F_Y

  // 1. Center Hero JUMP SHOP: Matte-black open structural portal frame + crimson/black JUMP SHOP frieze!
  {
    const x0 = -18.0
    const x1 = 8.2
    const z0 = 74.0
    const z1 = 91.6
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    const beamY = y0 + 3.65 // 48.65 (3.30 m clear walk-in headroom underneath!)
    // (Corner portal posts are registered & rendered from lucuaSouth1213Fixtures so geometry == collider!)
    // Perimeter black/crimson fascia beams on all 4 sides
    main.block(cx, beamY, z0 + 0.12, x1 - x0 - 0.44, 0.62, 0.18, 0x181a1e, pbr.darkCharcoalFrame)
    main.block(cx, beamY, z1 - 0.12, x1 - x0 - 0.44, 0.62, 0.18, 0x181a1e, pbr.darkCharcoalFrame)
    main.block(x0 + 0.12, beamY, cz, 0.18, 0.62, z1 - z0 - 0.44, 0x181a1e, pbr.darkCharcoalFrame)
    main.block(x1 - 0.12, beamY, cz, 0.18, 0.62, z1 - z0 - 0.44, 0x181a1e, pbr.darkCharcoalFrame)

    // Repeating JUMP SHOP ribbons + bold red/white JUMP SHOP entrance signs on N, S, W & E!
    for (const rx of [-11.5, 1.5]) {
      atlas12f.stamp('12f-jump-ribbon', rx, beamY, z0 - 0.004, pi)
      atlas12f.stamp('12f-jump-ribbon', rx, beamY, z1 + 0.004, 0)
    }
    atlas12f.stamp('12f-jump-hero', -5.0, beamY + 0.06, z0 - 0.036, pi)
    atlas12f.stamp('12f-jump-hero', -5.0, beamY + 0.06, z1 + 0.036, 0)
    atlas12f.stamp('12f-jump-hero', x0 - 0.036, beamY + 0.06, cz, -halfPi)
    atlas12f.stamp('12f-jump-hero', x1 + 0.036, beamY + 0.06, cz, halfPi)
  }

  // 2. NE Hero PUPPET SUNSUN STORE: Sky-blue bulkhead sealed flush to ceiling (50.30) + 3D puffy white clouds!
  {
    main.block(38.9, 49.375, 70.65, 35.6, 1.85, 0.22, 0xffffff, m.sunsunSky)
    atlas12f.stamp('12f-sunsun-hero', 38.9, y0 + 4.02, 70.79, 0)
    atlas12f.stamp('12f-sunsun-hero', 29.0, y0 + 4.02, 70.79, 0)
    // Sculpted 3D puffy white clouds floating under the sky-blue ceiling & along the back wall!
    for (const [cx, cy, cz] of [
      [25.5, y0 + 3.55, 65.25],
      [33.5, y0 + 3.8, 65.25],
      [44.5, y0 + 3.65, 65.25],
      [52.5, y0 + 3.55, 65.25],
      [38.6, y0 + 3.35, 69.0],
    ] as const) {
      detail.block(cx, cy, cz, 1.05, 0.62, 0.42, 0xffffff, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
      detail.block(cx - 0.48, cy - 0.08, cz, 0.72, 0.46, 0.36, 0xffffff, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
      detail.block(cx + 0.48, cy - 0.08, cz, 0.72, 0.46, 0.36, 0xffffff, pbr.matteWhiteCeiling, 0, 0, 0, orbGeo)
    }
  }

  // 3. Far-West Hero STAR WARS STORE by BENELIC: Brushed dark-steel entrance header bulkhead + pale-cyan slot
  {
    main.block(-50.35, y0 + 3.92, 87.5, 0.24, 0.62, 29.2, 0xffffff, m.starWarsSteel)
    main.block(-50.35, 49.9, 87.5, 0.22, 0.8, 29.2, 0xffffff, m.starWarsSteel)
    atlas12f.stamp('12f-starwars-header', -50.19, y0 + 3.92, 80.0, halfPi)
    atlas12f.stamp('12f-starwars-header', -50.19, y0 + 3.92, 95.0, halfPi)
  }

  // 4. SW Hero LEGO Store: Iconic Central Glowing White Circular Ring Chandelier!
  {
    const lx = -33.6
    const lz = 98.8
    const ly = y0 + 3.85 // 48.85 (3.4 m clear walk-under!)
    const segs = 6
    const radius = 2.05
    // Matte-black inner recessed drum core + slender suspension rods to ceiling (50.31)
    main.block(lx, ly, lz, radius * 1.56, 0.84, radius * 1.56, 0x16181c, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * pi * 2
      const sx = lx + Math.sin(a) * radius
      const sz = lz + Math.cos(a) * radius
      // White backlit chord housing + colorful LEGO Bauhaus graphic face
      main.block(sx, ly, sz, 2.28, 0.92, 0.14, 0xfafaf8, pbr.matteWhiteCeiling, a)
      const fx = lx + Math.sin(a) * (radius + 0.1)
      const fz = lz + Math.cos(a) * (radius + 0.1)
      atlas12f.stamp('12f-lego-drum', fx, ly, fz, a, { w: 2.18, h: 0.82 })
      // Slender ceiling suspension rod
      detail.block(lx + Math.sin(a) * (radius * 0.85), y0 + 4.84, lz + Math.cos(a) * (radius * 0.85), 0.035, 1.02, 0.035, 0xffffff, pbr.brushedAluminum)
    }
    // Glowing white ring trim under chandelier
    detail.block(lx, ly - 0.46, lz, radius * 1.9, 0.04, radius * 1.9, 0xffffff, glow, 0, 0, 0, discGeo)
  }

  // 5. S of East Esc Hero ULTRAMAN STORE: Sweeping crimson wing anchored w/ 4 white ceiling struts + exact 5-point cyan star!
  {
    main.block(25.0, y0 + 3.72, 91.2, 13.2, 0.84, 0.24, 0xffffff, m.ultramanCrimson)
    // 4 crisp white vertical ceiling hanger struts matching 12f_lucua_south_ultraman_store_202611.webp!
    for (const sx of [19.6, 23.2, 26.8, 30.4]) {
      main.block(sx, 49.72, 91.2, 0.08, 1.16, 0.08, 0xf6f6f4, pbr.matteWhiteCeiling)
    }
    detail.block(25.0, y0 + 3.28, 91.2, 13.0, 0.04, 0.08, 0x00e0ff, glow)
    atlas12f.stamp('12f-ultraman-hero', 25.0, y0 + 3.72, 91.35, 0)
    atlas12f.stamp('12f-ultraman-hero', 25.0, y0 + 3.72, 91.05, pi)
    // Exact 5-point pentagram neon-cyan star light frame suspended cleanly from starry ceiling!
    const starCx = 25.0
    const starCy = y0 + 2.95
    const starZ = 89.2
    const starR = 0.56
    const starVerts = Array.from({ length: 5 }, (_, k) => {
      const a = halfPi + (k * pi * 2) / 5
      return [starCx + Math.cos(a) * starR, starCy + Math.sin(a) * starR] as const
    })
    for (let k = 0; k < 5; k++) {
      const [x1, y1] = starVerts[k]
      const [x2, y2] = starVerts[(k + 2) % 5]
      const len = Math.hypot(x2 - x1, y2 - y1)
      const roll = Math.atan2(y2 - y1, x2 - x1)
      detail.block((x1 + x2) / 2, (y1 + y2) / 2, starZ, len, 0.055, 0.055, 0x36e6ff, glow, 0, 0, roll)
    }
    // Vertical black hanger rod from star apex (y0 + 3.51) up to starry ceiling underside (50.30)
    detail.block(starCx, 49.405, starZ, 0.032, 1.79, 0.032, 0x222428, pbr.darkCharcoalFrame)
  }
}

function build13fHeroPortals(main: Batch, detail: Batch, atlas13f: OscSignAtlas, atlasHero: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const m = getMats()
  const y0 = LUCUA_13F_Y

  // 1. Signature 13F Corridor Suspended Blades: "LUCUA / キャラクターズワールド" (strictly clear of Pokemon portal x1=41.0!)
  for (const [bx, bz, rot] of [
    [-16.8, 82.0, 0],
    [2.2, 94.2, halfPi],
    [42.6, 94.2, halfPi],
  ] as const) {
    const by = y0 + 3.48 // 54.48 (clear 3.20 m headroom, below 55.45 ceiling!)
    main.block(bx, by, bz, 2.68, 0.56, 0.12, 0xffffff, m.lucuaOrangeTrim, rot)
    for (const s of [-0.95, 0.95]) {
      const rx = bx + Math.cos(rot) * s
      const rz = bz - Math.sin(rot) * s
      detail.block(rx, y0 + 4.1, rz, 0.03, 0.68, 0.03, 0xffffff, pbr.brushedAluminum)
    }
    const nx = Math.sin(rot) * 0.086
    const nz = Math.cos(rot) * 0.086
    atlas13f.stamp('13f-corridor-blade', bx + nx, by, bz + nz, rot)
    atlas13f.stamp('13f-corridor-blade', bx - nx, by, bz - nz, rot + pi)
  }

  // 2. ONE PIECE Mugiwara Store: Vivid sunshine-yellow overhead fascia anchored to ceiling + suspended straw-hat domes!
  {
    main.block(0.6, y0 + 3.68, 105.65, 26.2, 0.72, 0.24, 0xffffff, m.onePieceYellow)
    for (const rx of [-11.0, -5.0, 1.0, 7.0, 12.2]) {
      detail.block(rx, 55.24, 105.65, 0.035, 0.4, 0.035, 0xffffff, pbr.brushedAluminum)
    }
    atlas13f.stamp('13f-onepiece-fascia', 0.6, y0 + 3.68, 105.49, pi)
    atlas13f.stamp('13f-onepiece-fascia', -8.0, y0 + 3.68, 105.49, pi)
    atlas13f.stamp('13f-onepiece-fascia', 9.0, y0 + 3.68, 105.49, pi)
    for (const sx of [-7.5, -1.2, 5.2, 10.6]) {
      detail.block(sx, y0 + 4.1, 108.0, 0.03, 0.68, 0.03, 0x4a3420, pbr.walnut)
      detail.block(sx, y0 + 3.66, 108.0, 0.84, 0.06, 0.84, 0xefc858, steel, 0, 0, 0, discGeo)
      detail.block(sx, y0 + 3.78, 108.0, 0.44, 0.22, 0.44, 0xefc858, steel, 0, 0, 0, orbGeo)
      detail.block(sx, y0 + 3.72, 108.0, 0.47, 0.05, 0.47, 0xd62828, steel, 0, 0, 0, cylGeo)
    }
  }

  // 3. CAPCOM STORE & CAFE UMEDA: Warm blonde-oak timber portal frames (#D4B07A) + navy/gold signage!
  //    (Grounded timber columns are registered & rendered via capcomPortalPost in lucuaSouth1213Fixtures!)
  {
    // South retail timber portal header (x ∈ [-44.8, -23.4], z = 100.6)
    main.block(-34.0, y0 + 3.72, 100.6, 21.6, 0.66, 0.36, 0xffffff, m.capcomOak)
    atlas13f.stamp('13f-capcom-fascia', -34.0, y0 + 3.72, 100.81, 0)
    atlas13f.stamp('13f-capcom-fascia', -34.0, y0 + 3.72, 100.39, pi)

    // East timber portal header facing West-Center corridor (x = -23.2, z ∈ [93.6, 100.4])
    main.block(-23.2, y0 + 3.72, 97.1, 0.36, 0.66, 6.8, 0xffffff, m.capcomOak)
    atlas13f.stamp('13f-capcom-fascia', -22.99, y0 + 3.72, 97.1, halfPi)

    // CAPCOM CAFE crest over cafe entrance (x = -34.0, z = 93.8)
    main.block(-34.0, y0 + 3.42, 93.8, 4.2, 0.56, 0.16, 0x162a56, m.capcomCobalt)
    atlas13f.stamp('13f-capcom-cafe', -34.0, y0 + 3.42, 93.91, 0)
  }

  // 4. Harry Potter Mahoudokoro: Gothic mahogany entrance arch fascia along z = 103.85!
  //    (Grounded mahogany piers are registered & rendered via hpPortalPost in lucuaSouth1213Fixtures!)
  {
    main.block(-35.4, y0 + 3.82, 103.85, 28.0, 0.7, 0.42, 0xffffff, m.hpMahogany)
    detail.block(-35.4, y0 + 3.44, 103.85, 27.4, 0.04, 0.08, 0xffd888, glow)
    atlas13f.stamp('13f-hp-fascia', -42.4, y0 + 3.82, 103.61, pi)
    atlas13f.stamp('13f-hp-fascia', -28.4, y0 + 3.82, 103.61, pi)
    // Brass lantern pendants inside wizarding boutique
    for (const [lx, lz] of [
      [-41.8, 105.4],
      [-31.6, 105.4],
      [-55.0, 106.4],
    ] as const) {
      detail.block(lx, y0 + 3.82, lz, 0.03, 0.85, 0.03, 0xc8a464, pbr.brushedBronze)
      detail.block(lx, y0 + 3.24, lz, 0.28, 0.36, 0.28, 0xc8a464, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(lx, y0 + 3.24, lz, 0.18, 0.24, 0.18, 0xffdf94, glow, 0, 0, 0, orbGeo)
    }
  }

  // 5. POP MART NW Minimal Pure-White Gallery Header anchored cleanly to ceiling (55.45)
  {
    main.block(-34.0, y0 + 3.74, 80.2, 22.0, 0.68, 0.2, 0xffffff, m.popMartWhite)
    for (const rx of [-43.5, -37.2, -30.8, -24.5]) {
      detail.block(rx, 55.26, 80.2, 0.035, 0.36, 0.035, 0xffffff, pbr.brushedAluminum)
    }
    atlas13f.stamp('13f-popmart-logo', -34.0, y0 + 3.74, 80.33, 0)
    atlas13f.stamp('13f-popmart-logo', -34.0, y0 + 3.74, 80.07, pi)
  }

  // 6. Tomica Plarail Shop: Suspended light-grey overhead soffit fascia (13f_lucua_south_tomica_corridor_202611.jpg!)
  {
    main.block(-7.6, y0 + 3.62, 91.2, 5.4, 0.74, 0.24, 0xc8cace, pbr.brushedAluminum)
    detail.block(-9.4, y0 + 4.18, 91.2, 0.035, 0.42, 0.035, 0xffffff, pbr.brushedAluminum)
    detail.block(-5.8, y0 + 4.18, 91.2, 0.035, 0.42, 0.035, 0xffffff, pbr.brushedAluminum)
    atlas13f.stamp('13f-tomica-fascia', -7.6, y0 + 3.62, 91.35, 0)
    atlas13f.stamp('13f-tomica-fascia', -7.6, y0 + 3.62, 91.05, pi)
  }

  // 7. Pokemon Center OSAKA: White-and-scarlet suspended entrance portals anchored to ceiling (55.45)!
  {
    main.block(34.0, y0 + 3.74, 92.0, 14.0, 0.72, 0.2, 0xffffff, m.pokemonWhiteGloss)
    main.block(34.0, y0 + 4.12, 92.0, 14.0, 0.08, 0.22, 0xffffff, m.pokemonScarlet)
    for (const rx of [28.0, 32.0, 36.0, 40.0]) {
      detail.block(rx, 55.3, 92.0, 0.035, 0.28, 0.035, 0xffffff, pbr.brushedAluminum)
    }
    atlasHero.stamp('13f-pokemon-header', 34.0, y0 + 3.74, 92.13, 0)
    atlasHero.stamp('13f-pokemon-header', 34.0, y0 + 3.74, 91.87, pi)

    main.block(6.2, y0 + 3.74, 75.0, 0.2, 0.72, 12.0, 0xffffff, m.pokemonWhiteGloss)
    main.block(6.2, y0 + 4.12, 75.0, 0.22, 0.08, 12.0, 0xffffff, m.pokemonScarlet)
    for (const rz of [70.0, 75.0, 80.0]) {
      detail.block(6.2, 55.3, rz, 0.035, 0.28, 0.035, 0xffffff, pbr.brushedAluminum)
    }
    atlasHero.stamp('13f-pokemon-header', 6.07, y0 + 3.74, 75.0, -halfPi)
    atlasHero.stamp('13f-pokemon-header', 6.33, y0 + 3.74, 75.0, halfPi)
  }

  // 8. Nintendo OSAKA: Crisp white/red welcome header anchored to ceiling (55.45)!
  {
    main.block(30.0, y0 + 3.84, 97.2, 18.0, 0.68, 0.2, 0xffffff, m.pokemonWhiteGloss)
    main.block(30.0, y0 + 4.2, 97.2, 18.0, 0.08, 0.22, 0xffffff, m.nintendoRed)
    for (const rx of [22.0, 27.3, 32.7, 38.0]) {
      detail.block(rx, 55.34, 97.2, 0.035, 0.2, 0.035, 0xffffff, pbr.brushedAluminum)
    }
    atlasHero.stamp('13f-nintendo-gallery', 30.0, y0 + 3.84, 97.07, pi)
    atlasHero.stamp('13f-nintendo-gallery', 30.0, y0 + 3.84, 97.33, 0)
  }
  // (Event Space marker is mounted cleanly as a low grounded promotional stand on 13f-event-plinth, 100% clear of 13F->14F South Esc!)
}

// ----------------------------------------------------------------------------
// 7. Fixture, Hoarding, Sculpture & Furniture Builder (100% Grounded, 0 Coplanar!)
// ----------------------------------------------------------------------------

function buildFixture1213(
  main: Batch,
  detail: Batch,
  atlas12f: OscSignAtlas,
  atlas13f: OscSignAtlas,
  atlasHero: OscSignAtlas,
  f: Lucua1213FixtureSpec,
) {
  const pbr = oscRetailPbr()
  const m = getMats()
  const y0 = f.y
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0
  const h = f.height

  // --- Shared Structural Core, Perimeter Walls, Guides & Overlook Benches ---
  if (f.kind === 'expressCore') {
    if (y0 === 45) {
      // 12F: Sleek matte-charcoal & LUCUA-orange architectural showcase pillar wrapping southLocalLift core
      main.block(cx, y0 + 0.12, cz, w, 0.24, d, 0x222428, pbr.darkCharcoalFrame)
      main.block(cx, y0 + 0.242 + (h - 0.444) / 2, cz, w - 0.04, h - 0.444, d - 0.04, 0x26292e, pbr.darkCharcoalFrame)
      main.block(cx, y0 + h - 0.1, cz, w + 0.02, 0.2, d + 0.02, 0xffffff, m.lucuaOrangeTrim)
      for (const sx of [-1, 1]) {
        detail.block(cx + sx * (w / 2 - 0.005), y0 + h * 0.5, cz, 0.03, h - 0.6, 0.14, 0xffffff, m.jumpCrimson)
      }
    } else {
      // 13F: Pokemon Center OSAKA Iconic Faceted Dark-Crystal Entrance Feature Alcove!
      // Directly evokes 13f_lucua_south_pokemon_center_osaka_2024.jpg using 100% original procedural crystal shards!
      main.block(cx, y0 + 0.12, cz, w, 0.24, d, 0xffffff, m.pokemonViolet)
      main.block(cx, y0 + 0.242 + (h - 0.484) / 2, cz, w - 0.04, h - 0.484, d - 0.04, 0xffffff, m.pokemonWhiteGloss)
      main.block(cx, y0 + h - 0.12, cz, w + 0.02, 0.24, d + 0.02, 0xffffff, m.pokemonScarlet)
      // Recessed dark faceted crystal showcase portals on West & East faces
      for (const sx of [-1, 1]) {
        const fx = cx + sx * (w / 2 - 0.01)
        main.block(fx, y0 + 2.0, cz, 0.06, 2.6, 2.0, 0xffffff, m.pokemonCrystal)
        // Angular obsidian-and-scarlet crystal shards bursting outward inside protective frame
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * pi * 2
          detail.block(
            fx + sx * 0.14,
            y0 + 2.0 + Math.sin(a) * 0.52,
            cz + Math.cos(a) * 0.52,
            0.22,
            0.68,
            0.32,
            k % 2 === 0 ? 0xe51c23 : 0x6a2c91,
            m.pokemonCrystal,
            0.3 * k,
            0.4,
            a,
            octGeo,
          )
        }
        detail.block(fx + sx * 0.18, y0 + 2.0, cz, 0.46, 0.46, 0.46, 0xffd228, glow, 0.4, 0.4, 0.4, octGeo)
      }
    }
    return
  }

  if (f.kind === 'perimeterWall') {
    const baseH = 0.18
    const topH = 0.12
    const midH = Math.max(0.4, h - baseH - topH - 0.004)
    const wallMat = y0 === 45 ? pbr.darkCharcoalFrame : pbr.matteWhiteCeiling
    const wallTint = y0 === 45 ? 0x34373c : 0xf4f2ec
    main.block(cx, y0 + baseH / 2, cz, w, baseH, d, 0x26282c, pbr.darkCharcoalFrame)
    main.block(cx, y0 + baseH + 0.002 + midH / 2, cz, w, midH, d, wallTint, wallMat)
    main.block(cx, y0 + h - topH / 2, cz, w, topH, d, 0xffffff, y0 === 45 ? pbr.brushedAluminum : m.lucuaOrangeTrim)
    return
  }

  if (f.kind === 'guideMonolith') {
    const atlas = y0 === 45 ? atlas12f : atlas13f
    const tag = y0 === 45 ? '12f-guide-monolith' : '13f-guide-monolith'
    main.block(cx, y0 + h / 2, cz, w, h, d, 0x222428, pbr.darkCharcoalFrame)
    if (f.front === 'east') {
      atlas.stamp(tag, f.x1 + 0.026, y0 + 1.18, cz, halfPi)
      atlas.stamp(tag, f.x0 - 0.026, y0 + 1.18, cz, -halfPi)
    } else {
      atlas.stamp(tag, cx, y0 + 1.18, f.z1 + 0.026, 0)
      atlas.stamp(tag, cx, y0 + 1.18, f.z0 - 0.026, pi)
    }
    return
  }

  if (f.kind === 'panoramicBench') {
    const isLongX = w >= d
    const legXs = isLongX ? [f.x0 + 0.36, f.x1 - 0.36] : [f.x0 + 0.18, f.x1 - 0.18]
    const legZs = isLongX ? [f.z0 + 0.18, f.z1 - 0.18] : [f.z0 + 0.36, f.z1 - 0.36]
    for (const lx of legXs) {
      for (const lz of legZs) {
        main.block(lx, y0 + 0.2, lz, 0.09, 0.4, 0.09, 0x26282c, pbr.darkCharcoalFrame)
      }
    }
    main.block(cx, y0 + 0.44, cz, w - 0.04, 0.08, d - 0.04, 0xffffff, y0 === 51 ? m.nintendoRed : pbr.warmOak)
    main.block(cx, y0 + 0.53, cz, w - 0.12, 0.1, d - 0.12, 0xf2f0ea, pbr.matteWhiteCeiling)
    return
  }

  // ==================== 12F OFFICIAL "coming soon" HOARDING ====================
  if (f.kind === 'comingSoonHoarding') {
    // Official LUCUA SOUTH modular off-white hoarding (#E6E4E0) + top LED light cove + addOscHoarding!
    addOscHoarding(main, {
      x: cx,
      y: y0,
      z: f.z0 + 0.08,
      length: w - 0.04,
      height: h,
      rotY: pi,
      depth: 0.14,
      variant: 'comingSoon',
      brand: 'LUCUA SOUTH  12F',
      title: 'coming soon',
      subtitle: 'NEW SHOP OPENING SOON',
      note: 'LUCUA CHARACTERS WORLD · OSAKA STATION CITY',
      sides: 'front',
      signCount: Math.max(1, Math.floor(w / 10.0)),
    })
    // Continuous warm-white top LED reveal cove above the hoarding wall
    detail.block(cx, y0 + h - 0.04, f.z0 - 0.02, w - 0.4, 0.036, 0.05, 0xfff4dc, glow)
    // Optional dark-navy teaser panel band on central hoarding facing South Esc plaza
    if (f.id === '12f-hoarding-south-c') {
      main.block(cx, y0 + 2.35, f.z0 - 0.012, 3.3, 1.44, 0.02, 0x1b2434, pbr.darkCharcoalFrame)
      atlas12f.stamp('12f-coming-soon-teaser', cx, y0 + 2.35, f.z0 - 0.038, pi)
    }
    // Exposed East return face facing SE Curved Glass Overlook (for SE wing hoarding)
    if (f.id === '12f-hoarding-se-wing') {
      addOscHoarding(main, {
        x: f.x1 - 0.08,
        y: y0,
        z: cz + 0.12,
        length: d - 0.32,
        height: h,
        rotY: halfPi,
        depth: 0.14,
        variant: 'comingSoon',
        brand: 'LUCUA SOUTH  12F',
        title: 'coming soon',
        subtitle: 'NEW SHOP OPENING SOON',
        note: 'LUCUA CHARACTERS WORLD · OSAKA STATION CITY',
        sides: 'front',
        signCount: 1,
      })
    }
    // Exposed East & West end returns facing #31-33 lift lobby
    if (f.id === '12f-hoarding-sw-bay') {
      main.block(f.x1 - 0.07, y0 + h / 2, cz + 0.1, 0.12, h - 0.04, d - 0.24, 0xffffff, m.comingSoonPanel)
    }
    if (f.id === '12f-hoarding-south-c') {
      main.block(f.x0 + 0.07, y0 + h / 2, cz + 0.1, 0.12, h - 0.04, d - 0.24, 0xffffff, m.comingSoonPanel)
    }
    return
  }

  // ==================== 12F SHOWPIECE FIXTURES ====================
  if (f.kind === 'narumiyaIsland') {
    // Bubble-gum pastel pink & baby-blue curved Heisei pop toy display islands!
    const isPink = (f.variant ?? 0) % 2 === 0
    const mat = isPink ? m.narumiyaPink : m.narumiyaBlue
    main.block(cx, y0 + 0.44, cz, w - 0.08, 0.88, d - 0.08, 0xffffff, mat)
    main.block(cx, y0 + 0.91, cz, w, 0.06, d, 0xfff8fb, pbr.matteWhiteCeiling)
    // Pastel heart/balloon cluster & plush boxes on display top
    for (let i = 0; i < 4; i++) {
      const bx = f.x0 + 0.58 + i * ((w - 1.16) / 3)
      detail.block(bx, y0 + 1.12, cz, 0.34, 0.34, 0.3, [0xf698ba, 0x7ecdf2, 0xfff088, 0xc8a4f2][i], steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'jumpPortalPost') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0x1a1c20, pbr.darkCharcoalFrame)
    return
  }

  if (f.kind === 'jumpPillar') {
    // Vivid crimson manga feature pillar (#D92027) w/ matte-black base & comic display frames
    main.block(cx, y0 + 0.12, cz, w + 0.04, 0.24, d + 0.04, 0x1a1c20, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.242 + (h - 0.384) / 2, cz, w, h - 0.384, d, 0xffffff, m.jumpCrimson)
    main.block(cx, y0 + h - 0.07, cz, w + 0.04, 0.14, d + 0.04, 0x1a1c20, pbr.darkCharcoalFrame)
    return
  }

  if (f.kind === 'jumpCenterPlinth') {
    // Circular matte-black & crimson centerpiece plinth w/ original procedural golden comic-burst sculpture!
    main.block(cx, y0 + 0.14, cz, 3.0, 0.28, 3.0, 0x1a1c20, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.31, cz, 2.86, 0.06, 2.86, 0xffffff, m.jumpCrimson, 0, 0, 0, discGeo)
    // Abstract golden manga starburst energy sculpture on pedestal (100% original!)
    main.block(cx, y0 + 0.72, cz, 1.1, 0.76, 1.1, 0x1a1c20, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * pi * 2
      detail.block(
        cx + Math.cos(a) * 0.42,
        y0 + 1.64 + (k % 3) * 0.06,
        cz + Math.sin(a) * 0.42,
        0.18,
        0.96 + (k % 3) * 0.12,
        0.18,
        k % 2 === 0 ? 0xffc824 : 0xd92027,
        steel,
        a,
        0.35,
        0.4,
        cylGeo,
      )
    }
    detail.block(cx, y0 + 1.78, cz, 0.62, 0.62, 0.62, 0xffdc48, glow, 0.5, 0.5, 0.5, octGeo)
    return
  }

  if (f.kind === 'jumpGondola') {
    // Dense matte-black & white manga merchandise gondola w/ crimson base trim!
    main.block(cx, y0 + 0.16, cz, w, 0.32, d, 0x1a1c20, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.36, cz, w + 0.02, 0.08, d + 0.02, 0xffffff, m.jumpCrimson)
    main.block(cx, y0 + 1.04, cz, w - 0.1, 1.24, 0.14, 0x1c1e22, pbr.darkCharcoalFrame)
    const boxCols = [0xd92027, 0x2674cc, 0xf2c828, 0x32a858, 0xf4f4f2]
    for (const sy of [0.68, 1.16, 1.56]) {
      detail.block(cx, y0 + sy, cz, w - 0.14, 0.04, d - 0.16, 0xf6f6f4, pbr.matteWhiteCeiling)
      for (let i = 0; i < 6; i++) {
        const bx = f.x0 + 0.52 + i * ((w - 1.04) / 5)
        detail.block(bx, y0 + sy + 0.14, cz - 0.32, 0.44, 0.24, 0.28, boxCols[(i + Math.round(sy * 3)) % 5], steel)
        detail.block(bx, y0 + sy + 0.14, cz + 0.32, 0.44, 0.24, 0.28, boxCols[(i + 2) % 5], steel)
      }
    }
    return
  }

  if (f.kind === 'jumpCounter') {
    // Recessed to front half [76.1, 77.0] so staff at z=75.56 stands cleanly behind!
    const cD = 0.88
    const cCz = f.z1 - cD / 2
    main.block(cx, y0 + 0.48, cCz, w, 0.96, cD, 0x1a1c20, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 1.01, cCz, w + 0.04, 0.08, cD + 0.04, 0xf8f8f6, pbr.matteWhiteCeiling)
    detail.block(cx, y0 + 0.12, f.z1 + 0.015, w - 0.08, 0.16, 0.02, 0xffffff, m.jumpCrimson)
    return
  }

  if (f.kind === 'sunsunBackWall') {
    // Wall core [63.8, 64.62] + green stocked shelving cleanly inside collider [64.64, 65.00] -> 0 visualBounds protrusion!
    main.block(cx, y0 + h / 2, f.z0 + 0.41, w, h, 0.82, 0xffffff, m.sunsunSky)
    const merchCols = [0x5ca4e8, 0xf8d028, 0xe85a1c, 0xfaf8f2, 0xd8323c]
    for (let i = 0; i < 6; i++) {
      const sx = f.x0 + 3.0 + i * ((w - 6.0) / 5)
      detail.block(sx, y0 + 0.9, f.z1 - 0.28, 3.8, 1.8, 0.16, 0x3b6e38, m.sunsunTurf)
      for (const [r, sy] of [0.65, 1.25, 1.72].entries()) {
        detail.block(sx, y0 + sy, f.z1 - 0.12, 3.6, 0.05, 0.2, 0xd4a468, pbr.warmOak)
        for (let k = 0; k < 4; k++) {
          const mx = sx - 1.2 + k * 0.8
          detail.block(mx, y0 + sy + 0.16, f.z1 - 0.12, 0.24, 0.24, 0.18, merchCols[(i + r + k) % 5], steel, 0, 0, 0, k % 2 === 0 ? orbGeo : undefined)
        }
      }
    }
    return
  }

  if (f.kind === 'sunsunEastWall') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.sunsunSky)
    return
  }

  if (f.kind === 'sunsunCloudColumn') {
    // Iconic sky-blue cylindrical column w/ green rolling hill band & 3D puffy clouds!
    main.block(cx, y0 + h / 2, cz, 1.84, h, 1.84, 0xffffff, m.sunsunSky, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.92, cz, 1.9, 1.84, 1.9, 0xffffff, m.sunsunTurf, 0, 0, 0, cylGeo)
    return
  }

  if (f.kind === 'sunsunBrickPlinth') {
    // Warm brick pedestal topped w/ bright retro colored CRT TV boxes + cheerful giant yellow flower!
    main.block(cx, y0 + 0.34, cz, w - 0.12, 0.68, d - 0.12, 0xffffff, m.sunsunBrick)
    const tvColors = f.variant === 0 ? [0xe85a1c, 0x244898] : [0xf4c41c, 0xd82828]
    // Stacked colorful retro CRT monitors w/ glowing sky-blue screens
    detail.block(cx - 0.56, y0 + 0.96, cz, 0.88, 0.56, 0.66, tvColors[0], steel)
    detail.block(cx - 0.56, y0 + 0.96, cz + 0.34, 0.62, 0.38, 0.03, 0x58a8e8, glow)
    detail.block(cx + 0.54, y0 + 0.92, cz, 0.78, 0.48, 0.6, tvColors[1], steel)
    detail.block(cx + 0.54, y0 + 0.92, cz + 0.31, 0.54, 0.32, 0.03, 0x6ec8f2, glow)
    // Cheerful oversized yellow-petal 3D flower rising beside the brick pedestal!
    const fx = f.variant === 0 ? f.x0 + 0.28 : f.x1 - 0.28
    detail.block(fx, y0 + 1.0, cz, 0.1, 1.32, 0.1, 0x2e642a, m.sunsunTurf, 0, 0, 0, cylGeo)
    detail.block(fx, y0 + 1.72, cz, 0.34, 0.34, 0.16, 0xe87a1c, steel, 0, 0, 0, orbGeo)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * pi * 2
      detail.block(fx + Math.cos(a) * 0.24, y0 + 1.72 + Math.sin(a) * 0.24, cz, 0.24, 0.24, 0.12, 0xf8d028, steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'sunsunPlushIsland') {
    if (f.variant === 1) {
      // Recessed east service counter so staff at z=66.56 stands cleanly behind!
      const cD = 0.88
      const cCz = f.z1 - cD / 2
      main.block(cx, y0 + 0.48, cCz, w, 0.96, cD, 0x3b6e38, m.sunsunTurf)
      main.block(cx, y0 + 0.99, cCz, w + 0.04, 0.06, cD + 0.04, 0xd8b482, pbr.warmOak)
      return
    }
    // Tiered circular green meadow plush display island packed w/ pastel blue & white puppet plush orbs!
    main.block(cx, y0 + 0.32, cz, 2.5, 0.64, 2.5, 0x3b6e38, m.sunsunTurf, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.86, cz, 1.9, 0.44, 1.9, 0x488242, m.sunsunTurf, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 1.28, cz, 1.25, 0.4, 1.25, 0x3b6e38, m.sunsunTurf, 0, 0, 0, cylGeo)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * pi * 2
      detail.block(cx + Math.cos(a) * 0.96, y0 + 0.78, cz + Math.sin(a) * 0.96, 0.24, 0.26, 0.24, k % 2 === 0 ? 0x5ca4e8 : 0xfaf8f2, steel, 0, 0, 0, orbGeo)
      detail.block(cx + Math.cos(a) * 0.62, y0 + 1.2, cz + Math.sin(a) * 0.62, 0.22, 0.24, 0.22, k % 2 === 0 ? 0xfaf8f2 : 0x5ca4e8, steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'starWarsMonolith') {
    // Iconic floor-mounted giant LED STAR WARS silhouette monolith on matte-black plinth!
    main.block(cx, y0 + 0.24, cz, w, 0.48, d, 0x121316, m.starWarsSteel)
    main.block(cx, y0 + 1.66, cz, 0.42, 2.36, d - 0.32, 0x141518, m.starWarsSteel)
    atlas12f.stamp('12f-starwars-monolith', cx + 0.242, y0 + 1.66, cz, halfPi)
    atlas12f.stamp('12f-starwars-monolith', cx - 0.242, y0 + 1.66, cz, -halfPi)
    return
  }

  if (f.kind === 'starWarsBackWall') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.starWarsSteel)
    // Illuminated imperial display niches w/ cyan & crimson lightsaber light accents!
    for (let i = 0; i < 6; i++) {
      const nz = f.z0 + 2.4 + i * ((d - 4.8) / 5)
      detail.block(f.x1 + 0.02, y0 + 2.4, nz, 0.03, 0.035, 3.2, i % 2 === 0 ? 0x5ae8ff : 0xff3b42, glow)
      detail.block(f.x1 - 0.14, y0 + 1.25, nz, 0.32, 0.05, 3.2, 0x262930, pbr.brushedAluminum)
    }
    return
  }

  if (f.kind === 'starWarsIsland') {
    main.block(cx, y0 + 0.46, cz, w, 0.92, d, 0x1a1c20, m.starWarsSteel)
    detail.block(cx, y0 + 0.94, cz, w - 0.12, 0.03, d - 0.12, 0x8ceeff, glow)
    for (let k = 0; k < 3; k++) {
      const lz = f.z0 + 0.8 + k * ((d - 1.6) / 2)
      detail.block(cx, y0 + 1.18, lz, 0.46, 0.42, 0.46, k === 1 ? 0xeef0f4 : 0x1c1e22, steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'legoPickBuildWall') {
    // Clean white & matte-black modular back wall w/ illuminated rainbow Pick-&-Build brick bins!
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xfafaf8, pbr.matteWhiteCeiling)
    // Bright LEGO yellow modular framing pilasters
    for (const px of [f.x0 + 0.4, f.x0 + 6.8, f.x0 + 13.8, f.x1 - 0.4]) {
      main.block(px, y0 + 2.0, f.z0 - 0.05, 0.38, 3.9, 0.14, 0xffffff, m.legoYellow)
    }
    // Header fascia
    main.block(cx, y0 + 3.65, f.z0 - 0.06, w - 0.6, 0.66, 0.14, 0x222428, pbr.darkCharcoalFrame)
    atlas12f.stamp('12f-lego-pickbuild', cx, y0 + 3.65, f.z0 - 0.156, pi)
    // Illuminated rainbow Pick-&-Build color bin wall across center bay (strictly between yellow pilasters!)
    const rainbow = [0xe61e26, 0xf2821c, 0xf6c916, 0x2ea84a, 0x1692d8, 0x3b48a8, 0x8838a8, 0xf288b4]
    for (let r = 0; r < 6; r++) {
      for (let col = 0; col < 8; col++) {
        const bx = cx - 2.66 + col * 0.74
        const by = y0 + 0.68 + r * 0.42
        detail.block(bx, by, f.z0 - 0.08, 0.52, 0.3, 0.12, rainbow[(col + r) % 8], steel)
      }
    }
    return
  }

  if (f.kind === 'legoBrickPlinth') {
    // Iconic oversized studded giant red/yellow LEGO brick display plinth!
    const brickMat = (f.variant ?? 0) === 0 ? m.legoRed : m.legoYellow
    main.block(cx, y0 + 0.48, cz, w - 0.12, 0.96, d - 0.12, 0xffffff, brickMat)
    // 2x2 raised circular LEGO studs on top + clear acrylic mini-set showcase box
    for (const sx of [-0.52, 0.52]) {
      for (const sz of [-0.46, 0.46]) {
        detail.block(cx + sx, y0 + 1.04, cz + sz, 0.42, 0.16, 0.42, 0xffffff, brickMat, 0, 0, 0, cylGeo)
      }
    }
    main.block(cx, y0 + 1.38, cz, 1.35, 0.54, 1.15, 0xd4eaf4, pbr.clearGlass)
    detail.block(cx, y0 + 1.32, cz, 0.68, 0.34, 0.52, (f.variant ?? 0) === 0 ? 0xf6c916 : 0x1680d4, steel)
    return
  }

  if (f.kind === 'legoCounter') {
    // Recessed to east front half [-42.5, -41.6] so staff at x=-43.22 stands cleanly behind!
    const cW = 0.88
    const cCx = f.x1 - cW / 2
    main.block(cCx, y0 + 0.48, cz, cW, 0.96, d, 0xfafaf8, pbr.matteWhiteCeiling)
    main.block(cCx, y0 + 0.99, cz, cW + 0.04, 0.06, d + 0.04, 0xffffff, m.legoYellow)
    return
  }

  if (f.kind === 'ultramanBackWall') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xdfe4ea, pbr.brushedAluminum)
    detail.block(cx, y0 + 2.8, f.z1 + 0.03, w - 0.6, 0.05, 0.04, 0x00e0ff, glow)
    for (let i = 0; i < 6; i++) {
      const fx = f.x0 + 1.4 + i * ((w - 2.8) / 5)
      detail.block(fx, y0 + 1.85, f.z1 + 0.18, 0.42, 0.48, 0.36, i % 2 === 0 ? 0xc81922 : 0x2868cc, steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'ultramanCounter') {
    // West counter recesses to front half [86.6, 87.4] so staff at z=86.16 stands behind cleanly!
    const isStaffed = f.id === '12f-ultra-cnt-w'
    const cD = isStaffed ? 0.78 : d - 0.08
    const cCz = isStaffed ? f.z1 - cD / 2 : cz
    main.block(cx, y0 + 0.48, cCz, w - 0.06, 0.96, cD, 0xe8ecf0, pbr.brushedAluminum)
    main.block(cx, y0 + 0.99, cCz, w, 0.06, cD + 0.04, 0xffffff, m.ultramanCrimson)
    detail.block(cx, y0 + 1.18, cCz, w - 0.4, 0.28, cD - 0.32, 0x2674cc, steel)
    return
  }

  // ==================== 13F SQUARE ENIX NEXUS "2026.12.23 OPEN" HOARDING ====================
  if (f.kind === 'squareEnixHoarding') {
    // Sleek matte obsidian-black (#141518) hoarding facing East onto Far-West Gallery!
    const baseH = 0.16
    const topH = 0.14
    const midH = h - baseH - topH - 0.004
    const faceX = f.x1 - 0.08
    // North & South side returns sealing far-west bay cleanly
    main.block(cx - 0.08, y0 + h / 2, f.z0 + 0.08, w - 0.18, h - 0.02, 0.14, 0xffffff, m.sqexObsidian)
    main.block(cx - 0.08, y0 + h / 2, f.z1 - 0.08, w - 0.18, h - 0.02, 0.14, 0xffffff, m.sqexObsidian)
    // Main East obsidian facade (disjoint Y tiers -> 0 coplanar!)
    main.block(faceX, y0 + baseH / 2, cz, 0.16, baseH, d, 0x262930, pbr.darkCharcoalFrame)
    main.block(faceX, y0 + baseH + 0.002 + midH / 2, cz, 0.14, midH, d, 0xffffff, m.sqexObsidian)
    main.block(faceX, y0 + h - topH / 2, cz, 0.18, topH, d, 0x2a2e36, pbr.darkCharcoalFrame)
    // Vibrant neon-amber (#FFB020) & electric-cyan (#00D8FF) vertical architectural accent strips!
    detail.block(f.x1 + 0.012, y0 + h - 0.22, cz - 7.4, 0.024, 0.05, 14.4, 0xffb020, glow)
    detail.block(f.x1 + 0.012, y0 + h - 0.22, cz + 7.4, 0.024, 0.05, 14.4, 0x00d8ff, glow)
    // Crisp high-res obsidian hoarding teaser boards proud by +0.028 m!
    atlasHero.stamp('13f-sqex-nexus-main', f.x1 + 0.028, y0 + 2.24, 87.2, halfPi)
    atlasHero.stamp('13f-sqex-nexus-side', f.x1 + 0.028, y0 + 2.24, 77.6, halfPi)
    atlasHero.stamp('13f-sqex-nexus-side', f.x1 + 0.028, y0 + 2.24, 96.8, halfPi)
    return
  }

  // ==================== 13F FLAGSHIP SHOWPIECE FIXTURES ====================
  if (f.kind === 'nintendoHeroColumn') {
    // ICONIC GLOSSY NINTENDO RED CURVED HERO COLUMN (#E60012) + CURVED RED DISPLAY COUNTER!
    // Matches 13f_lucua_south_nintendo_osaka_2023.jpg!
    main.block(cx, y0 + h / 2, cz, 3.3, h, 3.3, 0xffffff, m.nintendoRed, 0, 0, 0, heroCylGeo)
    // Glossy red curved display counter wrapping bottom of column (radius 2.45 m, height 0.86 m)
    main.block(cx, y0 + 0.43, cz, 4.9, 0.86, 4.9, 0xffffff, m.nintendoRed, 0, 0, 0, heroCylGeo)
    // Slim backlit white pill Nintendo OSAKA logo panels hugging curved North & South red faces (0.02 m depth!)
    main.block(cx, y0 + 2.34, cz - 1.66, 2.2, 1.16, 0.02, 0xffffff, m.nintendoRed)
    atlasHero.stamp('13f-nintendo-pill', cx, y0 + 2.34, cz - 1.696, pi)
    main.block(cx, y0 + 2.34, cz + 1.66, 2.2, 1.16, 0.02, 0xffffff, m.nintendoRed)
    atlasHero.stamp('13f-nintendo-pill', cx, y0 + 2.34, cz + 1.696, 0)
    // Red & grey display tees on minimalist oak mannequin stands + clear collector cylinders on red counter!
    for (const [dx, dz, col] of [
      [-1.08, -1.96, 0xe60012],
      [1.08, -1.96, 0x8a8f96],
      [-1.08, 1.96, 0x8a8f96],
      [1.08, 1.96, 0xe60012],
    ] as const) {
      detail.block(cx + dx, y0 + 1.04, cz + dz, 0.08, 0.36, 0.08, 0xffffff, pbr.warmOak, 0, 0, 0, cylGeo)
      detail.block(cx + dx, y0 + 1.38, cz + dz, 0.48, 0.56, 0.2, col, steel)
      detail.block(cx + dx, y0 + 1.72, cz + dz, 0.14, 0.14, 0.14, 0xd4b07a, pbr.warmOak, 0, 0, 0, orbGeo)
    }
    for (const dx of [-0.42, 0.0, 0.42]) {
      detail.block(cx + dx, y0 + 1.08, cz - 2.04, 0.22, 0.38, 0.22, 0xd8eef8, pbr.clearGlass, 0, 0, 0, cylGeo)
      detail.block(cx + dx, y0 + 1.28, cz - 2.04, 0.24, 0.04, 0.24, 0xffffff, m.nintendoRed, 0, 0, 0, discGeo)
    }
    return
  }

  if (f.kind === 'nintendoGalleryWall') {
    const isEast = f.front === 'east'
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.pokemonWhiteGloss)
    // Bright Nintendo-red top crown stripe + illuminated white cube niches
    main.block(cx, y0 + h - 0.16, cz, w + 0.02, 0.32, d + 0.02, 0xffffff, m.nintendoRed)
    const count = 6
    const cols = [0xe60012, 0x2ea84a, 0x1680d4, 0xf6c916, 0xee428a]
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count - 0.5
      const ix = isEast ? f.x1 + 0.06 : cx + t * (w - 2.8)
      const iz = isEast ? cz + t * (d - 2.8) : f.z0 - 0.06
      detail.block(ix, y0 + 1.65, iz, isEast ? 0.12 : 1.8, 0.05, isEast ? 1.8 : 0.12, 0xfafaf8, m.pokemonWhiteGloss)
      detail.block(ix, y0 + 1.94, iz, 0.36, 0.44, 0.36, cols[i % 5], steel)
    }
    return
  }

  if (f.kind === 'nintendoMotifPlinth') {
    // White circular sculptural game-motif plinth (100% original abstract geometric tributes!)
    main.block(cx, y0 + 0.4, cz, 2.5, 0.8, 2.5, 0xffffff, m.pokemonWhiteGloss, 0, 0, 0, heroCylGeo)
    main.block(cx, y0 + 0.82, cz, 2.54, 0.04, 2.54, 0xe8e8e6, pbr.brushedAluminum, 0, 0, 0, discGeo)
    const v = f.variant ?? 0
    if (v === 0) {
      // Emerald warp-pipe + gleaming golden mystery-cube + crimson cap dome!
      detail.block(cx - 0.42, y0 + 1.24, cz, 0.64, 0.84, 0.64, 0x24a442, steel, 0, 0, 0, cylGeo)
      detail.block(cx - 0.42, y0 + 1.72, cz, 0.78, 0.22, 0.78, 0x2ec050, steel, 0, 0, 0, cylGeo)
      detail.block(cx + 0.48, y0 + 1.2, cz + 0.14, 0.58, 0.58, 0.58, 0xf6c916, m.legoYellow)
      detail.block(cx + 0.48, y0 + 1.76, cz + 0.14, 0.46, 0.34, 0.46, 0xe60012, m.nintendoRed, 0, 0, 0, orbGeo)
    } else if (v === 1) {
      // Golden three-triangle sacred geometric pyramid crest + cerulean crystal!
      detail.block(cx - 0.34, y0 + 1.18, cz, 0.52, 0.54, 0.48, 0xf6c916, m.legoYellow, 0, 0, 0, coneGeo)
      detail.block(cx + 0.34, y0 + 1.18, cz, 0.52, 0.54, 0.48, 0xf6c916, m.legoYellow, 0, 0, 0, coneGeo)
      detail.block(cx, y0 + 1.72, cz, 0.52, 0.54, 0.48, 0xffdc48, glow, 0, 0, 0, coneGeo)
      detail.block(cx, y0 + 1.32, cz + 0.54, 0.34, 0.72, 0.34, 0x20a4f0, steel, 0.3, 0, 0, octGeo)
    } else if (v === 2) {
      // Vibrant neon-magenta, acid-lime & electric-cyan dynamic paint-splash cubes!
      detail.block(cx - 0.38, y0 + 1.22, cz - 0.2, 0.62, 0.74, 0.62, 0xf02488, steel, 0.3, 0.2, 0.15)
      detail.block(cx + 0.36, y0 + 1.38, cz + 0.18, 0.56, 0.92, 0.56, 0x9ae618, steel, -0.25, 0.15, -0.2)
      detail.block(cx, y0 + 1.82, cz, 0.48, 0.48, 0.48, 0x18d8f4, glow, 0.5, 0.4, 0.3, octGeo)
    } else {
      // Cozy island leaf & miniature pastel timber cottage diorama beside the SE curved glass!
      detail.block(cx, y0 + 1.08, cz, 1.38, 0.44, 1.38, 0x72c878, steel, 0, 0, 0, discGeo)
      detail.block(cx - 0.2, y0 + 1.44, cz, 0.58, 0.48, 0.58, 0xf6ead4, pbr.champagneLimestone)
      detail.block(cx - 0.2, y0 + 1.82, cz, 0.72, 0.36, 0.72, 0xe8643c, steel, 0, 0, 0, coneGeo)
      detail.block(cx + 0.42, y0 + 1.62, cz, 0.42, 0.58, 0.42, 0x3eb858, steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'nintendoTable') {
    for (const lx of [f.x0 + 0.22, f.x1 - 0.22]) {
      for (const lz of [f.z0 + 0.22, f.z1 - 0.22]) {
        main.block(lx, y0 + 0.42, lz, 0.08, 0.84, 0.08, 0xffffff, m.pokemonWhiteGloss)
      }
    }
    main.block(cx, y0 + 0.88, cz, w, 0.08, d, 0xffffff, m.pokemonWhiteGloss)
    for (let i = 0; i < 4; i++) {
      const mx = f.x0 + 0.6 + i * ((w - 1.2) / 3)
      detail.block(mx, y0 + 1.0, cz, 0.44, 0.16, 0.56, [0xe60012, 0x1884e0, 0xf6c916, 0x2ea84a][i], steel)
    }
    return
  }

  if (f.kind === 'nintendoCounter') {
    // Recessed to front half [115.2, 116.1] so staff at z=116.64 stands cleanly behind!
    const cD = 0.88
    const cCz = f.z0 + cD / 2
    main.block(cx, y0 + 0.48, cCz, w, 0.96, cD, 0xffffff, m.pokemonWhiteGloss)
    main.block(cx, y0 + 0.99, cCz, w + 0.04, 0.06, cD + 0.04, 0xffffff, m.nintendoRed)
    return
  }

  if (f.kind === 'pokemonPerimeterWall') {
    const isSouth = f.front === 'south'
    main.block(cx, y0 + 0.18, cz, w, 0.36, d, 0xffffff, m.pokemonViolet)
    main.block(cx, y0 + 0.362 + (h - 0.724) / 2, cz, w, h - 0.724, d, 0xffffff, m.pokemonWhiteGloss)
    main.block(cx, y0 + h - 0.18, cz, w, 0.36, d, 0xffffff, m.pokemonScarlet)
    if (isSouth) {
      for (const sx of [14.0, 26.0, 38.0, 49.0]) {
        atlasHero.stamp('13f-pokemon-wall', sx, y0 + 2.1, f.z1 + 0.028, 0)
      }
    } else {
      for (const sz of [70.0, 78.5, 87.0]) {
        atlasHero.stamp('13f-pokemon-wall', f.x0 - 0.028, y0 + 2.1, sz, -halfPi)
      }
    }
    return
  }

  if (f.kind === 'pokemonCenterPlinth') {
    // Tiered glossy white circular entrance centerpiece plinth + iconic Split-Orb Sculpture & starter-color tributes!
    main.block(cx, y0 + 0.32, cz, 3.6, 0.64, 3.6, 0xffffff, m.pokemonWhiteGloss, 0, 0, 0, heroCylGeo)
    main.block(cx, y0 + 0.66, cz, 3.66, 0.05, 3.66, 0xffffff, m.pokemonScarlet, 0, 0, 0, discGeo)
    main.block(cx, y0 + 0.96, cz, 2.2, 0.56, 2.2, 0xffffff, m.pokemonWhiteGloss, 0, 0, 0, heroCylGeo)
    // Glossy Split-Orb centerpiece sculpture at apex
    detail.block(cx, y0 + 1.84, cz, 0.96, 0.96, 0.96, 0xffffff, m.pokemonWhiteGloss, 0, 0, 0, orbGeo)
    detail.block(cx, y0 + 2.02, cz, 0.94, 0.52, 0.94, 0xffffff, m.pokemonScarlet, 0, 0, 0, orbGeo)
    detail.block(cx, y0 + 1.84, cz, 1.0, 0.12, 1.0, 0x1e2024, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    detail.block(cx, y0 + 1.84, cz + 0.48, 0.24, 0.24, 0.1, 0xffffff, glow, 0, 0, 0, orbGeo)
    // Three stylized geometric starter-tribute color spheres on lower tier (leaf-green, flame-red, aqua-blue!)
    for (const [dx, dz, col] of [
      [-1.18, 0.72, 0x52c868],
      [0.0, 1.24, 0xf24838],
      [1.18, 0.72, 0x4cb8f0],
    ] as const) {
      detail.block(cx + dx, y0 + 0.98, cz + dz, 0.52, 0.56, 0.52, col, steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'pokemonPlushIsland') {
    const isLongX = w >= d
    main.block(cx, y0 + 0.28, cz, w, 0.56, d, 0xffffff, m.pokemonWhiteGloss)
    main.block(cx, y0 + 0.58, cz, w + 0.02, 0.06, d + 0.02, 0xffffff, (f.variant ?? 0) % 2 === 0 ? m.pokemonScarlet : m.pokemonViolet)
    main.block(cx, y0 + 1.12, cz, isLongX ? w - 0.24 : 0.2, 1.02, isLongX ? 0.2 : d - 0.24, 0xffffff, m.pokemonWhiteGloss)
    const plushCols = [0xffd228, 0x58c86c, 0xf46048, 0x54b8f2, 0xf498b8]
    const n = isLongX ? 7 : 5
    for (const sy of [0.84, 1.34]) {
      detail.block(cx, y0 + sy, cz, w - 0.2, 0.04, d - 0.2, 0xfafaf8, m.pokemonWhiteGloss)
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n - 0.5
        const px = isLongX ? cx + t * (w - 1.0) : cx
        const pz = isLongX ? cz : cz + t * (d - 1.0)
        detail.block(px, y0 + sy + 0.16, pz, 0.34, 0.3, 0.34, plushCols[(i + (f.variant ?? 0)) % 5], steel, 0, 0, 0, orbGeo)
      }
    }
    return
  }

  if (f.kind === 'pokemonCounter') {
    // Recessed to west front half [51.0, 51.9] so staff at x=52.62 stands cleanly behind!
    const cW = 0.88
    const cCx = f.x0 + cW / 2
    main.block(cCx, y0 + 0.48, cz, cW, 0.96, d, 0xffffff, m.pokemonWhiteGloss)
    main.block(cCx, y0 + 0.99, cz, cW + 0.04, 0.06, d + 0.04, 0xffffff, m.pokemonScarlet)
    return
  }

  if (f.kind === 'onePieceLettersOne' || f.kind === 'onePieceLettersPiece') {
    // Iconic multi-colored 3D block letter plinths (O-N-E / P-I-E-C-E) w/ crisp front letter graphics + nautical comic strip!
    const isOne = f.kind === 'onePieceLettersOne'
    const colors = isOne
      ? [0xd82824, 0x246c38, 0xf0be1c]
      : [0xe87a1c, 0x1e4c92, 0xd84448, 0x3a4864, 0x24949c]
    const count = colors.length
    const gap = 0.26
    const bw = (w - gap * (count - 1)) / count
    for (let i = 0; i < count; i++) {
      const bx = f.x0 + bw / 2 + i * (bw + gap)
      main.block(bx, y0 + 0.5, cz, bw, 1.0, d - 0.16, colors[i], steel)
    }
    // Bold crisp front O N E / P I E C E letter display plaque on north corridor face!
    atlasHero.stamp(
      isOne ? '13f-onepiece-letters-one' : '13f-onepiece-letters-piece',
      cx,
      y0 + 0.5,
      f.z0 + 0.052,
      pi,
      { w: w - 0.16, h: 0.96 },
    )
    // Bright yellow top display table slab + vertical vintage parchment comic poster strip
    main.block(cx, y0 + 1.04, cz, w + 0.08, 0.08, d, 0xffffff, m.onePieceYellow)
    main.block(cx, y0 + 1.32, cz, w - 0.16, 0.46, 0.06, 0x5a3d24, pbr.walnut)
    atlasHero.stamp('13f-onepiece-wanted', cx, y0 + 1.32, cz - 0.056, pi, { w: Math.min(w - 0.24, 5.4), h: 0.42 })
    atlasHero.stamp('13f-onepiece-wanted', cx, y0 + 1.32, cz + 0.056, 0, { w: Math.min(w - 0.24, 5.4), h: 0.42 })
    return
  }

  if (f.kind === 'onePieceBackWall') {
    // Wall core [110.04, 111.00] + stocked nautical racks cleanly inside collider [109.60, 110.00] -> 0 visualBounds protrusion!
    main.block(cx, y0 + h / 2, f.z1 - 0.48, w, h, 0.96, 0xfaf8f2, pbr.matteWhiteCeiling)
    main.block(cx, y0 + h - 0.2, f.z1 - 0.48, w + 0.02, 0.36, 0.98, 0xffffff, m.onePieceYellow)
    const merchCols = [0xd82824, 0xf2c828, 0x2674cc, 0x2ea84a, 0xf08420, 0xf6f4ee]
    for (let i = 0; i < 6; i++) {
      const sx = f.x0 + 2.2 + i * ((w - 4.4) / 5)
      main.block(sx, y0 + 1.25, f.z0 + 0.34, 3.2, 2.5, 0.12, 0x422c1a, pbr.walnut)
      // Warm cream interior backing proud of walnut core so merchandise pops!
      detail.block(sx, y0 + 1.25, f.z0 + 0.255, 2.96, 2.32, 0.02, 0xf4eee0, pbr.matteWhiteCeiling)
      for (const [r, sy] of [0.65, 1.3, 1.95].entries()) {
        detail.block(sx, y0 + sy, f.z0 + 0.14, 3.0, 0.05, 0.2, 0xc89a64, pbr.warmOak)
        for (let k = 0; k < 5; k++) {
          const mx = sx - 1.12 + k * 0.56
          const col = merchCols[(i + r * 2 + k) % merchCols.length]
          detail.block(mx, y0 + sy + 0.18, f.z0 + 0.14, 0.34, 0.28, 0.18, col, steel, 0, 0, 0, r === 2 && k % 2 === 0 ? orbGeo : undefined)
        }
      }
    }
    return
  }

  if (f.kind === 'capcomPortalPost') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.capcomOak)
    return
  }

  if (f.kind === 'capcomStonePillar') {
    // Prominent dark-stone textured retail feature pillar w/ glowing screen & blonde-oak shelf base!
    main.block(cx, y0 + 0.42, cz, w, 0.84, d, 0xffffff, m.capcomOak)
    main.block(cx, y0 + 0.842 + (h - 0.842) / 2, cz, w - 0.24, h - 0.842, d - 0.24, 0xffffff, m.capcomStone)
    detail.block(cx, y0 + 2.02, f.z1 - 0.08, 1.48, 0.84, 0.04, 0x2674cc, glow)
    detail.block(cx, y0 + 2.02, f.z0 + 0.08, 1.48, 0.84, 0.04, 0x2674cc, glow)
    return
  }

  if (f.kind === 'capcomRetailIsland') {
    main.block(cx, y0 + 0.44, cz, w, 0.88, d, 0xffffff, m.capcomOak)
    main.block(cx, y0 + 0.91, cz, w + 0.04, 0.06, d + 0.04, 0xf6f4ee, pbr.matteWhiteCeiling)
    for (let i = 0; i < 4; i++) {
      const bx = f.x0 + 0.65 + i * ((w - 1.3) / 3)
      detail.block(bx, y0 + 1.16, cz, 0.42, 0.42, 0.36, [0x162a56, 0xe5b53b, 0xc83228, 0x2c68a4][i], steel)
    }
    return
  }

  if (f.kind === 'capcomCafeWall') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xf6f3eb, pbr.matteWhiteCeiling)
    main.block(cx, y0 + h - 0.16, cz, w + 0.02, 0.3, d + 0.02, 0xffffff, m.capcomOak)
    return
  }

  if (f.kind === 'capcomBanquette') {
    // Cobalt-blue banquette bench (#25488E) grounded along Capcom Cafe north wall!
    main.block(cx, y0 + 0.22, cz, w, 0.44, d, 0x22262e, pbr.darkCharcoalFrame)
    main.block(cx, y0 + 0.49, cz + 0.04, w, 0.1, d - 0.06, 0xffffff, m.capcomCobalt)
    main.block(cx, y0 + 0.78, f.z0 + 0.12, w, 0.48, 0.22, 0xffffff, m.capcomCobalt)
    return
  }

  if (f.kind === 'capcomCafeTable') {
    // Grounded blonde-oak Capcom Cafe table + twin cobalt-blue chairs (legs strictly at y0!)
    main.block(cx, y0 + 0.025, cz, 0.46, 0.05, 0.46, 0x222428, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
    main.block(cx, y0 + 0.39, cz, 0.08, 0.68, 0.08, 0x222428, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 0.745, cz, 0.88, 0.048, 0.76, 0xffffff, m.capcomOak)
    buildGroundedChair(detail, cx - 0.36, y0, cz + 0.56, 1, pbr.darkCharcoalFrame, 0xffffff, m.capcomCobalt)
    buildGroundedChair(detail, cx + 0.36, y0, cz + 0.56, 1, pbr.darkCharcoalFrame, 0xffffff, m.capcomCobalt)
    return
  }

  if (f.kind === 'capcomCafeCounter') {
    // Recessed to south front half [93.4, 94.2] so food staff at z=92.98 stands cleanly behind!
    const cD = 0.78
    const cCz = f.z1 - cD / 2
    main.block(cx, y0 + 0.48, cCz, w, 0.96, cD, 0xffffff, m.capcomOak)
    main.block(cx, y0 + 0.99, cCz, w + 0.04, 0.06, cD + 0.04, 0xf8f6f0, pbr.matteWhiteCeiling)
    return
  }

  if (f.kind === 'hpPortalPost') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.hpMahogany)
    return
  }

  if (f.kind === 'hpBookcaseWall') {
    // Dark mahogany Gothic-arched wall bookcases w/ starry midnight-navy arched niches & red-brick pilasters!
    const isEast = f.front === 'east'
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.hpMahogany)
    const span = isEast ? d : w
    const bays = Math.max(3, Math.floor(span / 3.4))
    const bw = span / bays
    for (let i = 0; i <= bays; i++) {
      const off = -span / 2 + i * bw
      const px = isEast ? f.x1 - 0.14 : cx + off
      const pz = isEast ? cz + off : f.z0 + 0.14
      main.block(px, y0 + 2.0, pz, isEast ? 0.34 : 0.48, 4.0, isEast ? 0.48 : 0.34, 0xffffff, m.hpBrick)
    }
    for (let i = 0; i < bays; i++) {
      const off = -span / 2 + (i + 0.5) * bw
      const bx = isEast ? f.x1 - 0.08 : cx + off
      const bz = isEast ? cz + off : f.z0 + 0.08
      const vw = bw - 0.68
      // Starry midnight-navy recessed gothic alcove + warm brass-lit oak shelves (proud of mahogany core -> 0 coplanar!)
      main.block(bx + (isEast ? 0.11 : 0), y0 + 2.1, bz + (isEast ? 0 : -0.11), isEast ? 0.05 : vw, 2.8, isEast ? vw : 0.05, 0xffffff, m.hpMidnightCeiling)
      detail.block(bx + (isEast ? 0.16 : 0), y0 + 3.44, bz + (isEast ? 0 : -0.16), isEast ? 0.036 : vw - 0.2, 0.03, isEast ? vw - 0.2 : 0.036, 0xffe29c, glow)
      for (const sy of [1.15, 1.75, 2.35]) {
        detail.block(bx + (isEast ? 0.24 : 0), y0 + sy, bz + (isEast ? 0 : -0.24), isEast ? 0.2 : vw - 0.14, 0.05, isEast ? vw - 0.14 : 0.2, 0xffffff, m.hpMahogany)
        detail.block(bx + (isEast ? 0.24 : 0), y0 + sy + 0.14, bz + (isEast ? 0 : -0.24), isEast ? 0.14 : vw * 0.4, 0.22, isEast ? vw * 0.4 : 0.14, i % 2 === 0 ? 0x8e2428 : 0x204884, steel)
      }
    }
    return
  }

  if (f.kind === 'hpWinterTree') {
    // Festive December 15 Harry Potter winter pine tree centerpiece (from 13f_lucua_south_harry_potter_mahoudokoro_202611.webp!)
    main.block(cx, y0 + 0.26, cz, 0.86, 0.52, 0.86, 0xffffff, m.hpMahogany, 0, 0, 0, cylGeo)
    main.block(cx, y0 + 1.12, cz, 2.0, 1.28, 2.0, 0x2d5446, steel, 0, 0, 0, coneGeo)
    main.block(cx, y0 + 1.94, cz, 1.56, 1.12, 1.56, 0x356252, steel, 0, 0, 0, coneGeo)
    main.block(cx, y0 + 2.66, cz, 1.04, 0.92, 1.04, 0x3d705e, steel, 0, 0, 0, coneGeo)
    detail.block(cx, y0 + 3.22, cz, 0.26, 0.26, 0.26, 0xffe48c, glow, 0.3, 0.3, 0.3, octGeo)
    // Warm golden ornament baubles encircling the winter tree
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * pi * 2
      detail.block(cx + Math.cos(a) * 0.72, y0 + 1.24 + (k % 3) * 0.44, cz + Math.sin(a) * 0.72, 0.14, 0.14, 0.14, k % 2 === 0 ? 0xffdc80 : 0xc8322c, k % 2 === 0 ? glow : steel, 0, 0, 0, orbGeo)
    }
    return
  }

  if (f.kind === 'hpDecorTable') {
    // Grounded dark-mahogany Hogwarts display table w/ brass-trimmed gift trunks & vintage wizarding poster easel!
    for (const lx of [f.x0 + 0.24, f.x1 - 0.24]) {
      for (const lz of [f.z0 + 0.2, f.z1 - 0.2]) {
        main.block(lx, y0 + 0.4, lz, 0.09, 0.8, 0.09, 0xffffff, m.hpMahogany)
      }
    }
    main.block(cx, y0 + 0.84, cz, w - 0.06, 0.08, d - 0.06, 0xffffff, m.hpMahogany)
    // Stacked antique burgundy/gold/navy gift trunks & brass candle lamp
    detail.block(cx - 0.72, y0 + 1.04, cz, 0.64, 0.32, 0.48, 0x7c1c24, steel)
    detail.block(cx + 0.1, y0 + 1.02, cz, 0.58, 0.28, 0.46, 0x1c2f58, steel)
    detail.block(cx + 0.86, y0 + 1.06, cz, 0.26, 0.36, 0.26, 0xc8a464, pbr.brushedBronze, 0, 0, 0, cylGeo)
    if (f.id === '13f-hp-tbl-w') {
      // Standing framed ornament poster board right beside table
      main.block(f.x1 - 0.56, y0 + 1.56, f.z0 + 0.14, 1.18, 1.54, 0.08, 0xffffff, m.hpMahogany)
      atlas13f.stamp('13f-hp-poster', f.x1 - 0.56, y0 + 1.56, f.z0 + 0.072, pi)
    }
    return
  }

  if (f.kind === 'hpWandCounter') {
    // Recessed to front half [106.0, 106.9] so staff at z=107.42 stands cleanly behind!
    const cD = 0.88
    const cCz = f.z0 + cD / 2
    main.block(cx, y0 + 0.48, cCz, w, 0.96, cD, 0xffffff, m.hpMahogany)
    main.block(cx, y0 + 0.99, cCz, w + 0.04, 0.06, cD + 0.04, 0xd4aa5a, pbr.brushedBronze)
    main.block(cx, y0 + 1.14, cCz, w - 0.14, 0.24, cD - 0.16, 0xd4eaf4, pbr.clearGlass)
    detail.block(cx, y0 + 1.24, cCz, w - 0.32, 0.022, 0.03, 0xffe49c, glow)
    return
  }

  if (f.kind === 'popMartBackWall') {
    // High-fashion minimal pure-white gallery wall w/ red POP MART box logo & illuminated blind-box niches!
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xffffff, m.popMartWhite)
    atlas13f.stamp('13f-popmart-logo', cx, y0 + 3.45, f.z1 + 0.028, 0)
    const pastel = [0xf4a8c4, 0x8cd0f2, 0xf8e084, 0x9ce0c4, 0xc4a8f2]
    for (let i = 0; i < 6; i++) {
      const nx = f.x0 + 2.2 + i * ((w - 4.4) / 5)
      for (const sy of [0.95, 1.65, 2.35]) {
        detail.block(nx, y0 + sy, f.z1 + 0.08, 2.4, 0.04, 0.22, 0xfafafa, m.popMartWhite)
        detail.block(nx, y0 + sy + 0.16, f.z1 + 0.1, 0.28, 0.28, 0.24, pastel[(i + Math.round(sy)) % 5], steel)
      }
    }
    return
  }

  if (f.kind === 'popMartSculpturePlinth') {
    // Sculptural matte-dark & pearl-iridescent art-toy centerpiece monolith under gallery spotlights!
    main.block(cx, y0 + 0.44, cz, 2.8, 0.88, 2.4, 0xffffff, m.popMartWhite, 0, 0, 0, heroCylGeo)
    detail.block(cx, y0 + 0.9, cz, 2.84, 0.04, 2.44, 0xe60012, m.nintendoRed, 0, 0, 0, discGeo)
    // Abstract minimalist glossy designer art-toy bust (matte-black helmeted sphere + twin pearl ear-orbs!)
    detail.block(cx, y0 + 1.32, cz, 0.78, 0.76, 0.74, 0x1e2026, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
    detail.block(cx, y0 + 1.98, cz, 0.92, 0.88, 0.88, 0xf6f4f8, m.popMartWhite, 0, 0, 0, orbGeo)
    detail.block(cx - 0.56, y0 + 2.26, cz, 0.42, 0.42, 0.42, 0x1e2026, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
    detail.block(cx + 0.56, y0 + 2.26, cz, 0.42, 0.42, 0.42, 0x1e2026, pbr.darkCharcoalFrame, 0, 0, 0, orbGeo)
    return
  }

  if (f.kind === 'popMartTable') {
    main.block(cx, y0 + 0.46, cz, w, 0.92, d, 0xffffff, m.popMartWhite)
    for (let i = 0; i < 4; i++) {
      const bx = f.x0 + 0.55 + i * ((w - 1.1) / 3)
      detail.block(bx, y0 + 1.04, cz, 0.36, 0.24, 0.36, [0xf4a8c4, 0x8cd0f2, 0xf8e084, 0xe60012][i], steel)
    }
    return
  }

  if (f.kind === 'tomicaShelf') {
    main.block(cx, y0 + 0.24, cz, w, 0.48, d, 0xf6f6f4, m.pokemonWhiteGloss)
    main.block(cx, y0 + 0.98, cz, w - 0.14, 1.18, 0.16, 0xd8dce0, pbr.brushedAluminum)
    for (const sy of [0.76, 1.16, 1.52]) {
      detail.block(cx, y0 + sy, cz, w - 0.12, 0.04, d - 0.18, 0xfafaf8, m.pokemonWhiteGloss)
      for (let i = 0; i < 4; i++) {
        const bx = f.x0 + 0.45 + i * ((w - 0.9) / 3)
        detail.block(bx, y0 + sy + 0.1, cz, 0.28, 0.14, 0.46, [0xe02028, 0x1864c8, 0xf5c818, 0x2ea84a][i], steel)
      }
    }
    return
  }

  if (f.kind === 'tomicaDioramaTable') {
    // Bright blue-track Plarail spiral train diorama play table (13f_lucua_south_tomica_corridor_202611.jpg!)
    main.block(cx, y0 + 0.44, cz, w, 0.88, d, 0xf8f8f6, m.pokemonWhiteGloss)
    main.block(cx, y0 + 0.9, cz, w + 0.04, 0.05, d + 0.04, 0x1664c4, steel)
    // Iconic sky-blue Plarail elevated circular track ring + yellow bridge piers + colorful toy trains!
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * pi * 2
      const tx = cx + Math.cos(a) * 1.12
      const tz = cz + Math.sin(a) * 1.12
      detail.block(tx, y0 + 1.06, tz, 0.14, 0.28, 0.14, 0xf5c818, m.onePieceYellow)
      detail.block(tx, y0 + 1.22, tz, 0.64, 0.05, 0.22, 0x1c8ce8, steel, -a + halfPi)
    }
    detail.block(cx + 1.12, y0 + 1.32, cz, 0.18, 0.16, 0.56, 0xe02028, m.pokemonScarlet)
    detail.block(cx - 1.12, y0 + 1.32, cz, 0.18, 0.16, 0.56, 0x2ea84a, steel)
    return
  }

  if (f.kind === 'tomicaCounter') {
    // Recessed to south front half [74.0, 74.8] so staff at z=73.58 stands cleanly behind!
    const cD = 0.78
    const cCz = f.z1 - cD / 2
    main.block(cx, y0 + 0.48, cCz, w, 0.96, cD, 0xf8f8f6, m.pokemonWhiteGloss)
    main.block(cx, y0 + 0.99, cCz, w + 0.04, 0.06, cD + 0.04, 0xe02028, m.pokemonScarlet)
    return
  }

  if (f.kind === 'infoDesk13f') {
    // Crisp ? Info kiosk recessed to front [94.8, 95.8] so staff at z=96.58 stands cleanly behind!
    const cD = 0.96
    const cCz = f.z0 + cD / 2
    main.block(cx, y0 + 0.5, cCz, w, 1.0, cD, 0xf6f5f0, pbr.matteWhiteCeiling)
    main.block(cx, y0 + 1.03, cCz, w + 0.04, 0.06, cD + 0.04, 0xffffff, m.lucuaOrangeTrim)
    // Crisp overhead ? Information sign
    main.block(cx, y0 + 3.45, cCz, 2.3, 0.48, 0.12, 0x222428, pbr.darkCharcoalFrame)
    detail.block(cx - 0.8, y0 + 4.02, cCz, 0.03, 0.7, 0.03, 0xffffff, pbr.brushedAluminum)
    detail.block(cx + 0.8, y0 + 4.02, cCz, 0.03, 0.7, 0.03, 0xffffff, pbr.brushedAluminum)
    atlas13f.stamp('13f-info-badge', cx, y0 + 3.45, cCz - 0.086, pi)
    atlas13f.stamp('13f-info-badge', cx, y0 + 3.45, cCz + 0.086, 0)
    return
  }

  if (f.kind === 'coinLockers13f') {
    main.block(cx, y0 + h / 2, cz, w, h, d, 0xe4e6ea, pbr.brushedAluminum)
    main.block(cx, y0 + h - 0.12, cz, w + 0.02, 0.22, d + 0.02, 0xffffff, m.lucuaOrangeTrim)
    for (let c = 0; c < 5; c++) {
      const lx = f.x0 + 0.36 + c * ((w - 0.72) / 4)
      detail.block(lx, y0 + 1.02, f.z0 - 0.015, 0.48, 1.72, 0.02, 0x363a42, pbr.darkCharcoalFrame)
    }
    return
  }

  if (f.kind === 'eventSpacePlinth') {
    main.block(cx, y0 + 0.42, cz, w, 0.84, d, 0xf8f7f2, pbr.matteWhiteCeiling)
    main.block(cx, y0 + 0.87, cz, w + 0.04, 0.06, d + 0.04, 0xffffff, m.lucuaOrangeTrim)
    // Grounded low promotional sign stand cleanly on top of plinth (100% clear of 13F->14F South escalator truss!)
    main.block(cx, y0 + 1.18, cz, 2.5, 0.54, 0.08, 0xfafaf8, pbr.matteWhiteCeiling)
    atlas13f.stamp('13f-event-space', cx, y0 + 1.18, cz - 0.066, pi, { w: 2.4, h: 0.48 })
    atlas13f.stamp('13f-event-space', cx, y0 + 1.18, cz + 0.066, 0, { w: 2.4, h: 0.48 })
  }
}

// ----------------------------------------------------------------------------
// 8. Public Scene Builder Entrypoint (Exactly 3 Packed OscSignAtlas Sheets!)
// ----------------------------------------------------------------------------

export function lucuaSouth1213Art(scene: T.Scene): (p: Pos) => void {
  const updaters: ((p: Pos) => void)[] = []

  // Strictly 3 packed OscSignAtlas sheets (<= 3 budget; each <= 2048 x 1600, FrontSide, 1 draw call!)
  const atlas12f = new OscSignAtlas({
    name: 'LUCUA South 12F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 140,
    theme: 'osc',
  })
  const atlas13f = new OscSignAtlas({
    name: 'LUCUA South 13F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 140,
    theme: 'osc',
  })
  const atlasHero = new OscSignAtlas({
    name: 'LUCUA South 13F Flagship & Nexus Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 155,
    theme: 'osc',
  })

  // --- Register Inline Shop Fascias ---
  for (const s of lucuaSouth1213Shops) {
    const atlas = s.y === 45 ? atlas12f : atlas13f
    const wX = s.x1 - s.x0
    const wZ = s.z1 - s.z0
    const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
    for (const face of faces) {
      const span = face === 'north' || face === 'south' ? wX : wZ
      const signW = Math.max(2.6, Math.min(5.8, span - 0.6))
      const signH = 0.58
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

  // --- Register 12F Hero, Hoarding & Guide Panels ---
  atlas12f
    .addPanel('12f-jump-ribbon', 6.0, 0.54, drawJumpRibbon, { texts: ['JUMP SHOP'] })
    .addPanel('12f-jump-hero', 3.8, 0.72, drawJumpHeroSign, {
      texts: ['JUMP SHOP', 'OSAKA UMEDA', 'LUCUA SOUTH 12F'],
    })
    .addPanel('12f-sunsun-hero', 6.2, 0.78, drawPuppetSunsunHero, {
      texts: ['PUPPET SUNSUN', 'STORE'],
    })
    .addPanel('12f-starwars-monolith', 6.8, 2.2, drawStarWarsMonolith, {
      texts: ['STAR', 'WARS'],
    })
    .addPanel(
      '12f-starwars-header',
      5.2,
      0.52,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'STAR WARS STORE',
          sub: 'BY BENELIC · LUCUA SOUTH 12F',
          bg: '#16181e',
          fg: '#ffffff',
          subColor: '#8ceeff',
          accent: '#68e2ff',
        }),
      { texts: ['STAR WARS STORE', 'BY BENELIC'] },
    )
    .addPanel('12f-lego-drum', 2.18, 0.82, drawLegoDrumPanel, { texts: ['LEGO'] })
    .addPanel(
      '12f-lego-pickbuild',
      4.4,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'LEGO Store  ·  PICK & BUILD',
          sub: 'レゴ®ストア 大阪梅田',
          bg: '#202226',
          fg: '#ffffff',
          subColor: '#f6c916',
          accent: '#f6c916',
        }),
      { texts: ['LEGO Store', 'PICK & BUILD'] },
    )
    .addPanel('12f-ultraman-hero', 5.8, 0.74, drawUltramanHero, { texts: ['ULTRAMAN STORE'] })
    .addPanel('12f-coming-soon-teaser', 3.2, 1.36, drawComingSoonTeaser, {
      texts: ['LUCUA SOUTH 12F', 'coming soon'],
    })
    .addPanel(
      '12f-guide-monolith',
      1.04,
      1.48,
      (c, w, h) =>
        drawFloorGuide1213(c, w, h, '12F', 'キャラクターズワールド', 'JUMP · LEGO · STAR WARS · SUNSUN', [
          'JUMP SHOP (中央)',
          'PUPPET SUNSUN STORE (北東)',
          'NARUMIYA HAPPY PARK (北中央)',
          'STAR WARS STORE (西)',
          'レゴ®ストア / MINECRAFT (南西)',
          'ULTRAMAN / 刀剣乱舞万屋本舗 (東)',
        ]),
      { texts: ['LUCUA SOUTH', '12F', 'FLOOR GUIDE', 'JUMP SHOP', 'LEGO', 'STAR WARS'] },
    )

  // --- Register 13F Corridor, Shop & Guide Panels ---
  atlas13f
    .addPanel('13f-corridor-blade', 2.6, 0.52, drawLucua13fCorridorBlade, {
      texts: ['LUCUA', 'キャラクターズワールド'],
    })
    .addPanel('13f-onepiece-fascia', 6.2, 0.64, drawOnePieceFascia, {
      texts: ['MUGIWARA STORE', 'ONE PIECE 麦わらストア'],
    })
    .addPanel(
      '13f-capcom-fascia',
      5.4,
      0.58,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'CAPCOM STORE & CAFE UMEDA',
          sub: 'カプコンストア＆カフェ ウメダ',
          bg: '#162a56',
          fg: '#e5b53b',
          subColor: '#ffffff',
          accent: '#e5b53b',
        }),
      { texts: ['CAPCOM STORE & CAFE UMEDA', 'カプコンストア＆カフェ ウメダ'] },
    )
    .addPanel(
      '13f-capcom-cafe',
      3.6,
      0.5,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'CAPCOM CAFE',
          sub: 'DINING LOUNGE · UMEDA',
          bg: '#162a56',
          fg: '#ffffff',
          subColor: '#e5b53b',
          accent: '#e5b53b',
        }),
      { texts: ['CAPCOM CAFE'] },
    )
    .addPanel(
      '13f-hp-fascia',
      6.0,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ハリー・ポッター  マホウドコロ',
          sub: 'Harry Potter Mahoudokoro · WIZARDING WORLD',
          bg: '#1c2b4a',
          fg: '#f2d080',
          subColor: '#e8e2d4',
          accent: '#c8a45c',
        }),
      { texts: ['ハリー・ポッター マホウドコロ', 'Harry Potter Mahoudokoro'] },
    )
    .addPanel('13f-hp-poster', 1.12, 1.48, drawHpPoster, {
      texts: ['MAHOUDOKORO', 'WINTER COLLECTION'],
    })
    .addPanel('13f-popmart-logo', 4.4, 0.62, drawPopMartHeader, {
      texts: ['POP MART', 'HELLO LUCUA SOUTH'],
    })
    .addPanel('13f-tomica-fascia', 4.8, 0.68, drawTomicaHeader, {
      texts: ['トミカ', 'プラレール', 'TOMICA PLARAIL SHOP'],
    })
    .addPanel(
      '13f-event-space',
      2.4,
      0.48,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'イベントスペース',
          sub: 'LUCUA SOUTH 13F EVENT SPACE',
          bg: '#ffffff',
          fg: '#222428',
          subColor: '#e85a1c',
          accent: '#e85a1c',
        }),
      { texts: ['イベントスペース', 'EVENT SPACE'] },
    )
    .addPanel(
      '13f-info-badge',
      2.2,
      0.44,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '?  インフォメーション',
          sub: 'INFORMATION · COIN LOCKERS',
          bg: '#222428',
          fg: '#ffffff',
          subColor: '#ff9048',
          accent: '#e85a1c',
        }),
      { texts: ['インフォメーション', 'INFORMATION'] },
    )
    .addPanel(
      '13f-guide-monolith',
      1.04,
      1.48,
      (c, w, h) =>
        drawFloorGuide1213(c, w, h, '13F', 'キャラクターズワールド', 'NINTENDO · POKEMON · HARRY POTTER', [
          'Nintendo OSAKA (南東・展望)',
          'ポケモンセンターオーサカ (北東)',
          'ONE PIECE 麦わらストア (南中央)',
          'カプコンストア＆カフェ (西扶梯南)',
          'ハリー・ポッター マホウドコロ (南西)',
          'POP MART (北西) / SQUARE ENIX NEXUS (12/23)',
        ]),
      { texts: ['LUCUA SOUTH', '13F', 'FLOOR GUIDE', 'Nintendo OSAKA', 'POP MART'] },
    )

  // --- Register 13F High-Res Hero & SQUARE ENIX NEXUS Obsidian Hoarding Panels ---
  atlasHero
    .addPanel('13f-nintendo-pill', 2.16, 1.12, drawNintendoPillHero, {
      texts: ['Nintendo', 'OSAKA'],
    })
    .addPanel(
      '13f-nintendo-gallery',
      5.6,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'Nintendo OSAKA',
          sub: 'ニンテンドーオオサカ · OFFICIAL FLAGSHIP STORE',
          bg: '#ffffff',
          fg: '#e60012',
          subColor: '#222428',
          accent: '#e60012',
        }),
      { texts: ['Nintendo OSAKA', 'ニンテンドーオオサカ'] },
    )
    .addPanel('13f-pokemon-wall', 6.4, 1.85, drawPokemonWallBanner, {
      texts: ['Pokémon Center OSAKA', 'ポケモンセンターオーサカ'],
    })
    .addPanel(
      '13f-pokemon-header',
      5.4,
      0.64,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'Pokémon Center OSAKA',
          sub: 'ポケモンセンターオーサカ · LUCUA SOUTH 13F',
          bg: '#ffffff',
          fg: '#1f2228',
          subColor: '#6a2c91',
          accent: '#e51c23',
        }),
      { texts: ['Pokémon Center OSAKA', 'ポケモンセンターオーサカ'] },
    )
    .addPanel('13f-onepiece-wanted', 5.4, 0.42, drawOnePieceWantedStrip, {
      texts: ['GRAND LINE', 'ADVENTURE'],
    })
    .addPanel(
      '13f-onepiece-letters-one',
      6.24,
      0.96,
      (c, w, h) => drawOnePieceBlockLetters(c, w, h, ['O', 'N', 'E'], ['#d82824', '#246c38', '#f0be1c']),
      { texts: ['ONE'] },
    )
    .addPanel(
      '13f-onepiece-letters-piece',
      9.04,
      0.96,
      (c, w, h) =>
        drawOnePieceBlockLetters(
          c,
          w,
          h,
          ['P', 'I', 'E', 'C', 'E'],
          ['#e87a1c', '#1e4c92', '#d84448', '#3a4864', '#24949c'],
        ),
      { texts: ['PIECE'] },
    )
    .addPanel(
      '13f-sqex-nexus-main',
      4.8,
      2.16,
      (c, w, h) => drawSquareEnixNexusHoarding(c, w, h, true),
      { texts: ['OFFICIAL GOODS SHOP', 'SQUARE ENIX NEXUS', '2026.12.23 OPEN', 'COMING SOON'] },
    )
    .addPanel(
      '13f-sqex-nexus-side',
      2.4,
      1.6,
      (c, w, h) => drawSquareEnixNexusHoarding(c, w, h, false),
      { texts: ['SQUARE ENIX NEXUS', '2026.12.23 OPEN', 'COMING SOON'] },
    )

  // --- Register All 8 Paired Escalator Blades Across atlas12f & atlas13f ---
  const escAtlasForY = (y: 39 | 45 | 51 | 56): OscSignAtlas => (y <= 45 ? atlas12f : atlas13f)

  // Shared reverse-face floor markers (1 per floor -> saves atlas area!)
  atlas12f.addPanel(
    'esc-back-11F',
    2.48,
    0.44,
    (c, w, h) => drawLucuaEscBlade(c, w, h, '11F', 'ルクア サウス キャラクターズワールド', 'LUCUA South 11F · Chiikawa · Sanrio', 'down'),
    { texts: ['11F', 'ルクア サウス'] },
  )
  atlas12f.addPanel(
    'esc-back-12F',
    2.48,
    0.44,
    (c, w, h) => drawLucuaEscBlade(c, w, h, '12F', 'ルクア サウス キャラクターズワールド', 'LUCUA South 12F · JUMP · LEGO · STAR WARS', 'up'),
    { texts: ['12F', 'ルクア サウス'] },
  )
  atlas13f.addPanel(
    'esc-back-13F',
    2.48,
    0.44,
    (c, w, h) => drawLucuaEscBlade(c, w, h, '13F', 'ルクア サウス キャラクターズワールド', 'LUCUA South 13F · Pokemon · Nintendo', 'up'),
    { texts: ['13F', 'ルクア サウス'] },
  )
  atlas13f.addPanel(
    'esc-back-14F',
    2.48,
    0.44,
    (c, w, h) => drawLucuaEscBlade(c, w, h, '14F', 'ルクア サウス ダイニング', 'LUCUA South Dining · Restaurants', 'up'),
    { texts: ['14F', 'ルクア サウス ダイニング'] },
  )

  for (const e of lucuaSouth1213Escalators) {
    const lowAtlas = escAtlasForY(e.fromY)
    const upAtlas = escAtlasForY(e.toY)
    lowAtlas.addPanel(
      `esc-${e.id}-up`,
      2.48,
      0.44,
      (c, w, h) => drawLucuaEscBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up'),
      { texts: [e.toFloor, e.upJp, e.upEn] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-down`,
      2.48,
      0.44,
      (c, w, h) => drawLucuaEscBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down'),
      { texts: [e.fromFloor, e.downJp, e.downEn] },
    )
  }

  // --- Build Scene Groups & Batches per Floor ---
  const makeFloor = (labelName: string) => {
    const mainGroup = new T.Group()
    mainGroup.name = `${labelName} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `${labelName} Details`
    scene.add(mainGroup, detailGroup)
    return { mainGroup, detailGroup, main: new Batch(mainGroup), detail: new Batch(detailGroup) }
  }

  const floor12 = makeFloor('LUCUA South 12F')
  const floor13 = makeFloor('LUCUA South 13F')

  const floorPackByY: Record<Lucua1213FloorY, ReturnType<typeof makeFloor>> = {
    45: floor12,
    51: floor13,
  }

  for (const y of LUCUA_1213_FLOORS) {
    const pack = floorPackByY[y]
    const atlas = y === 45 ? atlas12f : atlas13f
    buildFloorInlays1213(pack.main, y)
    buildCeilingAndLighting1213(pack.mainGroup, pack.main, pack.detail, y)
    for (const s of lucuaSouth1213Shops) {
      if (s.y === y) buildInlineShop1213(pack.main, pack.detail, atlas, s)
    }
    for (const f of lucuaSouth1213Fixtures) {
      if (f.y === y) buildFixture1213(pack.main, pack.detail, atlas12f, atlas13f, atlasHero, f)
    }
  }

  // Hero showpiece overhead portals, chandeliers & corridor blades
  build12fHeroPortals(floor12.main, floor12.detail, atlas12f)
  build13fHeroPortals(floor13.main, floor13.detail, atlas13f, atlasHero)

  // All 8 paired escalators (11F->12F, 12F->13F, & 13F->14F East/South dock!)
  const ceilYByFloor: Record<39 | 45 | 51 | 56, number> = {
    39: 44.48,
    45: LUCUA_1213_CEILINGS[45].underside,
    51: LUCUA_1213_CEILINGS[51].underside,
    56: 59.657,
  }
  const batchForEscY = (y: 39 | 45 | 51 | 56): Batch => (y <= 45 ? floor12.main : floor13.main)

  for (const e of lucuaSouth1213Escalators) {
    buildEscalator1213(
      batchForEscY(e.fromY),
      batchForEscY(e.toY),
      e,
      ceilYByFloor[e.fromY],
      ceilYByFloor[e.toY],
      escAtlasForY(e.fromY),
      escAtlasForY(e.toY),
    )
  }

  // Finish Batches, Flush All 3 Packed Atlases & Attach Strict oscFloorVisibility!
  floor12.main.finish(105)
  floor12.detail.finish(70)
  atlas12f.flush(floor12.mainGroup, 105)
  updaters.push(
    oscFloorVisibility({
      floorY: LUCUA_12F_Y,
      x0: -63.0,
      x1: 59.0,
      z0: 63.0,
      z1: 120.0,
      pad: 65,
      dy: 6.4,
      detailPad: 45,
      detailDy: 5.2,
    }).attach(floor12.mainGroup, floor12.detailGroup),
  )

  floor13.main.finish(105)
  floor13.detail.finish(70)
  atlas13f.flush(floor13.mainGroup, 105)
  atlasHero.flush(floor13.mainGroup, 105)
  updaters.push(
    oscFloorVisibility({
      floorY: LUCUA_13F_Y,
      x0: -63.0,
      x1: 59.0,
      z0: 63.0,
      z1: 120.0,
      pad: 65,
      dy: 5.6,
      detailPad: 45,
      detailDy: 4.5,
    }).attach(floor13.mainGroup, floor13.detailGroup),
  )

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}
