import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import type { Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import { steps70, steps71 } from '../../station/southPlazaLayout.ts'
import {
  drawOscFascia,
  OSC_PALETTE,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import {
  DAIMARU_1F_Y,
  DAIMARU_B1_CEIL_WORLD_Y,
  DAIMARU_B1_EAST_POLY,
  DAIMARU_B1_STARBUCKS_BOUNDS,
  DAIMARU_B1_WEST_BOUNDS,
  DAIMARU_B1_Y,
  DAIMARU_B2_BOUNDS,
  DAIMARU_B2_CEIL_WORLD_Y,
  DAIMARU_B2_Y,
  YAMADA_ZONE_SPLIT_X,
  daimaruB1EastFixtures,
  daimaruB1StarbucksFixtures,
  daimaruB1WestFixtures,
  daimaruB2Fixtures,
  daimaruBasementEscalators,
  daimaruBasementPerimeterWalls,
  eastDeliMaxX,
  escalatorWellBox,
  subtractRects,
  type Bounds2D,
  type DaimaruB2FixtureSpec,
  type DaimaruBasementEscSpec,
} from './daimaruBasementLayout.ts'

// ============================================================================
// Phase 3 — Daimaru Umeda B2F (2026-12-12 ヤマダストアー大阪 梅田店) &
//           B1F ごちそうパラダイス (West Sweets, East Deli/Bakery, East Lift/
//           Starbucks Reserve Lobby) + 5 Paired B2F–1F Escalator Wells & Blades.
//
// 4K Performance, VRAM & Quality Guarantees:
//   - 3 packed OscSignAtlas sheets (<= 2048 x 1600, FrontSide, <= 12% aspect err,
//     1 draw call per atlas via stamp() + flush(), zero CJK in en, zero bare 36-46/56-58).
//   - Strict per-floor oscFloorVisibility(dy=4.8, detailDy=3.6) culling so hidden
//     floors retire cleanly from static VRAM.
//   - Cached procedural PBR materials cleanly disposed via onResetArt().
//   - Zero floating furniture legs (every leg/plinth grounded at local y = 0),
//     zero uncollided body-height props, zero coplanar overlaps.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 18)

// Palette tokens calibrated to 2026-12 Yamada Store & 2026-04/05 Gochiso Paradise photos
const yamadaNavy = 0x1a2b49
const yamadaNavyTileHex = 0x182742
const yamadaGreige = 0xcdc2b2
const yamadaEspresso = 0x4a3e37
const gochiparaSlate = 0x3a3e44
const gochiparaIndigo = 0x24324c
const starbucksGreenHex = 0x1f3c33
const starbucksCopperHex = 0xa8643c

// ----------------------------------------------------------------------------
// 1. Lazily-Cached Procedural PBR Materials (Disposed cleanly on onResetArt)
// ----------------------------------------------------------------------------
interface DaimaruBasementMats {
  readonly yamadaStripedCeil: T.MeshStandardMaterial
  readonly yamadaNavyTile: T.MeshStandardMaterial
  readonly yamadaOakSlat: T.MeshStandardMaterial
  readonly yamadaRippleSteel: T.MeshStandardMaterial
  readonly yamadaCocoaTile: T.MeshStandardMaterial
  readonly yamadaCoffeeBrownTile: T.MeshStandardMaterial
  readonly yamadaTerracottaTile: T.MeshStandardMaterial
  readonly yamadaGreigeCeil: T.MeshStandardMaterial
  readonly gochiparaWhiteMarble: T.MeshStandardMaterial
  readonly gochiparaRefexMirror: T.MeshStandardMaterial
  readonly gochiparaCharcoalSoffit: T.MeshStandardMaterial
  readonly gochiparaEastBrick: T.MeshStandardMaterial
  readonly gochiparaPatchworkStone: T.MeshStandardMaterial
  readonly starbucksForestGreen: T.MeshStandardMaterial
  readonly starbucksCopper: T.MeshStandardMaterial
}

let cachedMats: DaimaruBasementMats | null = null

function makeNavyStripeTex() {
  const tex = canvas(256, 256, (c) => {
    // Deep navy (#1a2b49) & matte white (#f0ece4) alternating ceiling stripes
    c.fillStyle = '#f0ece4'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#1a2b49'
    c.fillRect(0, 0, 128, 256)
    // Subtle crisp ceiling panel seam
    c.fillStyle = 'rgba(20, 28, 42, 0.2)'
    c.fillRect(126, 0, 4, 256)
    c.fillRect(0, 127, 256, 2)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(36, 22)
  return tex
}

function makeGlazedSquareTileTex(seed: number, baseHex: string, groutRgba: string, highlightRgba: string) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = baseHex
    c.fillRect(0, 0, 256, 256)
    const cells = 8
    const step = 256 / cells
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        c.fillStyle = rng() < 0.35 ? highlightRgba : 'rgba(0,0,0,0.06)'
        c.fillRect(col * step + 2, r * step + 2, step - 4, step - 4)
        // Subtle glossy tile bevel highlight along top/left edge
        c.fillStyle = 'rgba(255,255,255,0.08)'
        c.fillRect(col * step + 2, r * step + 2, step - 4, 2)
      }
    }
    c.fillStyle = groutRgba
    for (let i = 0; i <= cells; i++) {
      const p = Math.round(i * step)
      c.fillRect(0, p - 1, 256, 2.2)
      c.fillRect(p - 1, 0, 2.2, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

function makeWhiteOakSlatTex() {
  const rng = random(20261212)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#b88f5c'
    c.fillRect(0, 0, 256, 256)
    const planks = 8
    const ph = 256 / planks
    const shades = ['#be9662', '#b38956', '#c59d6a', '#ab814e']
    for (let i = 0; i < planks; i++) {
      c.fillStyle = shades[i % shades.length]
      c.fillRect(0, i * ph + 1, 256, ph - 2)
      // Horizontal wood grain streaks
      for (let k = 0; k < 10; k++) {
        c.fillStyle = k % 2 === 0 ? 'rgba(96, 62, 28, 0.16)' : 'rgba(238, 212, 170, 0.14)'
        c.fillRect(0, i * ph + 3 + rng() * (ph - 6), 256, 1.4)
      }
      c.fillStyle = 'rgba(62, 42, 20, 0.45)'
      c.fillRect(0, i * ph, 256, 2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeWaterRippleSteelTex() {
  const rng = random(20261215)
  const tex = canvas(256, 256, (c) => {
    // Seamless periodic metallic stainless base (identical at x=0 and x=256 -> zero vertical seam!)
    for (let x = 0; x < 256; x += 2) {
      const wave = 0.5 + 0.5 * Math.cos((x / 256) * pi * 2)
      const v = Math.round(154 + wave * 42)
      c.fillStyle = `rgb(${v - 4},${v},${v + 6})`
      c.fillRect(x, 0, 2, 256)
    }
    // Wrapped hammered specular water-ripple pockets (seamlessly tiled across 0/256!)
    for (let i = 0; i < 64; i++) {
      const x = rng() * 256
      const y = rng() * 256
      const rx = 14 + rng() * 24
      const ry = 8 + rng() * 14
      const rot = rng() * pi
      for (const ox of [-256, 0, 256]) {
        for (const oy of [-256, 0, 256]) {
          const px = x + ox
          const py = y + oy
          if (px + rx < 0 || px - rx > 256 || py + ry < 0 || py - ry > 256) continue
          const rg = c.createRadialGradient(px - rx * 0.22, py - ry * 0.22, 2, px, py, rx)
          rg.addColorStop(0, 'rgba(255,255,255,0.58)')
          rg.addColorStop(0.5, 'rgba(84,92,104,0.32)')
          rg.addColorStop(1, 'rgba(186,194,204,0)')
          c.fillStyle = rg
          c.beginPath()
          c.ellipse(px, py, rx, ry, rot, 0, pi * 2)
          c.fill()
        }
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

function makeWhiteMarbleTex() {
  const rng = random(20260401)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#eceae4'
    c.fillRect(0, 0, 256, 256)
    // Subtle random warm-beige/grey tile accents (b1f_gochipara_west_sweets_hall_202604.jpg)
    const tiles = ['#f2f0eb', '#ebe8e1', '#e4dfd6', '#f4f2ee']
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        c.fillStyle = tiles[Math.floor(rng() * tiles.length)]
        c.fillRect(col * 64 + 1, r * 64 + 1, 62, 62)
      }
    }
    // Delicate pale gold-grey marble veins
    c.strokeStyle = 'rgba(176, 168, 154, 0.24)'
    c.lineWidth = 1.4
    for (let i = 0; i < 18; i++) {
      const sy = rng() * 256
      c.beginPath()
      c.moveTo(0, sy)
      c.bezierCurveTo(80, sy + (rng() - 0.5) * 38, 175, sy + (rng() - 0.5) * 38, 256, sy + (rng() - 0.5) * 20)
      c.stroke()
    }
    c.fillStyle = 'rgba(155, 150, 142, 0.22)'
    for (let i = 0; i < 4; i++) {
      c.fillRect(0, i * 64, 256, 1.5)
      c.fillRect(i * 64, 0, 1.5, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 6)
  return tex
}

function makeEastBrickTex() {
  const rng = random(20260402)
  const tex = canvas(256, 256, (c) => {
    // Warm red-brown running-bond brick (#965743) with warm mortar
    c.fillStyle = '#cfc3b6'
    c.fillRect(0, 0, 256, 256)
    const rows = 12
    const cols = 4
    const rh = 256 / rows
    const cw = 256 / cols
    const tones = ['#965743', '#8c4e3b', '#a3614c', '#7e4535', '#9c5b46']
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw / 2)
      for (let col = -1; col <= cols; col++) {
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(col * cw + off + 2, r * rh + 2, cw - 4, rh - 3.5)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2.4)
  return tex
}

function makePatchworkStoneTex() {
  const rng = random(20260403)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#a89f93'
    c.fillRect(0, 0, 256, 256)
    // Taupe-beige-grey rectangular patchwork stone floor (b1f_gochipara_east_cafe_bakery_202604.jpg)
    const tones = ['#c8c0b4', '#b9afa2', '#9d958a', '#8e867c', '#d2cbc0']
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      let x = -(r % 3) * 28
      while (x < 256) {
        const w = 48 + Math.floor(rng() * 44)
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(x + 1.5, r * rh + 1.5, w - 3, rh - 3)
        x += w
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(8, 12)
  return tex
}

function getBasementMats(): DaimaruBasementMats {
  if (cachedMats) return cachedMats

  const stripedTex = makeNavyStripeTex()
  const navyTileTex = makeGlazedSquareTileTex(7101, '#182742', 'rgba(228, 232, 238, 0.52)', 'rgba(42, 68, 114, 0.36)')
  const oakSlatTex = makeWhiteOakSlatTex()
  const rippleTex = makeWaterRippleSteelTex()
  const cocoaTileTex = makeGlazedSquareTileTex(7102, '#3a2d26', 'rgba(204, 188, 170, 0.36)', 'rgba(84, 64, 52, 0.3)')
  const coffeeTileTex = makeGlazedSquareTileTex(7103, '#6a4937', 'rgba(226, 212, 194, 0.42)', 'rgba(132, 92, 68, 0.28)')
  const terraTileTex = makeGlazedSquareTileTex(7104, '#9e5a44', 'rgba(228, 216, 200, 0.48)', 'rgba(182, 112, 86, 0.26)')
  const whiteMarbleTex = makeWhiteMarbleTex()
  const brickTex = makeEastBrickTex()
  const patchworkTex = makePatchworkStoneTex()

  cachedMats = {
    yamadaStripedCeil: new T.MeshStandardMaterial({
      name: 'Daimaru B2 Yamada Striped Ceiling',
      map: stripedTex,
      roughness: 0.72,
      metalness: 0.05,
      emissive: 0x202836,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    yamadaNavyTile: new T.MeshStandardMaterial({
      name: 'Daimaru B2 Glossy Navy Ceramic Tile',
      map: navyTileTex,
      roughness: 0.18,
      metalness: 0.22,
      emissive: 0x0e182a,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    yamadaOakSlat: new T.MeshStandardMaterial({
      name: 'Daimaru B2 Horizontal White Oak Slat',
      map: oakSlatTex,
      roughness: 0.56,
      metalness: 0.04,
      emissive: 0x2d2013,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    yamadaRippleSteel: new T.MeshStandardMaterial({
      name: 'Daimaru B2 Water Ripple Stainless',
      map: rippleTex,
      roughness: 0.16,
      metalness: 0.84,
      emissive: 0x282d34,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    yamadaCocoaTile: new T.MeshStandardMaterial({
      name: 'Daimaru B2 Dark Cocoa Glazed Tile',
      map: cocoaTileTex,
      roughness: 0.24,
      metalness: 0.16,
      emissive: 0x1a120e,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    yamadaCoffeeBrownTile: new T.MeshStandardMaterial({
      name: 'Daimaru B2 Coffee Brown Glazed Tile',
      map: coffeeTileTex,
      roughness: 0.28,
      metalness: 0.14,
      emissive: 0x241710,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    yamadaTerracottaTile: new T.MeshStandardMaterial({
      name: 'Daimaru B2 Sushi Terracotta Floor',
      map: terraTileTex,
      roughness: 0.62,
      metalness: 0.05,
      emissive: 0x2b1812,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    yamadaGreigeCeil: new T.MeshStandardMaterial({
      name: 'Daimaru B2 West Matte Greige Ceiling',
      color: yamadaGreige,
      roughness: 0.86,
      metalness: 0.02,
      emissive: 0x3b352d,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    gochiparaWhiteMarble: new T.MeshStandardMaterial({
      name: 'Daimaru B1 West White Marble',
      map: whiteMarbleTex,
      roughness: 0.26,
      metalness: 0.08,
      emissive: 0x3d3b37,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    gochiparaRefexMirror: new T.MeshStandardMaterial({
      name: 'Daimaru B1 Silver Refex Mirrored Ceiling',
      color: 0xdce2e8,
      roughness: 0.09,
      metalness: 0.9,
      emissive: 0x3a4048,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    gochiparaCharcoalSoffit: new T.MeshStandardMaterial({
      name: 'Daimaru B1 Charcoal Slate Soffit',
      color: gochiparaSlate,
      roughness: 0.66,
      metalness: 0.14,
      emissive: 0x16181c,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    gochiparaEastBrick: new T.MeshStandardMaterial({
      name: 'Daimaru B1 East Running-Bond Brick',
      map: brickTex,
      roughness: 0.82,
      metalness: 0.04,
      emissive: 0x2a1610,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    gochiparaPatchworkStone: new T.MeshStandardMaterial({
      name: 'Daimaru B1 East Patchwork Stone',
      map: patchworkTex,
      roughness: 0.68,
      metalness: 0.04,
      emissive: 0x2f2c27,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    starbucksForestGreen: new T.MeshStandardMaterial({
      name: 'Daimaru B1 Starbucks Reserve Forest Green',
      color: starbucksGreenHex,
      roughness: 0.64,
      metalness: 0.08,
      emissive: 0x0c1a15,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    starbucksCopper: new T.MeshStandardMaterial({
      name: 'Daimaru B1 Starbucks Caramel Copper Bar',
      color: starbucksCopperHex,
      roughness: 0.34,
      metalness: 0.62,
      emissive: 0x2c180e,
      emissiveIntensity: 0.2,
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
// 2. Bilingual Signage Painters (ZERO duplicated English on JP line!)
// ----------------------------------------------------------------------------
function drawEscalatorBlade(
  c: Ink,
  w: number,
  h: number,
  floorBadge: string,
  jpLine: string,
  enLine: string,
  dir: 'up' | 'down',
  theme: 'yamada' | 'daimaru',
) {
  const isYamada = theme === 'yamada'
  c.fillStyle = isYamada ? '#1a2b49' : '#23201e'
  c.fillRect(0, 0, w, h)
  c.fillStyle = isYamada ? '#e8c468' : '#d6b87c'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  c.fillRect(0, h - Math.max(4, Math.round(h * 0.07)), w, Math.max(4, Math.round(h * 0.07)))

  // Floor badge pill on left
  const badgeW = h * 1.12
  const badgeX = h * 0.16
  const badgeY = h * 0.18
  const badgeH = h * 0.64
  c.fillStyle = isYamada ? '#f0ece4' : '#d6b87c'
  c.fillRect(badgeX, badgeY, badgeW, badgeH)
  label(c, floorBadge, badgeX + badgeW * 0.5, badgeY + badgeH * 0.54, badgeH * 0.58, '#1a202c', 860, 'center', badgeW * 0.9)

  // Clean vector arrow on right
  drawArrow(c, w - h * 0.42, h * 0.5, h * 0.44, dir, '#f8f5ec')

  // Strictly separated JP top line & EN bottom line
  const tx = badgeX + badgeW + h * 0.22
  const maxW = w - tx - h * 0.82
  label(c, jpLine, tx, h * 0.4, h * 0.3, '#ffffff', 760, 'left', maxW)
  label(c, enLine, tx, h * 0.74, h * 0.2, '#e2d8c5', 560, 'left', maxW)
}

function drawOvalBladeSign(c: Ink, w: number, h: number, title: string, sub: string, bg: string, fg: string) {
  // Signature black-framed rounded white/cream oval blade sign (b1f_gochipara_east_cafe_bakery_202604.jpg)
  c.fillStyle = '#1b1d20'
  c.fillRect(0, 0, w, h)
  const pad = Math.max(6, Math.round(h * 0.09))
  const r = Math.min(w, h) * 0.26
  c.fillStyle = bg
  c.beginPath()
  c.roundRect(pad, pad, w - pad * 2, h - pad * 2, r)
  c.fill()
  label(c, title, w * 0.5, h * 0.44, h * 0.32, fg, 800, 'center', w * 0.8)
  label(c, sub, w * 0.5, h * 0.74, h * 0.16, fg, 580, 'center', w * 0.8)
}

function registerAtlases() {
  // Atlas 1: B2F East & Central Yamada Store Organic Market (<= 2048 x 1600)
  const b2MarketAtlas = new OscSignAtlas({
    name: 'Daimaru B2F Yamada Market Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 170,
    theme: 'daimaru',
  })
  b2MarketAtlas
    .addPanel(
      'pier-why-organic',
      2.2,
      2.3,
      (c, w, h) => {
        c.fillStyle = '#182742'
        c.fillRect(0, 0, w, h)
        // Subtle glossy tile grid behind crisp white serif slogan
        c.strokeStyle = 'rgba(220,230,242,0.28)'
        c.lineWidth = 2
        for (let x = 0; x <= w; x += w / 6) {
          c.beginPath()
          c.moveTo(x, 0)
          c.lineTo(x, h)
          c.stroke()
        }
        for (let y = 0; y <= h; y += h / 6) {
          c.beginPath()
          c.moveTo(0, y)
          c.lineTo(w, y)
          c.stroke()
        }
        label(c, 'Why', w * 0.34, h * 0.27, h * 0.16, '#ffffff', 700, 'center', w * 0.54)
        label(c, 'Organic', w * 0.36, h * 0.44, h * 0.15, '#ffffff', 700, 'center', w * 0.62)
        label(c, '?', w * 0.8, h * 0.36, h * 0.34, '#ffffff', 820, 'center', w * 0.3)
        label(c, '有機農業は土壌を健康に保ち', w * 0.5, h * 0.65, h * 0.055, '#f0f4fa', 640, 'center', w * 0.88)
        label(c, '持続可能な自然食品をお届けします', w * 0.5, h * 0.74, h * 0.055, '#f0f4fa', 640, 'center', w * 0.88)
        label(c, 'YAMADA STORE OSAKA UMEDA', w * 0.5, h * 0.86, h * 0.048, '#d4b876', 680, 'center', w * 0.86)
      },
      { texts: ['Why Organic?', 'YAMADA STORE OSAKA UMEDA'] },
    )
    .addPanel(
      'pier-cobalt-board',
      1.4,
      2.1,
      (c, w, h) => {
        // Oak-framed vivid cobalt producer story display (b2f_yamada_store_organic_pillar_202612.jpg)
        c.fillStyle = '#1b55b8'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#2d6d3b'
        c.fillRect(w * 0.1, h * 0.08, w * 0.8, h * 0.34)
        c.fillStyle = '#5eb04f'
        c.beginPath()
        c.arc(w * 0.5, h * 0.25, w * 0.18, 0, pi * 2)
        c.fill()
        label(c, 'ヤマダストアーは', w * 0.5, h * 0.52, h * 0.068, '#ffffff', 760, 'center', w * 0.86)
        label(c, '自然食品への情熱を', w * 0.5, h * 0.61, h * 0.068, '#ffffff', 760, 'center', w * 0.86)
        label(c, '持っています', w * 0.5, h * 0.7, h * 0.068, '#ffffff', 760, 'center', w * 0.86)
        c.fillStyle = '#e8f1ff'
        c.fillRect(w * 0.16, h * 0.81, w * 0.68, h * 0.08)
        label(c, '兵庫県・関西生産者グループ', w * 0.5, h * 0.852, h * 0.042, '#1b55b8', 720, 'center', w * 0.64)
      },
      { texts: ['ヤマダストアー', '自然食品'] },
    )
    .addPanel(
      'pier-local-producers',
      2.2,
      2.3,
      (c, w, h) => {
        c.fillStyle = '#182742'
        c.fillRect(0, 0, w, h)
        label(c, 'WE SUPPORT', w * 0.5, h * 0.19, h * 0.082, '#e8eef8', 700, 'center', w * 0.86)
        c.fillStyle = '#f5f2eb'
        c.beginPath()
        c.roundRect(w * 0.12, h * 0.26, w * 0.76, h * 0.18, 22)
        c.fill()
        label(c, 'LOCAL', w * 0.5, h * 0.36, h * 0.135, '#182742', 880, 'center', w * 0.7)
        label(c, 'PRODUCERS', w * 0.5, h * 0.54, h * 0.11, '#ffffff', 800, 'center', w * 0.88)
        label(c, 'FARMERS', w * 0.5, h * 0.67, h * 0.11, '#ffffff', 800, 'center', w * 0.86)
        label(c, 'FIND LOCAL PRODUCTS THROUGHOUT THE STORE', w * 0.5, h * 0.84, h * 0.034, '#d8c38c', 620, 'center', w * 0.82)
      },
      { texts: ['WE SUPPORT', 'LOCAL PRODUCERS FARMERS'] },
    )
    .addPanel(
      'pier-floral-flo',
      1.6,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#182742'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255,255,255,0.9)'
        c.shadowBlur = 14
        label(c, 'F L O', w * 0.5, h * 0.55, h * 0.64, '#ffffff', 820, 'center', w * 0.86)
        c.shadowBlur = 0
      },
      { texts: ['FLO'] },
    )
    .addPanel(
      'pier-floral-ral',
      1.6,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#182742'
        c.fillRect(0, 0, w, h)
        c.shadowColor = 'rgba(255,255,255,0.9)'
        c.shadowBlur = 14
        label(c, 'R A L', w * 0.5, h * 0.55, h * 0.64, '#ffffff', 820, 'center', w * 0.86)
        c.shadowBlur = 0
      },
      { texts: ['RAL'] },
    )
    .addPanel(
      'pier-yamada-brand',
      2.2,
      1.4,
      (c, w, h) => {
        c.fillStyle = '#182742'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#d4b472'
        c.lineWidth = 4
        c.strokeRect(10, 10, w - 20, h - 20)
        label(c, 'YAMADA STORE', w * 0.5, h * 0.36, h * 0.22, '#ffffff', 860, 'center', w * 0.86)
        label(c, 'ヤマダストアー大阪 梅田店', w * 0.5, h * 0.64, h * 0.16, '#f0e2c0', 740, 'center', w * 0.88)
        label(c, 'NATURAL & ORGANIC SUPERMARKET · B2F', w * 0.5, h * 0.84, h * 0.1, '#c6d6ee', 580, 'center', w * 0.88)
      },
      { texts: ['YAMADA STORE', 'ヤマダストアー大阪 梅田店'] },
    )
    .addPanel(
      'fascia-tomizawa',
      5.2,
      0.64,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '富澤商店  TOMIZAWA SHOTEN',
          sub: '製菓・製パン材料・ナッツ・ドライフルーツ',
          bg: '#f5f0e4',
          fg: '#2d241d',
          subColor: '#6f553c',
          accent: '#b88644',
        }),
      { texts: ['富澤商店', 'TOMIZAWA SHOTEN'] },
    )
    .addPanel(
      'fascia-delivery',
      4.4,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '宅配便カウンター  DELIVERY',
          sub: 'クール便・全国配送承り · PACKING & SHIPPING',
          bg: '#1a2b49',
          fg: '#ffffff',
          subColor: '#d9e5f5',
          accent: '#e0b85c',
        }),
      { texts: ['宅配便カウンター', 'DELIVERY'] },
    )
    .addPanel(
      'badge-info',
      1.2,
      1.2,
      (c, w, h) => {
        c.fillStyle = '#1a2b49'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#f2ede2'
        c.beginPath()
        c.arc(w * 0.5, h * 0.44, w * 0.34, 0, pi * 2)
        c.fill()
        label(c, 'INFO', w * 0.5, h * 0.47, h * 0.24, '#1a2b49', 880, 'center', w * 0.62)
        label(c, 'サービスカウンター', w * 0.5, h * 0.86, h * 0.11, '#ffffff', 720, 'center', w * 0.9)
      },
      { texts: ['INFO', 'サービスカウンター'] },
    )
    .addPanel(
      'fascia-cashier',
      4.8,
      0.64,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'C A S H I E R  ・  レジ',
          sub: 'SELF CHECKOUT & STAFFED LANES · お会計',
          bg: '#1a2b49',
          fg: '#ffffff',
          subColor: '#e6c878',
          accent: '#f0ece4',
        }),
      { texts: ['CASHIER', 'レジ'] },
    )
    .addPanel(
      'fascia-seafood',
      5.4,
      0.64,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '鮮魚・藁焼きかつお・ヤマダデリ',
          sub: 'FRESH SEAFOOD · UNAGI · NATURAL DELICATESSEN',
          bg: '#182742',
          fg: '#ffffff',
          subColor: '#dfcaa0',
          accent: '#c87e3c',
        }),
      { texts: ['鮮魚', 'ヤマダデリ'] },
    )
    .addPanel(
      'fascia-meat',
      5.4,
      0.64,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '山神牛・ローストビーフ・自然惣菜',
          sub: 'YAMAGAMI WAGYU · ROAST BEEF · ORGANIC MEAT',
          bg: '#2c1c18',
          fg: '#fff7ea',
          subColor: '#e8c488',
          accent: '#b83c2e',
        }),
      { texts: ['山神牛', 'ローストビーフ'] },
    )
    .addPanel(
      'pop-salmon',
      0.56,
      0.78,
      (c, w, h) => {
        c.fillStyle = '#faf5eb'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#c83a28'
        c.lineWidth = 6
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, '宮城・女川', w * 0.5, h * 0.16, h * 0.11, '#b82e1e', 760, 'center', w * 0.86)
        label(c, 'ブランド銀鮭', w * 0.5, h * 0.4, h * 0.18, '#1a1816', 900, 'center', w * 0.88)
        c.fillStyle = '#e06238'
        c.fillRect(w * 0.16, h * 0.54, w * 0.68, h * 0.22)
        label(c, '毎日直送', w * 0.5, h * 0.66, h * 0.14, '#ffffff', 820, 'center', w * 0.64)
        label(c, 'ヤマダおすすめ', w * 0.5, h * 0.88, h * 0.11, '#262220', 760, 'center', w * 0.86)
      },
      { texts: ['ブランド銀鮭'] },
    )
    .addPanel(
      'pop-produce',
      0.56,
      0.78,
      (c, w, h) => {
        c.fillStyle = '#f8f5ec'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#2d6d3b'
        c.lineWidth = 6
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, '有機栽培', w * 0.5, h * 0.16, h * 0.12, '#2d6d3b', 780, 'center', w * 0.86)
        label(c, '旬の自然野菜', w * 0.5, h * 0.4, h * 0.17, '#1a1816', 900, 'center', w * 0.88)
        c.fillStyle = '#3f8a48'
        c.fillRect(w * 0.16, h * 0.54, w * 0.68, h * 0.22)
        label(c, '丹波・兵庫産', w * 0.5, h * 0.66, h * 0.13, '#ffffff', 800, 'center', w * 0.64)
        label(c, '皮ごと美味しい', w * 0.5, h * 0.88, h * 0.11, '#262220', 740, 'center', w * 0.86)
      },
      { texts: ['旬の自然野菜'] },
    )
    .addPanel(
      'pop-wagyu',
      0.56,
      0.78,
      (c, w, h) => {
        c.fillStyle = '#fbf4e8'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#8e2420'
        c.lineWidth = 6
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, '兵庫県産', w * 0.5, h * 0.16, h * 0.12, '#8e2420', 780, 'center', w * 0.86)
        label(c, '山神牛ステーキ', w * 0.5, h * 0.4, h * 0.16, '#1a1816', 900, 'center', w * 0.88)
        c.fillStyle = '#a82b24'
        c.fillRect(w * 0.16, h * 0.54, w * 0.68, h * 0.22)
        label(c, '抗生物質不使用', w * 0.5, h * 0.66, h * 0.12, '#ffffff', 780, 'center', w * 0.64)
        label(c, '赤身の旨み', w * 0.5, h * 0.88, h * 0.11, '#262220', 760, 'center', w * 0.86)
      },
      { texts: ['山神牛ステーキ'] },
    )

  // Register B2F escalator blades on Atlas 1
  for (const e of daimaruBasementEscalators.filter((x) => x.fromY === DAIMARU_B2_Y)) {
    b2MarketAtlas.addPanel(
      `esc-${e.id}-b2`,
      2.6,
      0.48,
      (c, w, h) => drawEscalatorBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up', 'yamada'),
      { texts: [e.toFloor, e.upJp, e.upEn] },
    )
  }

  // Atlas 2: B2F West Food-Court / Wine / Bakery / Coffee (<= 2048 x 1600)
  const b2FoodAtlas = new OscSignAtlas({
    name: 'Daimaru B2F Yamada Food & Wine Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 175,
    theme: 'daimaru',
  })
  b2FoodAtlas
    .addPanel(
      'sushi-noren',
      5.4,
      1.12,
      (c, w, h) => {
        // Crisp off-white cotton 6-panel noren with bold indigo SUSHI (b2f_yamada_store_standing_sushi_202612.jpg)
        c.fillStyle = '#f4f0e8'
        c.fillRect(0, 0, w, h)
        // Subtle woven cotton vertical slit lines (6 panels)
        c.fillStyle = 'rgba(60, 52, 42, 0.26)'
        for (let i = 1; i < 6; i++) {
          c.fillRect((w * i) / 6 - 2, h * 0.12, 4, h * 0.88)
        }
        // Subtle top rod loops
        c.fillStyle = '#d8d0c0'
        c.fillRect(0, 0, w, h * 0.08)
        label(c, 'S U S H I', w * 0.5, h * 0.58, h * 0.68, '#172844', 900, 'center', w * 0.8)
      },
      { texts: ['SUSHI'] },
    )
    .addPanel(
      'sushi-menu',
      0.9,
      1.3,
      (c, w, h) => {
        c.fillStyle = '#241c17'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#c8a66a'
        c.lineWidth = 4
        c.strokeRect(6, 6, w - 12, h - 12)
        label(c, '立ち食い寿司', w * 0.5, h * 0.18, h * 0.12, '#f7e5be', 800, 'center', w * 0.86)
        label(c, '本まぐろ・鮮魚握り', w * 0.5, h * 0.36, h * 0.095, '#ffffff', 700, 'center', w * 0.86)
        label(c, 'にぎり盛り合わせ', w * 0.5, h * 0.52, h * 0.085, '#e8d8bc', 640, 'center', w * 0.86)
        label(c, 'STANDING SUSHI BAR', w * 0.5, h * 0.74, h * 0.068, '#d4b274', 640, 'center', w * 0.86)
        label(c, 'OPEN 11:00–19:30', w * 0.5, h * 0.88, h * 0.064, '#f2ede2', 620, 'center', w * 0.84)
      },
      { texts: ['立ち食い寿司', 'STANDING SUSHI BAR'] },
    )
    .addPanel(
      'pizza-marquee',
      3.8,
      0.86,
      (c, w, h) => {
        // Bold red-box white-letter stacked marquee (b2f_yamada_store_special_pizza_202612.jpg)
        c.fillStyle = '#a9b0b8'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#c92a2a'
        c.fillRect(w * 0.04, h * 0.08, w * 0.68, h * 0.39)
        c.fillRect(w * 0.04, h * 0.53, w * 0.92, h * 0.39)
        label(c, "YAMADA'S", w * 0.38, h * 0.3, h * 0.3, '#ffffff', 900, 'center', w * 0.62)
        label(c, 'SPECIAL PIZZA', w * 0.5, h * 0.74, h * 0.3, '#ffffff', 900, 'center', w * 0.86)
      },
      { texts: ["YAMADA'S", 'SPECIAL PIZZA'] },
    )
    .addPanel(
      'coffee-roaster-wall',
      5.6,
      1.32,
      (c, w, h) => {
        // Warm brown glazed square tile wall + crisp white Locally Roasted COFFEE
        c.fillStyle = '#6a4937'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = 'rgba(226, 212, 194, 0.36)'
        c.lineWidth = 2
        for (let x = 0; x <= w; x += 36) {
          c.beginPath()
          c.moveTo(x, 0)
          c.lineTo(x, h)
          c.stroke()
        }
        for (let y = 0; y <= h; y += 36) {
          c.beginPath()
          c.moveTo(0, y)
          c.lineTo(w, y)
          c.stroke()
        }
        label(c, 'Locally Roasted', w * 0.5, h * 0.32, h * 0.28, '#ffffff', 780, 'center', w * 0.88)
        label(c, 'C O F F E E', w * 0.5, h * 0.7, h * 0.42, '#fff9ef', 900, 'center', w * 0.86)
        label(c, "KYOWA'S COFFEE · SELF-SERVE ROASTERS", w * 0.5, h * 0.92, h * 0.11, '#f0dfc4', 640, 'center', w * 0.88)
      },
      { texts: ['Locally Roasted COFFEE', "KYOWA'S COFFEE"] },
    )
    .addPanel(
      'wine-good-vibes',
      2.8,
      0.86,
      (c, w, h) => {
        // Glowing warm cream lightbox with bold red GOOD WINE, GOOD VIBES (b2f_yamada_store_wine_tasting_bar_202612.jpg)
        c.fillStyle = '#fff5e0'
        c.fillRect(0, 0, w, h)
        label(c, 'GOOD WINE,', w * 0.5, h * 0.34, h * 0.34, '#e03131', 900, 'center', w * 0.88)
        label(c, 'GOOD VIBES', w * 0.5, h * 0.72, h * 0.34, '#e03131', 900, 'center', w * 0.88)
      },
      { texts: ['GOOD WINE, GOOD VIBES'] },
    )
    .addPanel(
      'wine-cheers',
      2.8,
      0.86,
      (c, w, h) => {
        c.fillStyle = '#fff5e0'
        c.fillRect(0, 0, w, h)
        // Festive wine bottle silhouettes behind CHEERS!
        c.fillStyle = '#e03131'
        for (let i = 0; i < 6; i++) {
          const bx = w * (0.2 + i * 0.12)
          c.fillRect(bx - 10, h * 0.2, 20, h * 0.64)
          c.fillRect(bx - 4, h * 0.08, 8, h * 0.14)
        }
        c.fillStyle = '#c92a2a'
        c.fillRect(w * 0.14, h * 0.54, w * 0.72, h * 0.32)
        label(c, 'CHEERS!', w * 0.5, h * 0.72, h * 0.28, '#ffffff', 900, 'center', w * 0.68)
      },
      { texts: ['CHEERS!'] },
    )
    .addPanel(
      'wine-bar-header',
      2.2,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#fff5e0'
        c.fillRect(0, 0, w, h)
        label(c, 'W I N E', w * 0.5, h * 0.55, h * 0.66, '#e03131', 900, 'center', w * 0.84)
      },
      { texts: ['WINE'] },
    )
    .addPanel(
      'wine-lounge-slogan',
      6.4,
      0.84,
      (c, w, h) => {
        c.fillStyle = '#3a2d26'
        c.fillRect(0, 0, w, h)
        label(c, 'We SATISFY AND DELIGHT OUR CUSTOMERS', w * 0.5, h * 0.42, h * 0.3, '#f6ebd6', 720, 'center', w * 0.9)
        label(c, 'SELF-SERVE WINE TASTING & EAT-IN LOUNGE', w * 0.5, h * 0.78, h * 0.19, '#d8c29e', 580, 'center', w * 0.86)
      },
      { texts: ['SELF-SERVE WINE TASTING & EAT-IN LOUNGE'] },
    )
    .addPanel(
      'wine-origin-france',
      2.6,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'FRANCE  ·  ITALY',
          sub: 'OLD WORLD ORGANIC & NATURAL WINES',
          bg: '#1c1b1a',
          fg: '#f7f2e8',
          subColor: '#d4b472',
          accent: '#9c2c34',
        }),
      { texts: ['FRANCE', 'ITALY'] },
    )
    .addPanel(
      'wine-origin-japan',
      2.6,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'JAPANESE WINE  ·  RED WINE',
          sub: '日本ワイン・自然派セレクション',
          bg: '#1c1b1a',
          fg: '#f7f2e8',
          subColor: '#d4b472',
          accent: '#8a2630',
        }),
      { texts: ['JAPANESE WINE', 'RED WINE'] },
    )
    .addPanel(
      'bakery-yamada',
      5.6,
      0.66,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'YAMADA STORE  BAKERY',
          sub: 'まん福ベーカリー · AIMER bakery · サニーサイド · Omara',
          bg: '#382a22',
          fg: '#fff8ec',
          subColor: '#e8c488',
          accent: '#d49448',
        }),
      { texts: ['YAMADA STORE BAKERY', 'まん福ベーカリー', 'AIMER'] },
    )
    .addPanel(
      'bakery-roastery',
      4.4,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '心斎橋焙煎所 ・ ヤマダベーカリー',
          sub: 'SHINSAIBASHI ROASTERY & ARTISAN LOAVES',
          bg: '#2b201a',
          fg: '#fff6e8',
          subColor: '#dfb87c',
          accent: '#b8763a',
        }),
      { texts: ['心斎橋焙煎所', 'SHINSAIBASHI ROASTERY'] },
    )

  // Atlas 3: B1F Gochiso Paradise West Sweets + East Deli/Bakery + Starbucks Reserve + B1/1F Esc Blades
  const b1Atlas = new OscSignAtlas({
    name: 'Daimaru B1F Gochiso Paradise Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 165,
    theme: 'daimaru',
  })

  // Register West Sweets & East Deli fascias
  for (const f of [...daimaruB1WestFixtures, ...daimaruB1EastFixtures]) {
    if (f.kind === 'floorGuideMonolith' || f.kind === 'rikuroCafe') continue
    if (f.kind === 'tsuruyaWagashi') {
      // Iconic deep-indigo wagashi noren (#24324c) for 鶴屋吉信
      b1Atlas.addPanel(
        `b1-${f.id}`,
        4.6,
        0.92,
        (c, w, h) => {
          c.fillStyle = '#24324c'
          c.fillRect(0, 0, w, h)
          // Subtle noren slit marks
          c.fillStyle = 'rgba(12, 18, 30, 0.45)'
          for (let i = 1; i < 4; i++) c.fillRect((w * i) / 4 - 2, h * 0.14, 4, h * 0.86)
          c.strokeStyle = '#d4bc84'
          c.lineWidth = 3
          c.beginPath()
          c.arc(w * 0.24, h * 0.5, h * 0.24, 0, pi * 2)
          c.stroke()
          label(c, '鶴', w * 0.24, h * 0.53, h * 0.28, '#f6eedc', 760, 'center', h * 0.4)
          label(c, '鶴 屋 吉 信', w * 0.58, h * 0.46, h * 0.36, '#ffffff', 820, 'center', w * 0.56)
          label(c, 'TSURUYA YOSHINOBU · KYOTO WAGASHI', w * 0.58, h * 0.78, h * 0.16, '#d9c598', 580, 'center', w * 0.58)
        },
        { texts: ['鶴屋吉信', 'TSURUYA YOSHINOBU'] },
      )
    } else if (f.kind === 'dbaguetteOvenWall') {
      // Backlit script D.baguette / Paul Bocuse (b1f_gochipara_east_dbaguette_bakery_202604.jpg)
      b1Atlas.addPanel(
        `b1-${f.id}`,
        4.8,
        0.72,
        (c, w, h) => {
          c.fillStyle = '#4c3424'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#c88c52'
          c.fillRect(0, h - 5, w, 5)
          c.shadowColor = 'rgba(255, 240, 208, 0.85)'
          c.shadowBlur = 12
          label(c, 'D.baguette  ·  ポール・ボキューズ', w * 0.5, h * 0.44, h * 0.4, '#fffdf6', 800, 'center', w * 0.9)
          c.shadowBlur = 0
          label(c, 'BY PARIGOT & DIA  ·  PAUL BOCUSE BOULANGERIE', w * 0.5, h * 0.8, h * 0.18, '#f0d8b2', 600, 'center', w * 0.88)
        },
        { texts: ['D.baguette', 'ポール・ボキューズ', 'PAUL BOCUSE'] },
      )
    } else {
      const pw = f.kind === 'sweetsWall' || f.kind === 'deliBrickWall' || f.kind === 'wagashiSouthWall' ? 4.4 : 3.4
      b1Atlas.addPanel(
        `b1-${f.id}`,
        pw,
        0.62,
        (c, w, h) =>
          drawOscFascia(c, w, h, {
            title: f.jp,
            sub: f.en,
            bg: f.bg,
            fg: f.fg,
            accent: f.accent,
          }),
        { texts: [f.jp, f.en] },
      )
    }
  }

  // East Deli signature black-framed oval hanging blade signs (perimeter wall shops only!)
  for (const [id, title, sub, bg, fg] of [
    ['blade-kakiyasu', '柿安ダイニング', 'KAKIYASU', '#f8f5ef', '#3b241c'],
    ['blade-maisen', 'まい泉', 'TONKATSU', '#f8f5ef', '#4b2d22'],
    ['blade-withgreen', 'WithGreen', 'SALAD BOWL', '#f4f8ee', '#295239'],
  ] as const) {
    b1Atlas.addPanel(id, 1.05, 0.64, (c, w, h) => drawOvalBladeSign(c, w, h, title, sub, bg, fg), {
      texts: [title, sub],
    })
  }

  // West Sweets FLOOR GUIDE Monolith + Starbucks Reserve Fascia, Siren Emblem & Mountain Mural
  b1Atlas
    .addPanel(
      'b1-floor-guide',
      1.35,
      2.05,
      (c, w, h) => {
        c.fillStyle = '#181a1e'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d6b87c'
        c.fillRect(0, 0, w, h * 0.04)
        label(c, 'FLOOR GUIDE', w * 0.5, h * 0.1, h * 0.068, '#ffffff', 800, 'center', w * 0.86)
        label(c, 'ごちそうパラダイス B1F', w * 0.5, h * 0.17, h * 0.045, '#d6b87c', 680, 'center', w * 0.86)
        const rows = [
          'B1F 西  和洋菓子 / SWEETS',
          'りくろーおじさんの店',
          '堂島ロール · ツマガリ',
          'ハーブス · ゴディバ',
          '喜八洲総本舗 · 鶴屋吉信',
          'B1F 東  惣菜・カフェ / DELI',
          '551蓬莱 · RF1 · 柿安',
          'スターバックス リザーブ',
          'B2F  ヤマダストアー',
        ]
        rows.forEach((line, idx) => {
          const isHead = line.startsWith('B1F') || line.startsWith('B2F')
          label(
            c,
            line,
            w * 0.1,
            h * (0.26 + idx * 0.075),
            h * (isHead ? 0.042 : 0.036),
            isHead ? '#f0cf86' : '#eceae4',
            isHead ? 780 : 580,
            'left',
            w * 0.82,
          )
        })
      },
      { texts: ['FLOOR GUIDE', 'ごちそうパラダイス B1F', 'ヤマダストアー'] },
    )
    .addPanel(
      'sb-reserve-fascia',
      4.6,
      0.68,
      (c, w, h) => {
        c.fillStyle = '#1f3c33'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#a8643c'
        c.fillRect(0, h - 6, w, 6)
        label(c, '★ R   STARBUCKS RESERVE® CAFE', w * 0.5, h * 0.42, h * 0.36, '#f8f2e6', 780, 'center', w * 0.9)
        label(c, 'スターバックス リザーブ カフェ  ·  DAIMARU UMEDA B1F', w * 0.5, h * 0.78, h * 0.19, '#d8b788', 580, 'center', w * 0.9)
      },
      { texts: ['STARBUCKS RESERVE® CAFE', 'スターバックス リザーブ カフェ'] },
    )
    .addPanel(
      'sb-siren-badge',
      0.96,
      0.96,
      (c, w, h) => {
        c.fillStyle = '#1f3c33'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#00704a'
        c.beginPath()
        c.arc(w * 0.5, h * 0.5, w * 0.42, 0, pi * 2)
        c.fill()
        c.strokeStyle = '#ffffff'
        c.lineWidth = Math.max(4, w * 0.04)
        c.beginPath()
        c.arc(w * 0.5, h * 0.5, w * 0.34, 0, pi * 2)
        c.stroke()
        label(c, '★', w * 0.5, h * 0.38, h * 0.28, '#ffffff', 800, 'center', w * 0.5)
        label(c, 'R', w * 0.5, h * 0.68, h * 0.3, '#ffffff', 860, 'center', w * 0.5)
      },
      { texts: ['STARBUCKS RESERVE'] },
    )
    .addPanel(
      'sb-mountain-mural',
      5.2,
      1.75,
      (c, w, h) => {
        // Monochrome misty coffee-farm mountain landscape mural (b1f_gochipara_east_starbucks_reserve_202605.jpg)
        const sky = c.createLinearGradient(0, 0, 0, h)
        sky.addColorStop(0, '#ebe8e2')
        sky.addColorStop(0.55, '#d5d0c8')
        sky.addColorStop(1, '#b6b0a6')
        c.fillStyle = sky
        c.fillRect(0, 0, w, h)
        const layers: readonly [number, number, string][] = [
          [0.44, 0.12, '#aba49a'],
          [0.58, 0.14, '#878078'],
          [0.72, 0.12, '#625c55'],
          [0.86, 0.08, '#46413b'],
        ]
        for (const [base, amp, col] of layers) {
          c.fillStyle = col
          c.beginPath()
          c.moveTo(0, h)
          for (let i = 0; i <= 24; i++) {
            const px = (i / 24) * w
            const py = h * (base + Math.sin(i * 0.7 + base * 11) * amp * 0.55 + Math.cos(i * 1.3) * amp * 0.35)
            c.lineTo(px, py)
          }
          c.lineTo(w, h)
          c.closePath()
          c.fill()
        }
      },
      { texts: [] },
    )

  // Register B1F & 1F escalator blades on Atlas 3
  for (const e of daimaruBasementEscalators) {
    if (e.toY === DAIMARU_B1_Y) {
      b1Atlas.addPanel(
        `esc-${e.id}-down`,
        2.6,
        0.48,
        (c, w, h) => drawEscalatorBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down', 'daimaru'),
        { texts: [e.fromFloor, e.downJp, e.downEn] },
      )
    } else {
      b1Atlas
        .addPanel(
          `esc-${e.id}-up`,
          2.6,
          0.48,
          (c, w, h) => drawEscalatorBlade(c, w, h, e.toFloor, e.upJp, e.upEn, 'up', 'daimaru'),
          { texts: [e.toFloor, e.upJp, e.upEn] },
        )
        .addPanel(
          `esc-${e.id}-down`,
          2.6,
          0.48,
          (c, w, h) => drawEscalatorBlade(c, w, h, e.fromFloor, e.downJp, e.downEn, 'down', 'daimaru'),
          { texts: [e.fromFloor, e.downJp, e.downEn] },
        )
    }
  }

  return { b2MarketAtlas, b2FoodAtlas, b1Atlas }
}

// ----------------------------------------------------------------------------
// 3. Shared Perimeter Wall & Escalator Well Builders
// ----------------------------------------------------------------------------
function buildPerimeterWalls(main: Batch, detail: Batch, floorY: -12 | -6) {
  const pbr = oscRetailPbr()
  const mats = getBasementMats()
  for (const w of daimaruBasementPerimeterWalls) {
    if (w.y !== floorY) continue
    const isAngled = Math.abs(w.yaw) > 0.001
    const baseH = 0.16
    const topH = 0.14
    const bodyH = w.height - baseH - topH - 0.008
    const len = isAngled ? w.d - 0.24 : w.d
    const mat =
      w.finish === 'b2Navy'
        ? mats.yamadaNavyTile
        : w.finish === 'b2Greige'
          ? pbr.travertine
          : w.finish === 'b1WestMarble'
            ? mats.gochiparaWhiteMarble
            : w.finish === 'b1EastBrick'
              ? mats.gochiparaEastBrick
              : mats.starbucksForestGreen
    const tint =
      w.finish === 'b2Greige'
        ? 0xd6cdc0
        : w.finish === 'b1StarbucksGreen'
          ? 0xffffff
          : 0xffffff

    // Disjoint Y tiers: baseboard [0, 0.16], wall body [0.164, h-0.144], top cornice [h-0.14, h]
    main.block(w.cx, floorY + baseH / 2, w.cz, w.w, baseH, len, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, w.yaw)
    main.block(w.cx, floorY + baseH + 0.004 + bodyH / 2, w.cz, w.w, bodyH, len, tint, mat, w.yaw)
    main.block(w.cx, floorY + w.height - topH / 2, w.cz, w.w, topH, len, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, w.yaw)

    // For B1F East diagonal brick walls, add warm red-brown brick pilasters & low foliage planters!
    if (w.finish === 'b1EastBrick' && isAngled) {
      const dx = Math.sin(w.yaw)
      const dz = Math.cos(w.yaw)
      const inX = -Math.cos(w.yaw)
      const inZ = Math.sin(w.yaw)
      const count = Math.max(2, Math.floor(len / 7.5))
      for (let i = 0; i < count; i++) {
        const off = -len / 2 + ((i + 0.5) * len) / count
        const px = w.cx + dx * off + inX * 0.22
        const pz = w.cz + dz * off + inZ * 0.22
        detail.block(px, floorY + w.height / 2, pz, 0.22, w.height - 0.16, 0.44, 0xffffff, mats.gochiparaEastBrick, w.yaw)
      }
    }
  }
}

function buildEscalatorWellAndGuards(
  lowerMain: Batch,
  lowerDetail: Batch,
  upperMain: Batch,
  upperDetail: Batch,
  esc: DaimaruBasementEscSpec,
  lowerCeilWorldY: number,
  lowerAtlas: OscSignAtlas,
  upperAtlas: OscSignAtlas,
  lowerBladeId: string,
  upperBladeId: string,
) {
  const pbr = oscRetailPbr()
  const well = escalatorWellBox(esc, 0.18, 0.12)
  const cx = (well.x0 + well.x1) / 2
  const cz = (well.z0 + well.z1) / 2
  const wX = well.x1 - well.x0
  const wZ = well.z1 - well.z0
  const dirX = Math.sign(esc.to[0] - esc.from[0]) // +1 ascends East, -1 ascends West

  // 1. Slab-gap well skirt liner sealing between lower ceiling underside & upper floor slab
  const skirtBot = lowerCeilWorldY + 0.01
  const skirtTop = esc.toY - 0.03
  const skirtH = skirtTop - skirtBot
  const skirtMidY = (skirtBot + skirtTop) / 2
  if (skirtH > 0.08) {
    for (const sz of [well.z0 - 0.06, well.z1 + 0.06]) {
      upperMain.block(cx, skirtMidY, sz, wX + 0.12, skirtH, 0.1, 0x262930, pbr.darkCharcoalFrame)
    }
    for (const sx of [well.x0 - 0.06, well.x1 + 0.06]) {
      upperMain.block(sx, skirtMidY, cz, 0.1, skirtH, wZ, 0x262930, pbr.darkCharcoalFrame)
    }
  }

  // 2. Upper-floor frameless glass balustrade + brushed-bronze handrail (open strictly at upper landing!)
  const guardY = esc.toY
  const guardH = 1.1
  for (const sz of [well.z0 - 0.05, well.z1 + 0.05]) {
    upperMain.block(cx, guardY + 0.06, sz, wX, 0.12, 0.09, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    upperMain.block(cx, guardY + 0.12 + 0.45, sz, wX - 0.04, 0.88, 0.028, 0xb8d4de, pbr.clearGlass)
    upperMain.block(cx, guardY + guardH - 0.035, sz, wX + 0.04, 0.06, 0.09, 0xffffff, pbr.brushedBronze)
  }
  // Closed rear guard above the lower boarding end (leaves upper exit end 100% open!)
  const closedEndX = dirX > 0 ? well.x0 - 0.05 : well.x1 + 0.05
  upperMain.block(closedEndX, guardY + 0.06, cz, 0.09, 0.12, wZ + 0.18, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  upperMain.block(closedEndX, guardY + 0.12 + 0.45, cz, 0.028, 0.88, wZ + 0.04, 0xb8d4de, pbr.clearGlass)
  upperMain.block(closedEndX, guardY + guardH - 0.035, cz, 0.09, 0.06, wZ + 0.18, 0xffffff, pbr.brushedBronze)

  // 3. Lower-landing bilingual overhead escalator blade (suspended cleanly from lowerCeilWorldY)
  const lowBladeX = esc.from[0] - dirX * 1.15
  const lowBladeY = lowerCeilWorldY - 0.48
  lowerMain.block(lowBladeX, lowBladeY, cz, 0.12, 0.54, 2.68, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  for (const rz of [cz - 1.0, cz + 1.0]) {
    lowerDetail.block(lowBladeX, (lowBladeY + 0.27 + lowerCeilWorldY) / 2, rz, 0.035, lowerCeilWorldY - (lowBladeY + 0.27), 0.035, 0xffffff, pbr.brushedAluminum)
  }
  const lowRot = dirX > 0 ? -halfPi : halfPi
  lowerAtlas.stamp(lowerBladeId, lowBladeX - dirX * 0.084, lowBladeY, cz, lowRot)
  lowerAtlas.stamp(lowerBladeId, lowBladeX + dirX * 0.084, lowBladeY, cz, -lowRot)

  // 4. Upper-landing bilingual overhead escalator blade (deferred callback when upper layer flushes separately)
  const stampUpperBlade = () => {
    const upCeilY = esc.toY === DAIMARU_B1_Y ? DAIMARU_B1_CEIL_WORLD_Y : 4.82
    const upBladeX = esc.to[0] + dirX * 1.15
    const upBladeY = esc.toY + 3.16
    upperMain.block(upBladeX, upBladeY, cz, 0.12, 0.54, 2.68, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    const rodH = Math.max(0.18, upCeilY - (upBladeY + 0.27))
    for (const rz of [cz - 1.0, cz + 1.0]) {
      upperDetail.block(upBladeX, upBladeY + 0.27 + rodH / 2, rz, 0.035, rodH, 0.035, 0xffffff, pbr.brushedAluminum)
    }
    const upRot = dirX > 0 ? halfPi : -halfPi
    upperAtlas.stamp(upperBladeId, upBladeX + dirX * 0.084, upBladeY, cz, upRot)
    upperAtlas.stamp(upperBladeId, upBladeX - dirX * 0.084, upBladeY, cz, -upRot)
  }
  return stampUpperBlade
}

// ----------------------------------------------------------------------------
// 4. B2F: 2026-12-12 ヤマダストアー大阪 梅田店 Interior Builder
// ----------------------------------------------------------------------------
function buildB2CeilingsAndLighting(main: Batch, detail: Batch) {
  const mats = getBasementMats()
  const pbr = oscRetailPbr()
  const ceilY = DAIMARU_B2_CEIL_WORLD_Y
  const b2Wells = daimaruBasementEscalators
    .filter((e) => e.fromY === DAIMARU_B2_Y)
    .map((e) => escalatorWellBox(e, 0.16, 0.12))

  // Zone 1: East & Center Organic Market — Bold Deep Navy (#1a2b49) & Matte White Striped Ceiling!
  const eastRects = subtractRects(
    [{ x0: YAMADA_ZONE_SPLIT_X, x1: DAIMARU_B2_BOUNDS.x1 - 0.34, z0: DAIMARU_B2_BOUNDS.z0 + 0.34, z1: DAIMARU_B2_BOUNDS.z1 - 0.34 }],
    b2Wells,
  )
  for (const r of eastRects) {
    main.block((r.x0 + r.x1) / 2, ceilY + 0.04, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.08, r.z1 - r.z0, 0xffffff, mats.yamadaStripedCeil)
  }

  // Glossy deep-navy ceramic-tiled architectural header beams spanning the central market aisles
  for (const bz of [70.2, 85.4, 102.4]) {
    main.block(15.6, ceilY - 0.2, bz, 68.0, 0.36, 0.28, 0xffffff, mats.yamadaNavyTile)
  }

  // Warm brass Edison bulb pendants studded rhythmically across the striped navy/white ceiling!
  for (let x = -16.5; x <= 48.0; x += 3.8) {
    for (let z = 69.5; z <= 104.5; z += 4.2) {
      if (b2Wells.some((h) => x >= h.x0 - 0.6 && x <= h.x1 + 0.6 && z >= h.z0 - 0.6 && z <= h.z1 + 0.6)) continue
      detail.block(x, ceilY - 0.06, z, 0.09, 0.1, 0.09, 0xffffff, pbr.brushedBronze, 0, 0, 0, discGeo)
      detail.dot(x, ceilY - 0.18, z, 0.14, 0.18, 0.14, 0xffe49c, glow)
    }
  }

  // Zone 2: West Food-Court / Wine / Bakery — Warm Matte Greige Ceiling (#cdc2b2) + Espresso Border
  const westRects = subtractRects(
    [{ x0: DAIMARU_B2_BOUNDS.x0 + 0.34, x1: YAMADA_ZONE_SPLIT_X - 0.02, z0: DAIMARU_B2_BOUNDS.z0 + 0.34, z1: DAIMARU_B2_BOUNDS.z1 - 0.34 }],
    b2Wells,
  )
  for (const r of westRects) {
    main.block((r.x0 + r.x1) / 2, ceilY + 0.04, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.08, r.z1 - r.z0, 0xffffff, mats.yamadaGreigeCeil)
  }
  // Espresso border bulkhead framing the transition at x = -19.5
  main.block(YAMADA_ZONE_SPLIT_X, ceilY - 0.14, 86.75, 0.24, 0.24, 44.4, yamadaEspresso, pbr.walnut)

  // Warm brass-collar milk-glass bulb pendants across the West Food Court / Wine / Bakery zone
  for (let x = -54.5; x <= -22.5; x += 4.4) {
    for (let z = 70.5; z <= 104.5; z += 4.8) {
      if (b2Wells.some((h) => x >= h.x0 - 0.6 && x <= h.x1 + 0.6 && z >= h.z0 - 0.6 && z <= h.z1 + 0.6)) continue
      detail.block(x, ceilY - 0.05, z, 0.12, 0.08, 0.12, 0xffffff, pbr.brushedBronze, 0, 0, 0, discGeo)
      detail.dot(x, ceilY - 0.18, z, 0.18, 0.2, 0.18, 0xfff3d8, glow)
    }
  }

  // Terracotta tiled booth threshold apron right in front of Standing SUSHI (#9e5a44)
  main.block(-44.8, DAIMARU_B2_Y + 0.012, 70.35, 9.8, 0.008, 1.8, 0xffffff, mats.yamadaTerracottaTile)
}

function buildOakChillerIsland(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  f: DaimaruB2FixtureSpec,
  palette: readonly number[],
  popPanelId: string,
) {
  const mats = getBasementMats()
  const pbr = oscRetailPbr()
  const y = DAIMARU_B2_Y
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0

  // Grounded matte-black kickplate [0, 0.14] + horizontal white-oak slat hull [0.144, 0.88] + brushed stainless lip
  main.block(cx, y + 0.07, cz, w - 0.08, 0.14, d - 0.08, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  main.block(cx, y + 0.51, cz, w - 0.04, 0.73, d - 0.04, 0xffffff, mats.yamadaOakSlat)
  main.block(cx, y + 0.905, cz, w, 0.05, d, 0xffffff, pbr.brushedAluminum)
  // Sleek dark bumper rail along long edges
  const longX = w >= d
  if (longX) {
    for (const s of [-1, 1]) {
      detail.block(cx, y + 0.72, cz + s * (d / 2 - 0.005), w - 0.16, 0.05, 0.04, OSC_PALETTE.darkCharcoal, steel)
    }
  } else {
    for (const s of [-1, 1]) {
      detail.block(cx + s * (w / 2 - 0.005), y + 0.72, cz, 0.04, 0.05, d - 0.16, OSC_PALETTE.darkCharcoal, steel)
    }
  }
  // Abundant chilled produce / seafood / wagyu packs + center divider ridge
  const span = longX ? w - 0.44 : d - 0.44
  const count = Math.max(4, Math.floor(span / 0.85))
  const step = span / count
  for (let i = 0; i < count; i++) {
    const off = -span / 2 + (i + 0.5) * step
    for (const row of [-0.55, 0.55]) {
      const px = longX ? cx + off : cx + row * (w * 0.4)
      const pz = longX ? cz + row * (d * 0.4) : cz + off
      const col = palette[(i * 2 + (row > 0 ? 1 : 0)) % palette.length]
      detail.block(px, y + 0.99, pz, longX ? step - 0.14 : w * 0.34, 0.11, longX ? d * 0.34 : step - 0.14, col, pbr.champagneLimestone)
    }
  }
  // Upright ink-brush POP display board proudly mounted on center spine (strictly inside footprint!)
  const popY = y + 1.44
  detail.block(cx, y + 1.04, cz, 0.05, 0.24, 0.05, OSC_PALETTE.darkCharcoal, steel)
  detail.block(cx, popY, cz, longX ? 0.58 : 0.05, 0.8, longX ? 0.05 : 0.58, OSC_PALETTE.darkCharcoal, steel)
  if (longX) {
    atlas.stamp(popPanelId, cx, popY, cz + 0.048, 0)
    atlas.stamp(popPanelId, cx, popY, cz - 0.048, pi)
  } else {
    atlas.stamp(popPanelId, cx + 0.048, popY, cz, halfPi)
    atlas.stamp(popPanelId, cx - 0.048, popY, cz, -halfPi)
  }
}

function buildB2Fixtures(main: Batch, detail: Batch, marketAtlas: OscSignAtlas, foodAtlas: OscSignAtlas) {
  const mats = getBasementMats()
  const pbr = oscRetailPbr()
  const y = DAIMARU_B2_Y

  for (const f of daimaruB2Fixtures) {
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const w = f.x1 - f.x0
    const d = f.z1 - f.z0

    switch (f.kind) {
      case 'navyPierOrganic':
      case 'navyPierProducers':
      case 'navyPierFloral':
      case 'navyPierBrand': {
        // Glossy deep-navy square-tile pier (#182742) grounded cleanly at y = -12 up to ceiling
        main.block(cx, y + 0.08, cz, w, 0.16, d, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        main.block(cx, y + 0.164 + (f.height - 0.17) / 2, cz, w - 0.02, f.height - 0.17, d - 0.02, 0xffffff, mats.yamadaNavyTile)
        if (f.kind === 'navyPierOrganic') {
          marketAtlas.stamp('pier-why-organic', cx - w / 2 - 0.025, y + 1.88, cz, -halfPi)
          marketAtlas.stamp('pier-why-organic', cx, y + 1.88, cz + d / 2 + 0.025, 0)
          // Oak-framed cobalt producer board on north face (-Z)
          detail.block(cx, y + 1.88, cz - d / 2 - 0.025, 1.54, 2.24, 0.04, 0xffffff, pbr.warmOak)
          marketAtlas.stamp('pier-cobalt-board', cx, y + 1.88, cz - d / 2 - 0.068, pi)
        } else if (f.kind === 'navyPierProducers') {
          marketAtlas.stamp('pier-local-producers', cx, y + 1.88, cz - d / 2 - 0.025, pi)
          marketAtlas.stamp('pier-local-producers', cx + w / 2 + 0.025, y + 1.88, cz, halfPi)
          detail.block(cx - w / 2 - 0.025, y + 1.88, cz, 0.04, 2.24, 1.54, 0xffffff, pbr.warmOak)
          marketAtlas.stamp('pier-cobalt-board', cx - w / 2 - 0.068, y + 1.88, cz, -halfPi)
        } else if (f.kind === 'navyPierFloral') {
          // Corner glowing white FLO / RAL letters matching b2f_yamada_store_floral_corner_202612.jpg
          marketAtlas.stamp('pier-floral-flo', cx - w / 2 - 0.025, y + 2.86, cz, -halfPi)
          marketAtlas.stamp('pier-floral-ral', cx, y + 2.86, cz + d / 2 + 0.025, 0)
        } else {
          marketAtlas.stamp('pier-yamada-brand', cx, y + 2.1, cz - d / 2 - 0.025, pi)
          marketAtlas.stamp('pier-yamada-brand', cx, y + 2.1, cz + d / 2 + 0.025, 0)
        }
        break
      }

      case 'floralTierIsland': {
        // Stepped cedar flower market display overflowing with vibrant floral bouquets
        main.block(cx, y + 0.28, cz, w - 0.04, 0.56, d - 0.04, 0xffffff, mats.yamadaOakSlat)
        main.block(cx, y + 0.68, cz, w * 0.72, 0.24, d * 0.72, 0xffffff, mats.yamadaOakSlat)
        const blooms = [0xf2789a, 0xffd24c, 0xfff7f2, 0xf25c54, 0xd49ce8, 0xffa652]
        const nx = Math.max(2, Math.floor(w / 0.58))
        const nz = Math.max(2, Math.floor(d / 0.58))
        for (let ix = 0; ix < nx; ix++) {
          for (let iz = 0; iz < nz; iz++) {
            const bx = f.x0 + 0.3 + ((ix + 0.5) * (w - 0.6)) / nx
            const bz = f.z0 + 0.3 + ((iz + 0.5) * (d - 0.6)) / nz
            const inner = Math.abs(bx - cx) < w * 0.32 && Math.abs(bz - cz) < d * 0.32
            const by = y + (inner ? 0.94 : 0.7)
            detail.block(bx, by - 0.08, bz, 0.24, 0.16, 0.24, 0x2c4e24, pbr.champagneLimestone)
            detail.dot(bx, by + 0.08, bz, 0.32, 0.24, 0.32, blooms[(ix * 3 + iz) % blooms.length])
          }
        }
        break
      }

      case 'chillerSeafood':
        buildOakChillerIsland(main, detail, marketAtlas, f, [0xeb7844, 0xd25e2c, 0xf5ecd8, 0xb84e24], 'pop-salmon')
        break
      case 'chillerProduce':
        buildOakChillerIsland(main, detail, marketAtlas, f, [0x4c9442, 0x72b652, 0xd84638, 0xe8b83c], 'pop-produce')
        break
      case 'chillerFruit':
        buildOakChillerIsland(main, detail, marketAtlas, f, [0xd43838, 0xa8d452, 0xf29632, 0xf5d654], 'pop-produce')
        break
      case 'chillerMeat':
        buildOakChillerIsland(main, detail, marketAtlas, f, [0xb83630, 0xd45a4c, 0xead4be, 0x8e2824], 'pop-wagyu')
        break
      case 'chillerDairy':
        buildOakChillerIsland(main, detail, marketAtlas, f, [0xf6f4ee, 0x4a7ec4, 0xf2d462, 0xe8e2d4], 'pop-produce')
        break

      case 'gondolaGrocery': {
        // Double-sided oak & black-steel organic grocery aisle gondola
        main.block(cx, y + 0.1, cz, w - 0.06, 0.2, d - 0.06, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        main.block(cx, y + 0.98, cz, 0.24, 1.56, d - 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        const jarCols = [0xc83e2c, 0xe2a83c, 0x3b6e3e, 0xf2ebe0, 0x284c82, 0x8a482c]
        for (const sy of [0.45, 0.88, 1.32, 1.7]) {
          main.block(cx, y + sy, cz, w - 0.1, 0.04, d - 0.14, 0xffffff, pbr.warmOak)
          for (let iz = 0; iz < 10; iz++) {
            const pz = f.z0 + 0.45 + (iz * (d - 0.9)) / 9
            for (const s of [-1, 1]) {
              detail.block(cx + s * (w * 0.28), y + sy + 0.16, pz, 0.26, 0.26, 0.44, jarCols[(iz + Math.round(sy * 3)) % jarCols.length], pbr.champagneLimestone)
            }
          }
        }
        break
      }

      case 'wallSeafoodDeli':
      case 'wallMeatDeli':
      case 'tomizawaWall':
      case 'deliveryCounter':
      case 'bakeryWall':
      case 'bakerySouthCounter': {
        const isSouth = f.face === 'S'
        const isNorth = f.face === 'N'
        const isEast = f.face === 'E'
        const isLight = f.kind === 'tomizawaWall'
        const isBakery = f.kind === 'bakeryWall' || f.kind === 'bakerySouthCounter'
        // Structural rear case + upper illuminated fascia box
        const backDepth = isEast ? w * 0.62 : d * 0.62
        const bx = isEast ? f.x0 + backDepth / 2 : cx
        const bz = isSouth ? f.z0 + backDepth / 2 : isNorth ? f.z1 - backDepth / 2 : cz
        main.block(bx, y + f.height / 2, bz, isEast ? backDepth : w - 0.04, f.height, isEast ? d - 0.04 : backDepth, isLight ? 0xf2ece0 : isBakery ? 0x362820 : yamadaNavyTileHex, isLight ? pbr.champagneLimestone : isBakery ? pbr.walnut : mats.yamadaNavyTile)
        // Front oak service/chiller counter grounded cleanly at y = -12
        const counterD = isEast ? w - backDepth - 0.04 : d - backDepth - 0.04
        const fx = isEast ? f.x1 - counterD / 2 : cx
        const fz = isSouth ? f.z1 - counterD / 2 : isNorth ? f.z0 + counterD / 2 : cz
        main.block(fx, y + 0.48, fz, isEast ? counterD : w - 0.12, 0.96, isEast ? d - 0.12 : counterD, 0xffffff, mats.yamadaOakSlat)
        main.block(fx, y + 0.99, fz, isEast ? counterD + 0.04 : w - 0.08, 0.05, isEast ? d - 0.08 : counterD + 0.04, 0xf6f2ea, pbr.brushedAluminum)
        // Upper illuminated fascia soffit + warm showcase wash
        main.block(fx, y + 3.12, fz, isEast ? counterD : w - 0.04, 0.82, isEast ? d - 0.04 : counterD, isLight ? 0xeee6d8 : OSC_PALETTE.darkCharcoal, isLight ? pbr.champagneLimestone : pbr.darkCharcoalFrame)
        detail.block(fx, y + 2.68, fz, isEast ? 0.16 : w - 0.3, 0.04, isEast ? d - 0.3 : 0.16, 0xffe8be, glow)

        // Merchandise / bread loaves / shipping boxes on counter
        const span = isEast ? d - 0.8 : w - 0.8
        const items = Math.min(14, Math.max(4, Math.floor(span / 1.15)))
        for (let i = 0; i < items; i++) {
          const off = -span / 2 + ((i + 0.5) * span) / items
          const px = isEast ? fx : cx + off
          const pz = isEast ? cz + off : fz
          const col =
            f.kind === 'deliveryCounter'
              ? 0xc69c68
              : isBakery
                ? [0xd99b48, 0xc27a34, 0xe8ba68][i % 3]
                : isLight
                  ? [0xf4ebd8, 0xc89a56, 0x7b5638][i % 3]
                  : [0xd45834, 0x5c9646, 0xe6aa48][i % 3]
          detail.block(px, y + 1.14, pz, 0.48, 0.22, 0.48, col, pbr.champagneLimestone)
        }

        // Fascia signage panel (strictly proud >= 0.025 m)
        if (f.kind === 'tomizawaWall') {
          marketAtlas.stamp('fascia-tomizawa', cx, y + 3.12, f.z1 + 0.025, 0)
        } else if (f.kind === 'deliveryCounter') {
          marketAtlas.stamp('fascia-delivery', cx, y + 3.12, f.z0 - 0.025, pi)
        } else if (f.kind === 'wallSeafoodDeli') {
          marketAtlas.stamp('fascia-seafood', cx, y + 3.12, f.z1 + 0.025, 0)
        } else if (f.kind === 'wallMeatDeli') {
          marketAtlas.stamp('fascia-meat', cx - 10, y + 3.12, f.z0 - 0.025, pi)
          marketAtlas.stamp('fascia-meat', cx + 10, y + 3.12, f.z0 - 0.025, pi)
        } else if (f.kind === 'bakeryWall') {
          foodAtlas.stamp('bakery-yamada', f.x1 + 0.025, y + 3.12, cz, halfPi)
        } else if (f.kind === 'bakerySouthCounter') {
          foodAtlas.stamp('bakery-roastery', cx, y + 3.12, f.z0 - 0.025, pi)
        }
        break
      }

      case 'tomizawaIsland':
      case 'tomizawaEastDry':
      case 'dairySouthChiller': {
        main.block(cx, y + 0.1, cz, w - 0.06, 0.2, d - 0.06, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        main.block(cx, y + f.height / 2 + 0.08, cz, w - 0.1, f.height - 0.24, d - 0.1, 0xf2ece0, pbr.warmOak)
        for (const sy of [0.65, 1.2, 1.72]) {
          if (sy > f.height - 0.25) continue
          detail.block(cx - w / 2 + 0.03, y + sy, cz, 0.06, 0.04, d - 0.24, 0xffe8c0, glow)
        }
        break
      }

      case 'infoDesk': {
        // Grounded oak INFO desk + circular dark-navy INFO pylon
        main.block(cx, y + 0.48, cz, w - 0.06, 0.96, d - 0.06, 0xffffff, mats.yamadaOakSlat)
        main.block(cx, y + 0.99, cz, w, 0.05, d, 0xf6f2ea, pbr.champagneLimestone)
        main.block(cx, y + 1.82, cz, 1.28, 1.56, 0.18, yamadaNavy, pbr.darkCharcoalFrame)
        marketAtlas.stamp('badge-info', cx, y + 1.88, cz - 0.115, pi)
        marketAtlas.stamp('badge-info', cx, y + 1.88, cz + 0.115, 0)
        break
      }

      case 'cashierBank': {
        // Multi-lane Yamada Store CASHIER self/staff checkout counter bank + overhead CASHIER sign
        main.block(cx, y + 0.45, cz, w - 0.06, 0.9, d - 0.06, 0xffffff, mats.yamadaOakSlat)
        main.block(cx, y + 0.93, cz, w, 0.05, d, 0xffffff, pbr.brushedAluminum)
        // 3 POS touchscreen kiosks + bag stands mounted along counter top
        for (let k = -1; k <= 1; k++) {
          const px = cx + k * 1.75
          detail.block(px, y + 1.06, cz, 0.14, 0.22, 0.14, OSC_PALETTE.darkCharcoal, steel)
          detail.block(px, y + 1.24, cz, 0.36, 0.28, 0.08, OSC_PALETTE.darkCharcoal, steel)
          detail.block(px, y + 1.24, cz + (f.id === 'b2CashierNorth' ? 0.055 : -0.055), 0.3, 0.22, 0.015, 0xc8e8ff, glow)
        }
        // Overhead glowing CASHIER canopy suspended above the northern bank (spans aisle cleanly)
        if (f.id === 'b2CashierNorth') {
          const beamZ = 93.8
          main.block(cx, DAIMARU_B2_CEIL_WORLD_Y - 0.48, beamZ, 0.16, 0.7, 5.0, yamadaNavy, pbr.darkCharcoalFrame)
          for (const rz of [beamZ - 1.8, beamZ + 1.8]) {
            detail.block(cx, DAIMARU_B2_CEIL_WORLD_Y - 0.06, rz, 0.04, 0.12, 0.04, 0xffffff, pbr.brushedAluminum)
          }
          marketAtlas.stamp('fascia-cashier', cx - 0.105, DAIMARU_B2_CEIL_WORLD_Y - 0.48, beamZ, -halfPi)
          marketAtlas.stamp('fascia-cashier', cx + 0.105, DAIMARU_B2_CEIL_WORLD_Y - 0.48, beamZ, halfPi)
        }
        break
      }

      case 'sushiBooth': {
        // Standing SUSHI Bar: natural timber post-and-beam pavilion, crisp white indigo SUSHI noren, pale oak counter!
        const backZ = f.z0 + 1.5
        main.block(cx, y + f.height / 2, backZ, w - 0.06, f.height, 3.0, 0x3b2c20, pbr.walnut)
        // Warm illuminated hinoki-wood slatted backdrop inside sushi booth (avoids flat black void!)
        main.block(cx, y + 2.0, f.z0 + 3.06, w - 0.44, 1.88, 0.08, 0xe8d0aa, pbr.warmOak)
        detail.block(cx, y + 2.86, f.z0 + 3.14, w - 0.8, 0.04, 0.08, 0xffe6b2, glow)
        // Grounded pale oak standing sushi bar counter (local y in [0, 1.04])
        main.block(cx, y + 0.5, f.z1 - 0.55, w - 0.44, 1.0, 0.84, 0xffffff, mats.yamadaOakSlat)
        main.block(cx, y + 1.03, f.z1 - 0.55, w - 0.36, 0.06, 0.94, 0xebd7b8, pbr.warmOak)
        // Natural cedar/oak timber pavilion posts cleanly flanking outside the 5.46 m SUSHI noren span!
        for (const px of [f.x0 + 0.18, cx - 3.05, cx + 3.05, f.x1 - 0.18]) {
          main.block(px, y + 1.56, f.z1 - 0.14, 0.2, 3.12, 0.2, 0xffffff, pbr.warmOak)
        }
        main.block(cx, y + 3.04, f.z1 - 0.14, w - 0.1, 0.2, 0.24, 0xffffff, pbr.warmOak)
        detail.block(cx, y + 2.9, f.z1 - 0.14, w - 0.6, 0.04, 0.1, 0xffe4aa, glow)
        // Crisp white cotton 6-panel hanging noren with bold indigo SUSHI (unobstructed between inner posts!)
        main.block(cx, y + 2.28, f.z1 - 0.14, 5.46, 1.14, 0.04, 0xf4f0e8, pbr.matteWhiteCeiling)
        foodAtlas.stamp('sushi-noren', cx, y + 2.28, f.z1 - 0.095, 0)
        // Grounded standing menu board tucked cleanly inside west corner of booth
        detail.block(f.x0 + 0.72, y + 0.7, f.z1 - 0.18, 0.94, 1.38, 0.08, OSC_PALETTE.darkCharcoal, steel)
        foodAtlas.stamp('sushi-menu', f.x0 + 0.72, y + 0.7, f.z1 - 0.11, 0)
        break
      }

      case 'pizzaCounter': {
        // YAMADA'S SPECIAL PIZZA: brushed stainless counter, shaded open stainless kitchen window, seamless ripple steel fascia, red marquee!
        const backZ = f.z0 + 1.35
        main.block(cx, y + f.height / 2, backZ, w - 0.06, f.height, 2.7, 0x3b3d42, pbr.darkCharcoalFrame)
        // Shaded stainless open kitchen backdrop + prep counter + slim warm overhead LED wash (ZERO blown-out white wall!)
        main.block(cx, y + 1.82, f.z0 + 2.76, w - 0.88, 1.52, 0.08, 0xc2c8ce, pbr.brushedAluminum)
        detail.block(cx, y + 2.48, f.z1 - 0.95, w - 1.4, 0.045, 0.12, 0xffebc2, glow)
        // Stainless kitchen prep bench + golden pizzas + stacked pizza-screen tower + 2 dome heat lamps
        main.block(cx, y + 1.04, f.z1 - 1.15, w - 1.4, 0.06, 0.78, 0xffffff, pbr.brushedAluminum)
        for (const px of [cx - 2.1, cx - 0.6, cx + 0.9]) {
          detail.block(px, y + 1.11, f.z1 - 1.08, 0.56, 0.05, 0.56, 0xe8b04c, pbr.champagneLimestone, 0, 0, 0, discGeo)
          detail.block(px, y + 1.14, f.z1 - 1.08, 0.44, 0.02, 0.44, 0xc83e2c, pbr.champagneLimestone, 0, 0, 0, discGeo)
        }
        for (let t = 0; t < 7; t++) {
          detail.block(cx + 2.45, y + 1.14 + t * 0.12, f.z1 - 0.96, 0.54, 0.035, 0.54, 0xffffff, pbr.brushedAluminum, 0, 0, 0, discGeo)
        }
        for (const lx of [cx - 1.35, cx + 0.65]) {
          detail.block(lx, y + 2.38, f.z1 - 1.0, 0.04, 0.24, 0.04, OSC_PALETTE.darkCharcoal, steel)
          detail.block(lx, y + 2.18, f.z1 - 1.0, 0.34, 0.18, 0.34, 0x2c3036, pbr.brushedAluminum, 0, 0, 0, discGeo)
          detail.dot(lx, y + 2.08, f.z1 - 1.0, 0.16, 0.1, 0.16, 0xffe4aa, glow)
        }
        // Brushed stainless lower counter (local y in [0, 1.06])
        main.block(cx, y + 0.53, f.z1 - 0.45, w - 0.08, 1.06, 0.86, 0xffffff, pbr.brushedAluminum)
        // Flanking brushed stainless jambs + clear prep pass-through glass
        for (const sx of [f.x0 + 0.35, f.x1 - 0.35]) {
          main.block(sx, y + 1.82, f.z1 - 0.45, 0.62, 1.52, 0.86, 0xffffff, pbr.brushedAluminum)
        }
        main.block(cx, y + 1.82, f.z1 - 0.06, w - 1.4, 1.44, 0.03, 0xb8d4de, pbr.clearGlass)
        // Signature seamless hammered water-ripple stainless steel upper fascia (local y in [2.60, 3.55])!
        main.block(cx, y + 3.08, f.z1 - 0.45, w - 0.06, 0.94, 0.88, 0xffffff, mats.yamadaRippleSteel)
        // Bold red-box white-letter YAMADA'S SPECIAL PIZZA marquee proud on lower stainless front
        foodAtlas.stamp('pizza-marquee', cx, y + 0.56, f.z1 + 0.025, 0)
        break
      }

      case 'coffeeRoaster': {
        // Locally Roasted COFFEE (KYOWA'S COFFEE): brown glazed square-tile wall + oak/stainless counter + 3 black BONMAC dispensers!
        main.block(cx, y + f.height / 2, f.z0 + 1.45, w - 0.06, f.height, 2.9, 0xffffff, mats.yamadaCoffeeBrownTile)
        foodAtlas.stamp('coffee-roaster-wall', cx, y + 2.52, f.z0 + 2.93, 0)
        // Grounded oak cabinet + brushed stainless counter top
        main.block(cx, y + 0.46, f.z1 - 0.56, w - 0.12, 0.92, 1.08, 0xffffff, mats.yamadaOakSlat)
        main.block(cx, y + 0.95, f.z1 - 0.56, w - 0.08, 0.06, 1.12, 0xffffff, pbr.brushedAluminum)
        // 3 tall matte-black stainless BONMAC coffee dispensers with glowing touchscreens!
        for (const dx of [-2.4, 0, 2.4]) {
          const mx = cx + dx
          detail.block(mx, y + 1.44, f.z1 - 0.54, 0.66, 0.92, 0.62, 0x1e2024, pbr.darkCharcoalFrame)
          detail.block(mx, y + 1.48, f.z1 - 0.21, 0.24, 0.42, 0.03, 0x9cd6ff, glow)
          detail.block(mx, y + 1.1, f.z1 - 0.2, 0.34, 0.06, 0.14, 0xffffff, pbr.brushedAluminum)
          // Clear bean hopper on top
          detail.block(mx, y + 1.98, f.z1 - 0.54, 0.48, 0.16, 0.38, 0x4b3120, pbr.walnut)
        }
        break
      }

      case 'wineCellarWall': {
        main.block(cx, y + f.height / 2, f.z0 + 1.6, w - 0.06, f.height, 3.2, 0x3b2a20, pbr.walnut)
        for (const sy of [0.55, 1.1, 1.65, 2.2, 2.75]) {
          detail.block(cx, y + sy, f.z1 - 0.65, w - 0.5, 0.05, 0.6, 0xffffff, pbr.warmOak)
          for (let i = 0; i < 9; i++) {
            const bx = f.x0 + 0.55 + (i * (w - 1.1)) / 8
            detail.block(bx, y + sy + 0.2, f.z1 - 0.55, 0.09, 0.32, 0.09, i % 2 === 0 ? 0x1d4226 : 0x5c1c24, steel, 0, 0, 0, discGeo)
          }
        }
        break
      }

      case 'wineCube': {
        // Stainless double-door chilled wine cooler & framed GOOD WINE, GOOD VIBES / CHEERS! lightbox cube
        main.block(cx, y + 0.95, cz, w - 0.08, 1.9, d - 0.08, 0xffffff, pbr.brushedAluminum)
        // Upper warm cream lightbox framed cleanly by 4 brushed stainless corner pilasters (zero exposed white edges!)
        main.block(cx, y + 2.3, cz, w - 0.14, 0.74, d - 0.14, 0xf6ebd4, pbr.champagneLimestone)
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            main.block(cx + sx * (w / 2 - 0.18), y + 2.3, cz + sz * (d / 2 - 0.18), 0.28, 0.78, 0.28, 0xffffff, pbr.brushedAluminum)
          }
        }
        foodAtlas.stamp('wine-good-vibes', cx + w / 2 - 0.03, y + 2.3, cz, halfPi)
        foodAtlas.stamp('wine-good-vibes', cx, y + 2.3, cz - d / 2 + 0.03, pi)
        foodAtlas.stamp('wine-cheers', cx, y + 2.3, cz + d / 2 - 0.03, 0)
        foodAtlas.stamp('wine-cheers', cx - w / 2 + 0.03, y + 2.3, cz, -halfPi)
        // Glazed wine shelf fronts with illuminated amber shelves & bottles
        for (const [fx, fz, isZ] of [
          [cx, f.z1 - 0.02, true],
          [cx, f.z0 + 0.02, true],
          [f.x1 - 0.02, cz, false],
        ] as const) {
          detail.block(fx, y + 0.96, fz, isZ ? w - 0.5 : 0.03, 1.62, isZ ? 0.03 : d - 0.5, 0xb8d4de, pbr.clearGlass)
        }
        break
      }

      case 'wineTastingBar': {
        // Self-Serve WINE Tasting Bar: perforated oak cabinet + dark recessed Enomatic dispensers + oak end cheeks + framed WINE header!
        main.block(cx, y + 0.55, cz, w - 0.08, 1.1, d - 0.18, 0x9c6b42, mats.yamadaOakSlat)
        main.block(cx, y + 1.48, cz, w - 0.06, 0.74, d - 0.18, 0x202226, pbr.darkCharcoalFrame)
        main.block(cx, y + 2.16, cz, w - 0.08, 0.58, d - 0.18, 0xf6ebd4, pbr.champagneLimestone)
        // Grounded full-height natural-oak structural end-panels on ±Z cheeks (eliminates blank glowing side slab!)
        for (const sz of [-1, 1]) {
          main.block(cx, y + 1.24, cz + sz * (d / 2 - 0.045), w - 0.04, 2.48, 0.08, 0xffffff, pbr.warmOak)
        }
        main.block(cx, y + 2.48, cz, w - 0.04, 0.06, d - 0.18, 0xffffff, pbr.warmOak)
        // Dark metallic Enomatic showcase niche + slim top warm LED wash + tap screens + 5 bottles (ZERO blinding white slab!)
        for (const s of [-1, 1]) {
          detail.block(cx + s * (w / 2 - 0.01), y + 1.78, cz, 0.03, 0.04, d - 0.36, 0xffe4b2, glow)
          detail.block(cx + s * (w / 2 - 0.005), y + 1.22, cz, 0.05, 0.04, d - 0.36, 0xffffff, pbr.warmOak)
          for (let b = 0; b < 5; b++) {
            const bz = cz - 0.8 + b * 0.4
            detail.block(cx + s * (w / 2 + 0.015), y + 1.67, bz, 0.025, 0.08, 0.24, 0x8cc9a8, glow)
            detail.block(cx + s * (w / 2 + 0.02), y + 1.43, bz, 0.07, 0.36, 0.07, b % 2 === 0 ? 0x1e4028 : 0x621c22, steel, 0, 0, 0, discGeo)
          }
        }
        foodAtlas.stamp('wine-bar-header', cx + w / 2 - 0.005, y + 2.16, cz, halfPi)
        foodAtlas.stamp('wine-bar-header', cx - w / 2 + 0.005, y + 2.16, cz, -halfPi)
        break
      }

      case 'wineLoungeWall': {
        // Dark cocoa glazed square-tile wall (#3a2d26) + grounded continuous oak banquette bench!
        main.block(f.x0 + 0.55, y + f.height / 2, cz, 1.1, f.height, d - 0.06, 0xffffff, mats.yamadaCocoaTile)
        foodAtlas.stamp('wine-lounge-slogan', f.x0 + 1.13, y + 2.45, cz, halfPi)
        // Warm brass wall sconces above banquette
        for (const sz of [75.0, 79.5, 84.0]) {
          detail.dot(f.x0 + 1.18, y + 2.02, sz, 0.14, 0.14, 0.14, 0xffe6aa, glow)
        }
        // Grounded oak banquette plinth + upholstered seat cushion + backrest (local y from 0!)
        main.block(f.x1 - 0.46, y + 0.2, cz, 0.88, 0.4, d - 0.16, 0x4b3324, pbr.walnut)
        main.block(f.x1 - 0.46, y + 0.45, cz, 0.9, 0.1, d - 0.18, 0xd8c6ac, pbr.champagneLimestone)
        main.block(f.x0 + 1.2, y + 0.78, cz, 0.18, 0.56, d - 0.18, 0xd8c6ac, pbr.champagneLimestone)
        break
      }

      case 'wineLoungeTable': {
        // Grounded oak lounge dining table with matte-black pedestal base + 2 grounded oak stools (0 floating legs!)
        main.block(cx, y + 0.03, cz, 0.66, 0.06, 0.66, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        main.block(cx, y + 0.39, cz, 0.14, 0.66, 0.14, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        main.block(cx, y + 0.75, cz, 1.18, 0.06, 1.12, 0xffffff, pbr.warmOak)
        // Two grounded chairs/stools strictly inside collision bounds [x0, x1] x [z0, z1]
        for (const sx of [f.x0 + 0.36, f.x1 - 0.36]) {
          for (const legZ of [-0.18, 0.18]) {
            detail.block(sx, y + 0.22, cz + legZ, 0.06, 0.44, 0.06, 0xffffff, pbr.warmOak)
          }
          detail.block(sx, y + 0.46, cz, 0.44, 0.06, 0.44, 0xffffff, pbr.warmOak)
        }
        break
      }

      case 'wineSlantRack': {
        // Slanted natural-oak 3-tier wine bottle racks + black country signboards (b2f_yamada_store_wine_bakery_west_202612.jpg)
        main.block(cx, y + 0.12, cz, w - 0.06, 0.24, d - 0.06, 0x3b2c20, pbr.walnut)
        main.block(cx, y + 0.62, cz, w - 0.1, 0.76, d - 0.14, 0xffffff, mats.yamadaOakSlat)
        // Slanted oak bottle shelves + rows of emerald & burgundy bottles
        for (const s of [-1, 1]) {
          detail.block(cx, y + 1.04, cz + s * 0.56, w - 0.16, 0.06, 0.92, 0xffffff, pbr.warmOak, 0, s * 0.22)
          for (let i = 0; i < 14; i++) {
            const bx = f.x0 + 0.48 + (i * (w - 0.96)) / 13
            detail.block(bx, y + 1.18, cz + s * 0.54, 0.1, 0.26, 0.1, (i + (s > 0 ? 1 : 0)) % 3 === 0 ? 0x621c22 : 0x1e4028, steel, 0, 0, 0, discGeo)
          }
        }
        // Overhead black origin signboard mounted on slender steel posts
        for (const px of [cx - 2.6, cx + 2.6]) {
          detail.block(px, y + 1.24, cz, 0.05, 0.52, 0.05, OSC_PALETTE.darkCharcoal, steel)
        }
        detail.block(cx - 2.6, y + 1.56, cz, 2.66, 0.6, 0.06, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        detail.block(cx + 2.6, y + 1.56, cz, 2.66, 0.6, 0.06, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        foodAtlas.stamp('wine-origin-france', cx - 2.6, y + 1.56, cz + 0.055, 0)
        foodAtlas.stamp('wine-origin-france', cx - 2.6, y + 1.56, cz - 0.055, pi)
        foodAtlas.stamp('wine-origin-japan', cx + 2.6, y + 1.56, cz + 0.055, 0)
        foodAtlas.stamp('wine-origin-japan', cx + 2.6, y + 1.56, cz - 0.055, pi)
        break
      }

      case 'bakeryIsland': {
        // Warm oak bakery pastry island with croissants, brioche & artisan bread baskets
        main.block(cx, y + 0.46, cz, w - 0.06, 0.92, d - 0.06, 0xffffff, mats.yamadaOakSlat)
        main.block(cx, y + 0.95, cz, w, 0.06, d, 0xf4ece0, pbr.champagneLimestone)
        main.block(cx, y + 1.18, cz, w - 0.36, 0.4, d - 0.4, 0xb8d4de, pbr.clearGlass)
        for (let i = 0; i < 6; i++) {
          const bx = f.x0 + 0.55 + (i * (w - 1.1)) / 5
          for (const sz of [-0.65, 0.65]) {
            detail.block(bx, y + 1.06, cz + sz, 0.64, 0.14, 0.52, i % 2 === 0 ? 0xd99b48 : 0xc67c32, pbr.warmOak)
          }
        }
        break
      }

      case 'liftBackWall': {
        main.block(cx, y + f.height / 2, cz, w, f.height, d, 0xffffff, mats.yamadaNavyTile)
        break
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 5. B1F: ごちそうパラダイス (West Sweets, East Deli/Bakery, Starbucks Reserve)
// ----------------------------------------------------------------------------
function buildB1CeilingsAndFloorInlays(main: Batch, detail: Batch) {
  const mats = getBasementMats()
  const pbr = oscRetailPbr()
  const y = DAIMARU_B1_Y
  const ceilY = DAIMARU_B1_CEIL_WORLD_Y

  const westUpWell = escalatorWellBox(
    daimaruBasementEscalators.find((e) => e.id === 'West_B1_1F')!,
    0.16,
    0.12,
  )
  const eastUpWell = escalatorWellBox(
    daimaruBasementEscalators.find((e) => e.id === 'East_B1_1F')!,
    0.16,
    0.12,
  )

  // ---- 5a. West Sweets Hall Ceiling: Dark Charcoal-Slate Bands & Silver Refex Mirrored Strips! ----
  // Exclude West_B1_1F well AND South Escalator luminous ring-chandelier plaza [-39.0, -16.3] x [97.0, 105.6]
  const chandelierZone: Bounds2D = { x0: -39.0, x1: -16.26, z0: 97.0, z1: 105.6 }
  const westCeilBase: Bounds2D = {
    x0: DAIMARU_B1_WEST_BOUNDS.x0 + 0.34,
    x1: DAIMARU_B1_WEST_BOUNDS.x1 - 0.34,
    z0: DAIMARU_B1_WEST_BOUNDS.z0 + 0.34,
    z1: DAIMARU_B1_WEST_BOUNDS.z1 - 0.34,
  }
  const westTiles = subtractRects([westCeilBase], [westUpWell, chandelierZone])
  for (const r of westTiles) {
    main.block((r.x0 + r.x1) / 2, ceilY + 0.04, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.08, r.z1 - r.z0, 0xf4f2ec, pbr.matteWhiteCeiling)
  }

  // Alternating dark charcoal-slate soffit bands (#3a3e44) & glossy silver Refex mirrored strips!
  // Subtract West_B1_1F well (padded cleanly for escalator rider headroom) & chandelierZone from every strip!
  const westUpClear = escalatorWellBox(
    daimaruBasementEscalators.find((e) => e.id === 'West_B1_1F')!,
    0.45,
    0.38,
  )
  const bandExclusions: readonly Bounds2D[] = [westUpClear, chandelierZone]
  for (let z = 68.5; z <= 116.5; z += 4.0) {
    // Gochipara multi-tier dark-grey mirror-trimmed stepped architectural beams
    // (strictly disjoint Y & Z tiers, clipped cleanly outside escalator well & chandelier plaza)
    for (const r of subtractRects([{ x0: -50.2, x1: -18.2, z0: z - 0.82, z1: z + 0.82 }], bandExclusions)) {
      const rw = r.x1 - r.x0
      const rd = r.z1 - r.z0
      const rcx = (r.x0 + r.x1) / 2
      const rcz = (r.z0 + r.z1) / 2
      // Upper stepped charcoal-slate coffer base (y ∈ [ceilY - 0.095, ceilY - 0.015])
      main.block(rcx, ceilY - 0.055, rcz, rw, 0.08, rd, 0xffffff, mats.gochiparaCharcoalSoffit)
      // Lower narrower stepped dark-grey beam rib + flanking specular Refex mirror edge trim
      if (rd > 0.72) {
        main.block(rcx, ceilY - 0.145, rcz, rw, 0.08, rd - 0.36, 0x33373d, mats.gochiparaCharcoalSoffit)
        for (const s of [-1, 1]) {
          const trimZ = rcz + s * (rd / 2 - 0.135)
          main.block(rcx, ceilY - 0.145, trimZ, rw, 0.064, 0.05, 0xffffff, mats.gochiparaRefexMirror)
          detail.block(rcx, ceilY - 0.102, rcz + s * (rd / 2 - 0.065), rw - 0.12, 0.012, 0.024, 0xffe8c2, glow)
        }
      }
      for (let x = Math.ceil((r.x0 + 1.2) / 4.6) * 4.6; x <= r.x1 - 1.2; x += 4.6) {
        detail.dot(x, ceilY - 0.21, rcz, 0.16, 0.036, 0.16, 0xfff4dc, glow)
      }
    }
    // Flanking glossy silver Refex mirrored ceiling strip (strictly clipped outside escalator well & chandelier plaza)
    const mz = z + 1.92
    for (const r of subtractRects([{ x0: -50.2, x1: -18.2, z0: mz - 0.86, z1: mz + 0.86 }], bandExclusions)) {
      main.block((r.x0 + r.x1) / 2, ceilY - 0.032, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.04, r.z1 - r.z0, 0xffffff, mats.gochiparaRefexMirror)
    }
  }

  // ---- Luminous Ring-Chandelier & Frosted Globe Pendant Plaza (South Esc / Kiyasu Landing) ----
  // End the ceiling inside the 14 cm stone collar, not flush with its
  // exposed face at either end of the two central stairs.
  for (const r of subtractRects([chandelierZone], [{ ...steps70, x0: steps70.x0 - 0.07 }]))
    main.block((r.x0 + r.x1) / 2, ceilY + 0.04, (r.z0 + r.z1) / 2,
      r.x1 - r.x0, 0.08, r.z1 - r.z0, 0xf8f8f5, pbr.matteWhiteCeiling)
  // 3 large suspended luminous white ring chandeliers (strictly >= 1.0 m clear of SW_B2_B1 upper blade at x=-25.85, z in [99.56,102.24]!)
  const rings: readonly [cx: number, cz: number, r: number, dropY: number][] = [
    [-21.2, 99.52, 1.65, ceilY - 0.42],
    [-23.6, 103.8, 1.25, ceilY - 0.5],
    [-31.6, 100.8, 1.2, ceilY - 0.48],
  ]
  const segs = 16
  for (const [rcx, rcz, rad, ry] of rings) {
    const segLen = (2 * pi * rad) / segs + 0.03
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * pi * 2
      const sx = rcx + Math.cos(a) * rad
      const sz = rcz + Math.sin(a) * rad
      main.block(sx, ry, sz, 0.09, 0.09, segLen, 0xfffef8, glow, -a)
    }
    // 4 slender white steel suspension wires up to ceiling
    for (let k = 0; k < 4; k++) {
      const a = (k * pi) / 2
      const wx = rcx + Math.cos(a) * rad
      const wz = rcz + Math.sin(a) * rad
      const rh = ceilY - (ry + 0.045)
      detail.block(wx, ry + 0.045 + rh / 2, wz, 0.018, rh, 0.018, 0xffffff, pbr.brushedAluminum)
    }
  }
  // Clustered frosted white glass globe pendants around the luminous rings
  const globes: readonly [gx: number, gz: number, dia: number, drop: number][] = [
    [-19.2, 98.8, 0.34, 0.72],
    [-23.2, 98.5, 0.28, 0.86],
    [-22.6, 102.2, 0.36, 0.68],
    [-25.6, 104.2, 0.28, 0.9],
    [-27.8, 99.4, 0.32, 0.78],
    [-28.6, 103.2, 0.36, 0.72],
    [-34.2, 98.8, 0.3, 0.82],
    [-35.0, 102.6, 0.34, 0.76],
    [-18.4, 100.8, 0.28, 0.8],
    [-20.4, 104.3, 0.3, 0.74],
  ]
  for (const [gx, gz, dia, drop] of globes) {
    const gy = ceilY - drop
    const rodH = drop - dia / 2
    detail.block(gx, ceilY - rodH / 2, gz, 0.016, rodH, 0.016, 0xffffff, pbr.brushedAluminum)
    detail.dot(gx, gy, gz, dia, dia, dia, 0xfffdf6, glow)
  }

  // Subtle polished white marble floor inlay runner along West Sweets main promenade
  main.block(-34.2, y + 0.011, 71.2, 33.0, 0.004, 2.8, 0xffffff, mats.gochiparaWhiteMarble)
  main.block(-34.2, y + 0.011, 114.2, 30.0, 0.004, 2.8, 0xffffff, mats.gochiparaWhiteMarble)

  // ---- 5b. East Deli/Bakery Hall Ceiling (Segmented Strips Following Diagonal Polygon!) ----
  // Clean horizontal strips clipped strictly to eastDeliMaxX(z) and skipping East_B1_1F well!
  const zStep = 3.0
  for (let z0 = 64.34; z0 < 111.66; z0 += zStep) {
    const z1 = Math.min(111.66, z0 + zStep)
    const xMax = Math.min(eastDeliMaxX(z0), eastDeliMaxX(z1)) - 0.34
    const stripRects = subtractRects([{ x0: 10.26, x1: xMax, z0, z1 }], [
      eastUpWell, { ...steps71, x1: steps71.x1 + 0.07 },
    ])
    for (const r of stripRects) {
      main.block((r.x0 + r.x1) / 2, ceilY + 0.04, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.08, r.z1 - r.z0, 0xf2eee6, pbr.matteWhiteCeiling)
    }
    // Warm recessed ceiling downlights + Gochipara dark-grey mirror-trimmed stepped beam accent
    const zm = (z0 + z1) / 2
    if ((zm < 85.4 || zm > 90.4) && (zm + 0.7 < steps71.z0 || zm - 0.7 > steps71.z1)) {
      const trayX1 = Math.min(xMax - 1.2, 22.0)
      if (trayX1 > 12.6) {
        const tw = trayX1 - 12.0
        const tcx = (12.0 + trayX1) / 2
        detail.block(tcx, ceilY - 0.038, zm, tw, 0.048, 1.44, 0xffffff, mats.gochiparaCharcoalSoffit)
        detail.block(tcx, ceilY - 0.098, zm, tw, 0.052, 1.06, 0x33373d, mats.gochiparaCharcoalSoffit)
        for (const s of [-1, 1]) {
          detail.block(tcx, ceilY - 0.098, zm + s * 0.57, tw, 0.042, 0.044, 0xffffff, mats.gochiparaRefexMirror)
        }
        for (let lx = 13.0; lx <= trayX1 - 0.6; lx += 3.4) {
          detail.dot(lx, ceilY - 0.142, zm, 0.16, 0.028, 0.16, 0xffe8c2, glow)
        }
      }
    }
  }
  // Taupe-grey patchwork stone floor runner along East Deli main boulevard
  main.block(12.6, y + 0.011, 88.0, 3.2, 0.004, 38.0, 0xffffff, mats.gochiparaPatchworkStone)

  // ---- 5c. East Lift #7-10 & Starbucks Reserve Cafe Ceiling (x in [45.25, 51.16]) ----
  main.block(48.2, ceilY + 0.04, 95.75, 5.9, 0.08, 15.82, 0xf0ece2, pbr.matteWhiteCeiling)
  for (const sz of [90.2, 95.0, 99.6, 102.2]) {
    detail.dot(47.2, ceilY - 0.04, sz, 0.18, 0.04, 0.18, 0xffe2ae, glow)
  }
}

function buildB1WestSweetsFixtures(main: Batch, detail: Batch, b1Atlas: OscSignAtlas) {
  const mats = getBasementMats()
  const pbr = oscRetailPbr()
  const y = DAIMARU_B1_Y

  for (const f of daimaruB1WestFixtures) {
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const w = f.x1 - f.x0
    const d = f.z1 - f.z0

    if (f.kind === 'floorGuideMonolith') {
      main.block(cx, y + f.height / 2, cz, w, f.height, d, 0x1a1c20, pbr.darkCharcoalFrame)
      b1Atlas.stamp('b1-floor-guide', cx, y + 1.24, f.z0 - 0.025, pi)
      b1Atlas.stamp('b1-floor-guide', cx - w / 2 - 0.025, y + 1.24, cz, -halfPi)
      continue
    }

    if (f.kind === 'rikuroCafe') {
      // Grounded marble bistro tables + oak chairs inside low brass-and-glass cafe rail (0 floating legs!)
      // Perimeter low rail along north & south edges
      for (const rz of [f.z0 + 0.08, f.z1 - 0.08]) {
        main.block(cx, y + 0.45, rz, w - 0.12, 0.9, 0.04, 0xb8d4de, pbr.clearGlass)
        main.block(cx, y + 0.92, rz, w - 0.08, 0.05, 0.07, 0xffffff, pbr.brushedBronze)
        main.block(cx, y + 0.06, rz, w - 0.08, 0.12, 0.07, 0xffffff, pbr.brushedBronze)
      }
      // 3 grounded marble bistro tables + grounded chairs strictly inside [x0, x1] x [z0, z1]
      for (const tx of [cx - 1.9, cx, cx + 1.9]) {
        main.block(tx, y + 0.03, cz, 0.46, 0.06, 0.46, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        main.block(tx, y + 0.38, cz, 0.09, 0.64, 0.09, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        main.block(tx, y + 0.74, cz, 0.78, 0.05, 0.78, 0xffffff, mats.gochiparaWhiteMarble, 0, 0, 0, cylGeo)
        for (const czOff of [-0.92, 0.92]) {
          for (const lx of [-0.16, 0.16]) {
            detail.block(tx + lx, y + 0.22, cz + czOff, 0.05, 0.44, 0.05, 0xffffff, pbr.warmOak)
          }
          detail.block(tx, y + 0.46, cz + czOff, 0.42, 0.05, 0.4, 0xebd9be, pbr.champagneLimestone)
        }
      }
      continue
    }

    if (f.kind === 'sweetsWall' || f.kind === 'wagashiSouthWall') {
      const isEast = f.face === 'E'
      const isNorth = f.face === 'N'
      const isWagashi = f.kind === 'wagashiSouthWall'
      const backDepth = isEast ? w * 0.58 : d * 0.58
      const bx = isEast ? f.x0 + backDepth / 2 : cx
      const bz = isNorth ? f.z1 - backDepth / 2 : isEast ? cz : f.z0 + backDepth / 2
      main.block(bx, y + f.height / 2, bz, isEast ? backDepth : w - 0.04, f.height, isEast ? d - 0.04 : backDepth, isWagashi ? 0x2a3342 : 0xf4f0e8, isWagashi ? pbr.walnut : mats.gochiparaWhiteMarble)

      // Crisp white/gold marble showcase counter
      const cDepth = (isEast ? w : d) - backDepth - 0.08
      const fx = isEast ? f.x1 - cDepth / 2 : cx
      const fz = isNorth ? f.z0 + cDepth / 2 : isEast ? cz : f.z1 - cDepth / 2
      main.block(fx, y + 0.46, fz, isEast ? cDepth : w - 0.16, 0.92, isEast ? d - 0.16 : cDepth, 0xffffff, mats.gochiparaWhiteMarble)
      main.block(fx, y + 0.95, fz, isEast ? cDepth + 0.04 : w - 0.12, 0.05, isEast ? d - 0.12 : cDepth + 0.04, 0xffffff, pbr.brushedBronze)
      main.block(fx, y + 1.24, fz, isEast ? cDepth - 0.1 : w - 0.4, 0.46, isEast ? d - 0.4 : cDepth - 0.1, 0xd8eef4, pbr.clearGlass)
      // Overhead fascia canopy + warm showcase wash
      main.block(fx, y + 3.16, fz, isEast ? cDepth : w - 0.04, 0.78, isEast ? d - 0.04 : cDepth, isWagashi ? gochiparaIndigo : 0xf8f5ee, isWagashi ? pbr.darkCharcoalFrame : mats.gochiparaWhiteMarble)
      detail.block(fx, y + 2.74, fz, isEast ? 0.14 : w - 0.4, 0.04, isEast ? d - 0.4 : 0.14, 0xfff0d0, glow)

      // Colorful pastry / wagashi gift box displays inside glass vitrines
      const span = isEast ? d - 1.0 : w - 1.0
      const n = Math.min(12, Math.max(4, Math.floor(span / 1.1)))
      const cols = isWagashi ? [0x58723e, 0xd8b874, 0x9c4832] : [0xf4d292, 0xe87c96, 0x7c4832, 0xfff6e8]
      for (let i = 0; i < n; i++) {
        const off = -span / 2 + ((i + 0.5) * span) / n
        detail.block(isEast ? fx : cx + off, y + 1.08, isEast ? cz + off : fz, 0.42, 0.16, 0.42, cols[i % cols.length], pbr.champagneLimestone)
      }

      // Stamp fascia sign on front face
      if (isEast) {
        b1Atlas.stamp(`b1-${f.id}`, f.x1 + 0.025, y + 3.16, cz, halfPi)
      } else if (isNorth) {
        b1Atlas.stamp(`b1-${f.id}`, cx - 6.0, y + 3.16, f.z0 - 0.025, pi)
        b1Atlas.stamp(`b1-${f.id}`, cx + 6.0, y + 3.16, f.z0 - 0.025, pi)
      } else {
        b1Atlas.stamp(`b1-${f.id}`, cx, y + 3.16, f.z1 + 0.025, 0)
      }
      continue
    }

    // Freestanding West Sweets Island Counters (Rikuro's, HARBS, Godiva, Kiyasu, Tsuruya)
    const isGodiva = f.kind === 'godivaIsland'
    const isKiyasu = f.kind === 'kiyasuCounter'
    const isTsuruya = f.kind === 'tsuruyaWagashi'
    const isRikuro = f.kind === 'rikuroCounter'
    const baseMat = isGodiva ? pbr.walnut : isKiyasu ? pbr.travertine : mats.gochiparaWhiteMarble
    main.block(cx, y + 0.07, cz, w - 0.06, 0.14, d - 0.06, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    main.block(cx, y + 0.52, cz, w - 0.04, 0.76, d - 0.04, isGodiva ? 0x3b261d : 0xffffff, baseMat)
    main.block(cx, y + 0.93, cz, w, 0.05, d, 0xffffff, pbr.brushedBronze)
    // Clear glass patisserie vitrine hood
    main.block(cx, y + 1.22, cz, w - 0.24, 0.48, d - 0.24, 0xd8eef4, pbr.clearGlass)
    detail.block(cx, y + 1.44, cz, w - 0.36, 0.03, d - 0.36, 0xfff0cc, glow)

    // Hero signature merchandise per island!
    if (isRikuro) {
      // Glowing glass cheesecake domes showcasing golden Rikuro baked cheesecakes!
      for (let i = -2; i <= 2; i++) {
        const rx = cx + i * 1.25
        detail.block(rx, y + 1.06, cz, 0.42, 0.16, 0.42, 0xe8a842, pbr.champagneLimestone, 0, 0, 0, cylGeo)
        detail.dot(rx, y + 1.18, cz, 0.52, 0.26, 0.52, 0xdcf0f6, pbr.clearGlass)
      }
    } else if (isKiyasu) {
      // Warm mitarashi dango grill trays & wagashi gift boxes
      for (let i = -3; i <= 3; i++) {
        detail.block(cx + i * 1.35, y + 1.07, cz, 0.55, 0.16, 0.48, i % 2 === 0 ? 0x9c522c : 0xe8c474, pbr.warmOak)
      }
    } else {
      const cols = isGodiva ? [0x4c2a1c, 0xd4a854, 0x7c3e26] : isTsuruya ? [0x58723e, 0xe6c884, 0x9c4832] : [0xf4c488, 0xe87c96, 0xfff5e4]
      const n = Math.max(4, Math.floor((w - 0.8) / 1.1))
      for (let i = 0; i < n; i++) {
        const px = f.x0 + 0.6 + ((i + 0.5) * (w - 1.2)) / n
        detail.block(px, y + 1.08, cz, 0.48, 0.18, 0.52, cols[i % cols.length], pbr.champagneLimestone)
      }
    }

    // Suspended overhead illuminated white category canopy (or deep-indigo wagashi noren for 鶴屋吉信!)
    const canY = DAIMARU_B1_CEIL_WORLD_Y - 0.82
    const rodH = DAIMARU_B1_CEIL_WORLD_Y - (canY + 0.34)
    for (const rx of [cx - 1.6, cx + 1.6]) {
      detail.block(rx, canY + 0.34 + rodH / 2, cz, 0.032, rodH, 0.032, 0xffffff, pbr.brushedAluminum)
    }
    if (isTsuruya) {
      // Signature deep-indigo traditional wagashi noren (#24324c, b1f_gochipara_west_sweets_corridor_202604.jpg)
      main.block(cx, canY - 0.1, cz, 4.68, 0.96, 0.08, gochiparaIndigo, pbr.darkCharcoalFrame)
      b1Atlas.stamp(`b1-${f.id}`, cx, canY - 0.1, cz - 0.068, pi)
      b1Atlas.stamp(`b1-${f.id}`, cx, canY - 0.1, cz + 0.068, 0)
    } else {
      // Illuminated white category canopy + top glass dried-flower accent box!
      main.block(cx, canY, cz, 3.52, 0.68, 0.36, 0xf8f6f0, pbr.matteWhiteCeiling)
      detail.block(cx, canY - 0.36, cz, 3.3, 0.03, 0.24, 0xfff4d8, glow)
      // Dried-flower botanical accents atop canopy
      for (const fx of [-1.1, 0, 1.1]) {
        detail.block(cx + fx, canY + 0.44, cz, 0.62, 0.18, 0.22, 0xb4c4ca, pbr.clearGlass)
        detail.dot(cx + fx, canY + 0.46, cz, 0.36, 0.14, 0.14, 0xd8a862, pbr.champagneLimestone)
      }
      b1Atlas.stamp(`b1-${f.id}`, cx, canY, cz + 0.205, 0)
      b1Atlas.stamp(`b1-${f.id}`, cx, canY, cz - 0.205, pi)
    }
  }
}

function buildB1EastDeliAndStarbucks(main: Batch, detail: Batch, b1Atlas: OscSignAtlas) {
  const mats = getBasementMats()
  const pbr = oscRetailPbr()
  const y = DAIMARU_B1_Y
  const ceilY = DAIMARU_B1_CEIL_WORLD_Y

  // ---- East Deli & Bakery Hall (West of Diagonal) ----
  // Black-framed rounded-oval blade signs strictly on perimeter wall shops (zero duplicate clutter over RF1/551 islands!)
  const bladeById: Record<string, string> = {
    b1eKakiyasu: 'blade-kakiyasu',
    b1eMaisen: 'blade-maisen',
    b1eWithGreen: 'blade-withgreen',
  }

  for (const f of daimaruB1EastFixtures) {
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const w = f.x1 - f.x0
    const d = f.z1 - f.z0

    if (f.kind === 'dbaguetteOvenWall') {
      // Travertine wall + dark-walnut framed shaded open bakery oven vitrine + brass sconces + backlit script sign!
      main.block(cx, y + f.height / 2, f.z0 + 1.35, w - 0.04, f.height, 2.7, 0xffffff, pbr.travertine)
      // Dark-walnut framed open bakery oven window with warm stainless oven decks & slim overhead LED wash
      main.block(cx, y + 1.88, f.z0 + 2.74, 4.6, 1.56, 0.12, 0x3b261a, pbr.walnut)
      main.block(cx, y + 1.88, f.z0 + 2.82, 4.2, 1.3, 0.04, 0x5c534a, pbr.brushedAluminum)
      detail.block(cx, y + 2.46, f.z0 + 2.86, 4.0, 0.045, 0.04, 0xffe4b4, glow)
      for (const ox of [cx - 1.1, cx + 1.1]) {
        detail.block(ox, y + 1.72, f.z0 + 2.86, 1.6, 0.54, 0.03, 0x2e2a26, pbr.darkCharcoalFrame)
        detail.block(ox, y + 1.4, f.z0 + 2.87, 1.4, 0.08, 0.04, 0xd89c4c, pbr.warmOak)
      }
      // Warm brass wall sconces flanking open oven window
      for (const sx of [cx - 3.2, cx + 3.2]) {
        detail.dot(sx, y + 2.1, f.z0 + 2.78, 0.16, 0.18, 0.16, 0xffdf9a, glow)
      }
      // Front bakery counter with golden baguettes & travertine front
      main.block(cx, y + 0.48, f.z1 - 0.72, w - 0.16, 0.96, 1.32, 0xffffff, pbr.travertine)
      main.block(cx, y + 0.99, f.z1 - 0.72, w - 0.1, 0.05, 1.36, 0x4b3222, pbr.walnut)
      for (let i = 0; i < 8; i++) {
        detail.block(f.x0 + 0.9 + i * 1.45, y + 1.08, f.z1 - 0.72, 0.72, 0.14, 0.42, 0xd89c4c, pbr.warmOak)
      }
      // Suspended copper-bracketed backlit D.baguette / Paul Bocuse header
      main.block(cx, y + 3.06, f.z1 - 0.16, 4.92, 0.78, 0.14, 0x4b3222, pbr.walnut)
      for (const rx of [cx - 1.8, cx + 1.8]) {
        detail.block(rx, y + 3.55, f.z1 - 0.16, 0.04, 0.24, 0.04, 0xffffff, mats.starbucksCopper)
      }
      b1Atlas.stamp(`b1-${f.id}`, cx, y + 3.06, f.z1 - 0.065, 0)
      continue
    }

    if (f.kind === 'deliBrickWall' || f.kind === 'withGreenWall') {
      const isNorth = f.face === 'N'
      const isWG = f.kind === 'withGreenWall'
      const backZ = isNorth ? f.z1 - 1.15 : f.z0 + 1.15
      const frontZ = isNorth ? f.z0 + 0.75 : f.z1 - 0.75
      main.block(cx, y + f.height / 2, backZ, w - 0.04, f.height, 2.3, 0xffffff, isWG ? pbr.matteWhiteCeiling : mats.gochiparaEastBrick)
      // Flanking red-brown brick piers + lintel beam
      for (const px of [f.x0 + 0.22, f.x1 - 0.22]) {
        main.block(px, y + f.height / 2, frontZ, 0.4, f.height, 0.48, 0xffffff, mats.gochiparaEastBrick)
      }
      main.block(cx, y + 3.16, frontZ, w - 0.04, 0.76, 0.48, 0xffffff, mats.gochiparaEastBrick)
      // Ceramic / walnut deli counter
      main.block(cx, y + 0.48, frontZ, w - 0.88, 0.96, 1.15, isWG ? 0xf6f5f0 : 0x563424, isWG ? pbr.matteWhiteCeiling : pbr.walnut)
      main.block(cx, y + 1.22, frontZ, w - 1.0, 0.44, 0.92, 0xd8eef4, pbr.clearGlass)
      b1Atlas.stamp(`b1-${f.id}`, cx, y + 3.16, isNorth ? frontZ - 0.265 : frontZ + 0.265, isNorth ? pi : 0)
    } else {
      // Freestanding East Deli Islands (RF1 & 551 Horai)
      const is551 = f.kind === 'horaiIsland'
      main.block(cx, y + 0.08, cz, w - 0.06, 0.16, d - 0.06, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(cx, y + 0.54, cz, w - 0.04, 0.76, d - 0.04, is551 ? 0xbc1d2c : 0xf4f2ec, is551 ? pbr.champagneLimestone : pbr.matteWhiteCeiling)
      main.block(cx, y + 0.95, cz, w, 0.05, d, 0xffffff, pbr.brushedAluminum)
      main.block(cx, y + 1.24, cz, w - 0.24, 0.46, d - 0.24, 0xd8eef4, pbr.clearGlass)
      // 551 bamboo steamers or RF1 fresh salad bowls inside vitrine!
      for (let i = -2; i <= 2; i++) {
        const px = cx + i * (w * 0.16)
        if (is551) {
          detail.block(px, y + 1.12, cz, 0.46, 0.28, 0.46, 0xd6b070, pbr.warmOak, 0, 0, 0, cylGeo)
        } else {
          detail.block(px, y + 1.08, cz, 0.56, 0.16, 0.52, i % 2 === 0 ? 0x4c9446 : 0xd85c38, pbr.champagneLimestone)
        }
      }
      // Overhead fascia canopy
      const canY = ceilY - 0.78
      main.block(cx, canY, cz, 3.48, 0.66, 0.22, is551 ? 0xbc1d2c : 0x244f36, pbr.darkCharcoalFrame)
      for (const rx of [cx - 1.3, cx + 1.3]) {
        detail.block(rx, (canY + 0.33 + ceilY) / 2, cz, 0.032, ceilY - (canY + 0.33), 0.032, OSC_PALETTE.darkCharcoal, steel)
      }
      b1Atlas.stamp(`b1-${f.id}`, cx, canY, cz + 0.135, 0)
      b1Atlas.stamp(`b1-${f.id}`, cx, canY, cz - 0.135, pi)
    }

    // Signature black-framed rounded-oval hanging blade sign!
    const bladeId = bladeById[f.id]
    if (bladeId) {
      const bx = f.x0 + 0.65
      const bz = f.face === 'S' ? f.z1 + 0.45 : f.face === 'N' ? f.z0 - 0.45 : cz
      const by = ceilY - 0.92
      detail.block(bx, (by + 0.34 + ceilY) / 2, bz, 0.03, ceilY - (by + 0.34), 0.03, OSC_PALETTE.darkCharcoal, steel)
      main.block(bx, by, bz, 0.08, 0.68, 1.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      b1Atlas.stamp(bladeId, bx + 0.065, by, bz, halfPi)
      b1Atlas.stamp(bladeId, bx - 0.065, by, bz, -halfPi)
    }
  }

  // ---- East Lift #7-10 & Starbucks Reserve Cafe Lobby (East of Diagonal, x in [44.5, 51.5]) ----
  for (const f of daimaruB1StarbucksFixtures) {
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const w = f.x1 - f.x0
    const d = f.z1 - f.z0

    if (f.kind === 'sbPortalPier' || f.kind === 'sbBackWall') {
      main.block(cx, y + f.height / 2, cz, w, f.height, d, 0xffffff, mats.starbucksForestGreen)
      if (f.id === 'b1sbPierNorth' || f.id === 'b1sbPierMid') {
        // Glowing Starbucks Siren emblem on forest-green portal facing West into b1Lobby!
        b1Atlas.stamp('sb-siren-badge', f.x0 - 0.025, y + 2.35, cz, -halfPi)
      }
    } else if (f.kind === 'sbMerchTable') {
      // Grounded oak coffee-bean display table (0 floating legs!)
      for (const [lx, lz] of [
        [f.x0 + 0.14, f.z0 + 0.14],
        [f.x1 - 0.14, f.z0 + 0.14],
        [f.x0 + 0.14, f.z1 - 0.14],
        [f.x1 - 0.14, f.z1 - 0.14],
      ] as const) {
        main.block(lx, y + 0.39, lz, 0.08, 0.78, 0.08, 0xffffff, pbr.warmOak)
      }
      main.block(cx, y + 0.81, cz, w - 0.04, 0.06, d - 0.04, 0xffffff, pbr.warmOak)
      for (let i = 0; i < 4; i++) {
        detail.block(cx, y + 0.94, f.z0 + 0.32 + i * 0.44, 0.34, 0.2, 0.22, i % 2 === 0 ? 0x262422 : 0x8e5632, pbr.champagneLimestone)
      }
    } else if (f.kind === 'sbMerchShelf') {
      main.block(cx, y + f.height / 2, cz, w, f.height, d, 0xffffff, mats.starbucksForestGreen)
      for (const sy of [0.8, 1.35, 1.9, 2.45]) {
        detail.block(f.x0 - 0.06, y + sy, cz, 0.24, 0.04, d - 0.6, 0xffffff, pbr.warmOak)
      }
    } else if (f.kind === 'sbEspressoBar') {
      // Caramel-copper bar top (#a8643c) + bronze-framed backlit monochrome mountain mural + back-bar coffee station!
      main.block(f.x1 - 0.16, y + f.height / 2, cz, 0.32, f.height, d, 0x3b2c22, pbr.walnut)
      // Bronze arched niche surround + monochrome mountain mural + slim warm top cove light
      main.block(f.x1 - 0.36, y + 2.08, cz, 0.08, 1.88, 5.36, 0xffffff, pbr.brushedBronze)
      b1Atlas.stamp('sb-mountain-mural', f.x1 - 0.425, y + 2.08, cz, -halfPi)
      detail.block(f.x1 - 0.44, y + 2.94, cz, 0.04, 0.04, 5.0, 0xffe2ae, glow)
      // Back-bar prep counter, dark-steel under-counter cabinetry, blenders & porcelain mug display
      main.block(f.x1 - 0.62, y + 0.44, cz, 0.48, 0.88, d - 0.24, 0x26282b, pbr.darkCharcoalFrame)
      main.block(f.x1 - 0.62, y + 0.91, cz, 0.52, 0.05, d - 0.2, 0xf2eee6, pbr.champagneLimestone)
      for (const bz of [cz - 2.0, cz - 1.45, cz + 1.5, cz + 2.05]) {
        detail.block(f.x1 - 0.6, y + 1.06, bz, 0.24, 0.24, 0.24, 0x2a2d32, pbr.brushedAluminum)
      }
      // Grounded matte-charcoal counter body + signature caramel-copper bar top!
      main.block(f.x0 + 0.44, y + 0.48, cz, 0.84, 0.96, d - 0.14, 0x26282b, pbr.darkCharcoalFrame)
      main.block(f.x0 + 0.44, y + 0.99, cz, 0.92, 0.06, d - 0.08, 0xffffff, mats.starbucksCopper)
      // Twin matte-black & caramel-copper Reserve espresso machines w/ stainless group-heads & glass bean hoppers
      for (const ez of [cz - 1.3, cz + 1.2]) {
        detail.block(f.x0 + 0.46, y + 1.28, ez, 0.56, 0.52, 0.72, 0x1c1d20, pbr.darkCharcoalFrame)
        detail.block(f.x0 + 0.46, y + 1.24, ez, 0.6, 0.18, 0.76, 0xffffff, mats.starbucksCopper)
        detail.block(f.x0 + 0.15, y + 1.32, ez, 0.06, 0.16, 0.56, 0xffffff, pbr.brushedAluminum)
        detail.block(f.x0 + 0.48, y + 1.64, ez, 0.26, 0.2, 0.26, 0x5c3a22, pbr.warmOak, 0, 0, 0, discGeo)
      }
      // Crisp white porcelain cup stacks & pour-over kettle on the caramel-copper bar top
      for (const czCup of [cz - 0.22, cz + 0.12, cz + 0.36]) {
        detail.block(f.x0 + 0.34, y + 1.09, czCup, 0.14, 0.14, 0.14, 0xf6f3ec, pbr.champagneLimestone, 0, 0, 0, discGeo)
      }
    } else if (f.kind === 'sbLoungeTable') {
      // Grounded espresso lounge table + 2 grounded cafe chairs (0 floating legs!)
      main.block(cx, y + 0.03, cz, 0.52, 0.06, 0.52, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(cx, y + 0.38, cz, 0.1, 0.64, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(cx, y + 0.74, cz, 0.88, 0.06, 0.88, 0xffffff, pbr.walnut)
      for (const lz of [f.z0 + 0.24, f.z1 - 0.24]) {
        for (const lx of [-0.16, 0.16]) {
          detail.block(cx + lx, y + 0.22, lz, 0.05, 0.44, 0.05, 0x3b2a20, pbr.walnut)
        }
        detail.block(cx, y + 0.46, lz, 0.42, 0.05, 0.38, 0x7c4e32, pbr.champagneLimestone)
      }
    }
  }

  // Arched Deep Forest-Green Portal Header & Bronze Arch Trim over Starbucks Reserve Walk-In Opening (z in [98.1, 102.3])!
  main.block(45.45, y + 3.22, 100.2, 0.32, 0.98, 4.18, 0xffffff, mats.starbucksForestGreen)
  // Bronze arched portal trim & warm entry wash
  main.block(45.45, y + 2.69, 100.2, 0.38, 0.07, 4.18, 0xffffff, pbr.brushedBronze)
  for (const az of [98.14, 102.26]) {
    main.block(45.45, y + 1.32, az, 0.38, 2.64, 0.06, 0xffffff, pbr.brushedBronze)
  }
  // Curved bronze corner spandrels forming the signature Starbucks Reserve arch profile!
  for (const s of [-1, 1]) {
    detail.block(45.45, y + 2.47, 100.2 + s * 1.88, 0.28, 0.3, 0.24, 0xffffff, mats.starbucksForestGreen)
    detail.block(45.45, y + 2.34, 100.2 + s * 1.82, 0.36, 0.06, 0.42, 0xffffff, pbr.brushedBronze, 0, 0, s * 0.65)
  }
  b1Atlas.stamp('sb-reserve-fascia', 45.25, y + 3.22, 100.2, -halfPi)
}

// ----------------------------------------------------------------------------
// 6. Main Export: daimaruBasementArt(scene) -> visibility updater (p: Pos) => void
// ----------------------------------------------------------------------------
export function daimaruBasementArt(scene: T.Scene): (p: Pos) => void {
  const { b2MarketAtlas, b2FoodAtlas, b1Atlas } = registerAtlases()

  // Layer 1: B2F Yamada Store Osaka Umeda (y = -12)
  const b2MainGroup = new T.Group()
  b2MainGroup.name = 'Daimaru B2F Yamada Store Main'
  const b2DetailGroup = new T.Group()
  b2DetailGroup.name = 'Daimaru B2F Yamada Store Details'
  scene.add(b2MainGroup, b2DetailGroup)
  const b2Main = new Batch(b2MainGroup)
  const b2Detail = new Batch(b2DetailGroup)

  // Layer 2: B1F Gochiso Paradise West Sweets, East Deli & Starbucks Reserve (y = -6)
  const b1MainGroup = new T.Group()
  b1MainGroup.name = 'Daimaru B1F Gochiso Paradise Main'
  const b1DetailGroup = new T.Group()
  b1DetailGroup.name = 'Daimaru B1F Gochiso Paradise Details'
  scene.add(b1MainGroup, b1DetailGroup)
  const b1Main = new Batch(b1MainGroup)
  const b1Detail = new Batch(b1DetailGroup)

  // Layer 3: Lightweight 1F Escalator Landing Guards & Blades for East_B1_1F & West_B1_1F (y = 0)
  const f1MainGroup = new T.Group()
  f1MainGroup.name = 'Daimaru 1F Basement Escalator Landings'
  const f1DetailGroup = new T.Group()
  f1DetailGroup.name = 'Daimaru 1F Basement Escalator Details'
  scene.add(f1MainGroup, f1DetailGroup)
  const f1Main = new Batch(f1MainGroup)
  const f1Detail = new Batch(f1DetailGroup)

  // Build B2F Yamada Store
  buildPerimeterWalls(b2Main, b2Detail, DAIMARU_B2_Y)
  buildB2CeilingsAndLighting(b2Main, b2Detail)
  buildB2Fixtures(b2Main, b2Detail, b2MarketAtlas, b2FoodAtlas)

  // Build B1F Gochiso Paradise
  buildPerimeterWalls(b1Main, b1Detail, DAIMARU_B1_Y)
  buildB1CeilingsAndFloorInlays(b1Main, b1Detail)
  buildB1WestSweetsFixtures(b1Main, b1Detail, b1Atlas)
  buildB1EastDeliAndStarbucks(b1Main, b1Detail, b1Atlas)

  // Build all 5 Paired Escalator Well Liners, Upper Balustrades & Bilingual Blades
  const deferred1fBlades: (() => void)[] = []
  for (const esc of daimaruBasementEscalators) {
    if (esc.fromY === DAIMARU_B2_Y) {
      const stampB1Upper = buildEscalatorWellAndGuards(
        b2Main,
        b2Detail,
        b1Main,
        b1Detail,
        esc,
        DAIMARU_B2_CEIL_WORLD_Y,
        b2MarketAtlas,
        b1Atlas,
        `esc-${esc.id}-b2`,
        `esc-${esc.id}-down`,
      )
      stampB1Upper()
    } else {
      const stamp1fUpper = buildEscalatorWellAndGuards(
        b1Main,
        b1Detail,
        f1Main,
        f1Detail,
        esc,
        DAIMARU_B1_CEIL_WORLD_Y,
        b1Atlas,
        b1Atlas,
        `esc-${esc.id}-up`,
        `esc-${esc.id}-down`,
      )
      deferred1fBlades.push(stamp1fUpper)
    }
  }

  // Finalize batches & flush packed atlases (B1F flushed BEFORE stamping 1F blades so 1F blades live in f1MainGroup!)
  b2Main.finish(95)
  b2Detail.finish(65)
  b2MarketAtlas.flush(b2MainGroup, 95)
  b2FoodAtlas.flush(b2MainGroup, 95)

  b1Main.finish(95)
  b1Detail.finish(65)
  b1Atlas.flush(b1MainGroup, 95)

  for (const stamp of deferred1fBlades) stamp()
  f1Main.finish(85)
  f1Detail.finish(60)
  b1Atlas.flush(f1MainGroup, 85)

  // Strict per-floor visibility culling (dy = 4.8 main, detailDy = 3.6 detail)
  const updateB2 = oscFloorVisibility({
    floorY: DAIMARU_B2_Y,
    x0: DAIMARU_B2_BOUNDS.x0,
    x1: DAIMARU_B2_BOUNDS.x1,
    z0: DAIMARU_B2_BOUNDS.z0,
    z1: DAIMARU_B2_BOUNDS.z1,
    pad: 65,
    dy: 4.8,
    detailPad: 45,
    detailDy: 3.6,
  }).attach(b2MainGroup, b2DetailGroup)

  const updateB1 = oscFloorVisibility({
    floorY: DAIMARU_B1_Y,
    x0: DAIMARU_B1_WEST_BOUNDS.x0,
    x1: DAIMARU_B1_STARBUCKS_BOUNDS.x1,
    z0: DAIMARU_B1_WEST_BOUNDS.z0,
    z1: DAIMARU_B1_WEST_BOUNDS.z1,
    pad: 65,
    dy: 4.8,
    detailPad: 45,
    detailDy: 3.6,
  }).attach(b1MainGroup, b1DetailGroup)

  const updateF1 = oscFloorVisibility({
    floorY: DAIMARU_1F_Y,
    x0: -34.0,
    x1: 28.0,
    z0: 84.0,
    z1: 92.0,
    pad: 65,
    dy: 4.8,
    detailPad: 45,
    detailDy: 3.6,
  }).attach(f1MainGroup, f1DetailGroup)

  return (p: Pos) => {
    updateB2(p)
    updateB1(p)
    updateF1(p)
  }
}

export { DAIMARU_B1_EAST_POLY, eastDeliMaxX }
