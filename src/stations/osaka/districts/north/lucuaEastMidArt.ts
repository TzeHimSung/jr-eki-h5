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
import {
  ESCALATOR_Z,
  escalatorWellBox,
  LUCUA_EAST_2F_Y,
  LUCUA_EAST_CEIL_Y,
  LUCUA_EAST_ENVELOPES,
  lucuaEastCeil6Wells,
  lucuaEastMidEscalators,
  lucuaEastMidFixtures,
  lucuaEastMidRamps,
  lucuaEastMidShops,
  subtractRects,
  type Bounds2D,
  type LucuaEastEscalatorSpec,
  type LucuaEastFixtureSpec,
  type LucuaEastFloorY,
  type LucuaEastShopSpec,
} from './lucuaEastMidLayout.ts'

// ============================================================================
// Phase 1 Stage 1C — LUCUA East Wing 2F–6F 3D Interiors & Twin Escalator Art
//
// Performance, VRAM & Contract Guarantees:
//   - 1 packed OscSignAtlas (2048 x <=2048, FrontSide, <=12% aspect err,
//     1 draw call via stamp()+flush()) per floor (2F, 3F, 4F, 5F, 6F).
//   - Strict per-floor oscFloorVisibility() culling (dy=4.8 main, detailDy=3.6).
//   - Shared oscRetailPbr() + compact cached procedural PBR finishes cleanly
//     disposed via onResetArt() + releaseDrawingSurface().
//   - Zero DoubleSide, zero legacy navy ink, zero coplanar overlaps, ceilings strictly
//     <= y_above - 0.22 m and cleanly cut out around ascending escalator wells.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)

// ----------------------------------------------------------------------------
// 1. Cached Signature LUCUA East Interior Materials (Disposed on resetArt)
// ----------------------------------------------------------------------------

interface LucuaEastCustomMats {
  readonly ivoryPorcelain: T.MeshStandardMaterial
  readonly creamTerrazzo: T.MeshStandardMaterial
  readonly beamsMosaic: T.MeshStandardMaterial
  readonly relaquaWhiteGrid: T.MeshStandardMaterial
  readonly relaquaGreenWall: T.MeshStandardMaterial
  readonly dieselStucco: T.MeshStandardMaterial
  readonly afternoonHerringbone: T.MeshStandardMaterial
  readonly charcoalSlate: T.MeshStandardMaterial
  readonly sanrioStripes: T.MeshStandardMaterial
  readonly relaquaCurtain: T.MeshStandardMaterial
  readonly crimsonLacquer: T.MeshStandardMaterial
}

let cachedEastMats: LucuaEastCustomMats | null = null

function makeIvoryPorcelainTex() {
  const rng = random(3011)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#e4ddd0'
    c.fillRect(0, 0, 256, 256)
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 2; col++) {
        const v = Math.round((rng() - 0.5) * 8)
        c.fillStyle = `rgb(${228 + v},${221 + v},${208 + v})`
        c.fillRect(col * 128 + 2, r * 128 + 2, 124, 124)
      }
    }
    c.fillStyle = 'rgba(130, 122, 110, 0.28)'
    c.fillRect(0, 0, 256, 2)
    c.fillRect(0, 127, 256, 2)
    c.fillRect(0, 0, 2, 256)
    c.fillRect(127, 0, 2, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(16, 16)
  return tex
}

function makeTerrazzoTex() {
  const rng = random(6022)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#e5dfd4'
    c.fillRect(0, 0, 256, 256)
    const flecks = ['#c8bfb0', '#f6f2eb', '#b6aca0', '#d8c5be', '#cfd6ce']
    for (let i = 0; i < 650; i++) {
      c.fillStyle = flecks[Math.floor(rng() * flecks.length)]
      c.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 2 + rng() * 3)
    }
    c.fillStyle = 'rgba(145, 138, 128, 0.22)'
    c.fillRect(0, 127, 256, 1.5)
    c.fillRect(127, 0, 1.5, 256)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(14, 14)
  return tex
}

function makeBeamsMosaicTex() {
  const rng = random(3033)
  const tex = canvas(256, 256, (c) => {
    const tones = ['#ebe4d6', '#dfd4bf', '#d5c6ac', '#f3ede0', '#e3d8c4']
    const rowH = 32
    for (let r = 0; r < 8; r++) {
      let x = (r % 2) * -28
      while (x < 256) {
        const w = 44 + Math.floor(rng() * 48)
        c.fillStyle = tones[Math.floor(rng() * tones.length)]
        c.fillRect(x + 1, r * rowH + 1, w - 2, rowH - 2)
        x += w
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(5, 4)
  return tex
}

function makeWhiteGridTex() {
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#f8f8f6'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#d3d5d8'
    for (let i = 0; i < 256; i += 64) {
      c.fillRect(0, i, 256, 2)
      c.fillRect(i, 0, 2, 256)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(8, 3)
  return tex
}

function makeLivingGreenWallTex() {
  const rng = random(4044)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#1f361c'
    c.fillRect(0, 0, 256, 256)
    const greens = ['#2c4e24', '#39632c', '#4b7a36', '#233f1d', '#5c8c3e', '#345828']
    for (let i = 0; i < 720; i++) {
      const lx = rng() * 256
      const ly = rng() * 256
      const rx = 5 + rng() * 9
      const ry = 3 + rng() * 6
      c.save()
      c.translate(lx, ly)
      c.rotate((rng() - 0.5) * 1.8)
      c.fillStyle = greens[Math.floor(rng() * greens.length)]
      c.beginPath()
      c.ellipse(0, 0, rx, ry, 0, 0, pi * 2)
      c.fill()
      c.restore()
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(2, 2)
  return tex
}

function makeDieselStuccoTex() {
  const rng = random(5055)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#8e8b82'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2400; i++) {
      const shade = 122 + Math.floor(rng() * 44)
      c.fillStyle = `rgba(${shade},${shade - 2},${shade - 8},0.42)`
      c.fillRect(rng() * 256, rng() * 256, 2 + rng() * 7, 2 + rng() * 5)
    }
    for (let i = 0; i < 180; i++) {
      c.fillStyle = 'rgba(72, 69, 62, 0.24)'
      c.fillRect(rng() * 256, rng() * 256, 12 + rng() * 24, 1.5 + rng() * 2.5)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(4, 2)
  return tex
}

function makeHerringboneTex() {
  const rng = random(5066)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#885f3e'
    c.fillRect(0, 0, 256, 256)
    const woods = ['#966b47', '#7b5335', '#a67953', '#6d482d', '#8e623f']
    const colW = 32
    const stepH = 16
    for (let col = 0; col < 8; col++) {
      const dir = col % 2 === 0 ? 1 : -1
      for (let y = -32; y < 288; y += stepH) {
        c.fillStyle = woods[Math.floor(rng() * woods.length)]
        c.beginPath()
        c.moveTo(col * colW, y)
        c.lineTo((col + 1) * colW, y + dir * colW * 0.65)
        c.lineTo((col + 1) * colW, y + dir * colW * 0.65 + stepH - 1.5)
        c.lineTo(col * colW, y + stepH - 1.5)
        c.closePath()
        c.fill()
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 1)
  return tex
}

function makeSanrioStripesTex() {
  const tex = canvas(256, 256, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 === 0 ? '#f6cbd8' : '#fffafc'
      c.fillRect(0, i * 32, 256, 32)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(3, 3)
  return tex
}

function makeCharcoalSlateTex() {
  const rng = random(5077)
  const tex = canvas(256, 256, (c) => {
    c.fillStyle = '#33363b'
    c.fillRect(0, 0, 256, 256)
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const d = Math.round((rng() - 0.5) * 10)
        c.fillStyle = `rgb(${51 + d},${54 + d},${59 + d})`
        c.fillRect(col * 64 + 1, r * 64 + 1, 62, 62)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(6, 5)
  return tex
}

function getEastMats(): LucuaEastCustomMats {
  if (cachedEastMats) return cachedEastMats

  cachedEastMats = {
    ivoryPorcelain: new T.MeshStandardMaterial({
      name: 'LUCUA East Ivory Porcelain Tile',
      map: makeIvoryPorcelainTex(),
      roughness: 0.42,
      metalness: 0.04,
      emissive: 0x3b362e,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    }),
    creamTerrazzo: new T.MeshStandardMaterial({
      name: 'LUCUA East 6F Cream Terrazzo',
      map: makeTerrazzoTex(),
      roughness: 0.36,
      metalness: 0.04,
      emissive: 0x3f3a33,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    beamsMosaic: new T.MeshStandardMaterial({
      name: 'LUCUA East 3F BEAMS Mosaic Floor',
      map: makeBeamsMosaicTex(),
      roughness: 0.44,
      metalness: 0.04,
      emissive: 0x42382b,
      emissiveIntensity: 0.26,
      side: T.FrontSide,
    }),
    relaquaWhiteGrid: new T.MeshStandardMaterial({
      name: 'LUCUA East 4F RELAQUA Glossy Grid Tile',
      map: makeWhiteGridTex(),
      roughness: 0.18,
      metalness: 0.06,
      emissive: 0x484846,
      emissiveIntensity: 0.3,
      side: T.FrontSide,
    }),
    relaquaGreenWall: new T.MeshStandardMaterial({
      name: 'LUCUA East 4F RELAQUA Living Green Wall',
      map: makeLivingGreenWallTex(),
      roughness: 0.84,
      metalness: 0.02,
      emissive: 0x162b14,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
    dieselStucco: new T.MeshStandardMaterial({
      name: 'LUCUA East 5F DIESEL Rough Concrete Stucco',
      map: makeDieselStuccoTex(),
      roughness: 0.9,
      metalness: 0.02,
      emissive: 0x2a2926,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    afternoonHerringbone: new T.MeshStandardMaterial({
      name: 'LUCUA East 5F Afternoon Tea Herringbone Oak',
      map: makeHerringboneTex(),
      roughness: 0.5,
      metalness: 0.05,
      emissive: 0x2c1d12,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    }),
    charcoalSlate: new T.MeshStandardMaterial({
      name: 'LUCUA East 5F Afternoon Tea Charcoal Slate',
      map: makeCharcoalSlateTex(),
      roughness: 0.48,
      metalness: 0.05,
      emissive: 0x181a1d,
      emissiveIntensity: 0.18,
      side: T.FrontSide,
    }),
    sanrioStripes: new T.MeshStandardMaterial({
      name: 'LUCUA East 6F sanrio house Pastel Striped Ceiling',
      map: makeSanrioStripesTex(),
      roughness: 0.72,
      metalness: 0.02,
      emissive: 0x4c3a40,
      emissiveIntensity: 0.32,
      side: T.FrontSide,
    }),
    relaquaCurtain: new T.MeshStandardMaterial({
      name: 'LUCUA East 4F RELAQUA Sheer Bronze Curtain',
      color: 0x3b2f27,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      roughness: 0.68,
      metalness: 0.12,
      emissive: 0x1a1410,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    }),
    crimsonLacquer: new T.MeshStandardMaterial({
      name: 'LUCUA East 5F DIESEL Crimson Lacquer',
      color: 0xc81622,
      roughness: 0.22,
      metalness: 0.18,
      emissive: 0x42080d,
      emissiveIntensity: 0.28,
      side: T.FrontSide,
    }),
  }

  return cachedEastMats
}

onResetArt(() => {
  if (!cachedEastMats) return
  for (const mat of Object.values(cachedEastMats)) {
    if (mat.map instanceof T.CanvasTexture) {
      mat.map.dispose()
      releaseDrawingSurface(mat.map.image)
    }
    mat.dispose()
  }
  cachedEastMats = null
})

// ----------------------------------------------------------------------------
// 2. Reusable Signage Painters (All Packed Inside Per-Floor OscSignAtlas)
// ----------------------------------------------------------------------------

function drawEscalatorBlade(
  c: Ink,
  w: number,
  h: number,
  floorCode: string,
  jp: string,
  en: string,
  dir: 'up' | 'down',
) {
  c.fillStyle = '#23201e'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#c8346a'
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.07)))
  const badgeW = Math.round(h * 0.92)
  c.fillStyle = '#b4255c'
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.14), badgeW, Math.round(h * 0.72))
  label(c, floorCode, h * 0.1 + badgeW / 2, h * 0.52, h * 0.42, '#ffffff', 780, 'center', badgeW * 0.86)
  const tx = h * 0.2 + badgeW
  const textMaxW = w - tx - h * 0.95
  label(c, jp, tx, h * 0.38, h * 0.28, '#fffaf2', 700, 'left', textMaxW)
  label(c, en, tx, h * 0.74, h * 0.18, '#e3d7c8', 540, 'left', textMaxW)
  drawArrow(c, w - h * 0.48, h * 0.52, h * 0.48, dir === 'up' ? 'upRight' : 'downRight', '#ffe7a6')
}

function drawPortalBanner(
  c: Ink,
  w: number,
  h: number,
  jp: string,
  en: string,
  badge: string,
  accent: string,
) {
  c.fillStyle = '#1f2126'
  c.fillRect(0, 0, w, h)
  c.fillStyle = accent
  c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
  const bw = Math.round(h * 1.05)
  c.fillStyle = accent
  c.fillRect(Math.round(h * 0.1), Math.round(h * 0.16), bw, Math.round(h * 0.68))
  label(c, badge, h * 0.1 + bw / 2, h * 0.52, h * 0.36, '#ffffff', 780, 'center', bw * 0.88)
  const tx = h * 0.22 + bw
  const maxW = w - tx - h * 0.24
  label(c, jp, tx, h * 0.4, h * 0.3, '#fffbf4', 720, 'left', maxW)
  label(c, en, tx, h * 0.76, h * 0.18, '#d9d4c9', 540, 'left', maxW)
}

function drawFloorGuideBoard(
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
  label(c, headline, w * 0.5, h * 0.34, h * 0.085, '#2b2623', 720, 'center', w * 0.9)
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
    label(c, highlights[i], rx + w * 0.215, ry + rowStep * 0.39, rowStep * 0.42, '#242120', 650, 'center', w * 0.39)
  }
}

// ----------------------------------------------------------------------------
// 3. Escalator Well Aprons, Upper-Floor Glass Balustrades & Safety Comb Strips
// ----------------------------------------------------------------------------

function buildEscalatorWellArchitecture(
  lowerBatch: Batch,
  upperBatch: Batch,
  e: LucuaEastEscalatorSpec,
  lowerCeilY: number,
  upperFloorY: number,
  atlasLower: OscSignAtlas,
  atlasUpper: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const ramp = lucuaEastMidRamps.find(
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

  // Opaque champagne-limestone well apron sealing plenum between lower ceiling & upper slab
  // (placed in lowerBatch so players on the lower floor always see the complete well collar)
  for (const s of [-1, 1]) {
    place(lowerBatch, ramp.length / 2, yMid, s * (ramp.w + t / 2), t, apronH, spanU, 0xf2ece1, pbr.champagneLimestone)
    place(lowerBatch, ramp.length / 2, yLo + 0.025, s * (ramp.w + t + 0.07), 0.16, 0.05, spanU + 0.24, 0xffffff, pbr.brushedBronze)
    place(lowerBatch, ramp.length / 2, yLo + 0.09, s * (ramp.w - 0.01), 0.025, 0.035, ramp.length - 0.3, warm, glow)
  }
  for (const u of [-t / 2, ramp.length + t / 2]) {
    place(lowerBatch, u, yMid, 0, spanV, apronH, t, 0xf2ece1, pbr.champagneLimestone)
  }

  // Upper floor (y = upperFloorY) sleek glass balustrade guard around the well opening
  // (sides v = ±(w + 0.06) and back end u = -0.06; top landing end u = ramp.length stays 100% open!)
  const guardH = 1.04
  for (const s of [-1, 1]) {
    const v = s * (ramp.w + 0.06)
    place(upperBatch, ramp.length / 2, upperFloorY + 0.09, v, 0.11, 0.18, ramp.length + 0.14, 0xffffff, pbr.brushedAluminum)
    place(upperBatch, ramp.length / 2, upperFloorY + 0.56, v, 0.036, 0.8, ramp.length - 0.08, 0xb8d6e0, pbr.clearGlass)
    place(upperBatch, ramp.length / 2, upperFloorY + guardH, v, 0.082, 0.055, ramp.length + 0.16, 0xffffff, pbr.brushedBronze)
    const posts = Math.max(4, Math.round(ramp.length / 1.6))
    for (let i = 0; i <= posts; i++) {
      place(upperBatch, (ramp.length * i) / posts, upperFloorY + guardH / 2, v, 0.05, guardH, 0.05, 0xffffff, pbr.brushedAluminum)
    }
  }
  // Back drop-guard at u = -0.06 (closed end of well on upper floor)
  place(upperBatch, -0.06, upperFloorY + 0.09, 0, ramp.w * 2 + 0.24, 0.18, 0.11, 0xffffff, pbr.brushedAluminum)
  place(upperBatch, -0.06, upperFloorY + 0.56, 0, ramp.w * 2 + 0.1, 0.8, 0.036, 0xb8d6e0, pbr.clearGlass)
  place(upperBatch, -0.06, upperFloorY + guardH, 0, ramp.w * 2 + 0.26, 0.055, 0.082, 0xffffff, pbr.brushedBronze)

  // High-visibility yellow safety comb approach strips at both lower & upper landings
  place(lowerBatch, -0.92, e.fromY + 0.01, 0, ramp.w * 1.9, 0.012, 0.26, 0xe8b92e, steel)
  place(upperBatch, ramp.length + 0.92, upperFloorY + 0.01, 0, ramp.w * 1.9, 0.012, 0.26, 0xe8b92e, steel)

  // Suspended directional blades at lower boarding & upper arrival landings
  const bladeW = 2.4
  const bladeH = 0.44
  const lowSignY = e.fromY === 6 ? 9.55 : e.fromY === 12 || e.fromY === 15 ? e.fromY + 2.38 : e.fromY + 2.92
  const upSignY = upperFloorY === 12 || upperFloorY === 15 ? upperFloorY + 2.38 : upperFloorY + 2.92
  const upCeilY = LUCUA_EAST_CEIL_Y[upperFloorY as LucuaEastFloorY]

  const lowP = rampPoint(ramp, -1.25, 0)
  const upP = rampPoint(ramp, ramp.length + 1.25, 0)

  // Lower landing housing & hanger rods in lowerBatch (matches atlasLower floor visibility!)
  lowerBatch.block(lowP.x, lowSignY, lowP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const lowRodH = Math.max(0.12, lowerCeilY - (lowSignY + bladeH / 2 + 0.03))
  for (const s of [-0.85, 0.85]) {
    const rp = rampPoint(ramp, -1.25, s)
    lowerBatch.block(rp.x, lowSignY + bladeH / 2 + 0.03 + lowRodH / 2, rp.z, 0.032, lowRodH, 0.032, 0xffffff, pbr.brushedAluminum)
  }
  const lowFrontP = rampPoint(ramp, -1.25 - 0.062, 0)
  const lowBackP = rampPoint(ramp, -1.25 + 0.062, 0)
  atlasLower.stamp(`esc-${e.id}-up`, lowFrontP.x, lowSignY, lowFrontP.z, angle + pi)
  atlasLower.stamp(`esc-${e.id}-low-back`, lowBackP.x, lowSignY, lowBackP.z, angle)

  // Upper landing housing & hanger rods in upperBatch (matches atlasUpper floor visibility!)
  upperBatch.block(upP.x, upSignY, upP.z, bladeW + 0.08, bladeH + 0.06, 0.1, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, angle)
  const upRodH = Math.max(0.12, upCeilY - (upSignY + bladeH / 2 + 0.03))
  for (const s of [-0.85, 0.85]) {
    const rp = rampPoint(ramp, ramp.length + 1.25, s)
    upperBatch.block(rp.x, upSignY + bladeH / 2 + 0.03 + upRodH / 2, rp.z, 0.032, upRodH, 0.032, 0xffffff, pbr.brushedAluminum)
  }
  const upFrontP = rampPoint(ramp, ramp.length + 1.25 + 0.062, 0)
  const upBackP = rampPoint(ramp, ramp.length + 1.25 - 0.062, 0)
  atlasUpper.stamp(`esc-${e.id}-down`, upFrontP.x, upSignY, upFrontP.z, angle)
  atlasUpper.stamp(`esc-${e.id}-up-back`, upBackP.x, upSignY, upBackP.z, angle + pi)
}

// ----------------------------------------------------------------------------
// 4. Shared Storefront Builder (3F–6F Retail Bays + Packed Atlas Fascias)
// ----------------------------------------------------------------------------

function shopFaceRot(dir: LucuaEastShopSpec['front']): number {
  if (dir === 'south') return 0
  if (dir === 'north') return pi
  if (dir === 'east') return halfPi
  return -halfPi
}

function registerShopPanels(atlas: OscSignAtlas, shops: readonly LucuaEastShopSpec[]) {
  for (const s of shops) {
    if (s.theme === 'diesel' || s.theme === 'relaqua') continue
    const wX = s.x1 - s.x0
    const wZ = s.z1 - s.z0
    const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
    for (const face of faces) {
      const span = face === 'north' || face === 'south' ? wX : wZ
      const signW = Math.max(1.8, Math.min(s.island ? span - 0.24 : 5.2, span - 0.4))
      const signH = s.y <= 15 ? 0.42 : 0.56
      const panelId = `shop-${s.id}-${face}`
      if (atlas.hasPanel(panelId)) continue
      atlas.addPanel(
        panelId,
        signW,
        signH,
        (c, cw, ch) => {
          if (s.theme === 'beams') {
            // Champagne/sand paneled fascia with crisp halo-lit BEAMS channel letters
            c.fillStyle = '#cbb792'
            c.fillRect(0, 0, cw, ch)
            c.strokeStyle = '#9a825c'
            c.lineWidth = Math.max(2, Math.round(ch * 0.04))
            c.strokeRect(2, 2, cw - 4, ch - 4)
            c.shadowColor = 'rgba(255, 250, 232, 0.92)'
            c.shadowBlur = Math.max(8, Math.round(ch * 0.16))
            label(c, s.name, cw * 0.5, ch * 0.53, ch * 0.54, '#fffef8', 800, 'center', cw * 0.86)
            c.shadowBlur = 0
          } else if (s.theme === 'plaza') {
            c.fillStyle = '#e42874'
            c.fillRect(0, 0, cw, ch)
            c.fillStyle = '#ffffff'
            c.fillRect(0, ch - Math.max(4, Math.round(ch * 0.09)), cw, Math.max(4, Math.round(ch * 0.09)))
            label(c, s.name, cw * 0.5, ch * 0.46, ch * 0.52, '#ffffff', 840, 'center', cw * 0.86)
            label(c, s.sub, cw * 0.5, ch * 0.82, ch * 0.18, '#ffe0ec', 620, 'center', cw * 0.88)
          } else if (s.theme === 'sanrio') {
            c.fillStyle = '#f6ccd8'
            c.fillRect(0, 0, cw, ch)
            c.fillStyle = '#8db39a'
            c.fillRect(0, 0, cw, Math.max(4, Math.round(ch * 0.08)))
            c.fillRect(0, ch - Math.max(4, Math.round(ch * 0.08)), cw, Math.max(4, Math.round(ch * 0.08)))
            label(c, 'sanrio house', cw * 0.5, ch * 0.44, ch * 0.44, '#5a3642', 780, 'center', cw * 0.86)
            label(c, 'SANRIO CHARACTER LIFESTYLE', cw * 0.5, ch * 0.78, ch * 0.17, '#4f6d5a', 620, 'center', cw * 0.88)
          } else if (s.theme === 'afternoonTea') {
            c.fillStyle = '#6c482e'
            c.fillRect(0, 0, cw, ch)
            c.fillStyle = '#f2b7ad'
            c.fillRect(0, ch - Math.max(4, Math.round(ch * 0.09)), cw, Math.max(4, Math.round(ch * 0.09)))
            label(c, 'Afternoon Tea', cw * 0.5, ch * 0.39, ch * 0.4, '#fff8ee', 720, 'center', cw * 0.88)
            label(c, 'LOVE&TABLE · CREPES & TEA', cw * 0.5, ch * 0.76, ch * 0.21, '#f7cfc7', 620, 'center', cw * 0.88)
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

function buildStandardShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  s: LucuaEastShopSpec,
) {
  const pbr = oscRetailPbr()
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0
  const h = s.height
  const compact = s.y <= 15
  const beamsWing = s.id === '3f-beams-west-wing' || s.id === '3f-beams-east-wing'
  const fasciaH = compact ? 0.42 : 0.56
  const fasciaY = s.y + h - fasciaH / 2 - (beamsWing ? 0.14 : 0.06)
  const showH = h - fasciaH - (beamsWing ? 0.24 : 0.16)

  const bodyMat =
    s.theme === 'journalStandard' || s.theme === 'tomorrowland' || s.theme === 'edifice' || s.theme === 'boutiqueDark'
      ? pbr.walnut
      : s.theme === 'beams' || s.theme === 'boutiqueWarm'
        ? pbr.warmOak
        : s.theme === 'boutiqueStreet'
          ? pbr.darkCharcoalFrame
          : pbr.champagneLimestone
  const bodyTint =
    s.theme === 'boutiquePastel'
      ? 0xf7eef1
      : s.theme === 'plaza'
        ? 0xfbf8fa
        : s.theme === 'boutiqueIvory'
          ? 0xf5f1e9
          : 0xffffff

  // Core interior mass recessed slightly behind perimeter frame so trims stay disjoint
  main.block(cx, s.y + h / 2, cz, Math.max(0.2, w - 0.08), h, Math.max(0.2, d - 0.08), bodyTint, bodyMat)

  const faces = s.secondaryFront ? [s.front, s.secondaryFront] : [s.front]
  for (const face of faces) {
    const rotY = shopFaceRot(face)
    const isZ = face === 'north' || face === 'south'
    const span = isZ ? w : d
    const signW = Math.max(1.8, Math.min(s.island ? span - 0.24 : 5.2, span - 0.4))
    const outX = face === 'east' ? s.x1 : face === 'west' ? s.x0 : cx
    const outZ = face === 'south' ? s.z1 : face === 'north' ? s.z0 : cz
    const nx = face === 'east' ? 1 : face === 'west' ? -1 : 0
    const nz = face === 'south' ? 1 : face === 'north' ? -1 : 0

    // Baseboard kickplate + top fascia bulkhead frame
    const frameCol =
      s.theme === 'beams'
        ? 0xcbb792
        : s.theme === 'plaza'
          ? 0xe42874
          : s.theme === 'sanrio'
            ? 0xf6ccd8
            : s.theme === 'boutiqueDark' || s.theme === 'journalStandard' || s.theme === 'edifice' || s.theme === 'boutiqueStreet'
              ? OSC_PALETTE.darkCharcoal
              : OSC_PALETTE.brushedBronze
    const frameMat =
      s.theme === 'beams' || s.theme === 'plaza' || s.theme === 'sanrio'
        ? pbr.champagneLimestone
        : pbr.darkCharcoalFrame

    // Top header band spanning the shopfront
    main.block(
      outX - nx * 0.04,
      fasciaY,
      outZ - nz * 0.04,
      isZ ? span - 0.02 : 0.08,
      fasciaH + 0.08,
      isZ ? 0.08 : span - 0.02,
      frameCol,
      frameMat,
    )
    // Recessed cove light strip under fascia
    main.block(
      outX - nx * 0.01,
      fasciaY - fasciaH / 2 - 0.055,
      outZ - nz * 0.01,
      isZ ? span - 0.24 : 0.04,
      0.03,
      isZ ? 0.04 : span - 0.24,
      0xfff1d4,
      glow,
    )
    // Crisp FrontSide OscSignAtlas fascia strictly +0.026 m proud of header
    atlas.stamp(`shop-${s.id}-${face}`, outX + nx * 0.026, fasciaY, outZ + nz * 0.026, rotY)

    // Illuminated showcase glazing bays & flanking display piers
    const bayCount = Math.max(1, Math.min(4, Math.floor(span / 4.2)))
    const bayW = (span - 0.2) / bayCount
    const winMidY = s.y + 0.14 + (showH - 0.18) / 2
    const winH = Math.max(1.2, showH - 0.22)
    const rackColors = [0xd9ccb8, 0x3a3734, 0xb88b68, 0x5c6970, 0xd8a8b2]

    for (let i = 0; i < bayCount; i++) {
      const off = -span / 2 + 0.1 + (i + 0.5) * bayW
      const bx = isZ ? cx + off : outX - nx * 0.05
      const bz = isZ ? outZ - nz * 0.05 : cz + off
      const vw = Math.max(0.8, bayW - 0.34)

      // Backlit showroom vitrine recess + clear glass pane
      main.block(
        bx - nx * 0.03,
        winMidY,
        bz - nz * 0.03,
        isZ ? vw : 0.04,
        winH,
        isZ ? 0.04 : vw,
        s.theme === 'boutiqueDark' || s.theme === 'boutiqueStreet' ? 0x5b5248 : 0xf4ead8,
        glow,
      )
      main.block(
        bx + nx * 0.03,
        winMidY,
        bz + nz * 0.03,
        isZ ? vw : 0.024,
        winH,
        isZ ? 0.024 : vw,
        0xb4d0da,
        pbr.clearGlass,
      )

      // Detail props: illuminated shelving rail + curated apparel/product silhouettes inside vitrine
      if (vw >= 1.2) {
        const shelfY = s.y + 0.65
        detail.block(
          bx + nx * 0.005,
          shelfY,
          bz + nz * 0.005,
          isZ ? vw - 0.24 : 0.04,
          0.04,
          isZ ? 0.04 : vw - 0.24,
          0xffffff,
          pbr.warmOak,
        )
        const items = Math.min(4, Math.max(2, Math.floor(vw / 0.72)))
        for (let k = 0; k < items; k++) {
          const ioff = ((k + 0.5) / items - 0.5) * (vw - 0.42)
          const ix = isZ ? bx + ioff : bx + nx * 0.006
          const iz = isZ ? bz + nz * 0.006 : bz + ioff
          const col = rackColors[(i * 3 + k + s.y) % rackColors.length]
          detail.block(
            ix,
            shelfY + 0.44,
            iz,
            isZ ? 0.24 : 0.03,
            0.72,
            isZ ? 0.03 : 0.24,
            col,
            pbr.champagneLimestone,
          )
        }
      }
    }

    // Vertical slim bronze pilasters framing the shopfront bays
    for (let i = 0; i <= bayCount; i++) {
      const off = -span / 2 + 0.1 + i * bayW
      const px = isZ ? cx + off : outX - nx * 0.015
      const pz = isZ ? outZ - nz * 0.015 : cz + off
      main.block(px, s.y + showH / 2, pz, 0.11, showH, 0.11, 0xffffff, pbr.brushedBronze)
    }
    // Kickplate baseboard along floor
    main.block(
      outX - nx * 0.02,
      s.y + 0.07,
      outZ - nz * 0.02,
      isZ ? span : 0.08,
      0.14,
      isZ ? 0.08 : span,
      OSC_PALETTE.darkCharcoal,
      pbr.darkCharcoalFrame,
    )
  }
}

// ----------------------------------------------------------------------------
// 5. Floor-Specific Architectural Shells, Ceilings, Portal Frames & Landmarks
// ----------------------------------------------------------------------------

function buildFloorCeilingAndLighting(
  main: Batch,
  detail: Batch,
  y: LucuaEastFloorY,
  skipCeilZone?: Bounds2D,
) {
  const pbr = oscRetailPbr()
  const ceilY = LUCUA_EAST_CEIL_Y[y]
  const holes = lucuaEastMidEscalators
    .filter((e) => e.fromY === y)
    .map((e) => escalatorWellBox(e, 0.04))
  if (y === 22) holes.push(...lucuaEastCeil6Wells)
  if (skipCeilZone) holes.push(skipCeilZone)

  const tiles = subtractRects(LUCUA_EAST_ENVELOPES[y], holes)
  for (const r of tiles) {
    main.block(
      (r.x0 + r.x1) / 2,
      ceilY + 0.03,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      0.06,
      r.z1 - r.z0,
      0xf6f3ec,
      pbr.matteWhiteCeiling,
    )
  }

  // Linear recessed HVAC slot diffusers & warm 3000K circular downlights along North & South aisles
  const aisleZs = y <= 15 ? [-74.85, -67.8] : [-74.85, -66.4]
  for (const az of aisleZs) {
    // Continuous slim dark slot diffuser flanking aisle centerline
    detail.block(71.5, ceilY - 0.012, az - 0.65, 81.0, 0.02, 0.06, 0x45474a, steel)
    detail.block(71.5, ceilY - 0.012, az + 0.65, 81.0, 0.02, 0.06, 0x45474a, steel)
    for (let x = 28.0; x <= 112.0; x += 4.2) {
      if (skipCeilZone && x >= skipCeilZone.x0 && x <= skipCeilZone.x1 && az >= skipCeilZone.z0 && az <= skipCeilZone.z1) {
        continue
      }
      detail.block(x, ceilY - 0.014, az, 0.22, 0.022, 0.22, 0x4f4a45, steel, 0, 0, 0, discGeo)
      detail.block(x, ceilY - 0.028, az, 0.15, 0.014, 0.15, 0xfff1d4, glow, 0, 0, 0, discGeo)
    }
  }
  // NW Lobe downlights
  for (let z = -98.0; z <= -70.0; z += 4.5) {
    for (const x of [28.0, 32.8]) {
      if (skipCeilZone && x >= skipCeilZone.x0 && x <= skipCeilZone.x1 && z >= skipCeilZone.z0 && z <= skipCeilZone.z1) {
        continue
      }
      detail.block(x, ceilY - 0.014, z, 0.22, 0.022, 0.22, 0x4f4a45, steel, 0, 0, 0, discGeo)
      detail.block(x, ceilY - 0.028, z, 0.15, 0.014, 0.15, 0xfff1d4, glow, 0, 0, 0, discGeo)
    }
  }
}

function buildPerimeterWallsAndOverlooks(main: Batch, y: LucuaEastFloorY) {
  const pbr = oscRetailPbr()
  const ceilY = LUCUA_EAST_CEIL_Y[y]
  const h = ceilY - y
  const cy = y + h / 2

  // Helper to emit a bright limestone wall segment along an X-normal or Z-normal face
  const wallX = (x: number, z0: number, z1: number, glazed = false) => {
    const len = z1 - z0
    if (len < 0.2) return
    const cz = (z0 + z1) / 2
    if (glazed) {
      main.block(x, y + 0.52, cz, 0.12, 1.04, len, 0xf2ece0, pbr.champagneLimestone)
      main.block(x, y + 1.04 + (h - 1.24) / 2, cz, 0.04, h - 1.24, len, 0xa8cad8, pbr.clearGlass)
      main.block(x, ceilY - 0.1, cz, 0.14, 0.2, len, 0xffffff, pbr.brushedBronze)
      const bays = Math.max(1, Math.round(len / 2.2))
      for (let i = 0; i <= bays; i++) {
        main.block(x, cy, z0 + (len * i) / bays, 0.09, h, 0.08, 0xffffff, pbr.brushedBronze)
      }
    } else {
      main.block(x, cy, cz, 0.12, h, len, 0xf3ede2, pbr.champagneLimestone)
      main.block(x, y + 0.08, cz, 0.14, 0.16, len, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    }
  }
  const wallZ = (z: number, x0: number, x1: number, glazed = false) => {
    const len = x1 - x0
    if (len < 0.2) return
    const cx = (x0 + x1) / 2
    if (glazed) {
      main.block(cx, y + 0.45, z, len, 0.9, 0.12, 0xf2ece0, pbr.champagneLimestone)
      main.block(cx, y + 0.9 + (h - 1.1) / 2, z, len, h - 1.1, 0.04, 0xa8cad8, pbr.clearGlass)
      main.block(cx, ceilY - 0.1, z, len, 0.2, 0.14, 0xffffff, pbr.brushedBronze)
      const bays = Math.max(1, Math.round(len / 2.4))
      for (let i = 0; i <= bays; i++) {
        main.block(x0 + (len * i) / bays, cy, z, 0.08, h, 0.09, 0xffffff, pbr.brushedBronze)
      }
    } else {
      main.block(cx, cy, z, len, h, 0.12, 0xf3ede2, pbr.champagneLimestone)
      main.block(cx, y + 0.08, z, len, 0.16, 0.14, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    }
  }

  // West Atrium edge (x = 20.26) — glazed overlook where no shops or portals exist
  if (y === 12) {
    // 3F open portal z∈[-69.5, -65.9]; glaze north of it from -87.4 to -69.5
    wallX(20.26, -87.4, -69.5, true)
    // 3F Elbow south wall (z = -65.46) split cleanly around portals [20.2, 23.2] & [47.4, 51.0]
    wallZ(-65.46, 23.2, 47.4, false)
    wallZ(-65.46, 51.0, 55.5, false)
    // Step south from elbow to main bar cleanly east of skyCorridorArt's x=55.5±0.17 pilaster
    wallX(55.74, -65.46, -58.66, false)
  } else if (y === 15) {
    // 4F has NO bridge: full glazed Atrium balcony overlook from -87.4 to -65.4!
    wallX(20.26, -87.4, -65.4, true)
    wallX(55.74, -65.46, -58.66, false)
  } else if (y === 18) {
    // 5F open portals: Atrium [-68.0,-64.2] & Toki [-61.0,-56.0]; seal flanks cleanly
    wallX(20.26, -87.4, -78.8, true)
    wallX(20.26, -64.2, -61.0, true)
    wallX(20.26, -56.0, -52.2, true)
    // South glazed overlook along Afternoon Tea & Toki-no-Hiroba foyer (z = -52.28)
    wallZ(-52.28, 20.26, 44.6, true)
  } else {
    // 6F has NO bridge: full glazed Atrium overlook along open NW & SW bays
    wallX(20.26, -87.4, -78.8, true)
    wallX(20.26, -68.2, -64.4, true)
  }

  // East edge (x = 115.72) north of carillonLift mouth (-82.6..-75.8) — keep -75.8..-71.4 100% OPEN!
  wallX(115.72, -82.5, -75.8, false)
  // North edge east of North Row (x ∈ [108.6, 115.72], z = -82.52)
  wallZ(-82.52, 108.6, 115.72, false)
}

function buildFloorCorridorInlay(main: Batch, y: LucuaEastFloorY) {
  const mats = getEastMats()
  const mat = y === 22 ? mats.creamTerrazzo : mats.ivoryPorcelain
  // Clean thin corridor paving overlay (y + 0.008) strictly split around arriving escalator wells
  const holes = lucuaEastMidEscalators
    .filter((e) => e.toY === y)
    .map((e) => escalatorWellBox(e, 0.06))
  // Also exclude signature walk-in zones that get their own custom floor inlay
  if (y === 12) holes.push({ x0: 24.2, x1: 36.6, z0: -94.0, z1: -87.2 }) // BEAMS mosaic
  if (y === 15) holes.push({ x0: 97.2, x1: 115.6, z0: -64.2, z1: -58.7 }) // RELAQUA white grid
  if (y === 18) holes.push({ x0: 31.6, x1: 44.2, z0: -63.0, z1: -52.4 }) // Afternoon Tea slate

  const slabs = subtractRects(LUCUA_EAST_ENVELOPES[y], holes)
  for (const r of slabs) {
    main.block(
      (r.x0 + r.x1) / 2,
      y + 0.011,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0 - 0.04,
      0.004,
      r.z1 - r.z0 - 0.04,
      0xffffff,
      mat,
    )
  }
}

function buildSharedFixtures(main: Batch, detail: Batch, fixtures: readonly LucuaEastFixtureSpec[]) {
  const pbr = oscRetailPbr()
  const mats = getEastMats()

  for (const f of fixtures) {
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const w = f.x1 - f.x0
    const d = f.z1 - f.z0

    if (f.kind === 'column') {
      main.block(cx, f.y + f.height / 2, cz, w, f.height, d, 0xf4efe5, pbr.champagneLimestone)
      main.block(cx, f.y + 0.09, cz, w + 0.04, 0.18, d + 0.04, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(cx, f.y + f.height - 0.06, cz, w + 0.04, 0.12, d + 0.04, 0xffffff, pbr.brushedBronze)
    } else if (f.kind === 'beamsTable' || f.kind === 'tomorrowTable') {
      const topMat = f.kind === 'beamsTable' ? pbr.warmOak : pbr.walnut
      detail.block(cx, f.y + 0.84, cz, w, 0.09, d, 0xffffff, topMat)
      detail.block(cx, f.y + 0.4, cz, w - 0.16, 0.76, d - 0.16, 0xe8dfd0, pbr.champagneLimestone)
      // Folded apparel stacks on display table
      for (const [dx, col] of [
        [-0.65, 0x3b4858],
        [0, 0xd8c3a2],
        [0.65, 0x9b5442],
      ] as const) {
        detail.block(cx + dx, f.y + 0.94, cz, 0.42, 0.12, 0.56, col, pbr.champagneLimestone)
      }
    } else if (f.kind === 'beamsVitrine') {
      // Honey-oak vitrine base + glowing glass showcase cube (3f_lucua_east_beams_facade.jpg)
      detail.block(cx, f.y + 0.36, cz, w, 0.72, d, 0xffffff, pbr.warmOak)
      detail.block(cx, f.y + 0.88, cz, w - 0.04, 0.32, d - 0.04, 0xbcd6e0, pbr.clearGlass)
      detail.block(cx, f.y + 0.74, cz, w - 0.14, 0.03, d - 0.14, 0xfff1d2, glow)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          detail.block(cx + sx * (w / 2 - 0.03), f.y + 0.88, cz + sz * (d / 2 - 0.03), 0.04, 0.34, 0.04, 0xffffff, pbr.brushedBronze)
        }
      }
    } else if (f.kind === 'relaquaVanity') {
      // Freestanding Hollywood-lit vertical vanity mirror pod + frosted glass side divider (4f_lucua_east_relaqua.jpg)
      detail.block(cx, f.y + 0.44, cz, 0.58, 0.88, 0.24, 0xf7f7f5, pbr.matteWhiteCeiling)
      detail.block(cx, f.y + 0.06, cz, 0.62, 0.12, 0.28, 0xffffff, pbr.brushedAluminum)
      // Tall mirror panel framed by glowing vertical Hollywood light strips
      detail.block(cx, f.y + 1.52, cz + 0.03, 0.54, 1.28, 0.08, 0xdce4ea, steel)
      for (const s of [-1, 1]) {
        detail.block(cx + s * 0.29, f.y + 1.52, cz, 0.045, 1.3, 0.06, 0xfff8ea, glow)
      }
      // Twin cantilevered white cosmetic shelves facing north (-Z)
      detail.block(cx, f.y + 0.86, cz - 0.2, 0.58, 0.04, 0.28, 0xf9f9f7, pbr.matteWhiteCeiling)
      detail.block(cx, f.y + 1.18, cz - 0.15, 0.54, 0.035, 0.18, 0xf9f9f7, pbr.matteWhiteCeiling)
      // Slim frosted-glass privacy screen divider on the east side of each pod
      detail.block(cx + 0.52, f.y + 1.09, cz - 0.06, 0.04, 2.18, 0.46, 0xe8eff4, pbr.frostedGlass)
      detail.block(cx + 0.52, f.y + 1.09, cz - 0.29, 0.06, 2.18, 0.04, 0xffffff, pbr.brushedAluminum)
      detail.block(cx + 0.52, f.y + 1.09, cz + 0.17, 0.06, 2.18, 0.04, 0xffffff, pbr.brushedAluminum)
    } else if (f.kind === 'relaquaCounter') {
      detail.block(cx, f.y + 0.46, cz, w, 0.92, d, 0xf7f6f2, pbr.matteWhiteCeiling)
      detail.block(cx, f.y + 0.94, cz, w + 0.06, 0.05, d + 0.06, 0xffffff, pbr.champagneLimestone)
      detail.block(cx, f.y + 0.08, cz, w - 0.04, 0.16, d - 0.04, 0x3b3835, pbr.darkCharcoalFrame)
    } else if (f.kind === 'afternoonBanquette') {
      // Blush pink continuous banquette seating (5f_lucua_east_afternoon_tea.jpg)
      detail.block(cx, f.y + 0.2, cz, w, 0.4, d - 0.1, 0x6e4b30, pbr.warmOak)
      detail.block(cx, f.y + 0.46, cz - 0.04, w, 0.16, d - 0.04, 0xf2b7ad, pbr.champagneLimestone)
      detail.block(cx, f.y + 0.78, cz + d / 2 - 0.12, w, 0.52, 0.2, 0xeba99e, pbr.champagneLimestone)
    } else if (f.kind === 'afternoonTable') {
      // Warm honey-oak cafe table + chairs + pink floral vase
      detail.block(cx, f.y + 0.72, cz, w * 0.78, 0.06, d * 0.72, 0xffffff, pbr.warmOak)
      detail.block(cx, f.y + 0.36, cz, 0.12, 0.7, 0.12, 0x383430, pbr.darkCharcoalFrame)
      detail.block(cx, f.y + 0.038, cz, 0.5, 0.044, 0.5, 0x383430, pbr.darkCharcoalFrame)
      // Ceramic blush vase with flowers
      detail.block(cx, f.y + 0.84, cz, 0.11, 0.16, 0.11, 0xf0b2a8, pbr.champagneLimestone, 0, 0, 0, cylGeo)
      detail.dot(cx, f.y + 0.96, cz, 0.16, 0.12, 0.16, 0xe86b7a)
      // Flanking cafe chairs (4 grounded warm-oak legs + side stretchers seated on slate inlay)
      for (const sx of [-1, 1]) {
        const chX = cx + sx * (w * 0.44)
        detail.block(chX, f.y + 0.44, cz, 0.36, 0.06, 0.36, 0xffffff, pbr.warmOak)
        detail.block(chX + sx * 0.16, f.y + 0.66, cz, 0.05, 0.42, 0.36, 0xffffff, pbr.warmOak)
        for (const lx of [-0.14, 0.14]) {
          for (const lz of [-0.14, 0.14]) {
            detail.block(chX + lx, f.y + 0.216, cz + lz, 0.042, 0.404, 0.042, 0xffffff, pbr.warmOak)
          }
        }
        for (const lz of [-0.14, 0.14]) {
          detail.block(chX, f.y + 0.14, cz + lz, 0.24, 0.024, 0.024, 0xffffff, pbr.warmOak)
        }
      }
    } else if (f.kind === 'dieselTable') {
      // Signature lacquered crimson-red center display table inside DIESEL cave
      detail.block(cx, f.y + 0.46, cz, w, 0.92, d, 0xffffff, mats.crimsonLacquer)
      detail.block(cx, f.y + 0.06, cz, w + 0.06, 0.12, d + 0.06, 0x1d1e20, pbr.darkCharcoalFrame)
      for (const dz of [-0.55, 0.55]) {
        detail.block(cx, f.y + 0.98, cz + dz, 0.52, 0.12, 0.46, 0x2c3b4f, pbr.champagneLimestone)
      }
    } else if (f.kind === 'sanrioTower') {
      // Sage-green & light-oak 4-tier circular plush display tower (6f_lucua_east_sanrio_house_2026.jpg)
      const rad = Math.min(w, d)
      detail.block(cx, f.y + 0.26, cz, rad, 0.52, rad, 0x8db39a, pbr.champagneLimestone, 0, 0, 0, cylGeo)
      detail.block(cx, f.y + 1.08, cz, 0.24, 1.65, 0.24, 0xffffff, pbr.warmOak, 0, 0, 0, cylGeo)
      const plushCols = [0xf6b8cc, 0xffffff, 0x3b353c, 0xffe8a6, 0xb8e0f5]
      for (let t = 0; t < 4; t++) {
        const ty = f.y + 0.54 + t * 0.44
        const tr = rad * (1 - t * 0.12)
        detail.block(cx, ty, cz, tr, 0.06, tr, 0xf2e4cc, pbr.warmOak, 0, 0, 0, cylGeo)
        for (let a = 0; a < 6; a++) {
          const ang = (a * pi) / 3 + t * 0.45
          const pr = tr * 0.34
          detail.dot(
            cx + Math.cos(ang) * pr,
            ty + 0.16,
            cz + Math.sin(ang) * pr,
            0.22,
            0.24,
            0.22,
            plushCols[(a + t) % plushCols.length],
          )
        }
      }
    } else if (f.kind === 'sanrioPedestal') {
      // Soft pink cylindrical pedestal topped with iconic white character & red bowtie silhouette
      const rad = Math.min(w, d)
      detail.block(cx, f.y + 0.38, cz, rad, 0.76, rad, 0xf6c6d6, pbr.champagneLimestone, 0, 0, 0, cylGeo)
      detail.block(cx, f.y + 0.77, cz, rad + 0.04, 0.04, rad + 0.04, 0xffe4ee, pbr.matteWhiteCeiling, 0, 0, 0, cylGeo)
      // Cute white seated character sculpture + crimson bow
      detail.dot(cx, f.y + 0.98, cz, 0.44, 0.4, 0.4, 0xfcfcfc)
      detail.dot(cx, f.y + 1.32, cz, 0.52, 0.44, 0.46, 0xfcfcfc)
      for (const sz of [-0.26, 0.26]) {
        detail.dot(cx, f.y + 1.46, cz + sz, 0.14, 0.32, 0.14, 0x26262a)
      }
      detail.block(cx + 0.22, f.y + 1.1, cz, 0.08, 0.12, 0.22, 0xd82430, mats.crimsonLacquer)
    } else if (f.kind === 'plazaTable') {
      // Bright PLAZA white-and-magenta cosmetics & snacks island display table
      detail.block(cx, f.y + 0.46, cz, w, 0.92, d, 0xfcfafb, pbr.matteWhiteCeiling)
      detail.block(cx, f.y + 0.94, cz, w + 0.04, 0.06, d + 0.04, 0xe42874, pbr.champagneLimestone)
      const colors = [0xff7eb3, 0xffd166, 0x72c8f4, 0xa8e08e, 0xf4986a]
      for (let i = 0; i < 5; i++) {
        const px = cx + ((i - 2) * (w - 0.5)) / 4.5
        detail.block(px, f.y + 1.06, cz, 0.34, 0.18, 0.42, colors[i], pbr.champagneLimestone)
      }
    }
  }
}

// ----------------------------------------------------------------------------
// 6. Signature Hero Architectural Landmarks (3F BEAMS, 4F RELAQUA,
//    5F DIESEL Cave & Afternoon Tea, 6F sanrio house & PLAZA)
// ----------------------------------------------------------------------------

function build3fBeamsLandmark(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getEastMats()
  const y = 12
  // Multi-tone beige/ivory mosaic stone floor inside BEAMS walk-in court
  main.block(30.4, y + 0.011, -90.6, 12.36, 0.004, 6.76, 0xffffff, mats.beamsMosaic)
  // Full-width luminous frosted-glass entrance ceiling soffit grid (3f_lucua_east_beams_facade.jpg)
  main.block(30.4, 14.68, -90.6, 12.36, 0.05, 6.6, 0xfff8e6, glow)
  for (let x = 24.4; x <= 36.4; x += 2.4) {
    main.block(x, 14.64, -90.6, 0.08, 0.08, 6.6, 0xffffff, pbr.brushedBronze)
  }
  for (const z of [-93.8, -91.6, -89.4, -87.4]) {
    main.block(30.4, 14.64, z, 12.36, 0.08, 0.08, 0xffffff, pbr.brushedBronze)
  }
  // Iconic champagne-sand paneled portal header spanning BEAMS entrance (z = -87.35)
  main.block(30.4, 14.42, -87.35, 12.5, 0.62, 0.24, 0xcbb792, pbr.champagneLimestone)
  for (const x of [24.3, 27.6, 33.2, 36.5]) {
    main.block(x, 14.42, -87.22, 0.06, 0.6, 0.04, 0xffffff, pbr.brushedBronze)
  }
  atlas.stamp('hero-beams-portal', 30.4, 14.42, -87.19, 0)

  // Warm beige upholstered circular ottoman (collided via 3f-beams-ottoman) & table-top mannequins
  detail.block(26.1, y + 0.24, -89.0, 1.2, 0.48, 1.2, 0xd8cab2, pbr.champagneLimestone, 0, 0, 0, cylGeo)
  for (const [mx, mz, dressCol] of [
    [28.0, -91.0, 0x263954],
    [32.8, -91.0, 0xe85a2c],
  ] as const) {
    detail.block(mx, y + 1.28, mz, 0.34, 0.72, 0.22, dressCol, pbr.champagneLimestone)
    detail.dot(mx, y + 1.76, mz, 0.2, 0.24, 0.2, 0xf2e4cc)
  }
}

function build4fRelaquaLandmark(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getEastMats()
  const y = 15
  // Glossy white 400mm grid tile floor inlay across RELAQUA lounge
  main.block(106.4, y + 0.011, -61.45, 18.2, 0.004, 5.4, 0xffffff, mats.relaquaWhiteGrid)
  // Lush vertical living green wall on west entrance flank (x∈[96.0, 97.2], z∈[-64.0, -59.0])
  main.block(96.6, y + 1.35, -61.5, 1.16, 2.7, 4.96, 0xffffff, mats.relaquaGreenWall)
  // Brushed dark-bronze projecting RELAQUA fascia band mounted cleanly proud of living green wall
  main.block(97.29, y + 2.26, -61.5, 0.2, 0.5, 3.8, 0x352b24, pbr.darkCharcoalFrame)
  atlas.stamp('hero-relaqua-fascia', 97.42, y + 2.26, -61.5, halfPi)
  // North entrance sign facing corridor
  main.block(96.6, y + 2.26, -64.06, 1.2, 0.5, 0.14, 0x352b24, pbr.darkCharcoalFrame)
  atlas.stamp('hero-relaqua-north', 96.6, y + 2.26, -64.16, pi)

  // Sheer pleated dark-bronze floor-to-ceiling curtains along south glazed wall (z = -58.92)
  main.block(106.4, y + 1.36, -58.88, 17.8, 2.7, 0.04, 0x1a1d24, pbr.darkCharcoalFrame)
  main.block(106.4, y + 1.36, -58.96, 17.8, 2.7, 0.05, 0xffffff, mats.relaquaCurtain)
  for (let x = 97.6; x <= 115.0; x += 0.48) {
    detail.block(x, y + 1.36, -59.01, 0.09, 2.68, 0.07, 0x4b3c31, mats.relaquaCurtain)
  }
  // East end decorative bronze-framed mirror, floating touch-up ledge, twin warm sconces & lighting cove
  // (strictly inside collided 4f-relaqua-east-wall [115.54, 115.80] x [-64.4, -58.6])
  main.block(115.66, y + 1.36, -61.45, 0.1, 2.7, 5.4, 0xf6f5f0, pbr.matteWhiteCeiling)
  main.block(115.59, y + 0.07, -61.45, 0.03, 0.14, 5.36, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  detail.block(115.59, y + 1.58, -61.5, 0.04, 1.48, 3.16, 0xffffff, pbr.brushedBronze)
  detail.block(115.565, y + 1.58, -61.5, 0.01, 1.34, 3.02, 0xdce4ea, steel)
  detail.block(115.595, y + 2.34, -61.5, 0.03, 0.03, 3.12, 0xfff3d8, glow)
  detail.block(115.595, y + 0.82, -61.5, 0.03, 0.03, 3.12, 0xfff3d8, glow)
  detail.block(115.56, y + 0.74, -61.5, 0.09, 0.05, 3.16, 0xffffff, pbr.champagneLimestone)
  for (const sz of [-63.48, -59.52]) {
    detail.block(115.59, y + 1.58, sz, 0.03, 0.68, 0.14, 0xffffff, pbr.brushedBronze)
    detail.block(115.555, y + 1.58, sz, 0.06, 0.54, 0.06, 0xfff2d2, glow, 0, 0, 0, cylGeo)
    detail.block(115.555, y + 1.87, sz, 0.07, 0.04, 0.07, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
    detail.block(115.555, y + 1.29, sz, 0.07, 0.04, 0.07, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
  }
  main.block(115.55, 17.66, -61.45, 0.06, 0.04, 4.9, 0xfff2d6, glow)
  main.block(106.4, 17.66, -59.1, 17.6, 0.04, 0.08, 0xfff2d6, glow)
}

function build5fAfternoonTeaLandmark(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getEastMats()
  const y = 18
  // Dark charcoal slate floor inlay across cafe seating area
  main.block(37.9, y + 0.011, -57.7, 12.4, 0.004, 10.4, 0xffffff, mats.charcoalSlate)
  // Continuous herringbone medium-oak upper valance fascia (5f_lucua_east_afternoon_tea.jpg)
  main.block(37.9, 21.12, -52.52, 12.6, 0.84, 0.22, 0xffffff, mats.afternoonHerringbone)
  main.block(37.9, 21.12, -62.78, 12.6, 0.84, 0.22, 0xffffff, mats.afternoonHerringbone)
  main.block(44.1, 21.12, -57.65, 0.22, 0.84, 10.4, 0xffffff, mats.afternoonHerringbone)
  // Cafe entrance header facing north corridor
  atlas.stamp('hero-afternoon-tea', 37.9, 21.12, -62.92, pi)
  // Dressed west storefront on 5f-afternoon-tea-core (x=26.8) greeting Toki-no-Hiroba 5F East portal
  main.block(26.76, 21.12, -59.3, 0.075, 0.84, 6.94, 0xffffff, mats.afternoonHerringbone)
  atlas.stamp('hero-afternoon-tea-west', 26.69, 21.12, -59.3, -halfPi)
  main.block(26.77, 20.68, -59.3, 0.04, 0.03, 6.72, 0xfff1d4, glow)
  main.block(26.765, y + 0.36, -59.3, 0.065, 0.72, 6.92, 0xffffff, pbr.warmOak)
  main.block(26.72, y + 0.07, -59.3, 0.02, 0.14, 6.9, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  detail.block(26.75, y + 0.74, -59.3, 0.09, 0.04, 6.94, 0xffffff, pbr.brushedBronze)
  for (const pz of [-62.66, -59.3, -55.94]) {
    main.block(26.755, y + 1.72, pz, 0.08, 1.92, 0.14, 0xffffff, pbr.brushedBronze)
  }
  for (const bz of [-60.98, -57.62]) {
    main.block(26.815, y + 1.71, bz, 0.03, 1.88, 3.1, 0xf8ecda, glow)
    main.block(26.735, y + 1.71, bz, 0.02, 1.88, 3.1, 0xb4d0da, pbr.clearGlass)
    detail.block(26.775, y + 1.34, bz, 0.05, 0.04, 2.86, 0xffffff, pbr.warmOak)
    detail.block(26.775, y + 2.12, bz, 0.04, 0.04, 2.86, 0xffffff, pbr.warmOak)
    for (const dz of [-0.92, 0, 0.92]) {
      detail.block(
        26.775,
        y + 1.44,
        bz + dz,
        0.04,
        0.16,
        0.24,
        dz === 0 ? 0xf2b7ad : 0xfff8ef,
        pbr.champagneLimestone,
      )
      detail.dot(26.775, y + 1.56, bz + dz, 0.04, 0.12, 0.16, dz === 0 ? 0xe86b7a : 0xd9a86c)
    }
  }
  // Warm glass globe sconce pendants along the south Great Roof windows
  for (const gx of [33.5, 37.9, 42.3]) {
    detail.pipe(gx, 20.72, -52.75, gx, 20.28, -52.75, 0.024, OSC_PALETTE.darkCharcoal, steel)
    detail.dot(gx, 20.16, -52.75, 0.26, 0.26, 0.26, 0xfff0cc, glow)
  }
  // 2 glowing golden lattice orb chandeliers suspended cleanly above head height (bottom >= 2.18 m above 5F)
  for (const [cx, cz] of [
    [35.2, -57.4],
    [40.4, -57.4],
  ] as const) {
    detail.pipe(cx, 21.56, cz, cx, 20.88, cz, 0.025, 0x8e6f44, steel)
    detail.dot(cx, 20.54, cz, 0.72, 0.72, 0.72, 0xffe4aa, glow)
    detail.block(cx, 20.54, cz, 0.78, 0.05, 0.78, 0xffffff, pbr.brushedBronze)
  }
  // Low cream-and-oak privacy partition divider (matched to collided 5f-aft-divider [36.35,42.25]x[-57.5,-57.2])
  detail.block(39.3, y + 0.56, -57.35, 5.8, 1.12, 0.14, 0xf4efe4, pbr.champagneLimestone)
  detail.block(39.3, y + 1.14, -57.35, 5.86, 0.06, 0.18, 0xffffff, pbr.warmOak)
}

function build5fDieselLandmark(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getEastMats()
  const y = 18
  // Sculpted rough-stucco grey concrete cave portal (5f_lucua_east_diesel_corridor.jpg)
  // Recessed vitrine back wall (x ∈ [107.2, 115.55], leaving a real 1.16 m deep vitrine cave x ∈ [106.04, 107.2])
  main.block(111.38, y + 1.76, -57.65, 8.35, 3.52, 10.2, 0xffffff, mats.dieselStucco)
  // Thick sculpted cave surround wall strictly inside x0=105.6 collision box (x ∈ [105.60, 106.04])
  main.block(105.82, y + 0.29, -57.65, 0.44, 0.58, 10.2, 0xffffff, mats.dieselStucco) // lower cave sill
  main.block(105.82, y + 3.12, -57.65, 0.44, 0.8, 10.2, 0xffffff, mats.dieselStucco) // upper cave lintel
  main.block(105.82, y + 1.76, -52.95, 0.44, 3.52, 0.88, 0xffffff, mats.dieselStucco) // south cave cheek
  main.block(105.82, y + 1.76, -62.35, 0.44, 3.52, 0.88, 0xffffff, mats.dieselStucco) // center divider pier
  // Recessed cave floor & soffit + clear vitrine glazing + overhead showcase wash
  main.block(106.62, y + 0.29, -57.65, 1.16, 0.58, 8.52, 0xffffff, mats.dieselStucco)
  main.block(106.62, y + 3.12, -57.65, 1.16, 0.8, 8.52, 0xffffff, mats.dieselStucco)
  main.block(105.92, y + 1.65, -57.65, 0.03, 2.14, 8.5, 0xb6d0da, pbr.clearGlass)
  main.block(106.56, y + 2.68, -57.65, 0.28, 0.04, 8.2, 0xfffcf4, glow)
  // Glowing crimson-red rounded-rect DIESEL / FOR SUCCESSFUL LIVING sign mounted on recessed cave wall!
  atlas.stamp('hero-diesel-red', 107.14, y + 2.02, -59.5, -halfPi)
  // 3 rough-cast grey concrete display plinths + 2 fashion mannequins inside the recessed vitrine cave
  for (const pz of [-60.9, -59.6, -58.3]) {
    detail.block(106.58, y + 1.06, pz, 0.54, 0.96, 0.66, 0xffffff, mats.dieselStucco)
    detail.block(106.58, y + 1.64, pz, 0.22, 0.18, 0.26, 0x3b2c22, pbr.walnut)
  }
  for (const [mz, outfitCol] of [
    [-56.2, 0x8e4b2b],
    [-54.8, 0x455a74],
  ] as const) {
    detail.block(106.58, y + 1.32, mz, 0.26, 1.48, 0.34, outfitCol, pbr.champagneLimestone)
    detail.dot(106.58, y + 2.16, mz, 0.2, 0.22, 0.2, 0xe8dcc8)
  }
  // North open walk-in concrete cave doorway (z ∈ [-70.2, -62.8], x ∈ [105.60, 106.04])
  main.block(105.82, y + 3.12, -66.5, 0.44, 0.8, 7.4, 0xffffff, mats.dieselStucco)
  main.block(105.82, y + 1.76, -69.95, 0.44, 3.52, 0.52, 0xffffff, mats.dieselStucco)
  // Crisp matte-black DIESEL stencil on the sculpted concrete lintel above doorway
  atlas.stamp('hero-diesel-stencil', 105.57, y + 3.12, -68.0, -halfPi)
  // Walk-in interior: full-ceiling luminous white lightboxes & matte dark-steel grid rear wall
  main.block(109.9, 21.48, -66.5, 7.6, 0.05, 6.8, 0xfcfdfa, glow)
  main.block(114.68, y + 1.76, -66.5, 1.68, 3.52, 7.3, 0x35373b, pbr.darkCharcoalFrame)
  for (let z = -69.6; z <= -63.4; z += 1.0) {
    detail.block(113.8, y + 1.76, z, 0.04, 3.4, 0.04, 0xffffff, pbr.brushedAluminum)
  }
  // Brushed-steel denim garment rack along the interior north wall
  detail.pipe(107.2, y + 1.52, -69.5, 113.0, y + 1.52, -69.5, 0.04, 0xffffff, pbr.brushedAluminum)
  for (let x = 107.6; x <= 112.6; x += 0.55) {
    detail.block(x, y + 1.02, -69.5, 0.24, 0.88, 0.16, x % 1.1 < 0.55 ? 0x354962 : 0x26292e, pbr.champagneLimestone)
  }
}

function build6fSanrioAndPlazaLandmarks(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getEastMats()
  const y = 22
  // 1. sanrio house 2026 (x ∈ [23.2, 31.4], z ∈ [-78.8, -68.2])
  // Pastel pink-and-white striped ceiling panel strictly inside sanrio house footprint (stops behind x=31.15 valance)
  main.block(27.195, 25.18, -73.5, 7.89, 0.06, 10.5, 0xffffff, mats.sanrioStripes)
  // Lilac ceiling accent beam & warm spotlights
  detail.block(27.195, 25.06, -73.5, 0.28, 0.18, 10.3, 0x7e6499, pbr.champagneLimestone)
  // Arched pastel-pink portal valance facing east into 6F corridor (x = 31.25), sealed flush to 25.28 ceiling
  main.block(31.25, 24.85, -73.5, 0.2, 0.86, 10.5, 0xf6ccd8, pbr.champagneLimestone)
  for (const pz of [-78.6, -68.4]) {
    main.block(31.25, y + 1.64, pz, 0.24, 3.28, 0.36, 0xf6ccd8, pbr.champagneLimestone)
  }
  atlas.stamp('hero-sanrio-portal', 31.38, 24.82, -73.5, halfPi)
  // Heart-accent wall display & pastel shelving flush on back wall (x = 23.22, hearts above head height)
  detail.block(23.24, y + 1.2, -73.5, 0.06, 2.2, 9.4, 0xfdf5f8, pbr.matteWhiteCeiling)
  for (const hz of [-76.2, -70.8]) {
    detail.dot(23.28, y + 2.45, hz, 0.08, 0.78, 0.78, 0xd83254)
    detail.dot(23.31, y + 2.45, hz, 0.05, 0.6, 0.6, 0xfff5f8)
  }

  // 2. PLAZA SW Corner Flagship (x ∈ [25.0, 40.8], z ∈ [-64.4, -57.2])
  // Iconic bright magenta-pink & crisp white overhead portal beam sealed flush to 25.28 ceiling along z = -64.35
  main.block(32.9, 24.85, -64.35, 15.8, 0.86, 0.24, 0xe42874, pbr.champagneLimestone)
  main.block(32.9, 24.38, -64.35, 15.8, 0.08, 0.28, 0xffffff, pbr.matteWhiteCeiling)
  atlas.stamp('hero-plaza-portal', 32.9, 24.82, -64.5, pi)
  // Luminous white PLAZA entrance soffit glow strips
  for (const sx of [27.5, 32.9, 38.3]) {
    detail.block(sx, 25.18, -60.8, 1.4, 0.04, 6.2, 0xfffcf8, glow)
  }
}

// ----------------------------------------------------------------------------
// 7. Floor 2F Interior Completion (ZERO overlap with existing layout.ts /
//    stationLeases / lucuaLayout.ts / carillon.ts!)
// ----------------------------------------------------------------------------

function build2fCompletion(scene: T.Scene, atlas2f: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const mats = getEastMats()
  const mainGroup = new T.Group()
  mainGroup.name = 'LUCUA East 2F Interior Completion'
  const detailGroup = new T.Group()
  detailGroup.name = 'LUCUA East 2F Interior Details'
  scene.add(mainGroup, detailGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)

  // Register 2F packed atlas panels
  atlas2f
    .addPanel(
      '2f-carillon-lucua-e',
      4.4,
      0.56,
      (c, w, h) => {
        // Illuminated frosted-white LUCUA header facing Carillon Plaza (2f_lucua_east_starbucks_portal.jpg)
        c.fillStyle = '#f8fbfa'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#d4e2e0'
        c.lineWidth = 4
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, 'L U C U A', w * 0.34, h * 0.53, h * 0.56, '#c8164c', 780, 'center', w * 0.54)
        label(c, '2F  ·  3F–6F ESCALATOR ↑', w * 0.78, h * 0.53, h * 0.26, '#383436', 640, 'center', w * 0.38)
      },
      { texts: ['LUCUA', '2F'] },
    )
    .addPanel(
      '2f-carillon-lucua-w',
      4.4,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#f8fbfa'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#21483b'
        c.fillRect(0, 0, w * 0.42, h)
        label(c, 'STARBUCKS', w * 0.21, h * 0.4, h * 0.36, '#ffffff', 780, 'center', w * 0.38)
        label(c, 'TEA & CAFÉ', w * 0.21, h * 0.76, h * 0.22, '#d6eadf', 620, 'center', w * 0.38)
        label(c, 'カリヨン広場 · 阪急電車 →', w * 0.71, h * 0.4, h * 0.3, '#222428', 700, 'center', w * 0.52)
        label(c, 'Carillon Plaza · Hankyu', w * 0.71, h * 0.76, h * 0.21, '#585450', 540, 'center', w * 0.52)
      },
      { texts: ['STARBUCKS TEA & CAFÉ', 'Carillon Plaza'] },
    )
    .addPanel(
      '2f-nw-lululemon',
      3.8,
      0.48,
      (c, w, h) => {
        c.fillStyle = '#f8f5ef'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#b63442'
        c.fillRect(0, 0, w, Math.max(4, Math.round(h * 0.08)))
        label(c, 'lululemon · LUCUA 2F', w * 0.5, h * 0.42, h * 0.38, '#242022', 740, 'center', w * 0.88)
        label(c, 'アトリウム側エレベーター (2F–6F) · PAPABUBBLE · BYREDO', w * 0.5, h * 0.78, h * 0.19, '#625852', 560, 'center', w * 0.92)
      },
      { texts: ['lululemon', 'PAPABUBBLE', 'BYREDO'] },
    )
    .addPanel(
      '2f-concourse-west',
      3.6,
      0.46,
      (c, w, h) => {
        drawOscFascia(c, w, h, {
          title: 'ROKU OSAKA · CLANE · Ameri VINTAGE',
          sub: 'BYREDO · PAPABUBBLE · 3F–6F ESCALATOR →',
          bg: '#f5f0e6',
          fg: '#262321',
          subColor: '#6d5e4e',
          accent: '#c8346a',
        })
      },
      { texts: ['ROKU OSAKA', 'CLANE', 'Ameri VINTAGE'] },
    )
    .addPanel(
      '2f-concourse-east',
      3.6,
      0.46,
      (c, w, h) => {
        drawOscFascia(c, w, h, {
          title: 'MAISON SPECIAL · FRAY I.D · Mila Owen',
          sub: 'STARBUCKS TEA & CAFÉ · CARILLON PLAZA →',
          bg: '#f5f0e6',
          fg: '#262321',
          subColor: '#6d5e4e',
          accent: '#c8346a',
        })
      },
      { texts: ['MAISON SPECIAL', 'FRAY I.D', 'Mila Owen'] },
    )
    .addPanel(
      'esc-west2to3-up',
      2.4,
      0.44,
      (c, w, h) => drawEscalatorBlade(c, w, h, '3F', 'BEAMS・ファッション・4F–6F', '3F BEAMS · Fashion · 4F–6F', 'up'),
      { texts: ['3F', 'BEAMS'] },
    )
    .addPanel(
      'esc-west2to3-low-back',
      2.4,
      0.44,
      (c, w, h) => drawEscalatorBlade(c, w, h, '2F', 'アトリウム広場・lululemon', '2F Atrium Plaza · lululemon', 'down'),
      { texts: ['2F', 'lululemon'] },
    )
    .addPanel(
      'esc-east2to3-up',
      2.4,
      0.44,
      (c, w, h) => drawEscalatorBlade(c, w, h, '3F', 'JOURNAL STANDARD・4F–6F', '3F JOURNAL STANDARD · 4F–6F', 'up'),
      { texts: ['3F', 'JOURNAL STANDARD'] },
    )
    .addPanel(
      'esc-east2to3-low-back',
      2.4,
      0.44,
      (c, w, h) => drawEscalatorBlade(c, w, h, '2F', 'カリヨン広場・Starbucks Tea', '2F Carillon · Starbucks Tea', 'down'),
      { texts: ['2F', 'Starbucks Tea'] },
    )

  // Warm ivory porcelain corridor inlay runner along the main 2F north walkway (z ∈ [-76.35, -73.45])
  // Strictly clear of lucuaFacing (z=-76.61), 1F->2F & 2F->3F escalator wells (z>=-73.12), and carillon!
  main.block(68.6, LUCUA_EAST_2F_Y + 0.011, -74.9, 89.2, 0.004, 2.86, 0xffffff, mats.ivoryPorcelain)
  for (const z of [-76.34, -73.46]) {
    detail.block(68.6, LUCUA_EAST_2F_Y + 0.014, z, 89.2, 0.004, 0.04, 0xffffff, pbr.brushedBronze)
  }

  // Illuminated frosted-white LUCUA portal header inside east Carillon throat (x = 114.6, z = -73.08, y = 9.75)
  // Strictly clear of carillon.ts (x=126.92), midoBank (z=-75.683), and Starbucks wall (z=-70.24)
  main.block(114.6, 9.75, -73.08, 0.22, 0.64, 4.6, 0xf8fbfa, glow)
  main.block(114.6, 10.1, -73.08, 0.26, 0.06, 4.68, 0xffffff, pbr.brushedAluminum)
  main.block(114.6, 9.4, -73.08, 0.26, 0.06, 4.68, 0xffffff, pbr.brushedAluminum)
  for (const rz of [-74.8, -71.36]) {
    detail.block(114.6, 10.58, rz, 0.04, 0.96, 0.04, 0xffffff, pbr.brushedAluminum)
  }
  atlas2f.stamp('2f-carillon-lucua-e', 114.74, 9.75, -73.08, halfPi)
  atlas2f.stamp('2f-carillon-lucua-w', 114.46, 9.75, -73.08, -halfPi)

  // NW lululemon & lucuaEastAtrium lift approach suspended frosted header (x = 28.0, z = -95.8, y = 9.85)
  main.block(28.0, 9.85, -95.8, 3.92, 0.56, 0.14, 0xf7f4ec, pbr.champagneLimestone)
  for (const rx of [26.5, 29.5]) {
    detail.block(rx, 10.65, -95.8, 0.036, 1.05, 0.036, 0xffffff, pbr.brushedAluminum)
  }
  atlas2f.stamp('2f-nw-lululemon', 28.0, 9.85, -95.71, 0)
  atlas2f.stamp('2f-nw-lululemon', 28.0, 9.85, -95.89, pi)

  // Sleek suspended 2F tenant wayfinding blades along the main aisle (y = 9.85, well clear of ceiling & walkers)
  for (const [bx, panelId] of [
    [32.5, '2f-concourse-west'],
    [97.5, '2f-concourse-east'],
  ] as const) {
    main.block(bx, 9.85, -74.9, 0.12, 0.52, 3.7, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    for (const rz of [-76.2, -73.6]) {
      detail.block(bx, 10.56, rz, 0.032, 0.92, 0.032, 0xffffff, pbr.brushedAluminum)
    }
    atlas2f.stamp(panelId, bx + 0.078, 9.85, -74.9, halfPi)
    atlas2f.stamp(panelId, bx - 0.078, 9.85, -74.9, -halfPi)
  }

  // Note: 2F->3F escalator well aprons & lower blades are attached in main orchestration so
  // both lower (2F) and upper (3F) atlases stay cleanly synchronized.
  return { mainGroup, detailGroup, main, detail }
}

// ----------------------------------------------------------------------------
// 8. Main Export: lucuaEastMidArt(scene)
// ----------------------------------------------------------------------------

export function lucuaEastMidArt(scene: T.Scene): (p: Pos) => void {
  const pbr = oscRetailPbr()
  const updaters: ((p: Pos) => void)[] = []

  // Create 1 packed OscSignAtlas per floor (2F, 3F, 4F, 5F, 6F)
  const atlas2f = new OscSignAtlas({ name: 'LUCUA East 2F Atlas', pxPerMeter: 170 })
  const atlases: Record<LucuaEastFloorY, OscSignAtlas> = {
    12: new OscSignAtlas({ name: 'LUCUA East 3F Atlas', pxPerMeter: 165 }),
    15: new OscSignAtlas({ name: 'LUCUA East 4F Atlas', pxPerMeter: 165 }),
    18: new OscSignAtlas({ name: 'LUCUA East 5F Atlas', pxPerMeter: 160 }),
    22: new OscSignAtlas({ name: 'LUCUA East 6F Atlas', pxPerMeter: 160 }),
  }

  // Pre-register hero landmark signage panels on each floor's atlas
  atlases[12]
    .addPanel(
      'hero-beams-portal',
      6.4,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#cbb792'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#9a825c'
        c.lineWidth = 4
        c.strokeRect(4, 4, w - 8, h - 8)
        c.shadowColor = 'rgba(255, 252, 236, 0.95)'
        c.shadowBlur = 16
        label(c, 'B E A M S', w * 0.5, h * 0.53, h * 0.62, '#fffef8', 800, 'center', w * 0.86)
        c.shadowBlur = 0
      },
      { texts: ['BEAMS'] },
    )
    .addPanel(
      'portal-3f-sky',
      2.6,
      0.38,
      (c, w, h) => drawPortalBanner(c, w, h, '3F 東側空中連廊・JR連絡橋口', '3F Sky Corridor · JR Bridge Gate', '3F', '#2f6e9e'),
      { texts: ['3F Sky Corridor', 'JR Bridge Gate'] },
    )
    .addPanel(
      'portal-3f-atrium',
      2.6,
      0.38,
      (c, w, h) => drawPortalBanner(c, w, h, '中央エレベーター・LUCUA 1100', 'Atrium Lift · LUCUA 1100 3F', '3F', '#c8346a'),
      { texts: ['Atrium Lift', 'LUCUA 1100'] },
    )
    .addPanel(
      'guide-3f',
      2.2,
      1.3,
      (c, w, h) =>
        drawFloorGuideBoard(c, w, h, '3F', 'SELECT SHOPS & CONTEMPORARY FASHION', [
          'BEAMS (NW)',
          'JOURNAL STANDARD (E)',
          'STUDIOUS WOMENS',
          "FREAK'S STORE",
          'LACOSTE',
          'ADAM ET ROPÉ',
          'PAUL & JOE',
          'agete · HIROB',
        ]),
      { texts: ['LUCUA 3F', 'BEAMS', 'JOURNAL STANDARD'] },
    )

  atlases[15]
    .addPanel(
      'hero-relaqua-fascia',
      3.4,
      0.42,
      (c, w, h) => {
        c.fillStyle = '#342a23'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#b49464'
        c.fillRect(0, h - 4, w, 4)
        label(c, 'R E L A Q U A', w * 0.5, h * 0.44, h * 0.46, '#e6d0a8', 600, 'center', w * 0.86)
        label(c, "WOMEN'S POWDER & RELAXATION LOUNGE", w * 0.5, h * 0.8, h * 0.17, '#c2ab86', 540, 'center', w * 0.9)
      },
      { texts: ['RELAQUA'] },
    )
    .addPanel(
      'hero-relaqua-north',
      1.12,
      0.42,
      (c, w, h) => {
        c.fillStyle = '#342a23'
        c.fillRect(0, 0, w, h)
        label(c, 'RELAQUA', w * 0.5, h * 0.52, h * 0.42, '#e6d0a8', 650, 'center', w * 0.88)
      },
      { texts: ['RELAQUA'] },
    )
    .addPanel(
      'guide-4f',
      2.2,
      1.3,
      (c, w, h) =>
        drawFloorGuideBoard(c, w, h, '4F', 'REFINED FASHION & RELAQUA LOUNGE', [
          'TOMORROWLAND (NW)',
          'EDIFICE (E)',
          'RELAQUA Lounge (SE)',
          'IÉNA',
          'gelato pique',
          'DIANA',
          'SNIDEL HOME',
          'ete · Mucha',
        ]),
      { texts: ['LUCUA 4F', 'TOMORROWLAND', 'EDIFICE', 'RELAQUA'] },
    )

  atlases[18]
    .addPanel(
      'hero-diesel-red',
      2.4,
      1.26,
      (c, w, h) => {
        // Iconic glowing crimson-red rounded-rect DIESEL sign (5f_lucua_east_diesel_corridor.jpg)
        c.fillStyle = '#8e8b82'
        c.fillRect(0, 0, w, h)
        const r = Math.round(h * 0.14)
        c.fillStyle = '#d91826'
        c.beginPath()
        c.roundRect(10, 10, w - 20, h - 20, r)
        c.fill()
        c.strokeStyle = '#ff6b72'
        c.lineWidth = 6
        c.stroke()
        label(c, 'DIESEL', w * 0.5, h * 0.44, h * 0.48, '#ffffff', 880, 'center', w * 0.84)
        label(c, 'FOR SUCCESSFUL LIVING', w * 0.5, h * 0.78, h * 0.13, '#ffeef0', 760, 'center', w * 0.84)
      },
      { texts: ['DIESEL', 'FOR SUCCESSFUL LIVING'] },
    )
    .addPanel(
      'hero-diesel-stencil',
      2.2,
      0.52,
      (c, w, h) => {
        c.fillStyle = '#8e8b82'
        c.fillRect(0, 0, w, h)
        label(c, 'DIESEL', w * 0.5, h * 0.53, h * 0.62, '#18181a', 860, 'center', w * 0.86)
      },
      { texts: ['DIESEL'] },
    )
    .addPanel(
      'hero-afternoon-tea',
      5.2,
      0.66,
      (c, w, h) => {
        c.fillStyle = '#6e4a2f'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#f2b7ad'
        c.fillRect(0, h - 6, w, 6)
        label(c, 'Afternoon Tea  LOVE&TABLE', w * 0.5, h * 0.42, h * 0.42, '#fff8ef', 740, 'center', w * 0.9)
        label(c, 'HOMEMADE CREPES · PASTA · TOKI-NO-HIROBA VIEW', w * 0.5, h * 0.78, h * 0.2, '#f8d2ca', 580, 'center', w * 0.9)
      },
      { texts: ['Afternoon Tea LOVE&TABLE'] },
    )
    .addPanel(
      'hero-afternoon-tea-west',
      5.0,
      0.64,
      (c, w, h) => {
        c.fillStyle = '#6e4a2f'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#f2b7ad'
        c.fillRect(0, h - 6, w, 6)
        label(c, 'Afternoon Tea  LOVE&TABLE', w * 0.5, h * 0.42, h * 0.43, '#fff8ef', 740, 'center', w * 0.9)
        label(c, 'CREPES · PASTA · TEA SALON · LUCUA 5F', w * 0.5, h * 0.78, h * 0.21, '#f8d2ca', 600, 'center', w * 0.9)
      },
      { texts: ['Afternoon Tea LOVE&TABLE'] },
    )
    .addPanel(
      'portal-5f-toki',
      3.4,
      0.48,
      (c, w, h) => drawPortalBanner(c, w, h, '時空の広場・金時計・LUCUA 1100 5F', 'Toki-no-Hiroba Plaza · LUCUA 1100 5F', '5F', '#c88832'),
      { texts: ['Toki-no-Hiroba', 'LUCUA 1100 5F'] },
    )
    .addPanel(
      'guide-5f',
      2.2,
      1.3,
      (c, w, h) =>
        drawFloorGuideBoard(c, w, h, '5F', 'STREET CULTURE · CAFE · TOKI PLAZA', [
          'DIESEL (E)',
          'Afternoon Tea (SW)',
          'atmos · MOUSSY',
          'Vivienne Westwood',
          'HYSTERIC GLAMOUR',
          'Dr.Martens · UGG',
          'Zoff · NEW ERA',
          'DRESSTERIOR',
        ]),
      { texts: ['LUCUA 5F', 'DIESEL', 'Afternoon Tea'] },
    )

  atlases[22]
    .addPanel(
      'hero-sanrio-portal',
      5.2,
      0.62,
      (c, w, h) => {
        c.fillStyle = '#f6ccd8'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#8db39a'
        c.fillRect(0, 0, w, 6)
        c.fillRect(0, h - 6, w, 6)
        label(c, 'sanrio house', w * 0.5, h * 0.44, h * 0.48, '#5a3642', 800, 'center', w * 0.86)
        label(c, 'LUCUA 6F · NEW CHARACTER LIFESTYLE', w * 0.5, h * 0.79, h * 0.18, '#4e6c5a', 620, 'center', w * 0.88)
      },
      { texts: ['sanrio house'] },
    )
    .addPanel(
      'hero-plaza-portal',
      5.4,
      0.64,
      (c, w, h) => {
        c.fillStyle = '#e42874'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ffffff'
        c.fillRect(0, h - 6, w, 6)
        label(c, 'P L A Z A', w * 0.5, h * 0.44, h * 0.52, '#ffffff', 860, 'center', w * 0.82)
        label(c, 'LIFESTYLE · COSMETICS · IMPORTED SWEETS', w * 0.5, h * 0.8, h * 0.18, '#ffe0ec', 620, 'center', w * 0.88)
      },
      { texts: ['PLAZA'] },
    )
    .addPanel(
      'guide-6f',
      2.2,
      1.3,
      (c, w, h) =>
        drawFloorGuideBoard(c, w, h, '6F', 'PLAZA · SANRIO HOUSE · YOUNG FASHION', [
          'PLAZA (SW)',
          'sanrio house (W)',
          'LOWRYS FARM ET',
          'Matin Kim',
          'PEACH JOHN (E)',
          'MERCURYDUO (E)',
          'JILL by JILL STUART',
          'EMODA · SLY · MURUA',
        ]),
      { texts: ['LUCUA 6F', 'PLAZA', 'sanrio house'] },
    )

  // Register escalator directional blades on 3F–6F atlases (JP line 1, EN line 2; floor badge drawn on left)
  const escFloorLabels: Record<LucuaEastFloorY, readonly [jp: string, en: string]> = {
    12: ['ビームス・セレクトファッション', 'BEAMS · JOURNAL STANDARD'],
    15: ['トゥモローランド・リラクア', 'TOMORROWLAND · RELAQUA'],
    18: ['ディーゼル・時空の広場 入口', 'DIESEL · Toki-no-Hiroba'],
    22: ['プラザ・サンリオハウス', 'PLAZA · sanrio house'],
  }
  for (const e of lucuaEastMidEscalators) {
    const upAtlas = atlases[e.toY]
    const [upJp, upEn] = escFloorLabels[e.toY]
    const lowFloorCode = e.fromFloor
    const lowJp =
      e.fromY === 6 ? 'アトリウム・カリヨン広場' : escFloorLabels[e.fromY][0]
    const lowEn =
      e.fromY === 6 ? 'Atrium · Carillon Plaza' : escFloorLabels[e.fromY][1]

    if (e.fromY !== 6) {
      const lowAtlas = atlases[e.fromY]
      lowAtlas.addPanel(
        `esc-${e.id}-up`,
        2.4,
        0.44,
        (c, w, h) => drawEscalatorBlade(c, w, h, e.toFloor, upJp, upEn, 'up'),
        { texts: [e.toFloor, upEn] },
      )
      lowAtlas.addPanel(
        `esc-${e.id}-low-back`,
        2.4,
        0.44,
        (c, w, h) => drawEscalatorBlade(c, w, h, lowFloorCode, lowJp, lowEn, 'down'),
        { texts: [lowFloorCode] },
      )
    }
    upAtlas.addPanel(
      `esc-${e.id}-down`,
      2.4,
      0.44,
      (c, w, h) => drawEscalatorBlade(c, w, h, lowFloorCode, lowJp, lowEn, 'down'),
      { texts: [lowFloorCode, lowEn] },
    )
    upAtlas.addPanel(
      `esc-${e.id}-up-back`,
      2.4,
      0.44,
      (c, w, h) => drawEscalatorBlade(c, w, h, e.toFloor, upJp, upEn, 'up'),
      { texts: [e.toFloor] },
    )
  }

  // Build 2F interior completion first
  const floor2 = build2fCompletion(scene, atlas2f)

  // Prepare 3F–6F floor groups & batches
  const floorLayers = new Map<
    LucuaEastFloorY,
    { mainGroup: T.Group; detailGroup: T.Group; main: Batch; detail: Batch }
  >()
  for (const y of [12, 15, 18, 22] as const) {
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

    const floorShops = lucuaEastMidShops.filter((s) => s.y === y)
    registerShopPanels(atlases[y], floorShops)
  }

  // Build 3F–6F architecture, shops, fixtures, hero landmarks & portal headers
  for (const y of [12, 15, 18, 22] as const) {
    const { main, detail } = floorLayers.get(y)!
    const atlas = atlases[y]

    // Skip white ceiling over BEAMS luminous soffit (3F), DIESEL lightboxes (5F), sanrio striped ceiling (6F)
    const skipCeil: Bounds2D | undefined =
      y === 12
        ? { x0: 24.2, x1: 36.6, z0: -93.9, z1: -87.3 }
        : y === 18
          ? { x0: 105.8, x1: 113.7, z0: -70.0, z1: -63.0 }
          : y === 22
            ? { x0: 23.2, x1: 31.4, z0: -78.8, z1: -68.2 }
            : undefined

    buildFloorCorridorInlay(main, y)
    buildFloorCeilingAndLighting(main, detail, y, skipCeil)
    buildPerimeterWallsAndOverlooks(main, y)

    const floorShops = lucuaEastMidShops.filter((s) => s.y === y)
    for (const s of floorShops) {
      if (s.theme === 'diesel' || s.theme === 'relaqua') continue
      buildStandardShop(main, detail, atlas, s)
    }

    const floorFixtures = lucuaEastMidFixtures.filter((f) => f.y === y)
    buildSharedFixtures(main, detail, floorFixtures)

    if (y === 12) {
      build3fBeamsLandmark(main, detail, atlas)
      // Interior wayfinding headers over opened 3F portals (strictly inside envelope!)
      for (const [px, pz, rotY, panelId] of [
        [20.42, -67.7, halfPi, 'portal-3f-atrium'],
        [21.7, -65.58, pi, 'portal-3f-sky'],
        [49.2, -65.58, pi, 'portal-3f-sky'],
        [69.3, -58.78, pi, 'portal-3f-sky'],
        [86.0, -58.78, pi, 'portal-3f-sky'],
        [102.6, -58.78, pi, 'portal-3f-sky'],
      ] as const) {
        const isX = Math.abs(rotY) === halfPi
        main.block(px, 14.48, pz, isX ? 0.08 : 2.7, 0.44, isX ? 2.7 : 0.08, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
        atlas.stamp(panelId, px + (isX ? 0.055 : 0), 14.48, pz + (isX ? 0 : -0.055), rotY)
      }
      // Floor Guide directory board near Carillon Lift East Foyer (x = 115.62, z = -78.8)
      main.block(115.62, 13.45, -78.8, 0.08, 1.38, 2.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('guide-3f', 115.55, 13.45, -78.8, -halfPi)
    } else if (y === 15) {
      build4fRelaquaLandmark(main, detail, atlas)
      main.block(115.62, 16.45, -78.8, 0.08, 1.38, 2.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('guide-4f', 115.55, 16.45, -78.8, -halfPi)
    } else if (y === 18) {
      build5fAfternoonTeaLandmark(main, detail, atlas)
      build5fDieselLandmark(main, detail, atlas)
      // Interior Toki-no-Hiroba East Portal header facing inward (+X)
      main.block(20.42, 21.14, -58.5, 0.1, 0.56, 3.5, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('portal-5f-toki', 20.49, 21.14, -58.5, halfPi)
      main.block(115.62, 19.65, -78.8, 0.08, 1.38, 2.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('guide-5f', 115.55, 19.65, -78.8, -halfPi)
    } else {
      build6fSanrioAndPlazaLandmarks(main, detail, atlas)
      main.block(115.62, 23.65, -78.8, 0.08, 1.38, 2.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp('guide-6f', 115.55, 23.65, -78.8, -halfPi)
    }
  }

  // Attach all 8 paired escalator well aprons, upper-floor balustrades & directional blades
  for (const e of lucuaEastMidEscalators) {
    const lowerCeilY = e.fromY === 6 ? 11.06 : LUCUA_EAST_CEIL_Y[e.fromY]
    const lowerBatch = e.fromY === 6 ? floor2.main : floorLayers.get(e.fromY)!.main
    const lowerAtlas = e.fromY === 6 ? atlas2f : atlases[e.fromY]
    const upperLayer = floorLayers.get(e.toY)!
    buildEscalatorWellArchitecture(lowerBatch, upperLayer.main, e, lowerCeilY, e.toY, lowerAtlas, atlases[e.toY])
  }

  // Flush all batches & packed atlases (1 signage draw call per floor!) + attach per-floor culling
  floor2.main.finish(95)
  floor2.detail.finish(65)
  atlas2f.flush(floor2.mainGroup, 95)
  updaters.push(
    oscFloorVisibility({
      floorY: LUCUA_EAST_2F_Y,
      x0: 20,
      x1: 120,
      z0: -103.5,
      z1: -59.5,
      pad: 65,
      dy: 4.8,
      detailPad: 45,
      detailDy: 3.6,
    }).attach(floor2.mainGroup, floor2.detailGroup),
  )

  for (const y of [12, 15, 18, 22] as const) {
    const { mainGroup, detailGroup, main, detail } = floorLayers.get(y)!
    main.finish(95)
    detail.finish(65)
    atlases[y].flush(mainGroup, 95)
    updaters.push(
      oscFloorVisibility({
        floorY: y,
        x0: 20.0,
        x1: 116.0,
        z0: -103.5,
        z1: -52.0,
        pad: 65,
        dy: 4.8,
        detailPad: 45,
        detailDy: 3.6,
      }).attach(mainGroup, detailGroup),
    )
  }

  return (p: Pos) => {
    for (const update of updaters) update(p)
  }
}

export { ESCALATOR_Z }
