import * as T from 'three'
import { Batch, canvas, glow, label, onResetArt, random, steel } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import type { Pos } from '../../../../core/world.ts'
import type { Ink } from '../../signage/index.ts'
import { granviaWest, westArcade } from '../../station/southGateLayout.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import {
  GRANVIA_19F_BOUNDS,
  GRANVIA_19F_CEIL_RECESSES,
  GRANVIA_19F_CEIL_TOP,
  GRANVIA_19F_CEIL_UNDERSIDE,
  GRANVIA_19F_Y,
  GRANVIA_1F_CREST_PILLARS,
  GRANVIA_1F_Y,
  granvia19fFixtures,
  granvia1fFixtures,
  subtractGranviaRects,
  type Bounds2D,
  type GranviaFixtureSpec,
} from './granviaLayout.ts'

// ============================================================================
// Phase 6 (Grand Finale) — Hotel Granvia Osaka 1F Complete Lobby & 19F Sky
// Lobby (y = 76, 6.0 m Loft, Ribbed Barrel-Vault Lounge Riverhead, Front Desk,
// Cloak, Self-Check-in, Info Counter, Decorative 5+3 Guest-Only Lift Hall,
// Ornamental 20F Banquet Stair & All 6 Signature 19F Restaurants & Bars).
//
// Quality, VRAM & Contract Guarantees:
//   - Strictly 3 packed OscSignAtlas sheets (<= 4 budget; each <= 2048 x 1600,
//     FrontSide only, <= 12% aspect error; the bowed fascia reuses the 1F sheet).
//   - Strict oscFloorVisibility per floor:
//       * 1F  (y = 0):  dy = 5.4, detailDy = 4.2
//       * 19F (y = 76): dy = 6.4, detailDy = 5.2
//   - Shared oscRetailPbr() + cached Granvia procedural PBR materials disposed
//     cleanly on onResetArt() + releaseDrawingSurface().
//   - Zero DoubleSide, zero coplanar overlaps, zero floating furniture legs,
//     recessed behind-counter staff (0 waist clipping), zero blown-out glow
//     slabs, zero forbidden bare numbers (36–46 / 56–58), zero CJK in en.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const heroCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 32)
const orbGeo = new T.SphereGeometry(0.5, 14, 12)
const domeGeo = new T.CylinderGeometry(0.28, 0.5, 1, 24)
const octGeo = new T.OctahedronGeometry(0.5, 0)
const leafGeo = new T.DodecahedronGeometry(0.5, 0)

// ----------------------------------------------------------------------------
// 1. Cached Procedural PBR Material Palette (Disposed Cleanly on resetArt)
// ----------------------------------------------------------------------------

interface GranviaMats {
  readonly espressoGeoTile: T.MeshStandardMaterial
  readonly creamPlaster: T.MeshStandardMaterial
  readonly igniteStoneFloor: T.MeshStandardMaterial
  readonly caramelLeather: T.MeshStandardMaterial
  readonly cherryWood: T.MeshStandardMaterial
  readonly teaCarpet: T.MeshStandardMaterial
  readonly redGranite: T.MeshStandardMaterial
  readonly royalPurple: T.MeshStandardMaterial
  readonly obsidianPolished: T.MeshStandardMaterial
  readonly skyLobbyMarble: T.MeshStandardMaterial
  readonly plumWovenRug: T.MeshStandardMaterial
  readonly waterCityWaveWall: T.MeshStandardMaterial
  readonly whiteCeramicWave: T.MeshStandardMaterial
  readonly flutedGreyStone: T.MeshStandardMaterial
  readonly ivoryLeather: T.MeshStandardMaterial
  readonly ivorySoffit19f: T.MeshStandardMaterial
  readonly riverheadOakFloor: T.MeshStandardMaterial
  readonly skylightGlass: T.MeshStandardMaterial
  readonly hinokiBacklit: T.MeshStandardMaterial
  readonly paleHinoki: T.MeshStandardMaterial
  readonly stackedSlate: T.MeshStandardMaterial
  readonly ukihashiCarpet: T.MeshStandardMaterial
  readonly shizukuWashi: T.MeshStandardMaterial
  readonly fleuveCarpet: T.MeshStandardMaterial
  readonly fleuveBurgundy: T.MeshStandardMaterial
  readonly fleuveNavy: T.MeshStandardMaterial
  readonly plumLeather: T.MeshStandardMaterial
  readonly kiryuCedar: T.MeshStandardMaterial
  readonly kiryuFloor: T.MeshStandardMaterial
  readonly kiryuBrick: T.MeshStandardMaterial
  readonly crimsonLeather: T.MeshStandardMaterial
  readonly matteBlackHood: T.MeshStandardMaterial
  readonly sandbankMahogany: T.MeshStandardMaterial
  readonly sandbankHoney: T.MeshStandardMaterial
  readonly sandbankAmberGlass: T.MeshStandardMaterial
  readonly sandbankCarpet: T.MeshStandardMaterial
  readonly abuSubwayTile: T.MeshStandardMaterial
  readonly abuCarpet: T.MeshStandardMaterial
  readonly navyLeather: T.MeshStandardMaterial
  readonly foliageGreen: T.MeshStandardMaterial
  readonly whiteGravel: T.MeshStandardMaterial
}

let cachedMats: GranviaMats | null = null

function makeEspressoGeoTileTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#3a2923'
    c.fillRect(0, 0, 256, 256)
    const cells = 4
    const s = 256 / cells
    for (let r = 0; r < cells; r++) {
      for (let col = 0; col < cells; col++) {
        const x = col * s
        const y = r * s
        c.fillStyle = (r + col) % 2 === 0 ? '#45322b' : '#35251f'
        c.fillRect(x + 2, y + 2, s - 4, s - 4)
        c.strokeStyle = '#6b5348'
        c.lineWidth = 2.2
        c.beginPath()
        c.moveTo(x + s * 0.5, y + 3)
        c.lineTo(x + s - 3, y + s * 0.5)
        c.lineTo(x + s * 0.5, y + s - 3)
        c.lineTo(x + 3, y + s * 0.5)
        c.closePath()
        c.stroke()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 5)
  return tex
}

function makeTeaCarpetTex() {
  const rng = random(60101)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#5a4344'
    c.fillRect(0, 0, 256, 256)
    const stripes = ['#674b4b', '#876d4c', '#4c383b', '#765b49', '#5a4245']
    for (let x = 0; x < 256; x += 16) {
      c.fillStyle = stripes[Math.floor((x / 16) % stripes.length)]
      c.fillRect(x, 0, 14, 256)
    }
    for (let i = 0; i < 650; i++) {
      c.fillStyle = rng() < 0.5 ? 'rgba(218,192,148,0.14)' : 'rgba(42,28,32,0.18)'
      c.fillRect(rng() * 256, rng() * 256, 2 + rng() * 8, 2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(8, 3)
  return tex
}

function makeSkyLobbyMarbleTex() {
  const rng = random(60102)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#52504e'
    c.fillRect(0, 0, 256, 256)
    const rows = 4
    const rh = 256 / rows
    const tones = ['#4e4c4a', '#64615d', '#7d7973', '#595653', '#6e6a64']
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 48
      for (let col = -1; col <= 3; col++) {
        const x = col * 96 + off
        const y = r * rh
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(x + 1.5, y + 1.5, 93, rh - 3)
        for (let s = 0; s < 10; s++) {
          c.fillStyle = s % 2 === 0 ? 'rgba(225,220,210,0.10)' : 'rgba(30,28,26,0.12)'
          c.fillRect(x + 2, y + 4 + s * 5.6, 92, 1.5 + rng() * 1.4)
        }
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 6)
  return tex
}

function makeWaterCityWaveTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#2d3540'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 8) {
      const grad = c.createLinearGradient(0, y, 0, y + 8)
      grad.addColorStop(0, '#475261')
      grad.addColorStop(0.5, '#353d49')
      grad.addColorStop(1, '#20262f')
      c.fillStyle = grad
      c.fillRect(0, y, 256, 8)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 3)
  return tex
}

function makeWhiteCeramicWaveTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#e7e2d8'
    c.fillRect(0, 0, 256, 256)
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 4; col++) {
        const x = col * 64 + (r % 2) * 32
        const y = r * 32
        c.strokeStyle = '#c8c0b2'
        c.lineWidth = 2
        c.beginPath()
        c.arc(x, y + 32, 30, Math.PI, 0)
        c.stroke()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 4)
  return tex
}

function makeFlutedStoneTex() {
  const tex = canvas(128, 128, (c) => {
    c.fillStyle = '#8a847e'
    c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 8) {
      c.fillStyle = '#9b958e'
      c.fillRect(x, 0, 3, 128)
      c.fillStyle = '#736d67'
      c.fillRect(x + 5, 0, 3, 128)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(8, 1)
  return tex
}

function makePlankTex(seed: number, base: string, shades: readonly string[], repX: number, repY: number) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    const rows = 8
    const rh = 256 / rows
    for (let r = 0; r < rows; r++) {
      c.fillStyle = shades[Math.floor(rng() * shades.length)]
      c.fillRect(0, r * rh + 1, 256, rh - 2)
      c.fillStyle = 'rgba(42,26,14,0.16)'
      c.fillRect(0, r * rh, 256, 1.2)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(repX, repY)
  return tex
}

function makeStackedSlateTex() {
  const rng = random(60105)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#333638'
    c.fillRect(0, 0, 256, 256)
    const tones = ['#393c3e', '#44484b', '#2b2e30', '#505458']
    for (let r = 0; r < 16; r++) {
      let x = 0
      while (x < 256) {
        const w = 32 + Math.floor(rng() * 54)
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(x + 1, r * 16 + 1, w - 2, 14)
        x += w
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

function makeShizukuWashiTex() {
  const rng = random(60106)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#ddd0ba'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 420; i++) {
      const y = rng() * 130
      c.fillStyle = rng() < 0.55 ? 'rgba(205,156,72,0.52)' : 'rgba(176,120,44,0.42)'
      const sz = 2 + rng() * 5
      c.fillRect(rng() * 256, y, sz, sz)
    }
    for (let i = 0; i < 120; i++) {
      c.fillStyle = 'rgba(205,156,72,0.22)'
      c.fillRect(rng() * 256, 130 + rng() * 126, 2 + rng() * 4, 2 + rng() * 4)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 1)
  return tex
}

function makeFleuveDiamondCarpetTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#292126'
    c.fillRect(0, 0, 256, 256)
    const step = 32
    c.strokeStyle = 'rgba(184,154,116,0.28)'
    c.lineWidth = 1.6
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const cx = col * step + step / 2
        const cy = r * step + step / 2
        c.beginPath()
        c.moveTo(cx, cy - 11)
        c.lineTo(cx + 11, cy)
        c.lineTo(cx, cy + 11)
        c.lineTo(cx - 11, cy)
        c.closePath()
        c.stroke()
        c.fillStyle = (r + col) % 2 === 0 ? 'rgba(116,32,56,0.34)' : 'rgba(34,48,78,0.34)'
        c.fill()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(7, 4)
  return tex
}

function makeFlutedCedarTex() {
  const tex = canvas(128, 128, (c) => {
    c.fillStyle = '#9e5622'
    c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 6) {
      c.fillStyle = '#b4672c'
      c.fillRect(x, 0, 3, 128)
      c.fillStyle = '#6f3812'
      c.fillRect(x + 4, 0, 2, 128)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(10, 2)
  return tex
}

function makeTerracottaBrickTex() {
  const rng = random(60108)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#6a3822'
    c.fillRect(0, 0, 256, 256)
    const tones = ['#9d5536', '#8d492d', '#ad6242', '#7e3f24']
    for (let r = 0; r < 12; r++) {
      const off = (r % 2) * 32
      for (let col = -1; col <= 4; col++) {
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(col * 64 + off + 2, r * 21.3 + 2, 60, 17.5)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 4)
  return tex
}

function makeSubwayTileTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#cfc9be'
    c.fillRect(0, 0, 256, 256)
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * 32
      for (let col = -1; col <= 4; col++) {
        c.fillStyle = '#f2efe8'
        c.fillRect(col * 64 + off + 2, r * 32 + 2, 60, 28)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 2)
  return tex
}

function makeDarkWaveCarpetTex(seed: number, base: string, wave: string) {
  const rng = random(seed)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = wave
    c.lineWidth = 2.5
    for (let y = 12; y < 256; y += 20) {
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(85, y - 8, 170, y + 8, 256, y)
      c.stroke()
    }
    for (let i = 0; i < 240; i++) {
      c.fillStyle = 'rgba(218,198,176,0.08)'
      c.fillRect(rng() * 256, rng() * 256, 3, 3)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 3)
  return tex
}

function granviaMats(): GranviaMats {
  if (cachedMats) return cachedMats
  const std = (
    name: string,
    opts: T.MeshStandardMaterialParameters,
  ): T.MeshStandardMaterial =>
    new T.MeshStandardMaterial({
      name,
      side: T.FrontSide,
      ...opts,
    })

  cachedMats = {
    espressoGeoTile: std('Granvia Espresso Geo Tile', {
      map: makeEspressoGeoTileTex(),
      roughness: 0.36,
      metalness: 0.14,
      emissive: 0x160f0c,
      emissiveIntensity: 0.16,
    }),
    creamPlaster: std('Granvia Cream Plaster', {
      color: 0xd7c8b4,
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x2f2820,
      emissiveIntensity: 0.22,
    }),
    igniteStoneFloor: std('Granvia Ignite Stone Floor', {
      color: 0x9c948b,
      roughness: 0.56,
      metalness: 0.06,
      emissive: 0x24201c,
      emissiveIntensity: 0.18,
    }),
    caramelLeather: std('Granvia Caramel Leather', {
      color: 0xa5551e,
      roughness: 0.44,
      metalness: 0.06,
      emissive: 0x261206,
      emissiveIntensity: 0.18,
    }),
    cherryWood: std('Granvia Cherry Wood', {
      map: makePlankTex(60103, '#7d4423', ['#7d4423', '#6e3b1f', '#894c28', '#743e20'], 4, 4),
      roughness: 0.34,
      metalness: 0.08,
      emissive: 0x241208,
      emissiveIntensity: 0.2,
    }),
    teaCarpet: std('Granvia Tea Lounge Carpet', {
      map: makeTeaCarpetTex(),
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x1d1414,
      emissiveIntensity: 0.18,
    }),
    redGranite: std('Granvia Red Granite', {
      map: canvas(192, 768, c => {
        const r = random(6181)
        const wash = c.createLinearGradient(0, 0, 0, 768)
        wash.addColorStop(0, '#f6c189')
        wash.addColorStop(0.115, '#a76249')
        wash.addColorStop(0.53, '#723926')
        wash.addColorStop(0.87, '#853f28')
        wash.addColorStop(1, '#d89156')
        c.fillStyle = wash
        c.fillRect(0, 0, 192, 768)
        for (let i = 0; i < 16384; i++) {
          c.fillStyle = i % 2 ? '#f1d7b133' : '#2f140d44'
          c.fillRect(192 * r(), 768 * r(), 0.6 + r() * 1.6, 0.6 + r() * 1.6)
        }
        for (let j = 1; j < 7; j++) {
          c.fillStyle = '#492218'
          c.fillRect(0, j * 768 / 7, 192, 1.4)
          c.fillStyle = '#cd9876'
          c.fillRect(0, j * 768 / 7 + 1.4, 192, 0.77)
        }
      }),
      roughness: 0.24,
      metalness: 0.18,
      emissive: 0x1e0e0a,
      emissiveIntensity: 0.16,
    }),
    royalPurple: std('Granvia Royal Purple', {
      color: 0x4b3468,
      roughness: 0.52,
      metalness: 0.1,
      emissive: 0x1b1228,
      emissiveIntensity: 0.24,
    }),
    obsidianPolished: std('Granvia Obsidian Polished', {
      color: 0x141518,
      roughness: 0.07,
      metalness: 0.84,
      emissive: 0x090a0d,
      emissiveIntensity: 0.08,
    }),
    skyLobbyMarble: std('Granvia 19F Sky Lobby Marble', {
      map: makeSkyLobbyMarbleTex(),
      roughness: 0.09,
      metalness: 0.16,
      emissive: 0x1d1c1b,
      emissiveIntensity: 0.1,
    }),
    plumWovenRug: std('Granvia 19F Plum Woven Rug', {
      color: 0x5e505d,
      roughness: 0.92,
      metalness: 0.02,
      emissive: 0x1c161c,
      emissiveIntensity: 0.2,
    }),
    waterCityWaveWall: std('Granvia Water City Osaka Wave Wall', {
      map: makeWaterCityWaveTex(),
      roughness: 0.44,
      metalness: 0.22,
      emissive: 0x13171e,
      emissiveIntensity: 0.22,
    }),
    whiteCeramicWave: std('Granvia Scalloped White Ceramic Wave', {
      map: makeWhiteCeramicWaveTex(),
      roughness: 0.32,
      metalness: 0.08,
      emissive: 0x3b3730,
      emissiveIntensity: 0.24,
    }),
    flutedGreyStone: std('Granvia Fluted Grey Stone', {
      map: makeFlutedStoneTex(),
      roughness: 0.62,
      metalness: 0.06,
      emissive: 0x262422,
      emissiveIntensity: 0.2,
    }),
    ivoryLeather: std('Granvia Ivory Leather', {
      color: 0xe5dccb,
      roughness: 0.48,
      metalness: 0.04,
      emissive: 0x35312a,
      emissiveIntensity: 0.22,
    }),
    ivorySoffit19f: std('Granvia 19F Ivory Soffit', {
      color: 0xeae4d8,
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x48433a,
      emissiveIntensity: 0.28,
    }),
    riverheadOakFloor: std('Granvia Riverhead Striped Oak', {
      map: makePlankTex(60104, '#d2b086', ['#d2b086', '#c8a377', '#dcbe96', '#c29c6e'], 10, 6),
      roughness: 0.42,
      metalness: 0.04,
      emissive: 0x2f2519,
      emissiveIntensity: 0.2,
    }),
    skylightGlass: std('Granvia Riverhead Skylight Glass', {
      color: 0xe8eff5,
      roughness: 0.18,
      metalness: 0.14,
      emissive: 0xd0deea,
      emissiveIntensity: 0.46,
    }),
    hinokiBacklit: std('Granvia Ukihashi Backlit Panel', {
      color: 0xf4e8d0,
      roughness: 0.56,
      metalness: 0.02,
      emissive: 0xd9bf8e,
      emissiveIntensity: 0.48,
    }),
    paleHinoki: std('Granvia Pale Hinoki Timber', {
      color: 0xe5d7b8,
      roughness: 0.56,
      metalness: 0.03,
      emissive: 0x383024,
      emissiveIntensity: 0.24,
    }),
    stackedSlate: std('Granvia Ukihashi Stacked Slate', {
      map: makeStackedSlateTex(),
      roughness: 0.78,
      metalness: 0.08,
      emissive: 0x121315,
      emissiveIntensity: 0.16,
    }),
    ukihashiCarpet: std('Granvia Ukihashi Floral Carpet', {
      map: makeDarkWaveCarpetTex(60109, '#262326', 'rgba(182,158,136,0.16)'),
      roughness: 0.92,
      metalness: 0.02,
      emissive: 0x100e10,
      emissiveIntensity: 0.15,
    }),
    shizukuWashi: std('Granvia Shizuku Gold Foil Washi', {
      map: makeShizukuWashiTex(),
      roughness: 0.78,
      metalness: 0.12,
      emissive: 0x362e23,
      emissiveIntensity: 0.24,
    }),
    fleuveCarpet: std('Granvia Fleuve Diamond Carpet', {
      map: makeFleuveDiamondCarpetTex(),
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x120e11,
      emissiveIntensity: 0.16,
    }),
    fleuveBurgundy: std('Granvia Fleuve Burgundy Linen', {
      color: 0x6b182e,
      roughness: 0.72,
      metalness: 0.06,
      emissive: 0x22070e,
      emissiveIntensity: 0.2,
    }),
    fleuveNavy: std('Granvia Fleuve Navy Linen', {
      color: 0x1d2740,
      roughness: 0.72,
      metalness: 0.06,
      emissive: 0x0a0e18,
      emissiveIntensity: 0.18,
    }),
    plumLeather: std('Granvia Fleuve Plum Leather', {
      color: 0x5c2c44,
      roughness: 0.46,
      metalness: 0.05,
      emissive: 0x1b0c14,
      emissiveIntensity: 0.18,
    }),
    kiryuCedar: std('Granvia Kiryu Fluted Cedar', {
      map: makeFlutedCedarTex(),
      roughness: 0.48,
      metalness: 0.05,
      emissive: 0x2a1407,
      emissiveIntensity: 0.22,
    }),
    kiryuFloor: std('Granvia Kiryu Honey Amber Floor', {
      map: makePlankTex(60107, '#b36827', ['#b36827', '#a25c20', '#c07430', '#96521b'], 8, 6),
      roughness: 0.28,
      metalness: 0.08,
      emissive: 0x291507,
      emissiveIntensity: 0.2,
    }),
    kiryuBrick: std('Granvia Kiryu Woven Terracotta Brick', {
      map: makeTerracottaBrickTex(),
      roughness: 0.74,
      metalness: 0.04,
      emissive: 0x241109,
      emissiveIntensity: 0.18,
    }),
    crimsonLeather: std('Granvia Kiryu Crimson Leather', {
      color: 0x8b2626,
      roughness: 0.44,
      metalness: 0.06,
      emissive: 0x240909,
      emissiveIntensity: 0.18,
    }),
    matteBlackHood: std('Granvia Kiryu Matte Black Hood', {
      color: 0x1c1d20,
      roughness: 0.46,
      metalness: 0.34,
      emissive: 0x0a0b0d,
      emissiveIntensity: 0.14,
    }),
    sandbankMahogany: std('Granvia Sandbank Glossy Mahogany', {
      color: 0x632d12,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0x1e0c04,
      emissiveIntensity: 0.18,
    }),
    sandbankHoney: std('Granvia Sandbank Honey Veneer', {
      color: 0xa86d2c,
      roughness: 0.36,
      metalness: 0.06,
      emissive: 0x2a1a0a,
      emissiveIntensity: 0.22,
    }),
    sandbankAmberGlass: std('Granvia Sandbank Amber Glass', {
      color: 0x8b7e34,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      roughness: 0.14,
      metalness: 0.24,
      emissive: 0x3b3514,
      emissiveIntensity: 0.28,
    }),
    sandbankCarpet: std('Granvia Sandbank Wave Carpet', {
      map: makeDarkWaveCarpetTex(60110, '#2c2623', 'rgba(130,114,96,0.22)'),
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x120f0d,
      emissiveIntensity: 0.16,
    }),
    abuSubwayTile: std('Granvia Abu Subway Tile', {
      map: makeSubwayTileTex(),
      roughness: 0.32,
      metalness: 0.08,
      emissive: 0x383632,
      emissiveIntensity: 0.22,
    }),
    abuCarpet: std('Granvia Abu Bistro Carpet', {
      color: 0x4b4844,
      roughness: 0.88,
      metalness: 0.02,
      emissive: 0x181715,
      emissiveIntensity: 0.18,
    }),
    navyLeather: std('Granvia Abu Navy Leather', {
      color: 0x1f2d45,
      roughness: 0.46,
      metalness: 0.06,
      emissive: 0x0b101b,
      emissiveIntensity: 0.18,
    }),
    foliageGreen: std('Granvia Indoor Foliage', {
      color: 0x356433,
      roughness: 0.74,
      metalness: 0.02,
      emissive: 0x0f210e,
      emissiveIntensity: 0.2,
    }),
    whiteGravel: std('Granvia Zen White Gravel', {
      color: 0xe3dfd6,
      roughness: 0.88,
      metalness: 0.02,
      emissive: 0x383632,
      emissiveIntensity: 0.22,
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
// 2. Custom Graphic Painters for Packed OscSignAtlas Sheets (<= 3 Atlases!)
// ----------------------------------------------------------------------------

function drawIgniteFascia(c: Ink, w: number, h: number, sub?: string) {
  c.fillStyle = '#f5ebd8'
  c.fillRect(0, 0, w, h)
  // Vertical brass/bronze fluted ribs
  c.fillStyle = 'rgba(134, 102, 64, 0.24)'
  const step = Math.max(8, Math.round(w / 46))
  for (let x = step; x < w; x += step) c.fillRect(x, 0, 2, h)
  // Brass border
  c.strokeStyle = '#9c7c4e'
  c.lineWidth = Math.max(4, Math.round(h * 0.06))
  c.strokeRect(2, 2, w - 4, h - 4)
  // Center circular dark fork/I/knife emblem
  const cx = sub ? w * 0.14 : w * 0.56
  const cy = h * 0.5
  const r = h * 0.38
  c.fillStyle = '#241c18'
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  // Stylized fork, "I" pillar & knife inside emblem
  c.fillStyle = '#f5ebd8'
  c.fillRect(cx - r * 0.06, cy - r * 0.52, r * 0.12, r * 1.04)
  c.fillRect(cx - r * 0.2, cy - r * 0.52, r * 0.4, r * 0.1)
  c.fillRect(cx - r * 0.2, cy + r * 0.42, r * 0.4, r * 0.1)
  c.fillRect(cx - r * 0.46, cy - r * 0.48, r * 0.08, r * 0.96)
  c.fillRect(cx - r * 0.56, cy - r * 0.48, r * 0.28, r * 0.22)
  c.fillRect(cx + r * 0.36, cy - r * 0.48, r * 0.1, r * 0.96)
  c.fillRect(cx + r * 0.32, cy - r * 0.48, r * 0.18, r * 0.46)
  if (sub) {
    label(c, 'CAFE & DINING IGNITE', w * 0.57, h * 0.38, h * 0.34, '#241c18', 740, 'center', w * 0.72)
    label(c, sub, w * 0.57, h * 0.75, h * 0.2, '#6b4d32', 600, 'center', w * 0.72)
  } else {
    label(c, 'CAFE & DINING', w * 0.27, h * 0.52, h * 0.36, '#2b221e', 620, 'center', w * 0.46)
    label(c, 'IGNITE', w * 0.8, h * 0.53, h * 0.52, '#241c18', 760, 'center', w * 0.34)
  }
}

function drawIgniteMedallion(c: Ink, w: number, h: number) {
  c.fillStyle = '#3a2923'
  c.fillRect(0, 0, w, h)
  const cx = w * 0.5
  const cy = h * 0.42
  const r = Math.min(w, h) * 0.32
  c.fillStyle = '#f5ebd8'
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  c.fillStyle = '#261d19'
  c.fillRect(cx - r * 0.07, cy - r * 0.5, r * 0.14, r * 1.0)
  c.fillRect(cx - r * 0.44, cy - r * 0.46, r * 0.09, r * 0.92)
  c.fillRect(cx + r * 0.35, cy - r * 0.46, r * 0.1, r * 0.92)
  label(c, 'IGNITE', cx, h * 0.86, h * 0.15, '#f5ebd8', 700, 'center', w * 0.88)
}

function drawSeikoWorldClock(c: Ink, w: number, h: number) {
  // Brushed dark bronze frame & golden-ochre brass map plate
  c.fillStyle = '#4e2c18'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#7b5431'
  c.fillRect(w * 0.018, h * 0.036, w * 0.964, h * 0.928)
  // 6 City Dials across top band (18:18 JST -> 09:18 LON, 12:18 MOW, 17:18 HKG, 18:18 OSA, 23:18 HNL, 01:18 LAX)
  const cities: readonly [string, number][] = [
    ['LONDON', 9.3],
    ['MOSCOW', 12.3],
    ['HONGKONG', 17.3],
    ['OSAKA', 18.3],
    ['HONOLULU', 23.3],
    ['LOS ANGELES', 1.3],
  ]
  const dialY = h * 0.21
  const dialR = h * 0.125
  for (let i = 0; i < cities.length; i++) {
    const [city, hr] = cities[i]
    const cx = w * (0.105 + i * 0.158)
    c.fillStyle = '#e5c687'
    c.beginPath()
    c.arc(cx, dialY, dialR, 0, pi * 2)
    c.fill()
    c.strokeStyle = '#3a2210'
    c.lineWidth = Math.max(2, h * 0.008)
    c.stroke()
    // Clock hands
    const ha = ((hr % 12) / 12) * pi * 2 - halfPi
    const ma = (18 / 60) * pi * 2 - halfPi
    c.beginPath()
    c.moveTo(cx, dialY)
    c.lineTo(cx + Math.cos(ha) * dialR * 0.56, dialY + Math.sin(ha) * dialR * 0.56)
    c.moveTo(cx, dialY)
    c.lineTo(cx + Math.cos(ma) * dialR * 0.78, dialY + Math.sin(ma) * dialR * 0.78)
    c.stroke()
    label(c, city, cx, h * 0.385, h * 0.052, '#f9e5b8', 700, 'center', w * 0.145)
  }
  // Golden-brass stylized world continents & meridian lines
  c.strokeStyle = 'rgba(48, 28, 14, 0.45)'
  c.lineWidth = 1.5
  for (let i = 1; i < 12; i++) {
    c.beginPath()
    c.moveTo((w * i) / 12, h * 0.43)
    c.lineTo((w * i) / 12, h * 0.94)
    c.stroke()
  }
  const poly = (pts: readonly (readonly [number, number])[]) => {
    c.fillStyle = '#d9b571'
    c.beginPath()
    pts.forEach(([px, py], idx) => {
      if (idx === 0) c.moveTo(w * px, h * py)
      else c.lineTo(w * px, h * py)
    })
    c.closePath()
    c.fill()
  }
  // Europe + Africa
  poly([[0.05, 0.48], [0.18, 0.46], [0.22, 0.56], [0.16, 0.6], [0.21, 0.72], [0.16, 0.87], [0.1, 0.78], [0.06, 0.62]])
  // Asia + Japan
  poly([[0.21, 0.46], [0.47, 0.47], [0.54, 0.58], [0.49, 0.68], [0.38, 0.72], [0.27, 0.64]])
  poly([[0.54, 0.56], [0.57, 0.54], [0.58, 0.62], [0.54, 0.64]])
  // Australia
  poly([[0.46, 0.76], [0.56, 0.75], [0.58, 0.86], [0.48, 0.87]])
  // Americas
  poly([[0.67, 0.47], [0.85, 0.46], [0.89, 0.58], [0.8, 0.66], [0.87, 0.76], [0.81, 0.9], [0.74, 0.8], [0.75, 0.65], [0.66, 0.57]])
  label(c, 'SEIKO', w * 0.91, h * 0.89, h * 0.088, '#f5d89a', 760, 'right', w * 0.18)
}

function drawGranviaCrest(c: Ink, cx: number, cy: number, r: number, color: string) {
  c.strokeStyle = color
  c.fillStyle = color
  c.lineWidth = Math.max(2, r * 0.08)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * pi * 2
    c.beginPath()
    c.ellipse(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42, r * 0.28, r * 0.14, a, 0, pi * 2)
    c.stroke()
  }
  c.beginPath()
  c.arc(cx, cy, r * 0.16, 0, pi * 2)
  c.fill()
}

function drawPurpleCrestBand(c: Ink, w: number, h: number) {
  c.fillStyle = '#4b3468'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#d4b882'
  c.fillRect(0, 0, w, h * 0.05)
  c.fillRect(0, h * 0.95, w, h * 0.05)
  drawGranviaCrest(c, w * 0.5, h * 0.24, h * 0.14, '#f7f1e6')
  label(c, 'HOTEL GRANVIA OSAKA', w * 0.5, h * 0.52, h * 0.14, '#ffffff', 720, 'center', w * 0.88)
  label(c, 'ホテルグランヴィア大阪', w * 0.5, h * 0.72, h * 0.125, '#efe4d0', 640, 'center', w * 0.88)
  label(c, '19F FRONT · EXPRESS LIFTS A-E', w * 0.5, h * 0.88, h * 0.082, '#d8c59e', 600, 'center', w * 0.88)
}

function drawCloakSunsetArt(c: Ink, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#2a1628')
  grad.addColorStop(0.32, '#8b2f26')
  grad.addColorStop(0.56, '#e28836')
  grad.addColorStop(0.68, '#f5d27a')
  grad.addColorStop(0.75, '#463858')
  grad.addColorStop(1, '#1a2034')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Glowing sun disc & shimmering water reflection
  c.fillStyle = 'rgba(255, 244, 200, 0.86)'
  c.beginPath()
  c.arc(w * 0.54, h * 0.58, h * 0.12, 0, pi * 2)
  c.fill()
  c.fillStyle = 'rgba(255, 212, 128, 0.42)'
  for (let i = 0; i < 8; i++) {
    const rw = w * (0.34 - i * 0.03)
    c.fillRect(w * 0.54 - rw / 2, h * (0.7 + i * 0.035), rw, h * 0.015)
  }
}

function drawDirectoryBoard(
  c: Ink,
  w: number,
  h: number,
  title: string,
  sub: string,
  rows: readonly (readonly [string, string, string])[],
) {
  c.fillStyle = '#181a20'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#4b3468'
  c.fillRect(0, 0, w, h * 0.16)
  c.fillStyle = '#d4b882'
  c.fillRect(0, h * 0.16, w, Math.max(3, h * 0.008))
  label(c, title, w * 0.5, h * 0.068, h * 0.044, '#ffffff', 760, 'center', w * 0.9)
  label(c, sub, w * 0.5, h * 0.125, h * 0.028, '#e8d8b8', 580, 'center', w * 0.9)
  const topY = h * 0.21
  const step = (h * 0.74) / Math.max(1, rows.length)
  for (let i = 0; i < rows.length; i++) {
    const [badge, jp, en] = rows[i]
    const ry = topY + i * step
    c.fillStyle = i % 2 === 0 ? '#23262e' : '#1d2027'
    c.fillRect(w * 0.04, ry, w * 0.92, step * 0.86)
    c.fillStyle = '#4b3468'
    c.fillRect(w * 0.055, ry + step * 0.12, w * 0.16, step * 0.62)
    label(c, badge, w * 0.135, ry + step * 0.43, step * 0.34, '#f7e6c4', 760, 'center', w * 0.14)
    label(c, jp, w * 0.24, ry + step * 0.32, step * 0.3, '#f7f4ec', 700, 'left', w * 0.7)
    label(c, en, w * 0.24, ry + step * 0.66, step * 0.21, '#bfb8ab', 540, 'left', w * 0.7)
  }
}

function createGranviaAtlases() {
  const atlas1f = new OscSignAtlas({
    name: 'Hotel Granvia Osaka 1F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 150,
    theme: 'daimaru',
  })
  atlas1f
    .addPanel('1f-ignite-fascia', 9.2, 0.76, (c, w, h) => drawIgniteFascia(c, w, h), {
      texts: ['CAFE & DINING', 'IGNITE'],
    })
    .addPanel(
      '1f-ignite-pastry',
      7.2,
      0.68,
      (c, w, h) => drawIgniteFascia(c, w, h, 'PASTRY · COFFEE · BAKERY'),
      { texts: ['CAFE & DINING IGNITE', 'PASTRY · COFFEE · BAKERY'] },
    )
    .addPanel('1f-ignite-medallion', 0.72, 0.72, drawIgniteMedallion, { texts: ['IGNITE'] })
    .addPanel(
      '1f-tea-fascia',
      4.8,
      0.58,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ティーラウンジ',
          sub: 'TEA LOUNGE · HOTEL GRANVIA OSAKA',
          bg: '#4e2c18',
          fg: '#f7e7c8',
          subColor: '#d9bc88',
          accent: '#c9a66b',
        }),
      { texts: ['ティーラウンジ', 'TEA LOUNGE'] },
    )
    .addPanel('1f-seiko-world-clock', 3.8, 1.65, drawSeikoWorldClock, {
      texts: ['LONDON', 'MOSCOW', 'HONGKONG', 'OSAKA', 'HONOLULU', 'LOS ANGELES', 'SEIKO'],
    })
    .addPanel(
      '1f-west-marquee',
      7.6,
      0.78,
      (c, w, h) => {
        c.fillStyle = '#101115'
        c.fillRect(0, 0, w, h)
        c.font = '500 ' + h * 0.66 + 'px "Times New Roman", "Yu Mincho", serif'
        c.fillStyle = '#ffffff'
        c.shadowColor = '#a1d7ff'
        c.shadowBlur = h * 0.045
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText('HOTEL GRANVIA OSAKA', w / 2, h * 0.53, w * 0.72)
      },
      { texts: ['HOTEL GRANVIA OSAKA'] },
    )
    .addPanel('1f-west-mat', 2.96, 1.52, (c, w, h) => {
      c.fillStyle = '#352b2a'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d6c9b9'
      c.fillRect(0.034 * w, 0.064 * h, w * 0.932, h * 0.872)
      drawGranviaCrest(c, w / 2, h * 0.361, h * 0.34, '#473430')
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '500 ' + 0.145 * h + 'px Georgia, serif'
      c.fillText('HOTEL GRANVIA OSAKA', w / 2, h * 0.751, w * 0.78)
      for (let i = 0; i < 32; i++) {
        c.fillStyle = '#5d50451a'
        c.fillRect(0, i * h / 32, w, 1)
      }
    }, { texts: ['HOTEL GRANVIA OSAKA'] })
    .addPanel('1f-west-approach', 0.659, 0.864, (c, w, h) => {
      c.fillStyle = '#28242a'
      c.fillRect(0, 0, w, h)
      drawGranviaCrest(c, w / 2, h * 0.19, w * 0.226, '#e9ca89')
      label(c, 'HOTEL GRANVIA', w / 2, h * 0.391, w * 0.102, '#fff3d7', 550, 'center', w * 0.92)
      label(c, 'OSAKA', w / 2, h * 0.492, w * 0.104, '#fff3d7', 550, 'center')
      label(c, '19F  フロント', w / 2, h * 0.678, w * 0.12, '#f4ddac', 640, 'center', w * 0.92)
      label(c, '←   FRONT DESK', w / 2, h * 0.851, w * 0.11, '#ffffff', 600, 'center', w * 0.88)
    }, { texts: ['19F フロント', 'FRONT DESK'] })
    .addPanel(
      '1f-west-inner-header',
      5.4,
      0.56,
      (c, w, h) => {
        const gold = c.createLinearGradient(0, 0, w, 0)
        for (const [t, color] of [[0, '#b29256'], [0.2, '#ffecc3'], [0.52, '#ceb376'], [0.8, '#fff0c1'], [1, '#ba9d60']] as const)
          gold.addColorStop(t, color)
        c.fillStyle = gold
        c.fillRect(0, 0, w, h)
        drawGranviaCrest(c, w * 0.232, h * 0.5, h * 0.501, '#413044')
        label(c, 'ホテルグランヴィア大阪', w * 0.553, h * 0.52, h * 0.434, '#382835', 640, 'center', w * 0.532)
      },
      { texts: ['ホテルグランヴィア大阪'] },
    )
    .addPanel(
      '1f-entrance-header',
      6.8,
      0.74,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'HOTEL GRANVIA OSAKA',
          sub: 'ホテルグランヴィア大阪  ·  フロント 19F (Express Lifts A-E)',
          bg: '#efe9dc',
          fg: '#231f1c',
          subColor: '#4b3468',
          accent: '#4b3468',
        }),
      { texts: ['HOTEL GRANVIA OSAKA', 'ホテルグランヴィア大阪', 'フロント 19F'] },
    )
    .addPanel(
      '1f-stanchion-19f',
      0.54,
      0.36,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'フロントは19階です',
          sub: 'Reception is on 19F',
          bg: '#18181c',
          fg: '#ffffff',
          subColor: '#d9c499',
          accent: '#4b3468',
        }),
      { texts: ['フロントは19階です', 'Reception is on 19F'] },
    )
    .addPanel('1f-purple-crest', 0.88, 0.76, drawPurpleCrestBand, {
      texts: ['HOTEL GRANVIA OSAKA', 'ホテルグランヴィア大阪', '19F FRONT'],
    })
    .addPanel(
      '1f-lobby-digital',
      0.96,
      1.56,
      (c, w, h) =>
        drawDirectoryBoard(c, w, h, 'HOTEL GRANVIA OSAKA', 'ホテルグランヴィア大阪  1F / 19F 案内', [
          ['21-27F', '客室・グランヴィアフロア', 'Guest Rooms · Granvia Floor'],
          ['20F', '宴会場・チャペル', 'Banquet Halls · Chapel'],
          ['19F', 'フロント・レストラン＆バー', 'Front Desk · Dining & Lounge'],
          ['19F', 'リバーヘッド・浮橋・しずく', 'Riverhead · Ukihashi · Shizuku'],
          ['19F', 'アブ・季流・フルーヴ・サンドバンク', 'Abu · Kiryu · Fleuve · Sandbank'],
          ['1F', 'イグナイト・ティーラウンジ', 'IGNITE · Tea Lounge'],
        ]),
      { texts: ['HOTEL GRANVIA OSAKA', '19F', 'フロント', 'イグナイト', 'ティーラウンジ'] },
    )

  const atlas19fWest = new OscSignAtlas({
    name: 'Hotel Granvia Osaka 19F Sky Lobby Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 150,
    theme: 'daimaru',
  })
  atlas19fWest
    .addPanel(
      '19f-front-sign',
      2.6,
      0.44,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'FRONT DESK  ·  フロント',
          bg: '#232830',
          fg: '#f5e7cb',
          accent: '#c4aa82',
        }),
      { texts: ['FRONT DESK', 'フロント'] },
    )
    .addPanel('19f-cloak-art', 2.8, 1.35, drawCloakSunsetArt, { texts: [] })
    .addPanel(
      '19f-cloak-sign',
      1.8,
      0.38,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'CLOAK  ·  クローク',
          bg: '#2a2724',
          fg: '#efe4d0',
          accent: '#c4aa82',
        }),
      { texts: ['CLOAK', 'クローク'] },
    )
    .addPanel(
      '19f-currency-ui',
      0.92,
      1.36,
      (c, w, h) =>
        drawDirectoryBoard(c, w, h, '外貨両替機', 'FOREIGN CURRENCY EXCHANGE', [
          ['USD', '米ドル', 'US Dollar'],
          ['EUR', 'ユーロ', 'Euro'],
          ['GBP', '英ポンド', 'British Pound'],
          ['KRW', '韓国ウォン', 'Korean Won'],
          ['TWD', '台湾ドル', 'Taiwan Dollar'],
        ]),
      { texts: ['外貨両替機', 'FOREIGN CURRENCY EXCHANGE'] },
    )
    .addPanel(
      '19f-checkin-header',
      5.8,
      0.48,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '自動チェックイン・精算機   SELF CHECK-IN & PAYMENT',
          bg: '#262423',
          fg: '#f2e8d5',
          accent: '#c4aa82',
        }),
      { texts: ['自動チェックイン・精算機', 'SELF CHECK-IN & PAYMENT'] },
    )
    .addPanel(
      '19f-checkin-screen',
      0.68,
      0.96,
      (c, w, h) => {
        c.fillStyle = '#1b2028'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#4b3468'
        c.fillRect(0, 0, w, h * 0.24)
        label(c, 'HOTEL GRANVIA', w * 0.5, h * 0.12, h * 0.08, '#f5e8cc', 700, 'center', w * 0.9)
        c.fillStyle = '#2e5586'
        c.fillRect(w * 0.1, h * 0.34, w * 0.8, h * 0.22)
        label(c, 'CHECK-IN', w * 0.5, h * 0.45, h * 0.09, '#ffffff', 720, 'center', w * 0.74)
        c.fillStyle = '#73583a'
        c.fillRect(w * 0.1, h * 0.64, w * 0.8, h * 0.22)
        label(c, 'CHECK-OUT', w * 0.5, h * 0.75, h * 0.09, '#ffffff', 720, 'center', w * 0.74)
      },
      { texts: ['HOTEL GRANVIA', 'CHECK-IN', 'CHECK-OUT'] },
    )
    .addPanel(
      '19f-info-pier',
      1.9,
      1.1,
      (c, w, h) => {
        c.fillStyle = '#d8d0c2'
        c.fillRect(0, 0, w, h)
        c.fillStyle = 'rgba(130, 120, 108, 0.18)'
        for (let y = 0; y < h; y += 14) c.fillRect(0, y, w, 2)
        label(c, 'Information', w * 0.5, h * 0.36, h * 0.22, '#2d2925', 700, 'center', w * 0.86)
        label(c, 'Counter', w * 0.5, h * 0.61, h * 0.22, '#2d2925', 700, 'center', w * 0.86)
        label(c, 'インフォメーション', w * 0.5, h * 0.82, h * 0.11, '#585046', 600, 'center', w * 0.86)
      },
      { texts: ['Information Counter', 'インフォメーション'] },
    )
    .addPanel(
      '19f-lift-transom',
      1.3,
      0.44,
      (c, w, h) => {
        c.fillStyle = '#ded6c8'
        c.fillRect(0, 0, w, h)
        label(c, '19F', w * 0.5, h * 0.54, h * 0.62, '#2f2924', 720, 'center', w * 0.82)
      },
      { texts: ['19F'] },
    )
    .addPanel(
      '19f-guest-only-plaque',
      2.2,
      0.44,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ご宿泊のお客様専用 (21F–27F)',
          sub: 'Hotel Guests Only (Keycard Required)',
          bg: '#4b3468',
          fg: '#ffffff',
          subColor: '#e9d6ad',
          accent: '#c8ac74',
        }),
      { texts: ['ご宿泊のお客様専用 (21F–27F)', 'Hotel Guests Only (Keycard Required)'] },
    )
    .addPanel(
      '19f-restroom-sign',
      2.6,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '化粧室 ・ 喫煙室',
          sub: 'RESTROOMS · ACCESSIBLE · SMOKING ROOM',
          bg: '#2b2826',
          fg: '#f3ead9',
          subColor: '#c9b796',
          accent: '#9f815c',
        }),
      { texts: ['化粧室 ・ 喫煙室', 'RESTROOMS · SMOKING ROOM'] },
    )
    .addPanel(
      '19f-stair-closed',
      1.4,
      0.46,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '20F 宴会場 · 貸切のため閉鎖',
          sub: '20F Banquet Halls · Closed for Private Event',
          bg: '#1c1a1c',
          fg: '#f7ebd2',
          subColor: '#d0b580',
          accent: '#4b3468',
        }),
      { texts: ['20F 宴会場 · 貸切のため閉鎖', '20F Banquet Halls · Closed for Private Event'] },
    )
    .addPanel(
      '19f-directory-board',
      0.84,
      1.72,
      (c, w, h) =>
        drawDirectoryBoard(c, w, h, '19F SKY LOBBY', 'ホテルグランヴィア大阪 19F フロアガイド', [
          ['W', 'フロント・クローク', 'Front Desk · Cloak'],
          ['N', '客室専用エレベーター (21F-27F)', 'Guest Elevators (Keycard)'],
          ['C', 'ラウンジ リバーヘッド', 'Lounge Riverhead'],
          ['SW', '日本料理 大阪 浮橋・しずく', 'Ukihashi · Shizuku'],
          ['S', 'バー サンドバンク', 'Bar Sandbank'],
          ['S', 'フレンチレストラン フルーヴ', 'French Restaurant Fleuve'],
          ['NE', 'スカイダイニング アブ', 'Sky Dining Abu'],
          ['SE', '鉄板焼 季流', 'Teppanyaki Kiryu'],
        ]),
      { texts: ['19F SKY LOBBY', 'フロント', 'リバーヘッド', '大阪 浮橋', 'アブ', '季流'] },
    )

  const atlas19fDining = new OscSignAtlas({
    name: 'Hotel Granvia Osaka 19F Dining Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 150,
    theme: 'daimaru',
  })
  atlas19fDining
    .addPanel(
      '19f-riverhead-fascia',
      4.6,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ラウンジ リバーヘッド',
          sub: 'LOUNGE RIVERHEAD  ·  ATRIUM TEA & COCKTAILS',
          bg: '#f2eadc',
          fg: '#332920',
          subColor: '#7a6042',
          accent: '#c4aa82',
        }),
      { texts: ['ラウンジ リバーヘッド', 'LOUNGE RIVERHEAD'] },
    )
    .addPanel(
      '19f-ukihashi-fascia-jp',
      4.4,
      0.72,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '日本料理 大阪 浮橋   ·   なにわ食彩 しずく',
          sub: 'JAPANESE CUISINE UKIHASHI  &  KAPPO SHIZUKU',
          bg: '#6d5742',
          fg: '#fbf5e8',
          subColor: '#e5d5b6',
          accent: '#d8be8e',
        }),
      { texts: ['日本料理 大阪 浮橋', 'なにわ食彩 しずく', 'UKIHASHI', 'SHIZUKU'] },
    )
    .addPanel(
      '19f-ukihashi-fascia-en',
      2.8,
      0.72,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'UKIHASHI · SHIZUKU',
          sub: 'JAPANESE RESTAURANT',
          bg: '#6d5742',
          fg: '#fbf5e8',
          subColor: '#e5d5b6',
          accent: '#d8be8e',
        }),
      { texts: ['UKIHASHI · SHIZUKU', 'JAPANESE RESTAURANT'] },
    )
    .addPanel(
      '19f-ukihashi-room-sign',
      1.8,
      0.42,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '大阪 浮橋',
          sub: 'OSAKA UKIHASHI',
          bg: '#2c2f32',
          fg: '#f2e8d4',
          accent: '#c4aa82',
        }),
      { texts: ['大阪 浮橋', 'OSAKA UKIHASHI'] },
    )
    .addPanel(
      '19f-shizuku-room-sign',
      1.8,
      0.42,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'なにわ食彩 しずく',
          sub: 'SHIZUKU',
          bg: '#dfd1b6',
          fg: '#33281d',
          accent: '#b48a46',
        }),
      { texts: ['なにわ食彩 しずく', 'SHIZUKU'] },
    )
    .addPanel(
      '19f-sandbank-fascia',
      4.2,
      0.64,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'BAR SANDBANK',
          sub: 'バー サンドバンク  ·  WHISKY & COCKTAIL LOUNGE',
          bg: '#3f1d0d',
          fg: '#f5e4c4',
          subColor: '#86e2b2',
          accent: '#18c973',
        }),
      { texts: ['BAR SANDBANK', 'バー サンドバンク'] },
    )
    .addPanel(
      '19f-fleuve-fascia',
      4.4,
      0.66,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'FRENCH RESTAURANT FLEUVE',
          sub: 'フレンチレストラン フルーヴ',
          bg: '#4e1222',
          fg: '#f8ecd5',
          subColor: '#e0c596',
          accent: '#cfa968',
        }),
      { texts: ['FRENCH RESTAURANT FLEUVE', 'フレンチレストラン フルーヴ'] },
    )
    .addPanel(
      '19f-abu-fascia',
      5.4,
      0.72,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'SKY DINING ABU',
          sub: 'スカイダイニング アブ  ·  PANORAMA BUFFET & BISTRO',
          bg: '#242322',
          fg: '#f8f3e8',
          subColor: '#dcc392',
          accent: '#c8a66a',
        }),
      { texts: ['SKY DINING ABU', 'スカイダイニング アブ'] },
    )
    .addPanel(
      '19f-kiryu-fascia',
      4.4,
      0.68,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: '鉄板焼 季流   TEPPANYAKI KIRYU',
          sub: 'WAGYU BEEF & SEAFOOD GRILL',
          bg: '#4e2712',
          fg: '#faebd2',
          subColor: '#e2bd89',
          accent: '#c48342',
        }),
      { texts: ['鉄板焼 季流', 'TEPPANYAKI KIRYU'] },
    )
    .addPanel(
      '19f-menu-stand',
      0.56,
      0.72,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'DINNER MENU',
          sub: '19F HOTEL GRANVIA OSAKA',
          bg: '#23201e',
          fg: '#f4e6cc',
          subColor: '#cbb082',
          accent: '#c4aa82',
        }),
      { texts: ['DINNER MENU', '19F HOTEL GRANVIA OSAKA'] },
    )

  return { atlas1f, atlas19fWest, atlas19fDining }
}

// ----------------------------------------------------------------------------
// 3. Grounded Furniture Helpers (ZERO Floating Legs, ZERO Coplanar Overlaps!)
// ----------------------------------------------------------------------------

function addGroundedTable(
  b: Batch,
  x: number,
  floorTopY: number,
  z: number,
  w: number,
  d: number,
  h: number,
  topMat: T.Material,
  legMat: T.Material,
  topTint = 0xffffff,
  pedestal = false,
) {
  const topThick = 0.048
  const legH = h - topThick
  b.block(x, floorTopY + h - topThick / 2, z, w, topThick, d, topTint, topMat)
  if (pedestal) {
    b.block(x, floorTopY + 0.018, z, Math.min(w * 0.52, 0.56), 0.036, Math.min(d * 0.62, 0.56), 0xffffff, legMat)
    b.block(x, floorTopY + 0.036 + (legH - 0.036) / 2, z, 0.09, legH - 0.036, 0.09, 0xffffff, legMat, 0, 0, 0, cylGeo)
  } else {
    const ox = w / 2 - 0.08
    const oz = d / 2 - 0.08
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.block(x + sx * ox, floorTopY + legH / 2, z + sz * oz, 0.048, legH, 0.048, 0xffffff, legMat)
      }
    }
  }
}

function addGroundedChair(
  b: Batch,
  x: number,
  floorTopY: number,
  z: number,
  rotY: number,
  seatMat: T.Material,
  frameMat: T.Material,
  seatTint = 0xffffff,
  tallBack = false,
) {
  const seatY = 0.44
  const seatThick = 0.07
  const legH = seatY - seatThick / 2
  const backH = tallBack ? 0.54 : 0.42
  const cos = Math.cos(rotY)
  const sin = Math.sin(rotY)
  const pt = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos]

  for (const sx of [-0.18, 0.18]) {
    for (const sz of [-0.18, 0.18]) {
      const [wx, wz] = pt(sx, sz)
      b.block(wx, floorTopY + legH / 2, wz, 0.04, legH, 0.04, 0xffffff, frameMat, rotY)
    }
  }
  b.block(x, floorTopY + seatY, z, 0.44, seatThick, 0.44, seatTint, seatMat, rotY)
  const [bx, bz] = pt(0, -0.19)
  b.block(bx, floorTopY + seatY + seatThick / 2 + backH / 2, bz, 0.44, backH, 0.06, seatTint, seatMat, rotY)
}

function addGroundedBarstool(
  b: Batch,
  x: number,
  floorTopY: number,
  z: number,
  seatMat: T.Material,
  frameMat: T.Material,
) {
  const seatY = 0.72
  b.block(x, floorTopY + 0.016, z, 0.34, 0.032, 0.34, 0xffffff, frameMat, 0, 0, 0, cylGeo)
  b.block(x, floorTopY + 0.032 + (seatY - 0.062) / 2, z, 0.056, seatY - 0.062, 0.056, 0xffffff, frameMat, 0, 0, 0, cylGeo)
  b.block(x, floorTopY + 0.28, z, 0.28, 0.022, 0.28, 0xffffff, frameMat, 0, 0, 0, cylGeo)
  b.block(x, floorTopY + seatY, z, 0.36, 0.064, 0.36, 0xffffff, seatMat, 0, 0, 0, cylGeo)
}

function addPlaceSetting(d: Batch, x: number, tableTopY: number, z: number, withWineGlass = true) {
  d.block(x, tableTopY + 0.012, z, 0.24, 0.018, 0.24, 0xf7f5ef, steel, 0, 0, 0, cylGeo)
  if (withWineGlass) {
    d.block(x + 0.14, tableTopY + 0.065, z - 0.08, 0.018, 0.12, 0.018, 0xdfe8ee, steel, 0, 0, 0, cylGeo)
    d.block(x + 0.14, tableTopY + 0.145, z - 0.08, 0.064, 0.072, 0.064, 0xeef6fa, steel, 0, 0, 0, orbGeo)
  }
}

// ----------------------------------------------------------------------------
// 4. 1F Hotel Granvia Lobby Builders (y = 0)
// ----------------------------------------------------------------------------

function westCanopy(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const { x, z, length } = granviaWest
  const pbr = oscRetailPbr(), m = granviaMats()
  const projection = 5.17, half = 4.14, rise = 0.98
  const radius = (half * half + rise * rise) / (2 * rise)
  const angle = Math.asin(half / radius)
  const bow = new T.Shape()
  bow.moveTo(-0.091, -half)
  for (let i = 0; i <= 40; i++) {
    const a = (i / 20 - 1) * angle
    bow.lineTo(-projection + radius * (1 - Math.cos(a)), radius * Math.sin(a))
  }
  bow.lineTo(-0.091, half)
  bow.closePath()
  const profile = new T.ExtrudeGeometry(bow, { depth: 1, bevelEnabled: false }).rotateX(halfPi)
  const fascia = m.matteBlackHood
  main.block(x, 4.381, z, 1, 0.821, 1, 0xffffff, fascia, 0, 0, 0, profile)
  for (const top of [3.561, 4.429])
    main.block(x, top, z, 1.005, 0.049, 1.007, 0xffffff, pbr.brushedAluminum, 0, 0, 0, profile)
  main.block(x, 3.516, z, 0.974, 0.036, 0.97, 0xffffff, m.creamPlaster, 0, 0, 0, profile)

  // Bend one strip of the existing atlas by arc length. No seams between
  // letters, no flat billboard spanning the chord behind the black skin.
  const panel = atlas.getPanel('1f-west-marquee')
  const strip = new T.PlaneGeometry(panel.worldW, panel.worldH, 36)
  const { position, uv } = strip.attributes
  for (let i = 0; i < position.count; i++) {
    const a = position.getX(i) / radius
    position.setXYZ(i, (radius + 0.012) * Math.sin(a), position.getY(i), (radius + 0.012) * Math.cos(a) - radius)
    uv.setXY(i, T.MathUtils.lerp(panel.u0, panel.u1, uv.getX(i)), T.MathUtils.lerp(panel.v0, panel.v1, uv.getY(i)))
  }
  strip.computeVertexNormals()
  const letters = new T.Mesh(strip, atlas.buildMaterial())
  letters.name = 'Granvia west bowed fascia'
  letters.position.set(x - projection, 3.969, z)
  letters.rotation.y = -halfPi
  main.parent.add(letters)
  const spot = (u: number, h: number, v: number) => {
    main.pipe(u, h - 0.031, v, u, h + 0.013, v, 0.211, 0x70655c, steel)
    main.pipe(u, h - 0.037, v, u, h - 0.026, v, 0.149, 0xffe1a9, glow)
  }
  for (const dx of [1.28, 3.48]) for (const dz of [-2.46, 0, 2.46]) spot(x - dx, 3.482, z + dz)

  // Keep the gold jambs outboard of the full opening and in front of
  // both telescopic tracks. The same header is legible on the way out.
  for (const side of [-1, 1]) {
    const v = z + side * (length / 2 + 0.117)
    main.block(x - 0.312, 1.74, v, 0.306, 3.48, 0.206, 0xffffff, pbr.brushedBronze)
    detail.block(x - 0.475, 1.422, v, 0.023, 2.82, 0.157, 0xe0c082, steel)
    detail.block(x - 0.495, 1.425, v - side * 0.078, 0.024, 2.827, 0.019, 0xffcf82, glow)
  }
  main.block(x - 0.279, 3.155, z, 0.39, 0.664, length + 0.13, 0xffffff, pbr.brushedBronze)
  atlas.stamp('1f-west-inner-header', x - 0.483, 3.155, z, -halfPi, { w: length, h: 0.613 })
  main.block(x - 0.35, 2.811, z, 0.191, 0.033, length - 0.08, 0xffe7b6, glow)

  // Recessed stone joints, the crest inlay and the automatic track
  // occupy three different levels (9, 14 and 35 mm above paving).
  for (let i = 0; i < 4; i++) for (let j = -4; j <= 4; j++)
    main.block(x - 0.49 - 0.676 * i, 0.003, z + j * 0.796, 0.67, 0.012, 0.79,
      (i + j) % 3 ? 0xc77c59 : 0xbf7553, m.igniteStoneFloor)
  atlas.stamp('1f-west-mat', x - 1.119, 0.014, z, -halfPi, { pitch: -halfPi })

  // Extend the silver soffit over the west arcade up to the prayer
  // landing. All supports are wall returns, never in the through lane.
  // Cap the step down from 4.71 m to Sakurabashi's 4.05 m soffit at z=61.94.
  main.block(-61.54, 4.38, 61.96, 4.96, 0.7, 0.1, 0xeae5db, pbr.brushedAluminum)
  const pitch = (121.54 - 61.94) / 16
  for (let i = 0; i < 16; i++) {
    const v = 61.94 + (i + 0.5) * pitch
    main.block(-61.54, 4.707, v, 4.96, 0.193, pitch - 0.014, 0xf7e9d3, pbr.brushedAluminum)
    main.block(-63.986, 4.765, v, 0.128, 0.389, pitch - 0.005, 0x635950, steel)
    detail.block(-63.78, 4.596, v, 0.097, 0.039, pitch - 0.041, 0xffdfa5, glow)
    if (Math.abs(v - z) > half)
      for (const u of [-62.84, -60.25]) spot(u, 4.601, v)
  }
  for (const p of westArcade) {
    const u = p.x - p.width / 2
    main.block(p.x, p.height / 2, p.z, p.width, p.height, p.depth, 0xffffff, m.redGranite)
    main.block(u - 0.036, 2.38, p.z, 0.102, 0.879, 0.221, 0xffffff, pbr.brushedBronze)
    main.block(u - 0.097, 2.377, p.z, 0.041, 0.765, 0.123, 0xffdfa2, glow)
    for (const h of [1.94, 2.82]) detail.block(u - 0.069, h, p.z, 0.138, 0.042, 0.178, 0xffedcb, glow)
    if (p === westArcade[2]) {
      main.block(u - 0.017, 1.307, p.z, 0.061, 0.923, 0.704, 0xffffff, pbr.brushedBronze)
      atlas.stamp('1f-west-approach', u - 0.054, 1.307, p.z, -halfPi)
    }
  }
}

function build1fBaseZones(main: Batch, detail: Batch, atlas1f: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const m = granviaMats()

  // ---- A. IGNITE Stone Floor Deck & Ceiling Fascia + Floating Opal Orb Cloud ----
  // Floor deck strictly disjoint from y=0 slab (y in [0.004, 0.024])
  main.block(-41.9, 0.014, 66.45, 9.3, 0.02, 8.2, 0xffffff, m.igniteStoneFloor)
  // Full-span brass-framed fluted ivory backlit fascia above South facade (y in [3.48, 4.28])
  main.block(-41.9, 3.88, 70.32, 9.38, 0.84, 0.46, 0xffffff, pbr.brushedBronze)
  detail.block(-41.9, 3.43, 70.32, 9.32, 0.032, 0.12, 0xffe6b8, glow)
  atlas1f.stamp('1f-ignite-fascia', -41.9, 3.88, 70.57, 0)
  // Warm interior ceiling soffit below southGate concourse ceiling (y in [4.18, 4.32])
  main.block(-41.9, 4.25, 66.4, 9.1, 0.14, 7.6, 0xf2e9dc, m.creamPlaster)
  // Cloud of 14 floating opal-glass orb pendants suspended above the IGNITE island bar!
  const orbRng = random(61001)
  for (let i = 0; i < 14; i++) {
    const ox = -43.9 + (i % 7) * 0.66 + (orbRng() - 0.5) * 0.14
    const oz = 67.15 + Math.floor(i / 7) * 0.72 + (orbRng() - 0.5) * 0.16
    const oy = 2.78 + (i % 3) * 0.28 + orbRng() * 0.12
    const rad = 0.2 + (i % 3) * 0.055
    const rodH = 4.18 - (oy + rad / 2)
    detail.block(ox, oy + rad / 2 + rodH / 2, oz, 0.016, rodH, 0.016, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
    detail.block(ox, oy, oz, rad, rad, rad, 0xfff3db, glow, 0, 0, 0, orbGeo)
  }

  // ---- B. Tea Lounge Coffered Cherry-Wood Ceiling, Plush Carpet Deck & Stacked Cube Pendant Tower ----
  // Plush striped carpet deck covering foyer tiles (0.047) cleanly with zero gap & zero coplanar (y in [0.004, 0.056])
  main.block(-49.4, 0.03, 100.6, 18.24, 0.052, 5.5, 0xffffff, m.teaCarpet)
  main.block(-49.4, 0.028, 97.82, 18.3, 0.048, 0.05, 0xffffff, pbr.brushedBronze)
  // Iconic Coffered Warm Cherry/Mahogany Wood Grid Ceiling (y in [4.18, 4.40], strictly < 4.70 concourse!)
  main.block(-49.4, 4.33, 100.6, 18.2, 0.12, 5.4, 0xffffff, m.cherryWood)
  for (let i = 0; i <= 10; i++) {
    const rx = -58.4 + i * 1.8
    main.block(rx, 4.21, 100.6, 0.08, 0.1, 5.36, 0xffffff, pbr.darkCharcoalFrame)
  }
  for (let j = 0; j <= 3; j++) {
    const rz = 97.95 + j * 1.76
    main.block(-49.4, 4.21, rz, 18.1, 0.1, 0.08, 0xffffff, pbr.darkCharcoalFrame)
  }
  for (let i = 0; i < 5; i++) {
    const lx = -56.6 + i * 3.6
    detail.block(lx, 4.24, 99.7, 0.16, 0.024, 0.16, 0xffe9c2, glow)
    detail.block(lx, 4.24, 101.48, 0.16, 0.024, 0.16, 0xffe9c2, glow)
  }
  // Tea Lounge north backlit cherry-wood & brass entrance fascia
  main.block(-48.2, 3.82, 98.18, 5.2, 0.64, 0.24, 0xffffff, m.cherryWood)
  atlas1f.stamp('1f-tea-fascia', -48.2, 3.82, 98.04, pi)
  // Central vertical stacked frosted-cube pendant tower (y in [2.30, 4.16] above center table!)
  for (let tier = 0; tier < 6; tier++) {
    const ty = 2.42 + tier * 0.28
    for (let k = 0; k < 3; k++) {
      const ang = tier * 0.72 + (k * pi * 2) / 3
      const cx = -49.3 + Math.cos(ang) * 0.22
      const cz = 100.45 + Math.sin(ang) * 0.22
      detail.block(cx, ty, cz, 0.22, 0.22, 0.22, 0xfff4df, m.hinokiBacklit, ang)
    }
  }
  detail.block(-49.3, 3.28, 100.45, 0.04, 1.78, 0.04, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)

  // ---- C. West, North & South Sculptural Travertine Arch Entrances ----
  westCanopy(main, detail, atlas1f)
  // West interior sculptural travertine arch surround (x in [-58.90, -58.38], clear opening z in [75.44, 81.56])
  main.block(-58.64, 3.95, 78.5, 0.5, 0.78, 7.2, 0xffffff, pbr.travertine)
  main.block(-58.64, 3.51, 78.5, 0.54, 0.08, 6.2, 0xffffff, pbr.brushedBronze)
  main.block(-58.64, 4.4, 78.5, 0.56, 0.09, 7.36, 0xffffff, pbr.travertine)
  for (const s of [-1, 1]) {
    const pz = 78.5 + s * 3.42
    main.block(-58.64, 1.72, pz, 0.48, 3.36, 0.38, 0xffffff, pbr.travertine)
    detail.block(-58.64, 0.11, pz, 0.52, 0.2, 0.44, 0xffffff, pbr.brushedBronze)
    detail.block(-58.64, 3.45, pz, 0.54, 0.1, 0.46, 0xffffff, pbr.travertine)
    // Stepped sculptural arch haunch corbels tucked in upper doorway corners (y >= 2.98 -> clear headroom!)
    detail.block(-58.64, 3.32, 78.5 + s * 2.96, 0.46, 0.24, 0.44, 0xffffff, pbr.travertine)
    detail.block(-58.64, 3.16, 78.5 + s * 3.1, 0.4, 0.16, 0.22, 0xffffff, pbr.travertine)
  }
  atlas1f.stamp('1f-west-inner-header', -58.37, 3.95, 78.5, halfPi)

  // North interior sculptural travertine arch surround (x in [-54.80, -46.65], z in [62.08, 62.64])
  main.block(-50.5, 3.95, 62.36, 8.1, 0.82, 0.54, 0xffffff, pbr.travertine)
  main.block(-50.5, 3.5, 62.36, 7.2, 0.08, 0.58, 0xffffff, m.obsidianPolished)
  main.block(-50.5, 4.42, 62.36, 8.26, 0.09, 0.6, 0xffffff, pbr.travertine)
  for (const s of [-1, 1]) {
    const px = -50.5 + s * 3.86
    main.block(px, 1.72, 62.36, 0.42, 3.36, 0.52, 0xffffff, pbr.travertine)
    detail.block(px, 0.11, 62.36, 0.46, 0.2, 0.56, 0xffffff, pbr.brushedBronze)
    detail.block(px, 3.45, 62.36, 0.48, 0.1, 0.58, 0xffffff, pbr.travertine)
    detail.block(-50.5 + s * 3.42, 3.32, 62.36, 0.44, 0.24, 0.48, 0xffffff, pbr.travertine)
    detail.block(-50.5 + s * 3.56, 3.16, 62.36, 0.22, 0.16, 0.46, 0xffffff, pbr.travertine)
  }
  atlas1f.stamp('1f-entrance-header', -50.5, 3.95, 62.65, 0)
  atlas1f.stamp('1f-entrance-header', -50.5, 3.95, 62.07, pi)

  // South interior sculptural travertine arch surround (z in [103.26, 103.66], clear of southGate.ts!)
  main.block(-35.34, 3.96, 103.46, 8.2, 0.8, 0.38, 0xffffff, pbr.travertine)
  main.block(-35.34, 3.52, 103.46, 8.16, 0.07, 0.42, 0xffffff, m.obsidianPolished)
  main.block(-35.34, 4.42, 103.46, 8.38, 0.09, 0.44, 0xffffff, pbr.travertine)
  // West jamb sits inside 1f-south-pier-w [-40.12, -39.46]; east side meets mullion overhead (y >= 3.08)
  for (const s of [-1, 1]) {
    const px = s > 0 ? -31.24 : -39.78
    if (s < 0) {
      main.block(px, 1.72, 103.46, 0.36, 3.36, 0.36, 0xffffff, pbr.travertine)
      detail.block(px, 0.11, 103.46, 0.4, 0.2, 0.4, 0xffffff, pbr.brushedBronze)
      detail.block(px, 3.45, 103.46, 0.42, 0.1, 0.42, 0xffffff, pbr.travertine)
    }
    detail.block(px - s * 0.38, 3.32, 103.46, 0.42, 0.24, 0.34, 0xffffff, pbr.travertine)
    detail.block(px - s * 0.24, 3.16, 103.46, 0.22, 0.16, 0.32, 0xffffff, pbr.travertine)
  }
  atlas1f.stamp('1f-entrance-header', -35.34, 3.96, 103.25, pi)

  // ---- D. Royal Granvia Purple (#4b3468) Ornate Floral Crest Wraps on arcPillars ----
  // Strictly 0.905 m wide (< 0.91 m existing collision box!) and y in [2.25, 3.05] (disjoint from aluminum rings!)
  for (const [px, pz] of GRANVIA_1F_CREST_PILLARS) {
    main.block(px, 2.65, pz, 0.905, 0.78, 0.905, 0xffffff, m.royalPurple)
    detail.block(px, 2.24, pz, 0.908, 0.022, 0.908, 0xffffff, pbr.brushedBronze)
    detail.block(px, 3.06, pz, 0.908, 0.022, 0.908, 0xffffff, pbr.brushedBronze)
    atlas1f.stamp('1f-purple-crest', px, 2.65, pz + 0.4545, 0)
    atlas1f.stamp('1f-purple-crest', px, 2.65, pz - 0.4545, pi)
    atlas1f.stamp('1f-purple-crest', px + 0.4545, 2.65, pz, halfPi)
    atlas1f.stamp('1f-purple-crest', px - 0.4545, 2.65, pz, -halfPi)
  }
}

function build1fFixture(main: Batch, detail: Batch, atlas1f: OscSignAtlas, f: GranviaFixtureSpec) {
  const pbr = oscRetailPbr()
  const m = granviaMats()
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0

  switch (f.kind) {
    case 'ignitePortalPier': {
      // Dark espresso 3D geometric-relief ceramic tile pier + bronze glass showcase + milk-glass globe sconce
      const outerX = f.variant === 0 ? f.x0 + 0.56 : f.x1 - 0.56
      main.block(outerX, 1.74, cz, 1.12, 3.44, d - 0.04, 0xffffff, m.espressoGeoTile)
      // Bronze glass window bay alongside entrance with crisp dark-bronze vertical mullions
      const winX = f.variant === 0 ? f.x1 - 0.92 : f.x0 + 0.92
      main.block(winX, 0.24, cz, 1.8, 0.44, d - 0.08, 0xffffff, pbr.darkCharcoalFrame)
      main.block(winX, 1.94, cz, 1.76, 2.94, 0.06, 0xffffff, pbr.clearGlass)
      main.block(winX, 3.4, cz, 1.82, 0.08, d - 0.06, 0xffffff, pbr.darkCharcoalFrame)
      for (const mx of [winX - 0.86, winX, winX + 0.86]) {
        detail.block(mx, 1.94, cz, 0.055, 2.92, 0.12, 0xffffff, pbr.darkCharcoalFrame)
      }
      detail.block(winX, 2.66, cz, 1.72, 0.045, 0.1, 0xffffff, pbr.brushedBronze)
      // Milk-glass globe sconce & circular ΨIψ IGNITE medallion on South face
      detail.block(outerX, 2.38, f.z1 - 0.01, 0.08, 0.08, 0.14, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(outerX, 2.38, f.z1 + 0.12, 0.26, 0.26, 0.26, 0xfff4df, glow, 0, 0, 0, orbGeo)
      atlas1f.stamp('1f-ignite-medallion', outerX, 1.62, f.z1 + 0.01, 0)
      break
    }

    case 'igniteWall': {
      main.block(cx, f.height / 2, cz, w, f.height, d, 0xffffff, m.creamPlaster)
      if (f.variant === 1) {
        // Long oak-framed horizontal champagne-tinted accent mirror above the caramel banquette
        main.block(cx, 2.18, f.z1 + 0.02, w - 1.2, 1.06, 0.06, 0xffffff, pbr.warmOak)
        main.block(cx, 2.18, f.z1 + 0.055, w - 1.38, 0.88, 0.02, 0xcab99e, pbr.brushedAluminum)
        for (const sx of [-44.8, -39.0]) {
          main.block(sx, 2.15, f.z1 + 0.02, 0.64, 4.1, 0.08, 0xffffff, m.espressoGeoTile)
          detail.block(sx, 2.48, f.z1 + 0.14, 0.22, 0.22, 0.22, 0xfff3dc, glow, 0, 0, 0, orbGeo)
        }
      }
      break
    }

    case 'igniteBanquette': {
      // Caramel-tan fluted leather banquette grounded cleanly on IGNITE stone floor (0.024)
      const fy = 0.024
      main.block(cx, fy + 0.16, cz, w, 0.32, d - 0.06, 0xffffff, pbr.walnut)
      main.block(cx, fy + 0.4, cz + 0.04, w, 0.18, d - 0.04, 0xffffff, m.caramelLeather)
      const segs = 12
      const sw = w / segs
      for (let i = 0; i < segs; i++) {
        main.block(f.x0 + (i + 0.5) * sw, fy + 0.76, f.z0 + 0.14, sw - 0.024, 0.56, 0.22, 0xffffff, m.caramelLeather)
      }
      break
    }

    case 'igniteTableSet': {
      const fy = 0.024
      addGroundedTable(main, cx, fy, cz - 0.16, 1.32, 0.68, 0.74, pbr.warmOak, pbr.darkCharcoalFrame, 0xffffff, true)
      addGroundedChair(main, cx - 0.36, fy, cz + 0.32, pi, pbr.warmOak, pbr.darkCharcoalFrame, 0x8e867c)
      addGroundedChair(main, cx + 0.36, fy, cz + 0.32, pi, pbr.warmOak, pbr.darkCharcoalFrame, 0x8e867c)
      addPlaceSetting(detail, cx - 0.34, fy + 0.74, cz - 0.16, false)
      addPlaceSetting(detail, cx + 0.34, fy + 0.74, cz - 0.16, false)
      break
    }

    case 'igniteIslandBar': {
      // Fluted-wood island bar w/ brass footrail; rear pocket z in [66.64, 67.50] open for barista!
      const fy = 0.024
      main.block(cx, fy + 0.5, f.z1 - 0.4, w, 1.0, 0.78, 0xffffff, pbr.warmOak)
      main.block(cx, fy + 1.03, f.z1 - 0.4, w + 0.06, 0.06, 0.86, 0xffffff, pbr.champagneLimestone)
      // Side wings enclosing barista station cleanly
      main.block(f.x0 + 0.3, fy + 0.5, cz - 0.35, 0.58, 1.0, 0.92, 0xffffff, pbr.warmOak)
      main.block(f.x1 - 0.3, fy + 0.5, cz - 0.35, 0.58, 1.0, 0.92, 0xffffff, pbr.warmOak)
      // Brass footrail along South guest face
      detail.block(cx, fy + 0.16, f.z1 + 0.02, w - 0.18, 0.036, 0.036, 0xffffff, pbr.brushedBronze)
      // Espresso machine & cake cloche on bar top
      detail.block(cx - 1.1, fy + 1.28, f.z1 - 0.4, 0.56, 0.44, 0.42, 0xffffff, pbr.brushedAluminum)
      detail.block(cx + 0.9, fy + 1.24, f.z1 - 0.4, 0.44, 0.34, 0.44, 0xfff2dc, pbr.clearGlass, 0, 0, 0, orbGeo)
      break
    }

    case 'ignitePastryAlcove': {
      // NW Pastry & Coffee Alcove facing East (+X); rear pocket x in [-58.25,-57.25] open for clerk!
      const fy = 0.024
      main.block(f.x0 + 0.18, f.height / 2, cz, 0.34, f.height, d, 0xffffff, m.espressoGeoTile)
      main.block(cx, 3.84, cz, w - 0.1, 0.72, d, 0xffffff, pbr.brushedBronze)
      atlas1f.stamp('1f-ignite-pastry', f.x1 + 0.015, 3.84, cz, halfPi)
      // Front pastry vitrine counter x in [-57.20, -56.42]
      main.block(f.x1 - 0.4, fy + 0.46, cz, 0.78, 0.92, d - 0.3, 0xffffff, pbr.warmOak)
      main.block(f.x1 - 0.4, fy + 1.18, cz, 0.74, 0.52, d - 0.5, 0xffffff, pbr.clearGlass)
      main.block(f.x1 - 0.4, fy + 0.94, cz, 0.68, 0.03, d - 0.56, 0xfff0d4, m.hinokiBacklit)
      detail.block(f.x1 - 0.04, fy + 1.42, cz, 0.024, 0.024, d - 0.6, 0xffeec8, glow)
      // Pastry display trays inside vitrine
      for (let i = 0; i < 6; i++) {
        const pz = f.z0 + 1.2 + i * 1.75
        detail.block(f.x1 - 0.42, fy + 1.04, pz, 0.38, 0.14, 0.72, i % 2 === 0 ? 0xf2c97d : 0xd87f5a, m.creamPlaster)
      }
      // Globe sconces flanking alcove ends
      for (const sz of [f.z0 + 0.4, f.z1 - 0.4]) {
        detail.block(f.x1 - 0.06, 2.45, sz, 0.24, 0.24, 0.24, 0xfff3db, glow, 0, 0, 0, orbGeo)
      }
      break
    }

    case 'teaTimberColumn': {
      // Staggered stacked-block cherry/mahogany timber column (1f_granvia_tea_lounge_hall_2026.jpg)
      const fy = 0.055
      const tiers = 7
      const th = (f.height - fy) / tiers
      for (let t = 0; t < tiers; t++) {
        const sx = t % 2 === 0 ? 0.03 : -0.03
        const sz = t % 3 === 0 ? 0.025 : -0.025
        main.block(cx + sx, fy + (t + 0.5) * th, cz + sz, w - 0.08, th - 0.012, d - 0.08, 0xffffff, m.cherryWood)
      }
      break
    }

    case 'teaClockWall': {
      const fy = 0.055
      main.block(cx, fy + (f.height - fy) / 2, cz, w, f.height - fy, d, 0xffffff, m.cherryWood)
      // Mounted brass SEIKO 6-city World Map clock facing East (+X) into Tea Lounge
      main.block(f.x1 + 0.03, 2.28, cz, 0.06, 1.74, 3.9, 0xffffff, pbr.brushedBronze)
      atlas1f.stamp('1f-seiko-world-clock', f.x1 + 0.072, 2.28, cz, halfPi)
      break
    }

    case 'teaServiceCounter': {
      const fy = 0.055
      // Front counter z in [101.52, 102.22]; rear pocket z in [102.28, 103.14] open for Tea Lounge server!
      main.block(cx, fy + 0.5, f.z0 + 0.36, w, 1.0, 0.7, 0xffffff, m.cherryWood)
      main.block(cx, fy + 1.03, f.z0 + 0.36, w + 0.04, 0.06, 0.76, 0xffffff, m.obsidianPolished)
      detail.block(cx - 0.55, fy + 1.24, f.z0 + 0.36, 0.68, 0.36, 0.44, 0xffffff, pbr.clearGlass)
      break
    }

    case 'teaBoothSouth': {
      const fy = 0.055
      // High-back taupe crushed-velvet booth + grounded cherry cafe table
      main.block(cx, fy + 0.22, f.z1 - 0.38, w, 0.44, 0.72, 0x8f8276, m.ivoryLeather)
      main.block(cx, fy + 0.86, f.z1 - 0.12, w, 0.86, 0.2, 0x85786c, m.ivoryLeather)
      main.block(f.x0 + 0.08, fy + 0.68, f.z1 - 0.42, 0.14, 1.32, 0.84, 0x7d7064, m.ivoryLeather)
      main.block(f.x1 - 0.08, fy + 0.68, f.z1 - 0.42, 0.14, 1.32, 0.84, 0x7d7064, m.ivoryLeather)
      addGroundedTable(main, cx - 0.9, fy, f.z0 + 0.24, 1.15, 0.48, 0.7, m.cherryWood, pbr.darkCharcoalFrame, 0xffffff, true)
      addGroundedTable(main, cx + 0.9, fy, f.z0 + 0.24, 1.15, 0.48, 0.7, m.cherryWood, pbr.darkCharcoalFrame, 0xffffff, true)
      break
    }

    case 'teaTableSet': {
      const fy = 0.055
      addGroundedTable(main, cx, fy, cz, 1.06, 0.56, 0.68, m.cherryWood, pbr.darkCharcoalFrame, 0xffffff, true)
      addGroundedChair(main, cx - 0.78, fy, cz, halfPi, m.ivoryLeather, m.cherryWood, 0xb8a05a, true)
      addGroundedChair(main, cx + 0.78, fy, cz, -halfPi, m.ivoryLeather, m.cherryWood, 0xb8a05a, true)
      break
    }

    case 'teaBrassDivider': {
      // Open brass wireframe geometric lattice divider (1f_granvia_tea_lounge_hall_2026.jpg)
      const fy = 0.055
      main.block(cx, fy + 0.04, cz, 0.14, 0.08, d, 0xffffff, pbr.brushedBronze)
      main.block(cx, fy + f.height - 0.06, cz, 0.07, 0.055, d, 0xffffff, pbr.brushedBronze)
      const yBot = fy + 0.09
      const yTop = fy + f.height - 0.09
      const yMid = (yBot + yTop) / 2
      const zL = cz - d / 2 + 0.05
      const zR = cz + d / 2 - 0.05
      for (const pz of [zL, cz, zR]) {
        main.block(cx, yMid, pz, 0.05, yTop - yBot, 0.05, 0xffffff, pbr.brushedBronze)
      }
      detail.block(cx, yMid, cz, 0.028, 0.028, d - 0.14, 0xffffff, pbr.brushedBronze)
      // Open slender diagonal brass wireframe struts strictly inside the rectangular frame
      detail.pipe(cx, yBot, zL, cx, yTop, cz, 0.026, 0xffffff, pbr.brushedBronze)
      detail.pipe(cx, yTop, zL, cx, yBot, cz, 0.026, 0xffffff, pbr.brushedBronze)
      detail.pipe(cx, yBot, cz, cx, yTop, zR, 0.026, 0xffffff, pbr.brushedBronze)
      detail.pipe(cx, yTop, cz, cx, yBot, zR, 0.026, 0xffffff, pbr.brushedBronze)
      break
    }

    case 'conciergeDesk1f': {
      const fy = 0.046
      // Front travertine & black granite concierge desk x in [-40.55,-39.72]; rear bell pocket [-42.02,-40.62] open!
      main.block(f.x1 - 0.42, fy + 0.52, cz, 0.82, 1.04, d, 0xffffff, m.flutedGreyStone)
      main.block(f.x1 - 0.42, fy + 1.07, cz, 0.88, 0.06, d + 0.04, 0xffffff, m.obsidianPolished)
      detail.block(f.x1 + 0.01, fy + 0.08, cz, 0.025, 0.032, d - 0.12, 0xffe4b6, glow)
      // Side returns enclosing staff pocket cleanly
      main.block(cx - 0.4, fy + 0.52, f.z0 + 0.12, 1.2, 1.04, 0.22, 0xffffff, m.flutedGreyStone)
      main.block(cx - 0.4, fy + 0.52, f.z1 - 0.12, 1.2, 1.04, 0.22, 0xffffff, m.flutedGreyStone)
      // Refined sculptural travertine vase & delicate purple/ivory orchid cluster (<= 1.44 m)
      const ux = f.x1 - 0.42
      const uz = f.z1 - 0.34
      detail.block(ux, fy + 1.19, uz, 0.2, 0.2, 0.2, 0xeae4d8, pbr.champagneLimestone, 0, 0, 0, cylGeo)
      detail.block(ux, fy + 1.32, uz, 0.16, 0.12, 0.16, 0x3b6c34, m.foliageGreen, 0, 0, 0, leafGeo)
      detail.block(ux - 0.05, fy + 1.37, uz - 0.04, 0.11, 0.1, 0.11, 0x6b478f, m.royalPurple, 0, 0, 0, orbGeo)
      detail.block(ux + 0.05, fy + 1.36, uz + 0.04, 0.1, 0.09, 0.1, 0xf7efe0, m.ivoryLeather, 0, 0, 0, orbGeo)
      break
    }

    case 'receptionStanchion1f': {
      const fy = 0.046
      main.block(cx, fy + 0.02, cz, 0.34, 0.04, 0.34, 0xffffff, m.obsidianPolished, 0, 0, 0, cylGeo)
      main.block(cx, fy + 0.62, cz, 0.042, 1.18, 0.042, 0xffffff, m.obsidianPolished, 0, 0, 0, cylGeo)
      main.block(cx, fy + 1.22, cz, 0.06, 0.4, 0.58, 0xffffff, m.obsidianPolished)
      atlas1f.stamp('1f-stanchion-19f', cx + 0.042, fy + 1.22, cz, halfPi)
      atlas1f.stamp('1f-stanchion-19f', cx - 0.042, fy + 1.22, cz, -halfPi)
      break
    }

    case 'westEntrancePierOut': {
      main.block(cx, f.height / 2, cz, w, f.height, d, 0xffffff, m.redGranite)
      const edge = f.variant === 0 ? f.z0 : f.z1
      const side = f.variant === 0 ? 1 : -1
      main.block(f.x0 - 0.023, 1.767, edge + side * 0.064, 0.063, 3.524, 0.087, 0xffffff, pbr.brushedBronze)
      detail.block(f.x0 - 0.06, 1.782, edge + side * 0.084, 0.015, 3.418, 0.031, 0xffc37e, glow)
      for (const h of [0.106, 3.452])
        detail.block(f.x0 - 0.016, h, cz, 0.044, 0.038, d - 0.246, 0xffe4b6, glow)
      break
    }

    case 'westEntrancePierIn': {
      main.block(cx, f.height / 2, cz, w, f.height, d, 0xffffff, pbr.travertine)
      main.block(cx + 0.04, f.height / 2, f.variant === 0 ? f.z1 - 0.08 : f.z0 + 0.08, w - 0.04, f.height - 0.1, 0.14, 0xffffff, m.obsidianPolished)
      if (f.variant === 1) {
        // Digital lobby directory mounted neatly on south interior jamb facing East (+X)
        main.block(f.x1 + 0.02, 1.72, cz, 0.05, 1.62, 1.0, 0xffffff, m.obsidianPolished)
        atlas1f.stamp('1f-lobby-digital', f.x1 + 0.058, 1.72, cz, halfPi)
      }
      break
    }

    case 'northEntrancePier': {
      main.block(cx, f.height / 2, cz, w, f.height, d, 0xffffff, pbr.travertine)
      const innerX = f.variant === 0 ? f.x1 - 0.06 : f.x0 + 0.06
      main.block(innerX, f.height / 2, cz, 0.1, f.height - 0.1, d + 0.02, 0xffffff, m.obsidianPolished)
      break
    }

    case 'southEntrancePierWest': {
      main.block(cx, f.height / 2, cz, w, f.height, d, 0xffffff, pbr.travertine)
      main.block(f.x1 - 0.06, f.height / 2, cz, 0.1, f.height - 0.1, d + 0.02, 0xffffff, m.obsidianPolished)
      break
    }

    default:
      break
  }
}

// ----------------------------------------------------------------------------
// 5. 19F Sky Lobby Floor Inlays, Ceilings, Chandeliers & Riverhead Vault
// ----------------------------------------------------------------------------

function build19fFloorsAndCeilings(
  main: Batch,
  detail: Batch,
  atlas19fWest: OscSignAtlas,
  atlas19fDining: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const m = granviaMats()
  const Y = GRANVIA_19F_Y

  // ---- A. Disjoint 19F Floor Zone Surfaces (strictly y in [76.004, 76.022], 0 coplanar!) ----
  const specialtyFloors: readonly (Bounds2D & { readonly mat: T.Material })[] = [
    { x0: -12.0, x1: 16.0, z0: 66.8, z1: 82.8, mat: m.riverheadOakFloor },
    { x0: -41.0, x1: -29.3, z0: 85.4, z1: 94.8, mat: m.ukihashiCarpet },
    { x0: -29.2, x1: -17.6, z0: 85.4, z1: 94.8, mat: pbr.warmOak },
    { x0: -13.4, x1: 11.0, z0: 86.6, z1: 95.0, mat: m.sandbankCarpet },
    { x0: 14.3, x1: 33.5, z0: 86.1, z1: 95.0, mat: m.fleuveCarpet },
    { x0: 20.0, x1: 56.0, z0: 62.0, z1: 75.5, mat: m.abuCarpet },
    { x0: 36.9, x1: 56.0, z0: 82.1, z1: 94.9, mat: m.kiryuFloor },
  ]
  const marbleSlabs = subtractGranviaRects([GRANVIA_19F_BOUNDS], [
    ...specialtyFloors,
    GRANVIA_19F_CEIL_RECESSES.expressHousing,
  ])
  for (const r of marbleSlabs) {
    main.block((r.x0 + r.x1) / 2, Y + 0.014, (r.z0 + r.z1) / 2, r.x1 - r.x0, 0.016, r.z1 - r.z0, 0xffffff, m.skyLobbyMarble)
  }
  for (const sf of specialtyFloors) {
    main.block((sf.x0 + sf.x1) / 2, Y + 0.014, (sf.z0 + sf.z1) / 2, sf.x1 - sf.x0, 0.016, sf.z1 - sf.z0, 0xffffff, sf.mat)
  }
  // Subtle plum-grey woven area rugs cleanly above marble (y in [76.024, 76.034])
  main.block(-50.1, Y + 0.029, 64.0, 11.4, 0.01, 4.2, 0xffffff, m.plumWovenRug)
  main.block(-41.2, Y + 0.029, 74.4, 6.8, 0.01, 6.2, 0xffffff, m.plumWovenRug)

  // Low panoramic window sill rails along North (z=61.48) & South (z=95.52) edges (h=0.22 m -> 100% open vista!)
  main.block(-2.4, Y + 0.11, 61.52, 118.2, 0.22, 0.12, 0xffffff, pbr.darkCharcoalFrame)
  main.block(-2.4, Y + 0.11, 95.48, 118.2, 0.22, 0.12, 0xffffff, pbr.darkCharcoalFrame)

  // ---- B. Smooth Warm-Ivory 19F Soffits (underside y = 81.55, top y = 81.65 < 81.80!) ----
  const ceilThickness = GRANVIA_19F_CEIL_TOP - GRANVIA_19F_CEIL_UNDERSIDE
  const ceilMidY = (GRANVIA_19F_CEIL_UNDERSIDE + GRANVIA_19F_CEIL_TOP) / 2
  const ceilRects = subtractGranviaRects(
    [GRANVIA_19F_BOUNDS],
    [
      GRANVIA_19F_CEIL_RECESSES.frontChandelier,
      GRANVIA_19F_CEIL_RECESSES.riverheadVault,
      GRANVIA_19F_CEIL_RECESSES.abuCoffer,
      GRANVIA_19F_CEIL_RECESSES.expressHousing,
    ],
  )
  for (const r of ceilRects) {
    main.block((r.x0 + r.x1) / 2, ceilMidY, (r.z0 + r.z1) / 2, r.x1 - r.x0, ceilThickness, r.z1 - r.z0, 0xffffff, m.ivorySoffit19f)
  }
  // Geometric black linear reveal channels & segmented warm recessed cove strips across main lobby & promenades
  for (const lz of [66.6, 83.4]) {
    detail.block(-34.0, GRANVIA_19F_CEIL_UNDERSIDE - 0.022, lz, 44.0, 0.026, 0.16, 0xffffff, m.obsidianPolished)
    for (let s = 0; s < 6; s++) {
      detail.block(-52.4 + s * 7.36, GRANVIA_19F_CEIL_UNDERSIDE - 0.044, lz, 6.2, 0.016, 0.036, 0xffe8c2, glow)
    }
  }
  detail.block(37.0, GRANVIA_19F_CEIL_UNDERSIDE - 0.022, 78.6, 36.0, 0.026, 0.18, 0xffffff, m.obsidianPolished)
  for (let s = 0; s < 5; s++) {
    detail.block(22.6 + s * 7.2, GRANVIA_19F_CEIL_UNDERSIDE - 0.044, 78.6, 6.0, 0.016, 0.036, 0xffe8c2, glow)
  }
  // 19F Luxury Dark-Mirror Recessed Coffered Ceiling Bays framed in champagne bronze & warm cove washes
  // (strictly disjoint Y tiers below 81.55 soffit & clear of recesses/channels -> 0 coplanar!)
  const mirrorCoffers: readonly [cx: number, cz: number, w: number, d: number][] = [
    [-31.0, 74.8, 12.0, 6.4],
    [-19.5, 74.8, 7.6, 6.4],
    [-32.0, 89.2, 14.0, 4.4],
    [28.0, 82.6, 12.8, 4.0],
    [43.0, 82.6, 12.0, 4.0],
  ]
  for (const [mcx, mcz, mcw, mcd] of mirrorCoffers) {
    // Dark-mirror glossy inset plate (y ∈ [81.510, 81.534])
    main.block(mcx, 81.522, mcz, mcw - 0.32, 0.024, mcd - 0.32, 0xffffff, m.obsidianPolished)
    // Perimeter champagne-bronze stepped coffer border rails (y ∈ [81.468, 81.504], strictly disjoint!)
    for (const sz of [-1, 1]) {
      detail.block(mcx, 81.486, mcz + sz * (mcd / 2 - 0.08), mcw, 0.036, 0.14, 0xffffff, pbr.brushedBronze)
      detail.block(mcx, 81.506, mcz + sz * (mcd / 2 - 0.19), mcw - 0.44, 0.012, 0.03, 0xffe7bd, glow)
    }
    for (const sx of [-1, 1]) {
      detail.block(mcx + sx * (mcw / 2 - 0.08), 81.486, mcz, 0.14, 0.036, mcd - 0.3, 0xffffff, pbr.brushedBronze)
    }
  }

  // ---- C. Mirror-Black Recessed Lobby Coffer & Sculptural Multi-Box Wireframe Brass Chandelier ----
  const fc = GRANVIA_19F_CEIL_RECESSES.frontChandelier
  const fcx = (fc.x0 + fc.x1) / 2
  const fcz = (fc.z0 + fc.z1) / 2
  const fcw = fc.x1 - fc.x0
  const fcd = fc.z1 - fc.z0
  // Glossy obsidian recessed mirror soffit (y in [81.56, 81.64]) + brushed-bronze coffer cross-ribs + warm cove glow
  main.block(fcx, 81.6, fcz, fcw, 0.08, fcd, 0xffffff, m.obsidianPolished)
  for (let i = 1; i <= 3; i++) {
    detail.block(fc.x0 + (fcw * i) / 4, 81.542, fcz, 0.12, 0.024, fcd - 0.32, 0xffffff, pbr.brushedBronze)
  }
  detail.block(fcx, 81.51, fc.z0 + 0.08, fcw - 0.2, 0.03, 0.05, 0xffe6bc, glow)
  detail.block(fcx, 81.51, fc.z1 - 0.08, fcw - 0.2, 0.03, 0.05, 0xffe6bc, glow)
  detail.block(fc.x0 + 0.08, 81.51, fcz, 0.05, 0.03, fcd - 0.2, 0xffe6bc, glow)
  detail.block(fc.x1 - 0.08, 81.51, fcz, 0.05, 0.03, fcd - 0.2, 0xffe6bc, glow)
  // Sculptural multi-box champagne-brass wireframe + glowing diffuser chandelier (19f_granvia_sky_lobby_panorama_2026.jpg)
  const boxes: readonly [number, number, number, number, number, number][] = [
    [-49.5, 80.78, 73.2, 2.2, 0.72, 1.6],
    [-47.1, 80.52, 74.4, 2.4, 0.84, 1.8],
    [-44.6, 80.82, 72.8, 2.1, 0.68, 1.5],
    [-42.2, 80.58, 74.2, 2.3, 0.78, 1.7],
    [-45.8, 80.26, 73.6, 2.8, 0.56, 1.9],
  ]
  for (const [bx, by, bz, bw, bh, bd] of boxes) {
    // 4 vertical brass corner struts + upper/lower perimeter rails + soft luminous white diffuser tray
    for (const sx of [-bw / 2, bw / 2]) {
      for (const sz of [-bd / 2, bd / 2]) {
        detail.block(bx + sx, by, bz + sz, 0.036, bh, 0.036, 0xffffff, pbr.brushedBronze)
      }
      detail.block(bx + sx, by - bh / 2, bz, 0.036, 0.036, bd, 0xffffff, pbr.brushedBronze)
      detail.block(bx + sx, by + bh / 2, bz, 0.036, 0.036, bd, 0xffffff, pbr.brushedBronze)
    }
    for (const sz of [-bd / 2, bd / 2]) {
      detail.block(bx, by - bh / 2, bz + sz, bw, 0.036, 0.036, 0xffffff, pbr.brushedBronze)
      detail.block(bx, by + bh / 2, bz + sz, bw, 0.036, 0.036, 0xffffff, pbr.brushedBronze)
    }
    detail.block(bx, by - bh * 0.22, bz, bw - 0.16, 0.048, bd - 0.16, 0xfff5e2, m.hinokiBacklit)
    // Suspension rods to obsidian mirror soffit
    detail.block(bx - bw * 0.35, (by + bh / 2 + 81.55) / 2, bz, 0.022, 81.55 - (by + bh / 2), 0.022, 0xffffff, pbr.brushedBronze)
    detail.block(bx + bw * 0.35, (by + bh / 2 + 81.55) / 2, bz, 0.022, 81.55 - (by + bh / 2), 0.022, 0xffffff, pbr.brushedBronze)
  }

  // ---- D. Iconic Ribbed Barrel-Vaulted Glass Skylight Coffer over Lounge Riverhead ----
  // Strictly inside y in [79.55, 81.62] (< 81.65 ceiling top!), matching 19f_granvia_lounge_riverhead_atrium_2026.jpg!
  const rv = GRANVIA_19F_CEIL_RECESSES.riverheadVault
  const rvx = (rv.x0 + rv.x1) / 2
  const rvz = (rv.z0 + rv.z1) / 2
  const rvw = rv.x1 - rv.x0
  const rvd = rv.z1 - rv.z0
  // Luminous shallow barrel-vault glass ceiling segmented into 8 curved chord facets along Z
  const chordN = 8
  const halfSpanZ = rvd / 2
  const vaultRise = 1.18
  const springY = 80.38
  for (let s = 0; s < chordN; s++) {
    const t0 = -1 + (2 * s) / chordN
    const t1 = -1 + (2 * (s + 1)) / chordN
    const z0 = rvz + t0 * halfSpanZ
    const z1 = rvz + t1 * halfSpanZ
    const y0 = springY + vaultRise * Math.sqrt(Math.max(0, 1 - t0 * t0))
    const y1 = springY + vaultRise * Math.sqrt(Math.max(0, 1 - t1 * t1))
    const dz = z1 - z0
    const dy = y1 - y0
    const segLen = Math.hypot(dz, dy)
    const pitch = -Math.atan2(dy, dz)
    main.block(rvx, (y0 + y1) / 2, (z0 + z1) / 2, rvw, 0.06, segLen + 0.02, 0xffffff, m.skylightGlass, 0, pitch, 0)
    // Longitudinal ivory purlin ribs dividing glazed panes
    if (s > 0) {
      main.block(rvx, y0 - 0.04, z0, rvw, 0.08, 0.09, 0xffffff, m.ivorySoffit19f)
    }
  }
  // 11 Transverse Curved White/Ivory Arched Ribs across X + Champagne-Brass Springline Uplight Cylinders!
  const ribCount = 11
  for (let i = 0; i < ribCount; i++) {
    const rx = rv.x0 + 0.5 + ((rvw - 1.0) * i) / (ribCount - 1)
    for (let s = 0; s < chordN; s++) {
      const t0 = -1 + (2 * s) / chordN
      const t1 = -1 + (2 * (s + 1)) / chordN
      const z0 = rvz + t0 * halfSpanZ
      const z1 = rvz + t1 * halfSpanZ
      const y0 = springY - 0.08 + vaultRise * Math.sqrt(Math.max(0, 1 - t0 * t0))
      const y1 = springY - 0.08 + vaultRise * Math.sqrt(Math.max(0, 1 - t1 * t1))
      const dz = z1 - z0
      const dy = y1 - y0
      main.block(rx, (y0 + y1) / 2, (z0 + z1) / 2, 0.18, 0.16, Math.hypot(dz, dy) + 0.04, 0xffffff, m.ivorySoffit19f, 0, -Math.atan2(dy, dz), 0)
    }
    // Champagne-brass springline uplight cylinders along both North & South vault edges
    if (i % 2 === 0) {
      for (const sz of [rv.z0 + 0.18, rv.z1 - 0.18]) {
        detail.block(rx, springY - 0.24, sz, 0.16, 0.34, 0.16, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
        detail.block(rx, springY - 0.05, sz, 0.13, 0.03, 0.13, 0xffe9c2, glow, 0, 0, 0, cylGeo)
      }
    }
  }
  // Perimeter 20F Mezzanine Glass-Balustrade Rail Motif framing the Riverhead Atrium rim (y in [79.42, 80.22])
  for (const sz of [rv.z0 + 0.08, rv.z1 - 0.08]) {
    main.block(rvx, 79.5, sz, rvw, 0.22, 0.16, 0xffffff, m.ivorySoffit19f)
    detail.block(rvx, 79.37, sz, rvw - 0.2, 0.03, 0.05, 0xffe6bc, glow)
    main.block(rvx, 79.92, sz, rvw - 0.2, 0.56, 0.04, 0xffffff, pbr.clearGlass)
    detail.block(rvx, 80.22, sz, rvw, 0.045, 0.07, 0xffffff, pbr.brushedAluminum)
  }
  // Overhead Lounge Riverhead entrance fascia suspended cleanly from vault springline
  main.block(-11.4, 79.95, 75.0, 0.14, 0.68, 4.7, 0xffffff, pbr.brushedBronze)
  atlas19fDining.stamp('19f-riverhead-fascia', -11.49, 79.95, 75.0, -halfPi)
  for (const rz of [73.2, 76.8]) {
    detail.block(-11.4, (80.29 + 81.54) / 2, rz, 0.036, 81.54 - 80.29, 0.036, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
  }

  // ---- E. Sky Dining Abu Matte-White Coffered Ceiling & 5 Brass-Ring Multi-Globe Chandeliers ----
  const ab = GRANVIA_19F_CEIL_RECESSES.abuCoffer
  const abx = (ab.x0 + ab.x1) / 2
  const abz = (ab.z0 + ab.z1) / 2
  const abw = ab.x1 - ab.x0
  const abd = ab.z1 - ab.z0
  main.block(abx, 81.58, abz, abw, 0.1, abd, 0xffffff, pbr.matteWhiteCeiling)
  for (let i = 0; i <= 6; i++) {
    main.block(ab.x0 + i * (abw / 6), 81.46, abz, 0.24, 0.14, abd - 0.08, 0xffffff, pbr.matteWhiteCeiling)
  }
  for (let j = 0; j <= 2; j++) {
    main.block(abx, 81.46, ab.z0 + j * (abd / 2), abw - 0.08, 0.14, 0.24, 0xffffff, pbr.matteWhiteCeiling)
  }
  // 5 Brass-Ring Multi-Globe Chandeliers (19f_granvia_sky_dining_abu_2026.jpg!)
  for (const [cx, cz] of [
    [25.5, 66.8],
    [32.0, 66.8],
    [39.0, 66.8],
    [46.5, 66.8],
    [38.0, 72.8],
  ]) {
    const cy = 79.72
    detail.block(cx, (cy + 81.52) / 2, cz, 0.036, 81.52 - cy, 0.036, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
    for (let g = 0; g < 8; g++) {
      const a = (g / 8) * pi * 2
      const gx = cx + Math.cos(a) * 0.62
      const gz = cz + Math.sin(a) * 0.62
      detail.block(cx + Math.cos(a) * 0.31, cy, cz + Math.sin(a) * 0.31, 0.62, 0.03, 0.03, 0xffffff, pbr.brushedBronze, -a)
      detail.block(gx, cy - 0.08, gz, 0.22, 0.22, 0.22, 0xfff3db, glow, 0, 0, 0, orbGeo)
    }
  }

  // ---- F. Overhead Restaurant Entry Fascias (All Anchored / Suspended -> ZERO Floating Signs!) ----
  const addSignRods = (sx: number, topY: number, sz: number, span: number, alongX: boolean) => {
    const rodH = 81.54 - topY
    const midY = topY + rodH / 2
    for (const dir of [-1, 1]) {
      const rx = alongX ? sx + dir * (span * 0.38) : sx
      const rz = alongX ? sz : sz + dir * (span * 0.38)
      detail.block(rx, midY, rz, 0.036, rodH, 0.036, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
    }
  }
  // Self-Check-in overhead header anchored cleanly to ceiling
  main.block(-38.7, 79.16, 62.95, 6.0, 0.54, 0.18, 0xffffff, pbr.darkCharcoalFrame)
  atlas19fWest.stamp('19f-checkin-header', -38.7, 79.16, 63.06, 0)
  addSignRods(-38.7, 79.43, 62.95, 5.4, true)
  // Ukihashi & Shizuku warm slatted-hinoki continuous portal header + lattice-anchored bronze fascias!
  main.block(-24.4, 81.18, 85.28, 8.88, 0.68, 0.54, 0xffffff, pbr.warmOak)
  for (let i = 0; i < 16; i++) {
    detail.block(-28.55 + i * 0.55, 81.16, 84.99, 0.08, 0.62, 0.06, 0xffffff, m.paleHinoki)
  }
  // JP main bronze fascia flush onto the backlit woven lattice behind the zen stone basin (z=86.48)
  main.block(-26.5, 79.32, 86.4, 4.44, 0.78, 0.14, 0xffffff, pbr.brushedBronze)
  atlas19fDining.stamp('19f-ukihashi-fascia-jp', -26.5, 79.32, 86.31, pi)
  // EN bronze fascia flush onto the north backlit lattice wall (19f-uki-lattice-nw, z=85.00)
  main.block(-30.6, 79.32, 84.91, 2.88, 0.78, 0.14, 0xffffff, pbr.brushedBronze)
  atlas19fDining.stamp('19f-ukihashi-fascia-en', -30.6, 79.32, 84.82, pi)
  // Bar Sandbank overhead mahogany & emerald header w/ ceiling suspension rods
  main.block(-5.2, 79.68, 86.78, 4.4, 0.7, 0.18, 0xffffff, m.sandbankMahogany)
  atlas19fDining.stamp('19f-sandbank-fascia', -5.2, 79.68, 86.67, pi)
  addSignRods(-5.2, 80.03, 86.78, 4.0, true)
  // French Restaurant Fleuve burgundy-and-gold overhead header w/ ceiling suspension rods
  main.block(21.2, 79.82, 86.26, 4.6, 0.72, 0.18, 0xffffff, pbr.walnut)
  atlas19fDining.stamp('19f-fleuve-fascia', 21.2, 79.82, 86.15, pi)
  addSignRods(21.2, 80.18, 86.26, 4.2, true)
  // Sky Dining Abu overhead Parisian charcoal & gold header w/ ceiling suspension rods
  main.block(33.7, 79.88, 75.22, 5.6, 0.78, 0.22, 0xffffff, pbr.darkCharcoalFrame)
  atlas19fDining.stamp('19f-abu-fascia', 33.7, 79.88, 75.35, 0)
  addSignRods(33.7, 80.27, 75.22, 5.2, true)
  // Teppanyaki Kiryu overhead cedar & bronze header meeting kiryu-wall-n (x=43.2) w/ suspension rods!
  main.block(40.9, 79.82, 82.32, 4.6, 0.74, 0.22, 0xffffff, m.kiryuCedar)
  atlas19fDining.stamp('19f-kiryu-fascia', 40.9, 79.82, 82.19, pi)
  addSignRods(40.9, 80.19, 82.32, 4.2, true)
}

// ----------------------------------------------------------------------------
// 6. 19F Individual Venue & Architectural Fixture Builders
// ----------------------------------------------------------------------------

function build19fFixture(
  main: Batch,
  detail: Batch,
  atlas19fWest: OscSignAtlas,
  atlas19fDining: OscSignAtlas,
  f: GranviaFixtureSpec,
) {
  const pbr = oscRetailPbr()
  const m = granviaMats()
  const Y = GRANVIA_19F_Y
  const fy = Y + 0.022
  const cx = (f.x0 + f.x1) / 2
  const cz = (f.z0 + f.z1) / 2
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0

  switch (f.kind) {
    case 'perimeterEndWall19f': {
      main.block(cx, Y + f.height / 2, cz, w, f.height, d, 0xffffff, pbr.travertine)
      break
    }

    case 'currencyExchange19f': {
      main.block(cx, fy + 1.15, cz, w - 0.12, 2.3, d - 0.12, 0xffffff, pbr.darkCharcoalFrame)
      main.block(f.x1 - 0.04, fy + 1.15, cz, 0.06, 1.44, 0.98, 0xffffff, pbr.brushedBronze)
      atlas19fWest.stamp('19f-currency-ui', f.x1 + 0.008, fy + 1.15, cz, halfPi)
      break
    }

    case 'frontDesk19f': {
      // Iconic Far-West Front Desk (19f_granvia_front_desk_cloak_2023.jpg):
      // Back feature wall x in [-61.38,-60.86] = "Water City Osaka" dark indigo wave + champagne-gold diagonal struts!
      main.block(f.x0 + 0.26, Y + 2.7, cz, 0.48, 5.4, d, 0xffffff, m.waterCityWaveWall)
      // Intersecting champagne-gold diagonal struts across the wave wall
      for (let i = 0; i < 12; i++) {
        const sz = f.z0 + 1.6 + i * 1.12
        const tilt = i % 2 === 0 ? 0.34 : -0.34
        detail.block(f.x0 + 0.56, Y + 2.65, sz, 0.06, 4.4, 0.07, 0xffffff, pbr.brushedBronze, 0, tilt, 0)
      }
      // Subtle FRONT DESK header above back wall
      main.block(f.x0 + 0.56, Y + 4.45, cz, 0.08, 0.48, 2.68, 0xffffff, m.obsidianPolished)
      atlas19fWest.stamp('19f-front-sign', f.x0 + 0.62, Y + 4.45, cz, halfPi)
      // Flanking tall dark-framed glass vitrines showcasing Osaka Naniwa Tinware & Karaki woodwork!
      // Open museum-glass twin vitrines showcasing Osaka Naniwa Tinware & Karaki woodwork (19f_granvia_front_desk_cloak_2023.jpg)
      const vx = f.x1 - 1.1
      for (const vz of [f.z0 + 0.72, f.z1 - 0.72]) {
        // Plinth base & top cornice cap
        main.block(vx, fy + 0.32, vz, 1.9, 0.64, 1.1, 0xffffff, pbr.darkCharcoalFrame)
        main.block(vx, Y + 4.06, vz, 1.9, 0.24, 1.1, 0xffffff, pbr.darkCharcoalFrame)
        // 4 slim corner bronze/charcoal posts
        for (const sx of [-0.9, 0.9]) {
          for (const sz of [-0.5, 0.5]) {
            main.block(vx + sx, Y + 2.3, vz + sz, 0.08, 3.26, 0.08, 0xffffff, pbr.darkCharcoalFrame)
          }
        }
        // Warm backlit rear panel on West face + clear glass on East, North & South faces
        main.block(vx - 0.88, Y + 2.3, vz, 0.06, 3.22, 0.94, 0xffffff, m.hinokiBacklit)
        main.block(vx + 0.91, Y + 2.3, vz, 0.025, 3.22, 0.94, 0xffffff, pbr.clearGlass)
        main.block(vx, Y + 2.3, vz - 0.51, 1.74, 3.22, 0.025, 0xffffff, pbr.clearGlass)
        main.block(vx, Y + 2.3, vz + 0.51, 1.74, 3.22, 0.025, 0xffffff, pbr.clearGlass)
        // 3 illuminated bronze display shelves + gleaming Osaka Naniwa Tinware & Karaki craft vessels!
        for (let si = 0; si < 3; si++) {
          const sy = Y + 1.24 + si * 0.92
          detail.block(vx + 0.02, sy, vz, 1.62, 0.04, 0.88, 0xffffff, pbr.brushedBronze)
          detail.block(vx + 0.76, sy - 0.03, vz, 0.024, 0.018, 0.78, 0xffe8be, glow)
          // Gleaming silver Naniwa Tinware vase + bronze/ebony Karaki craft bowl
          detail.block(vx + 0.24, sy + 0.26, vz - 0.16, 0.26, 0.46, 0.26, 0xe4e8ee, pbr.brushedAluminum, 0, 0, 0, cylGeo)
          detail.block(vx + 0.24, sy + 0.52, vz - 0.16, 0.14, 0.14, 0.14, 0xf2f5fa, pbr.brushedAluminum, 0, 0, 0, orbGeo)
          detail.block(vx - 0.26, sy + 0.18, vz + 0.18, 0.34, 0.28, 0.34, si === 1 ? 0xd8b272 : 0x5c3c24, si === 1 ? pbr.brushedBronze : pbr.walnut, 0, 0, 0, domeGeo)
        }
      }
      // Fluted warm-grey stone front counter x in [-58.90,-58.02] (leaves wide open receptionist pocket [-60.75,-58.95]!)
      main.block(f.x1 - 0.86, fy + 0.52, cz, 0.86, 1.04, d - 2.4, 0xffffff, m.flutedGreyStone)
      main.block(f.x1 - 0.86, fy + 1.07, cz, 0.92, 0.06, d - 2.36, 0xffffff, m.obsidianPolished)
      // Continuous under-counter warm LED wash
      detail.block(f.x1 - 0.41, fy + 1.01, cz, 0.03, 0.028, d - 2.46, 0xffe8c0, glow)
      // 5 Cantilevered metal luggage stands cleanly inside x in [-58.00,-57.62]
      for (let i = 0; i < 5; i++) {
        const lz = f.z0 + 2.6 + i * 2.55
        detail.block(f.x1 - 0.22, fy + 0.02, lz, 0.36, 0.03, 0.56, 0xffffff, pbr.brushedAluminum)
        detail.block(f.x1 - 0.36, fy + 0.22, lz, 0.04, 0.4, 0.52, 0xffffff, pbr.brushedAluminum)
        detail.block(f.x1 - 0.22, fy + 0.42, lz, 0.36, 0.04, 0.56, 0xffffff, pbr.brushedAluminum)
      }
      break
    }

    case 'cloakCounter19f': {
      // Back wall w/ warm sunset/water artwork + fluted stone cloak counter (open pocket [-60.80,-58.98]!)
      main.block(f.x0 + 0.26, Y + 2.7, cz, 0.48, 5.4, d, 0xffffff, pbr.travertine)
      main.block(f.x0 + 0.54, Y + 2.25, cz, 0.06, 1.44, 2.9, 0xffffff, m.obsidianPolished)
      atlas19fWest.stamp('19f-cloak-art', f.x0 + 0.585, Y + 2.25, cz, halfPi)
      main.block(f.x0 + 0.54, Y + 3.62, cz, 0.06, 0.42, 1.88, 0xffffff, m.obsidianPolished)
      atlas19fWest.stamp('19f-cloak-sign', f.x0 + 0.585, Y + 3.62, cz, halfPi)
      main.block(f.x1 - 0.46, fy + 0.52, cz, 0.88, 1.04, d - 0.6, 0xffffff, m.flutedGreyStone)
      main.block(f.x1 - 0.46, fy + 1.07, cz, 0.94, 0.06, d - 0.54, 0xffffff, m.obsidianPolished)
      detail.block(f.x1 - 0.01, fy + 1.01, cz, 0.025, 0.028, d - 0.7, 0xffe8c0, glow)
      break
    }

    case 'cloakWaveWall19f': {
      // 3D scalloped white ceramic wave accent wall with top grazing light wash
      main.block(cx, Y + 2.7, cz, w, 5.4, d, 0xffffff, m.whiteCeramicWave)
      detail.block(f.x1 + 0.02, Y + 5.28, cz, 0.04, 0.036, d - 0.16, 0xfff0d4, glow)
      break
    }

    case 'northPanoramaBench19f': {
      // Oversized twin ivory-leather low lounge bench on recessed illuminated plinth (19f_granvia_sky_lobby_panorama_2026.jpg)
      const by = Y + 0.034
      main.block(cx, by + 0.14, cz, w - 0.5, 0.28, d - 0.46, 0xffffff, pbr.champagneLimestone)
      detail.block(cx, by + 0.04, f.z1 - 0.22, w - 0.56, 0.028, 0.03, 0xffe6bc, glow)
      detail.block(cx, by + 0.04, f.z0 + 0.22, w - 0.56, 0.028, 0.03, 0xffe6bc, glow)
      main.block(cx, by + 0.36, cz, w, 0.18, d, 0xffffff, m.ivoryLeather)
      // Central low lumbar bolster separating North & South seating faces
      main.block(cx, by + 0.56, cz, w - 0.3, 0.22, 0.32, 0xffffff, m.ivoryLeather)
      break
    }

    case 'selfCheckInBank19f': {
      // 3 matte-charcoal Self-Check-in Kiosks recessed in bronze/travertine dividers
      main.block(cx, Y + 1.48, f.z0 + 0.18, w, 2.94, 0.32, 0xffffff, pbr.travertine)
      for (let i = 0; i <= 3; i++) {
        const dx = f.x0 + 0.2 + i * ((w - 0.4) / 3)
        main.block(dx, Y + 1.42, cz + 0.12, 0.16, 2.82, d - 0.42, 0xffffff, pbr.brushedBronze)
      }
      for (let k = 0; k < 3; k++) {
        const kx = f.x0 + 0.2 + (k + 0.5) * ((w - 0.4) / 3)
        main.block(kx, fy + 0.88, cz + 0.18, 0.78, 1.76, 0.62, 0xffffff, pbr.darkCharcoalFrame)
        atlas19fWest.stamp('19f-checkin-screen', kx, fy + 1.24, cz + 0.506, 0)
      }
      break
    }

    case 'infoCounter19f': {
      // Information Counter island (19f_granvia_info_counter_corridor_2019.jpg):
      // L-shaped fluted stone counter (West & North) + tall East travertine pier w/ serif lettering + woven-bronze dome lamp!
      const by = Y + 0.034
      // Tall East travertine pier x in [-40.00,-39.22]
      main.block(f.x1 - 0.38, by + 1.56, cz, 0.76, 3.12, d - 0.1, 0xffffff, pbr.travertine)
      atlas19fWest.stamp('19f-info-pier', f.x0 + 3.21, by + 2.25, cz, -halfPi)
      atlas19fWest.stamp('19f-info-pier', f.x1 + 0.015, by + 2.25, cz, halfPi)
      // L-shaped fluted stone counter leaving open pocket [-42.30,-40.08]x[73.48,76.12] for concierge!
      main.block(f.x0 + 0.4, by + 0.52, cz, 0.78, 1.04, d - 0.06, 0xffffff, m.flutedGreyStone)
      main.block(f.x0 + 0.4, by + 1.07, cz, 0.84, 0.06, d, 0xffffff, m.obsidianPolished)
      main.block(cx - 0.36, by + 0.52, f.z0 + 0.4, w - 1.56, 1.04, 0.78, 0xffffff, m.flutedGreyStone)
      main.block(cx - 0.36, by + 1.07, f.z0 + 0.4, w - 1.5, 0.06, 0.84, 0xffffff, m.obsidianPolished)
      detail.block(cx - 0.36, by + 1.01, f.z0 - 0.01, w - 1.6, 0.028, 0.03, 0xffe8c0, glow)
      detail.block(f.x0 - 0.01, by + 1.01, cz, 0.03, 0.028, d - 0.2, 0xffe8c0, glow)
      // Signature woven-bronze dome desk lamp on NW corner of Information Counter!
      detail.block(f.x0 + 0.42, by + 1.12, f.z0 + 0.42, 0.22, 0.04, 0.22, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(f.x0 + 0.42, by + 1.38, f.z0 + 0.42, 0.035, 0.52, 0.035, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(f.x0 + 0.42, by + 1.66, f.z0 + 0.42, 0.42, 0.28, 0.42, 0xffffff, pbr.brushedBronze, 0, 0, 0, domeGeo)
      detail.block(f.x0 + 0.42, by + 1.62, f.z0 + 0.42, 0.24, 0.2, 0.24, 0xfff0d0, glow, 0, 0, 0, orbGeo)
      break
    }

    case 'directoryMonolith19f': {
      main.block(cx, fy + 1.12, cz, w - 0.06, 2.24, 0.26, 0xffffff, m.obsidianPolished)
      main.block(cx, fy + 0.04, cz, w + 0.04, 0.08, 0.44, 0xffffff, pbr.brushedBronze)
      atlas19fWest.stamp('19f-directory-board', cx, fy + 1.18, cz + 0.145, 0)
      atlas19fWest.stamp('19f-directory-board', cx, fy + 1.18, cz - 0.145, pi)
      break
    }

    case 'guestLiftHall19f': {
      // North-Center 5 + travertine pier + 3 Guest-Only Elevator Hall (19f_granvia_elevator_hall_lifts_2022.jpg!)
      main.block(cx, Y + 2.7, cz - 0.2, w, 5.4, d - 0.44, 0xffffff, pbr.travertine)
      // 5 West bays + pier + 3 East bays (each door 1.12 m wide x 2.58 m tall, matte-black obsidian)
      const bayXs = [-29.8, -28.05, -26.3, -24.55, -22.8, -19.8, -18.05, -16.3]
      for (const bx of bayXs) {
        // Matte-black elevator doors recessed cleanly at f.z1 - 0.12
        main.block(bx - 0.28, fy + 1.32, f.z1 - 0.12, 0.54, 2.64, 0.08, 0xffffff, m.obsidianPolished)
        main.block(bx + 0.28, fy + 1.32, f.z1 - 0.12, 0.54, 2.64, 0.08, 0xffffff, m.obsidianPolished)
        // Travertine jamb frames & glowing 19F transom above every door!
        main.block(bx, fy + 2.94, f.z1 - 0.06, 1.34, 0.52, 0.12, 0xffffff, pbr.travertine)
        atlas19fWest.stamp('19f-lift-transom', bx, fy + 2.94, f.z1 + 0.015, 0)
        // Illuminated keycard reader panel beside door
        detail.block(bx + 0.72, fy + 1.24, f.z1 - 0.02, 0.14, 0.42, 0.06, 0xffffff, m.obsidianPolished)
        detail.block(bx + 0.72, fy + 1.34, f.z1 + 0.02, 0.08, 0.08, 0.02, 0x4ca8ff, glow)
      }
      // Prominent travertine divider pier separating the 5-bay & 3-bay banks
      main.block(-21.3, Y + 2.7, f.z1 - 0.04, 1.16, 5.4, 0.36, 0xffffff, pbr.travertine)
      break
    }

    case 'guestLiftStanchion19f': {
      // Velvet-rope brass stanchions + royal-purple bilingual Guest-Only Keycard plaque
      const posts = 8
      for (let i = 0; i < posts; i++) {
        const px = f.x0 + 0.3 + (i * (w - 0.6)) / (posts - 1)
        main.block(px, fy + 0.02, cz, 0.26, 0.04, 0.26, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
        main.block(px, fy + 0.48, cz, 0.044, 0.92, 0.044, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
        if (i < posts - 1) {
          const nx = f.x0 + 0.3 + ((i + 1) * (w - 0.6)) / (posts - 1)
          detail.block((px + nx) / 2, fy + 0.76, cz, nx - px - 0.08, 0.036, 0.036, 0x62264e, m.royalPurple)
        }
      }
      // Central bilingual barrier plaque facing South (+Z)
      main.block(cx, fy + 1.04, cz, 2.28, 0.5, 0.08, 0xffffff, pbr.brushedBronze)
      atlas19fWest.stamp('19f-guest-only-plaque', cx, fy + 1.04, cz + 0.055, 0)
      break
    }

    case 'restroomAlcove19f': {
      main.block(cx, Y + 2.7, cz, w, 5.4, d, 0xffffff, pbr.travertine)
      main.block(cx, fy + 1.24, f.z1 - 0.08, 1.2, 2.48, 0.14, 0xffffff, pbr.walnut)
      main.block(cx, fy + 3.0, f.z1 - 0.04, 2.72, 0.62, 0.14, 0xffffff, pbr.darkCharcoalFrame)
      atlas19fWest.stamp('19f-restroom-sign', cx, fy + 3.0, f.z1 + 0.045, 0)
      break
    }

    case 'banquetStair20f': {
      // Ornamental marble & champagne-brass balustrade stair ascending East to 20F Banquet Halls
      main.block(f.x1 - 0.18, Y + 2.4, cz, 0.32, 4.8, d, 0xffffff, pbr.travertine)
      const steps = 11
      const stepW = (w - 0.9) / steps
      for (let s = 0; s < steps; s++) {
        const sh = (s + 1) * 0.24
        const sx = f.x0 + 0.7 + (s + 0.5) * stepW
        main.block(sx, fy + sh / 2, cz, stepW - 0.01, sh, d - 0.4, 0xffffff, pbr.champagneLimestone)
        // Crisp dark-bronze tread nosing strips proud on top of each marble step (0 coplanar)
        detail.block(sx - stepW / 2 + 0.016, fy + sh + 0.004, cz, 0.036, 0.014, d - 0.42, 0xffffff, pbr.darkCharcoalFrame)
      }
      // Side balustrades w/ brushed bronze handrails & glass infill
      for (const sz of [f.z0 + 0.14, f.z1 - 0.14]) {
        main.block(cx + 0.2, Y + 1.65, sz, w - 0.6, 1.05, 0.08, 0xffffff, pbr.clearGlass, 0, 0, 0.44)
        detail.block(cx + 0.2, Y + 2.22, sz, w - 0.5, 0.07, 0.1, 0xffffff, pbr.brushedBronze, 0, 0, 0.44)
      }
      // Closed for Private Event stanchion at West foot of stair
      main.block(f.x0 + 0.24, fy + 0.52, cz, 0.06, 1.04, 1.56, 0xffffff, pbr.brushedBronze)
      main.block(f.x0 + 0.24, fy + 1.02, cz, 0.08, 0.5, 1.48, 0xffffff, m.obsidianPolished)
      atlas19fWest.stamp('19f-stair-closed', f.x0 + 0.185, fy + 1.02, cz, -halfPi)
      break
    }

    case 'riverheadSculpturePlinth': {
      // Central towering multi-tier sparkling crystalline light sculpture on round grey stone plinth (19f_granvia_lounge_riverhead_atrium_2026.jpg!)
      main.block(cx, fy + 0.24, cz, 2.45, 0.48, 2.45, 0xffffff, m.flutedGreyStone, 0, 0, 0, heroCylGeo)
      main.block(cx, fy + 0.52, cz, 2.15, 0.08, 2.15, 0xffffff, m.obsidianPolished, 0, 0, 0, heroCylGeo)
      main.block(cx, fy + 0.58, cz, 1.85, 0.04, 1.85, 0xfff0d4, m.hinokiBacklit, 0, 0, 0, heroCylGeo)
      // Central slim stainless armature + 7 sparkling crystal ring tiers rising to skylight!
      detail.block(cx, fy + 2.86, cz, 0.09, 4.56, 0.09, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      for (let t = 0; t < 7; t++) {
        const ty = fy + 0.96 + t * 0.58
        const rad = 0.72 - Math.abs(t - 3) * 0.08
        detail.block(cx, ty, cz, rad * 2.02, 0.032, rad * 2.02, 0xffffff, pbr.brushedBronze, 0, 0, 0, heroCylGeo)
        const count = 10
        for (let k = 0; k < count; k++) {
          const a = (k / count) * pi * 2 + t * 0.35
          const ox = cx + Math.cos(a) * rad
          const oz = cz + Math.sin(a) * rad
          detail.block(ox, ty + 0.04, oz, 0.14, 0.24, 0.14, 0xeef7ff, glow, a, 0.2, 0, octGeo)
        }
      }
      break
    }

    case 'riverheadBarCounter': {
      // Front counter x in [-10.05,-9.22]; back credenza [-11.78,-11.20]; open barista pocket [-11.15,-10.10]!
      main.block(f.x0 + 0.28, fy + 0.54, cz, 0.54, 1.08, d, 0xffffff, pbr.warmOak)
      main.block(f.x1 - 0.4, fy + 0.52, cz, 0.8, 1.04, d - 0.2, 0xffffff, pbr.warmOak)
      main.block(f.x1 - 0.4, fy + 1.07, cz, 0.86, 0.06, d - 0.16, 0xffffff, pbr.champagneLimestone)
      detail.block(f.x1 - 0.4, fy + 1.28, cz - 1.2, 0.56, 0.36, 1.4, 0xffffff, pbr.clearGlass)
      detail.block(f.x1 - 0.4, fy + 1.26, cz + 1.4, 0.54, 0.34, 0.54, 0xffffff, pbr.brushedAluminum)
      break
    }

    case 'riverheadBanquetteWall': {
      main.block(cx, fy + 0.6, f.z0 + 0.18, w, 1.2, 0.34, 0xffffff, pbr.warmOak)
      main.block(cx, fy + 0.26, f.z1 - 0.36, w - 0.2, 0.52, 0.68, 0xc89260, m.ivoryLeather)
      detail.block(cx, fy + 1.18, f.z0 + 0.36, w - 0.4, 0.03, 0.04, 0xffe8c0, glow)
      break
    }

    case 'riverheadTableSet': {
      // Glossy black cafe table + grounded warm caramel-tan leather armchairs (#b47f56!)
      addGroundedTable(main, cx, fy, cz, 1.06, 0.72, 0.7, m.obsidianPolished, pbr.darkCharcoalFrame, 0xffffff, true)
      addGroundedChair(main, cx - 0.84, fy, cz, halfPi, m.ivoryLeather, pbr.warmOak, 0xc89260)
      addGroundedChair(main, cx + 0.84, fy, cz, -halfPi, m.ivoryLeather, pbr.warmOak, 0xc89260)
      addPlaceSetting(detail, cx - 0.24, fy + 0.7, cz, false)
      addPlaceSetting(detail, cx + 0.24, fy + 0.7, cz, false)
      break
    }

    case 'riverheadLinenTableSet': {
      // White-linen afternoon tea zone (19f_granvia_lounge_riverhead_atrium_2026.jpg right side!)
      addGroundedTable(main, cx, fy, cz, 1.38, 0.88, 0.72, m.ivoryLeather, pbr.warmOak, 0xf8f5ee, false)
      main.block(cx, fy + 0.54, cz, 1.42, 0.38, 0.92, 0xfaf7f0, m.ivoryLeather)
      addGroundedChair(main, cx - 0.98, fy, cz, halfPi, m.ivoryLeather, pbr.warmOak, 0xc89260)
      addGroundedChair(main, cx + 0.98, fy, cz, -halfPi, m.ivoryLeather, pbr.warmOak, 0xc89260)
      // Tiered silver afternoon tea stand centerpiece!
      detail.block(cx, fy + 0.88, cz, 0.04, 0.32, 0.04, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      detail.block(cx, fy + 0.84, cz, 0.28, 0.025, 0.28, 0xfaf7f0, steel, 0, 0, 0, cylGeo)
      detail.block(cx, fy + 1.02, cz, 0.2, 0.025, 0.2, 0xfaf7f0, steel, 0, 0, 0, cylGeo)
      break
    }

    case 'ukihashiLatticeFacade': {
      // Iconic full-height backlit 3D woven pale-hinoki timber lattice screen (19f_granvia_ukihashi_shizuku_facade_2019.jpg!)
      const alongX = w > d
      // Soft warm backlit inner luminous plane (calibrated hinokiBacklit, NOT blown-out glow!)
      main.block(cx, Y + 2.7, cz, alongX ? w - 0.04 : 0.08, 5.28, alongX ? 0.08 : d - 0.04, 0xffffff, m.hinokiBacklit)
      // 3D woven staggered pale-hinoki timber blocks across the front face!
      const span = alongX ? w : d
      const cols = Math.max(4, Math.round(span / 0.52))
      const rows = 14
      const stepU = span / cols
      const stepY = 4.65 / rows
      const faceSign = f.front === 'north' || f.front === 'west' ? -1 : 1
      for (let r = 0; r < rows; r++) {
        const py = Y + 0.55 + (r + 0.5) * stepY
        for (let col = 0; col < cols; col++) {
          const u = -span / 2 + (col + 0.5) * stepU
          const proud = (r + col) % 2 === 0 ? 0.16 : 0.09
          if (alongX) {
            detail.block(cx + u, py, cz + faceSign * proud, stepU * 0.72, stepY * 0.58, 0.14, 0xffffff, m.paleHinoki)
          } else {
            detail.block(cx + faceSign * proud, py, cz + u, 0.14, stepY * 0.58, stepU * 0.72, 0xffffff, m.paleHinoki)
          }
        }
      }
      // Sleek base stainless kicker rail & thin linear warm grazing cove trim
      main.block(cx, fy + 0.24, cz, w, 0.48, d, 0xffffff, pbr.brushedAluminum)
      if (alongX) {
        detail.block(cx, Y + 5.38, cz + faceSign * 0.16, w - 0.12, 0.028, 0.036, 0xffe6bc, glow)
      } else {
        detail.block(cx + faceSign * 0.16, Y + 5.38, cz, 0.036, 0.028, d - 0.12, 0xffe6bc, glow)
      }
      break
    }

    case 'ukihashiZenGarden': {
      // Low bamboo-fenced indoor zen white-gravel garden + full-height backlit 3D woven hinoki lattice backdrop along South edge!
      const gardenD = d - 0.48
      const gardenCz = f.z0 + gardenD / 2
      main.block(cx, fy + 0.08, gardenCz, w, 0.16, gardenD, 0xffffff, pbr.champagneLimestone)
      main.block(cx, fy + 0.18, gardenCz, w - 0.18, 0.06, gardenD - 0.18, 0xffffff, m.whiteGravel)
      // Full-height backlit 3D woven pale-hinoki timber lattice backdrop inside south edge of zen garden collider (eliminates void!)
      const wallCz = f.z1 - 0.22
      main.block(cx, Y + 2.7, wallCz, w - 0.04, 5.28, 0.08, 0xffffff, m.hinokiBacklit)
      main.block(cx, fy + 0.24, wallCz, w, 0.48, 0.42, 0xffffff, pbr.brushedAluminum)
      detail.block(cx, Y + 5.38, wallCz - 0.16, w - 0.12, 0.028, 0.036, 0xffe6bc, glow)
      const cols = 8
      const rows = 14
      const stepU = w / cols
      const stepY = 4.65 / rows
      for (let r = 0; r < rows; r++) {
        const py = Y + 0.55 + (r + 0.5) * stepY
        for (let col = 0; col < cols; col++) {
          const u = -w / 2 + (col + 0.5) * stepU
          const proud = (r + col) % 2 === 0 ? 0.16 : 0.09
          detail.block(cx + u, py, wallCz - proud, stepU * 0.72, stepY * 0.58, 0.14, 0xffffff, m.paleHinoki)
        }
      }
      // Sculpted granite water basin (tsukubai) in center-west
      main.block(cx - 0.65, fy + 0.42, gardenCz + 0.06, 1.24, 0.42, 0.84, 0xbab6ae, pbr.travertine, 0.12, 0, 0, heroCylGeo)
      detail.block(cx - 0.65, fy + 0.64, gardenCz + 0.06, 0.92, 0.03, 0.56, 0x4b636b, m.obsidianPolished, 0.12, 0, 0, cylGeo)
      // Square stepping stones across gravel
      for (let i = 0; i < 4; i++) {
        detail.block(cx + 0.45 + i * 0.36, fy + 0.22, gardenCz - 0.18 + (i % 2) * 0.34, 0.28, 0.04, 0.28, 0xd8d0c0, pbr.champagneLimestone)
      }
      // Subtle perimeter low bamboo/bronze rail
      detail.block(cx, fy + 0.56, f.z0 + 0.06, w, 0.036, 0.036, 0xffffff, pbr.brushedBronze)
      for (let i = 0; i < 5; i++) {
        detail.block(f.x0 + 0.12 + (i * (w - 0.24)) / 4, fy + 0.36, f.z0 + 0.06, 0.036, 0.42, 0.036, 0xffffff, pbr.brushedBronze)
      }
      break
    }

    case 'shizukuHostDesk': {
      // Reception desk beside NE entrance facing West (-X); rear pocket x in [-19.35,-18.35] open for kimono host!
      main.block(f.x0 + 0.42, fy + 0.52, cz, 0.82, 1.04, d - 0.16, 0xffffff, m.paleHinoki)
      main.block(f.x0 + 0.42, fy + 1.07, cz, 0.88, 0.06, d - 0.1, 0xffffff, m.obsidianPolished)
      atlas19fDining.stamp('19f-shizuku-room-sign', f.x0 - 0.015, fy + 0.72, cz, -halfPi)
      break
    }

    case 'ukihashiSlateWall': {
      main.block(cx, Y + f.height / 2, cz, w, f.height, d, 0xffffff, m.stackedSlate)
      atlas19fDining.stamp('19f-ukihashi-room-sign', f.x0 - 0.015, Y + 2.55, cz, -halfPi)
      break
    }

    case 'ukihashiBonsaiVitrine': {
      // Glazed white-pebble bonsai vitrine (19f_granvia_ukihashi_japanese_room_2026.jpg)
      main.block(cx, fy + 0.14, cz, w, 0.28, d, 0xffffff, m.stackedSlate)
      main.block(cx, fy + 0.3, cz, w - 0.16, 0.06, d - 0.16, 0xffffff, m.whiteGravel)
      main.block(f.x1 - 0.05, fy + 1.88, cz, 0.05, 3.16, d - 0.1, 0xffffff, pbr.clearGlass)
      // Sculptural bonsai trunk & foliage clouds
      detail.block(cx, fy + 1.05, cz, 0.18, 1.48, 0.18, 0xffffff, pbr.walnut, 0, 0.12, 0.18, cylGeo)
      for (const [bx, by, bz, s] of [
        [cx + 0.14, fy + 1.85, cz - 0.42, 0.68],
        [cx - 0.08, fy + 2.15, cz + 0.32, 0.76],
        [cx + 0.18, fy + 1.55, cz + 0.72, 0.56],
      ]) {
        detail.block(bx, by, bz, s, s * 0.55, s, 0x3b6c34, m.foliageGreen, 0, 0, 0, leafGeo)
      }
      break
    }

    case 'ukihashiKaisekiTable': {
      // Matte-black kaiseki dining table w/ grounded grey woven chairs & golden menus
      addGroundedTable(main, cx, fy, cz, w - 0.4, 1.02, 0.72, m.obsidianPolished, pbr.darkCharcoalFrame, 0xffffff, false)
      const count = w > 3.2 ? 3 : 2
      for (let i = 0; i < count; i++) {
        const tx = f.x0 + 0.75 + (i * (w - 1.5)) / Math.max(1, count - 1)
        addGroundedChair(main, tx, fy, cz - 0.76, 0, m.flutedGreyStone, m.obsidianPolished, 0x8b8a88)
        addGroundedChair(main, tx, fy, cz + 0.76, pi, m.flutedGreyStone, m.obsidianPolished, 0x8b8a88)
        addPlaceSetting(detail, tx, fy + 0.72, cz - 0.24, true)
        addPlaceSetting(detail, tx, fy + 0.72, cz + 0.24, true)
      }
      break
    }

    case 'ukihashiShojiRail': {
      // Half-height black shoji lattice rail along South high-rise window (view above y=76.94 stays 100% open!)
      main.block(cx, fy + 0.44, cz, w, 0.88, 0.06, 0xf2eee4, m.hinokiBacklit)
      main.block(cx, fy + 0.89, cz, w + 0.06, 0.06, 0.12, 0xffffff, m.obsidianPolished)
      const bars = Math.max(8, Math.round(w / 0.55))
      for (let i = 0; i <= bars; i++) {
        detail.block(f.x0 + (i * w) / bars, fy + 0.44, cz - 0.04, 0.04, 0.86, 0.04, 0xffffff, m.obsidianPolished)
      }
      break
    }

    case 'shizukuWashiWall': {
      main.block(cx, Y + f.height / 2, cz, w, f.height, d, 0xffffff, m.shizukuWashi)
      break
    }

    case 'shizukuBanquette': {
      main.block(cx, fy + 0.22, cz, w, 0.44, d - 0.08, 0xffffff, pbr.warmOak)
      main.block(cx, fy + 0.48, cz - 0.04, w, 0.14, d - 0.04, 0xffffff, m.ivoryLeather)
      main.block(cx, fy + 0.78, f.z1 - 0.14, w, 0.48, 0.2, 0xffffff, m.ivoryLeather)
      break
    }

    case 'shizukuOakTable': {
      addGroundedTable(main, cx, fy, cz + 0.16, w - 0.3, 0.76, 0.72, pbr.warmOak, pbr.darkCharcoalFrame, 0xffffff, true)
      for (let i = 0; i < 3; i++) {
        const tx = f.x0 + 0.65 + (i * (w - 1.3)) / 2
        addGroundedChair(main, tx, fy, cz - 0.42, 0, m.ivoryLeather, pbr.warmOak)
        addPlaceSetting(detail, tx, fy + 0.72, cz + 0.16, false)
      }
      break
    }

    case 'sandbankBackBar': {
      // Bar Sandbank (19f_granvia_bar_sandbank_2026.jpg):
      // Full-height honey-amber paneled back-bar cabinetry (h=5.50 flush to ceiling -> 0 sky-slit!)
      // Open bartender pocket z in [92.36,93.94] cleanly inside collider!
      main.block(cx, Y + 2.77, f.z1 - 0.36, w, 5.5, 0.72, 0xffffff, m.sandbankHoney)
      // Architectural top cornice & recessed warm cove wash
      main.block(cx, Y + 5.42, f.z1 - 0.74, w, 0.16, 0.12, 0xffffff, pbr.walnut)
      detail.block(cx, Y + 5.31, f.z1 - 0.74, w - 0.24, 0.032, 0.04, 0xffe4b6, glow)
      // Vertical walnut cabinet-door reveal grooves & slender brass cabinet pulls
      const cabCount = 16
      const cabStep = (w - 0.8) / cabCount
      for (let i = 0; i <= cabCount; i++) {
        const gx = f.x0 + 0.4 + i * cabStep
        detail.block(gx, fy + 3.68, f.z1 - 0.73, 0.035, 3.08, 0.03, 0xffffff, pbr.walnut)
        if (i < cabCount) {
          detail.block(gx + cabStep * 0.5, fy + 2.52, f.z1 - 0.74, 0.022, 0.18, 0.032, 0xffffff, pbr.brushedBronze)
        }
      }
      // Subtle brass-framed BAR SANDBANK crest plaque on upper back-bar
      main.block(cx, fy + 4.22, f.z1 - 0.74, 3.44, 0.56, 0.06, 0xffffff, pbr.brushedBronze)
      atlas19fDining.stamp('19f-sandbank-fascia', cx, fy + 4.22, f.z1 - 0.785, pi, { w: 3.36, h: 0.512 })
      // Lower glassware back-counter & glistening rows of crystal whisky tumblers
      main.block(cx, fy + 0.52, f.z1 - 0.9, w - 0.5, 1.04, 0.36, 0xffffff, pbr.walnut)
      main.block(cx, fy + 1.06, f.z1 - 0.9, w - 0.46, 0.05, 0.4, 0xffffff, m.obsidianPolished)
      for (let i = 0; i < 24; i++) {
        const tx = f.x0 + 1.0 + (i * (w - 2.0)) / 23
        detail.block(tx, fy + 1.15, f.z1 - 0.88, 0.072, 0.12, 0.072, 0xe4eff5, pbr.clearGlass, 0, 0, 0, cylGeo)
      }
      // Signature VIBRANT EMERALD-GREEN EDGE-LIT GLASS WHISKY BOTTLE SHELF (#18c973)!
      main.block(cx, fy + 1.56, f.z1 - 0.92, w - 0.7, 0.048, 0.4, 0x18c973, m.skylightGlass)
      detail.block(cx, fy + 1.56, f.z1 - 1.145, w - 0.7, 0.042, 0.04, 0x18c973, glow)
      // 36 Tall varied whisky bottles w/ slender necks glowing along the emerald shelf
      const bottleCols = [0xc97b22, 0x8f3414, 0x227844, 0xe0aa40, 0x4b1d12]
      for (let i = 0; i < 36; i++) {
        const bx = f.x0 + 0.7 + (i * (w - 1.4)) / 35
        const bh = 0.28 + (i % 4) * 0.045
        const col = bottleCols[i % bottleCols.length]
        detail.block(bx, fy + 1.59 + bh / 2, f.z1 - 0.9, 0.095, bh, 0.095, col, steel, 0, 0, 0, cylGeo)
        detail.block(bx, fy + 1.59 + bh + 0.045, f.z1 - 0.9, 0.036, 0.09, 0.036, col, steel, 0, 0, 0, cylGeo)
      }
      // Glossy thick mahogany bar counter facing North (-Z) + grounded barstools!
      main.block(cx, fy + 0.52, f.z0 + 0.64, w - 0.4, 1.04, 0.82, 0xffffff, m.sandbankMahogany)
      main.block(cx, fy + 1.08, f.z0 + 0.64, w - 0.2, 0.09, 0.94, 0xffffff, m.sandbankMahogany)
      detail.block(cx, fy + 0.18, f.z0 + 0.2, w - 0.6, 0.036, 0.036, 0xffffff, pbr.brushedBronze)
      // Brass beer/whisky tap tower on mahogany counter
      detail.block(cx - 2.4, fy + 1.38, f.z0 + 0.64, 0.14, 0.52, 0.14, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      detail.block(cx + 2.8, fy + 1.38, f.z0 + 0.64, 0.14, 0.52, 0.14, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      // 10 Grounded leather barstools tucked neatly inside f.z0..f.z0+0.25 (zero uncollided protrusion!)
      for (let i = 0; i < 10; i++) {
        const sx = f.x0 + 1.1 + (i * (w - 2.2)) / 9
        addGroundedBarstool(main, sx, fy, f.z0 + 0.18, m.caramelLeather, pbr.darkCharcoalFrame)
      }
      break
    }

    case 'sandbankAmberScreen': {
      // Signature angled translucent amber-olive glass entrance screen in warm walnut mullions!
      main.block(cx, fy + 1.92, cz, w, 3.84, 0.08, 0xffffff, m.sandbankAmberGlass, 0, 0, -0.06)
      main.block(cx, fy + 0.08, cz, w, 0.16, 0.22, 0xffffff, pbr.walnut)
      main.block(cx, fy + 3.84, cz, w, 0.14, 0.22, 0xffffff, pbr.walnut)
      const mullions = Math.max(3, Math.round(w / 1.4))
      for (let i = 0; i <= mullions; i++) {
        main.block(f.x0 + (i * w) / mullions, fy + 1.94, cz, 0.12, 3.8, 0.18, 0xffffff, pbr.walnut, 0, 0, -0.06)
      }
      break
    }

    case 'sandbankSideWall': {
      main.block(cx, Y + f.height / 2, cz, w, f.height, d, 0xffffff, m.sandbankMahogany)
      break
    }

    case 'sandbankLoungeTable': {
      addGroundedTable(main, cx, fy, cz, 1.3, 0.72, 0.68, m.sandbankMahogany, pbr.darkCharcoalFrame, 0xffffff, true)
      addGroundedChair(main, cx - 1.0, fy, cz, halfPi, m.caramelLeather, pbr.walnut)
      addGroundedChair(main, cx + 1.0, fy, cz, -halfPi, m.caramelLeather, pbr.walnut)
      break
    }

    case 'fleuveWalnutWall': {
      main.block(cx, Y + f.height / 2, cz, w, f.height, d, 0xffffff, pbr.walnut)
      // Framed light inset moldings & gilded wall sconces
      const alongX = w > d
      const span = alongX ? w : d
      const bays = Math.max(2, Math.round(span / 2.6))
      for (let i = 0; i < bays; i++) {
        const u = -span / 2 + ((i + 0.5) * span) / bays
        if (alongX) {
          detail.block(cx + u, Y + 2.35, f.z1 + 0.02, span / bays - 0.42, 2.8, 0.04, 0xe8dfd0, pbr.champagneLimestone)
          detail.block(cx + u, Y + 2.42, f.z1 + 0.08, 0.18, 0.34, 0.14, 0xffe8be, glow)
        } else {
          const sx = f.front === 'east' ? f.x1 + 0.02 : f.x0 - 0.02
          detail.block(sx, Y + 2.35, cz + u, 0.04, 2.8, span / bays - 0.42, 0xe8dfd0, pbr.champagneLimestone)
          detail.block(sx + (f.front === 'east' ? 0.06 : -0.06), Y + 2.42, cz + u, 0.14, 0.34, 0.18, 0xffe8be, glow)
        }
      }
      break
    }

    case 'fleuveHostDesk': {
      // Walnut reception podium; rear pocket z in [87.26,88.36] open for maitre d'!
      main.block(cx, fy + 0.54, f.z0 + 0.38, w, 1.08, 0.74, 0xffffff, pbr.walnut)
      main.block(cx, fy + 1.11, f.z0 + 0.38, w + 0.06, 0.06, 0.8, 0xffffff, m.obsidianPolished)
      atlas19fDining.stamp('19f-menu-stand', cx, fy + 0.72, f.z0 - 0.015, pi)
      break
    }

    case 'fleuveDiningTable': {
      // Deep burgundy (#6b182e) & midnight-navy (#1d2740) jacquard draped tables w/ plum-leather walnut armchairs (19f_granvia_fleuve_french_dining_2026.jpg!)
      const clothMat = (f.variant ?? 0) % 2 === 0 ? m.fleuveBurgundy : m.fleuveNavy
      addGroundedTable(main, cx, fy, cz, 1.48, 0.96, 0.74, clothMat, pbr.walnut, 0xffffff, false)
      // Floor-length draped jacquard tablecloth skirt
      main.block(cx, fy + 0.5, cz, 1.52, 0.46, 1.0, 0xffffff, clothMat)
      addGroundedChair(main, cx - 1.06, fy, cz, halfPi, m.plumLeather, pbr.walnut)
      addGroundedChair(main, cx + 1.06, fy, cz, -halfPi, m.plumLeather, pbr.walnut)
      addPlaceSetting(detail, cx - 0.38, fy + 0.74, cz, true)
      addPlaceSetting(detail, cx + 0.38, fy + 0.74, cz, true)
      // Tiny crystal floral bud vase at center
      detail.block(cx, fy + 0.84, cz, 0.07, 0.18, 0.07, 0xf6c9d2, m.ivoryLeather, 0, 0, 0, orbGeo)
      break
    }

    case 'abuParisianWall': {
      // Matte-charcoal classic Parisian paneled portal wall w/ white subway-tile dado (19f_granvia_sky_dining_abu_2026.jpg)
      main.block(cx, fy + 0.68, cz, w, 1.36, d, 0xffffff, m.abuSubwayTile)
      main.block(cx, fy + 1.38 + (f.height - 1.38) / 2, cz, w, f.height - 1.38, d, 0xffffff, pbr.darkCharcoalFrame)
      // Classic molding frames + brass wall sconces
      const alongX = w > d
      const span = alongX ? w : d
      const bays = Math.max(2, Math.round(span / 2.8))
      for (let i = 0; i < bays; i++) {
        const u = -span / 2 + ((i + 0.5) * span) / bays
        if (alongX) {
          detail.block(cx + u, fy + 2.85, f.z1 + 0.02, span / bays - 0.44, 2.2, 0.04, 0x3b3937, pbr.darkCharcoalFrame)
          detail.block(cx + u, fy + 2.35, f.z1 + 0.09, 0.18, 0.18, 0.18, 0xfff2da, glow, 0, 0, 0, orbGeo)
        } else {
          detail.block(f.x0 - 0.02, fy + 2.85, cz + u, 0.04, 2.2, span / bays - 0.44, 0x3b3937, pbr.darkCharcoalFrame)
          detail.block(f.x0 - 0.09, fy + 2.35, cz + u, 0.18, 0.18, 0.18, 0xfff2da, glow, 0, 0, 0, orbGeo)
        }
      }
      break
    }

    case 'abuHostCounter': {
      // Host desk facing South (+Z); rear pocket z in [72.66,73.88] open for Abu host!
      main.block(cx, fy + 0.52, f.z1 - 0.4, w, 1.04, 0.78, 0xffffff, pbr.darkCharcoalFrame)
      main.block(cx, fy + 1.07, f.z1 - 0.4, w + 0.06, 0.06, 0.84, 0xffffff, pbr.champagneLimestone)
      atlas19fDining.stamp('19f-menu-stand', cx, fy + 0.68, f.z1 + 0.015, 0)
      break
    }

    case 'abuBuffetIsland': {
      // Glowing culinary buffet island w/ white marble counter, glass sneeze guards & gastronomy platters!
      main.block(cx, fy + 0.48, cz, w, 0.96, d, 0xffffff, pbr.darkCharcoalFrame)
      main.block(cx, fy + 0.99, cz, w + 0.08, 0.06, d + 0.08, 0xffffff, pbr.champagneLimestone)
      // Sneeze guard canopy + warm food heat lamp bar
      main.block(cx, fy + 1.34, cz, w - 0.4, 0.04, d - 0.3, 0xffffff, pbr.clearGlass)
      detail.block(cx, fy + 1.31, cz, w - 0.6, 0.026, 0.05, 0xffe4b2, glow)
      for (const sx of [f.x0 + 0.4, cx, f.x1 - 0.4]) {
        detail.block(sx, fy + 1.18, cz, 0.045, 0.34, 0.045, 0xffffff, pbr.brushedBronze)
      }
      // Colorful plated dishes & chafing domes along island
      const dishColors = [0xd95838, 0x5c9644, 0xe8bc52, 0xf2e4cc, 0xb83848]
      for (let i = 0; i < 6; i++) {
        const dx = f.x0 + 0.8 + (i * (w - 1.6)) / 5
        detail.block(dx, fy + 1.07, cz - 0.34, 0.56, 0.1, 0.42, dishColors[i % dishColors.length], steel)
        detail.block(dx, fy + 1.07, cz + 0.34, 0.56, 0.1, 0.42, dishColors[(i + 2) % dishColors.length], steel)
      }
      break
    }

    case 'abuDiningTable': {
      // Walnut dining tables w/ grounded navy leather chairs along North JR Great Roof windows!
      const alongX = w >= d
      addGroundedTable(main, cx, fy, cz, alongX ? w - 0.6 : 1.0, alongX ? 0.96 : d - 0.6, 0.74, pbr.walnut, pbr.walnut, 0xffffff, false)
      if (alongX) {
        for (const ox of [-0.95, 0, 0.95]) {
          addGroundedChair(main, cx + ox, fy, cz - 0.72, 0, m.navyLeather, pbr.walnut)
          addGroundedChair(main, cx + ox, fy, cz + 0.72, pi, m.navyLeather, pbr.walnut)
          addPlaceSetting(detail, cx + ox, fy + 0.74, cz - 0.24, true)
          addPlaceSetting(detail, cx + ox, fy + 0.74, cz + 0.24, true)
        }
      } else {
        for (const oz of [-0.55, 0.55]) {
          addGroundedChair(main, cx - 0.78, fy, cz + oz, halfPi, m.navyLeather, pbr.walnut)
          addGroundedChair(main, cx + 0.78, fy, cz + oz, -halfPi, m.navyLeather, pbr.walnut)
        }
      }
      break
    }

    case 'abuPlanterDivider': {
      // Lush walnut planter-box greenery divider framing North panoramic seating
      main.block(cx, fy + 0.36, cz, w, 0.72, d, 0xffffff, pbr.walnut)
      for (let i = 0; i < 4; i++) {
        const px = f.x0 + 0.35 + (i * (w - 0.7)) / 3
        detail.block(px, fy + 0.96, cz + (i % 2 === 0 ? -0.15 : 0.15), 0.52, 0.54, 0.52, 0x3b7236, m.foliageGreen, i, 0, 0, leafGeo)
      }
      break
    }

    case 'kiryuCedarWall': {
      main.block(cx, Y + f.height / 2, cz, w, f.height, d, 0xffffff, m.kiryuCedar)
      const alongX = w > d
      if (alongX) {
        const edgeZ = f.front === 'north' ? f.z0 - 0.02 : f.z1 + 0.02
        detail.block(cx, Y + f.height - 0.08, edgeZ, w - 0.16, 0.026, 0.032, 0xffe4b6, glow)
      } else {
        const edgeX = f.front === 'west' ? f.x0 - 0.02 : f.x1 + 0.02
        detail.block(edgeX, Y + f.height - 0.08, cz, 0.032, 0.026, d - 0.16, 0xffe4b6, glow)
      }
      break
    }

    case 'kiryuBrickPillar': {
      // Woven terracotta-brick divider pillar + flanking floor-to-ceiling brass poles cleanly inside collider!
      main.block(cx, Y + f.height / 2, cz, w - 0.6, f.height, d, 0xffffff, m.kiryuBrick)
      for (const px of [f.x0 + 0.12, f.x1 - 0.12]) {
        detail.block(px, Y + f.height / 2, cz, 0.06, f.height, 0.06, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      }
      break
    }

    case 'kiryuServiceCredenza': {
      main.block(cx, fy + 0.54, cz, w, 1.08, d, 0xffffff, m.kiryuCedar)
      main.block(cx, fy + 1.11, cz, w + 0.06, 0.06, d + 0.06, 0xffffff, m.obsidianPolished)
      // Copper teppanyaki cloche domes on credenza
      for (const ox of [-1.4, -0.8, 0.8, 1.4]) {
        detail.block(cx + ox, fy + 1.24, cz, 0.32, 0.2, 0.32, 0xd48248, pbr.brushedBronze, 0, 0, 0, domeGeo)
      }
      break
    }

    case 'kiryuTeppanHorseshoe': {
      // Iconic curved horseshoe stainless-steel teppan counter under a massive floating matte-black domed exhaust hood!
      // West horseshoe opens East (+X -> chef inside x in [40.8,44.8], z in [87.5,89.9]!); East horseshoe opens West (-X)!
      const openEast = f.variant === 0
      const arcCx = openEast ? cx + 0.7 : cx - 0.7
      const arcR = 2.05
      const segs = 9
      for (let s = 0; s < segs; s++) {
        // Semi-circular arc around outer side (leaving inner opening open for teppanyaki chef!)
        const t = -0.5 + s / (segs - 1)
        const ang = (openEast ? pi : 0) + t * pi * 1.06
        const sx = arcCx + Math.cos(ang) * arcR
        const sz = cz + Math.sin(ang) * arcR
        const rot = -ang + halfPi
        // Recessed fluted warm wood front base (with authentic knee room & +0.002 m offset -> 0 coplanar w/ chair legs!)
        const baseX = arcCx + Math.cos(ang) * (arcR - 0.08)
        const baseZ = cz + Math.sin(ang) * (arcR - 0.08)
        main.block(baseX, fy + 0.442, baseZ, 0.82, 0.876, 0.64, 0xffffff, m.kiryuCedar, rot)
        main.block(sx, fy + 0.91, sz, 0.9, 0.06, 0.96, 0xffffff, m.obsidianPolished, rot)
        const gx = arcCx + Math.cos(ang) * (arcR - 0.18)
        const gz = cz + Math.sin(ang) * (arcR - 0.18)
        detail.block(gx, fy + 0.955, gz, 0.78, 0.03, 0.48, 0xe4e8ec, pbr.brushedAluminum, rot)
        // Grounded crimson leather chairs arrayed cleanly around outer rim!
        if (s % 1 === 0) {
          const chX = arcCx + Math.cos(ang) * (arcR + 0.82)
          const chZ = cz + Math.sin(ang) * (arcR + 0.82)
          // Keep chairs strictly inside collider footprint!
          if (chX > f.x0 + 0.24 && chX < f.x1 - 0.24 && chZ > f.z0 + 0.24 && chZ < f.z1 - 0.24) {
            addGroundedChair(main, chX, fy, chZ, Math.atan2(arcCx - chX, cz - chZ), m.crimsonLeather, pbr.walnut, 0xffffff, true)
          }
        }
      }
      // Massive floating matte-black domed exhaust hood suspended directly overhead (y in [78.42, 79.88] -> >2.4 m clear!)
      main.block(cx, Y + 3.05, cz, w - 0.8, 1.15, d - 0.8, 0xffffff, m.matteBlackHood, 0, 0, 0, domeGeo)
      main.block(cx, Y + 4.55, cz, 1.1, 1.9, 1.1, 0xffffff, m.matteBlackHood, 0, 0, 0, cylGeo)
      // Subtle recessed warm halogen downlight pucks inside hood (no blown-out glow disc!)
      for (const [ox, oz] of [
        [-1.1, -0.9],
        [1.1, -0.9],
        [-1.1, 0.9],
        [1.1, 0.9],
      ]) {
        detail.block(cx + ox, Y + 2.47, cz + oz, 0.22, 0.03, 0.22, 0xffe8bc, glow, 0, 0, 0, cylGeo)
      }
      break
    }

    default:
      break
  }
}

// ----------------------------------------------------------------------------
// 7. Public Scene Builder Entry Point: granviaArt(scene)
// ----------------------------------------------------------------------------

export function granviaArt(scene: T.Scene): (p: Pos) => void {
  const { atlas1f, atlas19fWest, atlas19fDining } = createGranviaAtlases()

  const makeFloor = (name: string) => {
    const mainGroup = new T.Group()
    mainGroup.name = `${name} Interior`
    const detailGroup = new T.Group()
    detailGroup.name = `${name} Details`
    scene.add(mainGroup, detailGroup)
    return { mainGroup, detailGroup, main: new Batch(mainGroup), detail: new Batch(detailGroup) }
  }

  const floor1 = makeFloor('Hotel Granvia Osaka 1F')
  const floor19 = makeFloor('Hotel Granvia Osaka 19F')

  // Build 1F Complete Lobby
  build1fBaseZones(floor1.main, floor1.detail, atlas1f)
  for (const f of granvia1fFixtures) {
    build1fFixture(floor1.main, floor1.detail, atlas1f, f)
  }

  // Build 19F Sky Lobby & All 6 Signature Restaurants & Bars
  build19fFloorsAndCeilings(floor19.main, floor19.detail, atlas19fWest, atlas19fDining)
  for (const f of granvia19fFixtures) {
    build19fFixture(floor19.main, floor19.detail, atlas19fWest, atlas19fDining, f)
  }

  // Finish Batches, Flush All 3 Packed Atlases & Attach Strict oscFloorVisibility
  floor1.main.finish(95)
  floor1.detail.finish(65)
  atlas1f.flush(floor1.mainGroup, 95)
  const update1f = oscFloorVisibility({
    floorY: GRANVIA_1F_Y,
    x0: -64.3,
    x1: -31.0,
    z0: 61.5,
    z1: 121.6,
    pad: 60,
    dy: 5.4,
    detailPad: 42,
    detailDy: 4.2,
  }).attach(floor1.mainGroup, floor1.detailGroup)

  floor19.main.finish(120)
  floor19.detail.finish(80)
  atlas19fWest.flush(floor19.mainGroup, 120)
  atlas19fDining.flush(floor19.mainGroup, 120)
  const update19f = oscFloorVisibility({
    floorY: GRANVIA_19F_Y,
    x0: GRANVIA_19F_BOUNDS.x0,
    x1: GRANVIA_19F_BOUNDS.x1,
    z0: GRANVIA_19F_BOUNDS.z0,
    z1: GRANVIA_19F_BOUNDS.z1,
    pad: 65,
    dy: 6.4,
    detailPad: 48,
    detailDy: 5.2,
  }).attach(floor19.mainGroup, floor19.detailGroup)

  return (p: Pos) => {
    update1f(p)
    update19f(p)
  }
}
