import * as T from 'three'
import { Batch, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
import type { Point, Pos } from '../../../../core/world.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import type { Ink } from '../../signage/index.ts'
import { oscFloorVisibility, oscRetailPbr, OscSignAtlas } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addPlenumBulkhead, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR } from '../../station/portalKit.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { upperEdge } from './barchicaLayout.ts'
import {
  INOGATE_6F_ESCALATOR_WELL,
  INOGATE_6F_SKY_GARDEN_SPLIT_X,
  INOGATE_6F_Y,
  inogate6fCeilingRing,
  inogate6fFixtures,
  inogateNorthZ,
  type Inogate6fFixtureSpec,
} from './inogate6fLayout.ts'

// ============================================================================
// Phase 1 — INOGATE Osaka 6F Sky Lobby, UMEKITA SCOPE, TSUTAYA BOOKSTORE &
// STARBUCKS, SHARE LOUNGE & 6F Sky Garden (y = 22 .. 28.5).
//
// 4K Rendering, VRAM & Contract Guarantees:
//   - Strictly 2 packed OscSignAtlas sheets (each <= 2048 x 1600, FrontSide,
//     <= 12% aspect error, 0 forbidden numbers 36-46 / 56-58, disposed cleanly
//     on resetArt() via oscSharedArt.ts liveAtlases).
//   - ZERO new WebGL shader programs: uses ONLY oscRetailPbr(), OscSignAtlas,
//     core/art.ts (solid, steel, glow), scene-shared greeneryKit(scene) winter
//     flora, and one FrontSide facade glass sharing pbr.clearGlass defines.
//   - ZERO DoubleSide on any signage, glass, facade, wall, ceiling or fixture.
//   - ZERO coplanar / z-fighting overlaps (strictly disjoint Y tiers, >= 0.025 m
//     proud graphic offsets, clean holes for 5F->6F ESCAホール & EV5 shaft).
//   - Strict oscFloorVisibility culling (main/detail near 6F; exterior glass
//     curtain wall + backlit east SHARE LOUNGE sign in atriumEdgeGroup visible
//     across Umeda / JR platforms / Wind Garden / Grand Green!).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const Y0 = INOGATE_6F_Y // 22.0
const FLOOR_INDOOR = Y0 + 0.02 // 22.020 walnut wood planks
const FLOOR_GARDEN = Y0 + 0.03 // 22.030 Sky Garden grooved timber deck
const FLOOR_CARPET = Y0 + 0.036 // 22.036 SHARE LOUNGE ROOM A/B dark carpet
const BASE_IN = FLOOR_INDOOR + 0.002 // 22.022 base of indoor fixtures
const BASE_SG = FLOOR_GARDEN + 0.002 // 22.032 base of Sky Garden fixtures
const CEIL_DARK_Y = 27.46
const CEIL_LOBBY_BACK_Y = 27.62
const ROOF_TOP_Y = 28.44

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const fineCylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 28)

// Single cached FrontSide exterior curtain-wall glass (opacity 0.20; shares
// identical WebGL shader program defines with oscRetailPbr().clearGlass -> 0 new shaders).
let facadeGlassMat: T.MeshStandardMaterial | null = null
function getFacadeGlass(): T.MeshStandardMaterial {
  if (!facadeGlassMat) {
    facadeGlassMat = new T.MeshStandardMaterial({
      name: 'INOGATE 6F Exterior Curtain Wall Glass',
      userData: { glazing: true },
      color: ARCH_GLASS_COLOR,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      roughness: 0.08,
      metalness: 0.46,
      side: T.FrontSide,
    })
  }
  return facadeGlassMat
}

onResetArt(() => {
  if (facadeGlassMat) {
    facadeGlassMat.dispose()
    facadeGlassMat = null
  }
})

// ----------------------------------------------------------------------------
// 1. Packed 6F Signage & Interactive Atlases (Strictly 2 Sheets <= 2048x1600)
// ----------------------------------------------------------------------------

function drawStarbucksCrest(c: Ink, w: number, h: number) {
  c.fillStyle = '#00704a'
  c.fillRect(0, 0, w, h)
  const cx = w * 0.5
  const cy = h * 0.5
  const r = Math.min(w, h) * 0.49
  c.fillStyle = '#00704a'
  c.beginPath()
  c.arc(cx, cy, r, 0, pi * 2)
  c.fill()
  c.strokeStyle = '#f4f7f4'
  c.lineWidth = r * 0.06
  c.beginPath()
  c.arc(cx, cy, r * 0.87, 0, pi * 2)
  c.stroke()
  // Stylized geometric twin-fin crown silhouette (original vector motif)
  c.fillStyle = '#f4f7f4'
  c.beginPath()
  c.arc(cx, cy - r * 0.14, r * 0.18, 0, pi * 2)
  c.fill()
  c.fillStyle = '#00704a'
  c.beginPath()
  c.arc(cx, cy - r * 0.14, r * 0.11, 0, pi * 2)
  c.fill()
  // Crown points
  c.fillStyle = '#f4f7f4'
  for (const s of [-1, 0, 1]) {
    c.beginPath()
    c.moveTo(cx + s * r * 0.16, cy - r * 0.34)
    c.lineTo(cx + s * r * 0.08, cy - r * 0.58)
    c.lineTo(cx + s * r * 0.0, cy - r * 0.34)
    c.closePath()
    c.fill()
  }
  // Flowing twin waves
  c.strokeStyle = '#f4f7f4'
  c.lineWidth = r * 0.065
  for (const s of [-1, 1]) {
    for (const k of [0.22, 0.38, 0.54]) {
      c.beginPath()
      c.moveTo(cx + s * r * k, cy - r * 0.06)
      c.quadraticCurveTo(cx + s * r * (k + 0.12), cy + r * 0.25, cx + s * r * (k - 0.08), cy + r * 0.56)
      c.stroke()
    }
  }
  label(c, 'COFFEE', cx, cy + r * 0.72, r * 0.22, '#f4f7f4', 760, 'center', r * 1.1)
}

function drawShareLoungeIcon(c: Ink, x: number, y: number, s: number, color: string) {
  c.save()
  c.strokeStyle = color
  c.lineWidth = Math.max(2, s * 0.075)
  c.lineJoin = 'round'
  // Iconic geometric twin-gable prism emblem from SHARE LOUNGE signage
  c.beginPath()
  c.moveTo(x, y + s)
  c.lineTo(x, y + s * 0.34)
  c.lineTo(x + s * 0.34, y)
  c.lineTo(x + s * 0.68, y + s * 0.34)
  c.lineTo(x + s * 0.68, y + s)
  c.closePath()
  c.stroke()
  c.beginPath()
  c.moveTo(x + s * 0.34, y)
  c.lineTo(x + s * 0.34, y + s)
  c.moveTo(x + s * 0.68, y + s * 0.45)
  c.lineTo(x + s * 0.96, y + s * 0.62)
  c.lineTo(x + s * 0.96, y + s)
  c.lineTo(x + s * 0.68, y + s)
  c.stroke()
  c.restore()
}

function createInogate6fAtlases() {
  // Atlas 1: Interactive UMEKITA SCOPE, Brand Headers, Starbucks & SHARE LOUNGE Graphics
  const atlasMain = new OscSignAtlas({
    name: 'INOGATE 6F Brand & Interactive Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 170,
    maxPanelW: 1024,
    maxPanelH: 512,
    lit: true,
    theme: 'inogate',
  })

  atlasMain.addPanel(
    'umekitaScopeOled',
    4.68,
    0.96,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#0c1c28')
      grad.addColorStop(0.65, '#112a3b')
      grad.addColorStop(1, '#1a4a63')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      // Subtle translucent OLED horizon grid
      c.strokeStyle = 'rgba(128, 224, 255, 0.22)'
      c.lineWidth = 1.5
      for (let y = h * 0.22; y < h; y += h * 0.18) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(w, y)
        c.stroke()
      }
      // Futuristic cyan/ice Osaka-Umekita skyline silhouette
      const rng = random(60601)
      const bars = 40
      const bw = w / bars
      for (let i = 0; i < bars; i++) {
        const bh = h * (0.16 + rng() * 0.54)
        const bx = i * bw + 2
        const bGrad = c.createLinearGradient(0, h - bh, 0, h)
        bGrad.addColorStop(0, i % 5 === 0 ? 'rgba(170, 245, 255, 0.92)' : 'rgba(92, 206, 238, 0.72)')
        bGrad.addColorStop(1, 'rgba(28, 96, 130, 0.25)')
        c.fillStyle = bGrad
        c.fillRect(bx, h - bh, bw - 4, bh)
      }
      // Glowing telemetry widgets & live twilight clock 18:18 (generous side inset -> 0 edge clipping!)
      c.fillStyle = 'rgba(12, 32, 46, 0.72)'
      c.fillRect(w * 0.04, h * 0.1, w * 0.24, h * 0.4)
      c.fillRect(w * 0.72, h * 0.1, w * 0.24, h * 0.4)
      c.strokeStyle = '#6fe2ff'
      c.lineWidth = 2
      c.strokeRect(w * 0.04, h * 0.1, w * 0.24, h * 0.4)
      c.strokeRect(w * 0.72, h * 0.1, w * 0.24, h * 0.4)
      label(c, 'UMEKITA SCOPE', w * 0.16, h * 0.25, h * 0.135, '#e8fbff', 720, 'center', w * 0.21)
      label(c, 'OSAKA UMEKITA', w * 0.16, h * 0.41, h * 0.095, '#8be4ff', 540, 'center', w * 0.21)
      label(c, '18:18', w * 0.5, h * 0.32, h * 0.3, '#f2fdff', 760, 'center', w * 0.26)
      label(c, 'GRAND GREEN OSAKA · JR OSAKA', w * 0.5, h * 0.58, h * 0.105, '#b6f0ff', 560, 'center', w * 0.4)
      label(c, 'INOGATE 6F', w * 0.84, h * 0.25, h * 0.135, '#e8fbff', 700, 'center', w * 0.21)
      label(c, 'SKY LOBBY LIVE', w * 0.84, h * 0.41, h * 0.095, '#ffe099', 580, 'center', w * 0.21)
    },
    { texts: ['UMEKITA SCOPE', 'OSAKA UMEKITA', 'INOGATE 6F', '18:18'] },
  )

  atlasMain.addPanel(
    'umekitaScopeTouch',
    1.64,
    0.86,
    (c, w, h) => {
      c.fillStyle = '#eef4f8'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#183349'
      c.fillRect(0, 0, w, h * 0.17)
      label(c, 'UMEKITA SCOPE  |  AREA MAP', w * 0.05, h * 0.09, h * 0.085, '#f4fbff', 700, 'left', w * 0.9)
      // Stylized green park + station track bands + INOGATE marker
      c.fillStyle = '#b9d8b5'
      c.fillRect(w * 0.06, h * 0.24, w * 0.52, h * 0.42)
      c.fillStyle = '#c8d6e2'
      c.fillRect(w * 0.06, h * 0.7, w * 0.88, h * 0.2)
      c.fillStyle = '#2570a8'
      c.fillRect(w * 0.14, h * 0.56, w * 0.24, h * 0.12)
      label(c, 'INOGATE', w * 0.26, h * 0.625, h * 0.072, '#ffffff', 760, 'center', w * 0.22)
      label(c, 'GRAND GREEN OSAKA', w * 0.32, h * 0.43, h * 0.075, '#2b4f2b', 700, 'center', w * 0.46)
      label(c, 'JR OSAKA STATION', w * 0.5, h * 0.81, h * 0.08, '#1e3547', 740, 'center', w * 0.8)
      // Right-hand quick cards
      for (let i = 0; i < 3; i++) {
        const y = h * (0.24 + i * 0.15)
        c.fillStyle = '#ffffff'
        c.fillRect(w * 0.63, y, w * 0.31, h * 0.12)
        c.strokeStyle = '#c0cfd9'
        c.lineWidth = 2
        c.strokeRect(w * 0.63, y, w * 0.31, h * 0.12)
      }
      label(c, '6F SKY GARDEN', w * 0.785, h * 0.305, h * 0.065, '#1b3548', 680, 'center', w * 0.28)
      label(c, 'TSUTAYA · CAFE', w * 0.785, h * 0.455, h * 0.065, '#1b3548', 680, 'center', w * 0.28)
      label(c, 'SHARE LOUNGE', w * 0.785, h * 0.605, h * 0.065, '#1b3548', 680, 'center', w * 0.28)
    },
    { texts: ['UMEKITA SCOPE', 'GRAND GREEN OSAKA', 'JR OSAKA STATION'] },
  )

  atlasMain.addPanel(
    'umekitaScopeFloor',
    2.2,
    0.52,
    (c, w, h) => {
      c.fillStyle = '#33241a'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = 'rgba(230, 245, 255, 0.72)'
      c.lineWidth = 3
      c.strokeRect(10, 10, w - 20, h - 20)
      label(c, 'UMEKITA SCOPE', w * 0.5, h * 0.38, h * 0.34, '#eef8ff', 760, 'center', w * 0.88)
      label(c, 'TOUCH THE TABLE SCREEN', w * 0.5, h * 0.74, h * 0.2, '#b9e3f7', 620, 'center', w * 0.88)
    },
    { texts: ['UMEKITA SCOPE', 'TOUCH THE TABLE SCREEN'] },
  )

  atlasMain.addPanel(
    'tsutayaHeader',
    4.8,
    0.64,
    (c, w, h) => {
      c.fillStyle = '#141619'
      c.fillRect(0, 0, w, h)
      label(c, 'TSUTAYA BOOKSTORE', w * 0.5, h * 0.53, h * 0.56, '#faf9f5', 780, 'center', w * 0.92)
    },
    { texts: ['TSUTAYA BOOKSTORE'] },
  )

  atlasMain.addPanel('starbucksSiren', 0.92, 0.92, drawStarbucksCrest, {
    texts: ['STARBUCKS COFFEE'],
  })

  atlasMain.addPanel(
    'starbucksMenu',
    2.8,
    1.12,
    (c, w, h) => {
      c.fillStyle = '#1d2120'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#00704a'
      c.fillRect(0, 0, w, h * 0.08)
      label(c, 'STARBUCKS COFFEE', w * 0.06, h * 0.23, h * 0.16, '#f6f3ec', 760, 'left', w * 0.88)
      const cols = [
        ['ESPRESSO', 'Caffe Latte', 'Cappuccino', 'Americano', 'Caramel Macchiato'],
        ['TEA & MATCHA', 'Matcha Tea Latte', 'Hojicha Classic', 'Chai Tea Latte', 'Yuzu Citrus'],
        ['BAKERY & FOOD', 'Butter Croissant', 'Cinnamon Roll', 'Spinach Quiche', 'Club Sandwich'],
      ]
      for (let i = 0; i < cols.length; i++) {
        const x = w * (0.06 + i * 0.31)
        label(c, cols[i][0], x, h * 0.43, h * 0.1, '#d8b778', 740, 'left', w * 0.28)
        for (let r = 1; r < cols[i].length; r++) {
          label(c, cols[i][r], x, h * (0.45 + r * 0.115), h * 0.078, '#e3e0d7', 520, 'left', w * 0.28)
        }
      }
    },
    { texts: ['STARBUCKS COFFEE', 'ESPRESSO', 'TEA & MATCHA'] },
  )

  atlasMain.addPanel(
    'shareLoungeHeader',
    4.6,
    0.66,
    (c, w, h) => {
      c.fillStyle = '#141619'
      c.fillRect(0, 0, w, h)
      drawShareLoungeIcon(c, w * 0.07, h * 0.16, h * 0.68, '#ffffff')
      label(c, 'SHARE LOUNGE', w * 0.56, h * 0.53, h * 0.54, '#ffffff', 780, 'center', w * 0.78)
    },
    { texts: ['SHARE LOUNGE'] },
  )

  atlasMain.addPanel(
    'shareLoungeExterior',
    5.6,
    0.82,
    (c, w, h) => {
      c.fillStyle = '#121519'
      c.fillRect(0, 0, w, h)
      drawShareLoungeIcon(c, w * 0.06, h * 0.16, h * 0.68, '#ffffff')
      label(c, 'SHARE LOUNGE', w * 0.55, h * 0.54, h * 0.58, '#ffffff', 800, 'center', w * 0.8)
    },
    { texts: ['SHARE LOUNGE'] },
  )

  atlasMain.addPanel(
    'shareLoungeRates',
    1.56,
    0.86,
    (c, w, h) => {
      c.fillStyle = '#1a1c1f'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#5c5852'
      c.lineWidth = 2
      c.strokeRect(8, 8, w - 16, h - 16)
      label(c, 'SHARE LOUNGE  受付', w * 0.5, h * 0.2, h * 0.16, '#f8f5ef', 740, 'center', w * 0.88)
      label(c, 'OPEN  8:00 - 22:00', w * 0.5, h * 0.39, h * 0.13, '#e2c287', 660, 'center', w * 0.88)
      label(c, 'SOFT DRINK PLAN · ALCOHOL PLAN', w * 0.5, h * 0.6, h * 0.105, '#dcdad3', 560, 'center', w * 0.88)
      label(c, 'MEETING ROOM A / B  ·  FOCUS BOOTHS', w * 0.5, h * 0.78, h * 0.1, '#b9b5ac', 540, 'center', w * 0.88)
    },
    { texts: ['SHARE LOUNGE', 'OPEN 8:00 - 22:00'] },
  )

  atlasMain.addPanel(
    'shareLoungeIpad',
    0.4,
    0.28,
    (c, w, h) => {
      c.fillStyle = '#1c242b'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f6f5f0'
      c.fillRect(w * 0.06, h * 0.08, w * 0.88, h * 0.84)
      label(c, 'SHARE LOUNGE', w * 0.5, h * 0.35, h * 0.17, '#1d2024', 760, 'center', w * 0.8)
      c.fillStyle = '#245d8c'
      c.fillRect(w * 0.18, h * 0.54, w * 0.64, h * 0.24)
      label(c, 'CHECK IN', w * 0.5, h * 0.67, h * 0.16, '#ffffff', 720, 'center', w * 0.58)
    },
    { texts: ['SHARE LOUNGE', 'CHECK IN'] },
  )

  // Atlas 2: 6F Wayfinding Directory, Ribbed-Stone Brass EV Numbers, Sky Garden & Restroom/Smoking Signs
  const atlasGuide = new OscSignAtlas({
    name: 'INOGATE 6F Wayfinding & EV Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1536,
    pxPerMeter: 175,
    maxPanelW: 1024,
    maxPanelH: 640,
    lit: true,
    theme: 'inogate',
  })

  atlasGuide.addPanel(
    'floorDirectory6f',
    1.28,
    1.76,
    (c, w, h) => {
      c.fillStyle = '#eceef0'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#242a30'
      c.fillRect(0, 0, w, h * 0.13)
      label(c, '6F', w * 0.14, h * 0.072, h * 0.078, '#ffffff', 820, 'center', w * 0.2)
      label(c, 'Lobby Floor Guidance', w * 0.29, h * 0.052, h * 0.036, '#f6f8fa', 700, 'left', w * 0.68)
      label(c, 'ロビーフロア案内', w * 0.29, h * 0.098, h * 0.032, '#c5d1dc', 540, 'left', w * 0.68)
      // Schematic 6F floor zone diagram
      c.fillStyle = '#d9e3eb'
      c.fillRect(w * 0.06, h * 0.17, w * 0.88, h * 0.26)
      c.fillStyle = '#b9d4c2'
      c.fillRect(w * 0.08, h * 0.2, w * 0.15, h * 0.2)
      c.fillStyle = '#ffffff'
      c.fillRect(w * 0.24, h * 0.2, w * 0.24, h * 0.13)
      c.fillStyle = '#cde6f5'
      c.fillRect(w * 0.49, h * 0.2, w * 0.21, h * 0.13)
      c.fillStyle = '#ffffff'
      c.fillRect(w * 0.71, h * 0.2, w * 0.21, h * 0.13)
      label(c, 'Sky Garden', w * 0.155, h * 0.3, h * 0.024, '#1f3a2a', 700, 'center', w * 0.14)
      label(c, 'TSUTAYA / CAFE', w * 0.36, h * 0.268, h * 0.025, '#1d2328', 700, 'center', w * 0.22)
      label(c, 'SKY LOBBY', w * 0.595, h * 0.268, h * 0.025, '#10496e', 760, 'center', w * 0.2)
      label(c, 'SHARE LOUNGE', w * 0.815, h * 0.268, h * 0.024, '#1d2328', 700, 'center', w * 0.2)
      // EV bank strip
      const banks = ['LOW EV', 'MID EV', 'SHUTTLE', 'HIGH EV']
      for (let i = 0; i < 4; i++) {
        const bx = w * (0.28 + i * 0.155)
        c.fillStyle = i === 2 ? '#23689b' : '#4a525a'
        c.fillRect(bx, h * 0.345, w * 0.13, h * 0.065)
        label(c, banks[i], bx + w * 0.065, h * 0.38, h * 0.021, '#ffffff', 700, 'center', w * 0.12)
      }
      // Facility cards
      const rows: readonly [string, string][] = [
        ['TSUTAYA BOOKSTORE / STARBUCKS', 'West · 8:00 - 22:00'],
        ['UMEKITA SCOPE · SKY LOBBY', 'Center · 5F-6F ESCA / Shuttle EV'],
        ['SHARE LOUNGE (120 Seats)', 'East · Reception & Meeting Rooms'],
        ['6F SKY GARDEN  スカイガーデン', 'Far West Terrace · 8:00 - 22:00'],
        ['Restroom トイレ · Smoking Room 喫煙室', 'East Corridor'],
      ]
      for (let i = 0; i < rows.length; i++) {
        const y = h * (0.47 + i * 0.098)
        c.fillStyle = '#ffffff'
        c.fillRect(w * 0.06, y, w * 0.88, h * 0.082)
        c.fillStyle = '#296b99'
        c.fillRect(w * 0.06, y, w * 0.018, h * 0.082)
        label(c, rows[i][0], w * 0.1, y + h * 0.032, h * 0.029, '#1c2228', 720, 'left', w * 0.82)
        label(c, rows[i][1], w * 0.1, y + h * 0.064, h * 0.023, '#54616d', 540, 'left', w * 0.82)
      }
    },
    { texts: ['6F', 'Lobby Floor Guidance', 'ロビーフロア案内', 'TSUTAYA BOOKSTORE', 'SHARE LOUNGE'] },
  )

  atlasGuide.addPanel(
    'skyGardenSign',
    1.6,
    0.66,
    (c, w, h) => {
      c.fillStyle = '#252c2b'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#c8c3b8'
      c.lineWidth = 3
      c.strokeRect(8, 8, w - 16, h - 16)
      label(c, 'スカイガーデン   Sky Garden', w * 0.5, h * 0.34, h * 0.25, '#f6f4ee', 740, 'center', w * 0.88)
      label(c, '開場時間  8:00〜22:00   Opening Hours', w * 0.5, h * 0.72, h * 0.19, '#d8cfb8', 580, 'center', w * 0.88)
    },
    { texts: ['スカイガーデン', 'Sky Garden', '開場時間 8:00〜22:00'] },
  )

  const addEvPierPanel = (id: string, top: string, bottom: string, sub: string) => {
    atlasGuide.addPanel(
      id,
      0.72,
      1.26,
      (c, w, h) => {
        // High-contrast matte dark charcoal plaque + brushed brass numerals (matches 1F/2F/6F Shuttle EV plaques!)
        c.fillStyle = '#222428'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#c4a15e'
        c.lineWidth = 4
        c.strokeRect(6, 6, w - 12, h - 12)
        c.fillStyle = '#c4a15e'
        c.fillRect(w * 0.16, h * 0.45, w * 0.68, 3)
        label(c, top, w * 0.5, h * 0.26, h * 0.21, '#f0cf82', 800, 'center', w * 0.8)
        label(c, bottom, w * 0.5, h * 0.62, h * 0.19, '#f4f1ea', 740, 'center', w * 0.8)
        label(c, sub, w * 0.5, h * 0.84, h * 0.092, '#c8c4bc', 640, 'center', w * 0.82)
      },
      { texts: [top, bottom, sub] },
    )
  }

  addEvPierPanel('evPierLow', '9 - 11', '1 - 6', 'LOW-RISE EV')
  addEvPierPanel('evPierMid', '12 - 17', 'OFFICE', 'MID-RISE EV')
  addEvPierPanel('evPierHigh', '17 - 22', 'OFFICE', 'HIGH-RISE EV')

  atlasGuide.addPanel(
    'evSecurityNote',
    0.66,
    0.36,
    (c, w, h) => {
      c.fillStyle = '#1b1f24'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#53b6e8'
      c.fillRect(0, 0, w, h * 0.12)
      label(c, 'OFFICE SECURITY', w * 0.5, h * 0.42, h * 0.22, '#f4f7fa', 740, 'center', w * 0.88)
      label(c, 'ICカード専用ゲート', w * 0.5, h * 0.74, h * 0.19, '#b9d8eb', 580, 'center', w * 0.88)
    },
    { texts: ['OFFICE SECURITY', 'ICカード専用ゲート'] },
  )

  atlasGuide.addPanel(
    'wcPortalSign',
    1.68,
    0.46,
    (c, w, h) => {
      c.fillStyle = '#1b1d20'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d4b277'
      c.fillRect(0, h - 5, w, 5)
      label(c, 'トイレ  ·  多目的トイレ', w * 0.5, h * 0.36, h * 0.32, '#f8f4ec', 720, 'center', w * 0.9)
      label(c, 'Restroom   /   Accessible Restroom', w * 0.5, h * 0.74, h * 0.21, '#c8c3ba', 540, 'center', w * 0.9)
    },
    { texts: ['トイレ', '多目的トイレ', 'Restroom'] },
  )

  atlasGuide.addPanel(
    'smokingSign',
    1.28,
    0.46,
    (c, w, h) => {
      c.fillStyle = '#1b1d20'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#9aa6b0'
      c.fillRect(0, h - 5, w, 5)
      label(c, '喫煙室', w * 0.5, h * 0.38, h * 0.36, '#f8f4ec', 740, 'center', w * 0.88)
      label(c, 'Smoking Room', w * 0.5, h * 0.76, h * 0.22, '#c8c3ba', 560, 'center', w * 0.88)
    },
    { texts: ['喫煙室', 'Smoking Room'] },
  )

  atlasGuide.addPanel(
    'bookCategoryRail',
    2.4,
    0.3,
    (c, w, h) => {
      c.fillStyle = '#191a1c'
      c.fillRect(0, 0, w, h)
      label(c, 'ART  ·  ARCHITECTURE  ·  BUSINESS  ·  TRAVEL  ·  DESIGN', w * 0.5, h * 0.54, h * 0.44, '#e6d3ad', 680, 'center', w * 0.94)
    },
    { texts: ['ART', 'ARCHITECTURE', 'BUSINESS', 'DESIGN'] },
  )

  return { atlasMain, atlasGuide }
}

// ----------------------------------------------------------------------------
// 2. ShapeGeometry Helpers (Disjoint Y Planes, Strictly FrontSide)
// ----------------------------------------------------------------------------

function makeUpShape(ring: readonly Point[], holes: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  // Using (x, -z) with rx = -Math.PI/2 maps (x, y, 0) -> (x, 0, z) with normal +Y!
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))
  for (const h of holes) {
    shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, -z))))
  }
  return new T.ShapeGeometry(shape)
}

function makeDownShape(ring: readonly Point[], holes: readonly (readonly Point[])[] = []): T.ShapeGeometry {
  // Using (x, +z) with rx = +Math.PI/2 maps (x, y, 0) -> (x, 0, z) with normal -Y!
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z)))
  for (const h of holes) {
    shape.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, z))))
  }
  return new T.ShapeGeometry(shape)
}

function rectRing(x0: number, x1: number, z0: number, z1: number): Point[] {
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
}

// ----------------------------------------------------------------------------
// 3. Exterior 6F Glazed Facade & Roof Cap (atriumEdgeGroup — Visible Outside!)
// ----------------------------------------------------------------------------

function buildExteriorShell(b: Batch, atlasMain: OscSignAtlas, edgeGroup: T.Group) {
  const pbr = oscRetailPbr()
  const extGlass = getFacadeGlass()

  // Continuous 6F full-height curtain wall along upperEdge (y in [22.02, 28.50])
  wallRuns(upperEdge, (x, z, yaw, w) => {
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    const put = (
      u: number,
      wy: number,
      v: number,
      bw: number,
      bh: number,
      bd: number,
      tint: number,
      mat: T.Material,
    ) => {
      b.block(x + c * u + s * v, wy, z - s * u + c * v, bw, bh, bd, tint, mat, yaw)
    }
    // Lower aluminum sill bar [22.02, 22.14]
    put(0, 22.08, 0, w, 0.12, 0.18, 0x3b4045, steel)
    // Full-height transparent glazing pane [22.144, 28.176] (0.04 m FrontSide box)
    put(0, 25.16, 0, w, 6.032, 0.04, 0xffffff, extGlass)
    // Upper dark transom bar [28.18, 28.32]
    put(0, 28.25, 0, w, 0.14, 0.18, 0x34393e, steel)
    // Top aluminum spandrel cap [28.324, 28.50] cleanly meeting PLATEAU 4fbf020a (28.5)
    put(0, 28.412, 0, w + 0.08, 0.176, 0.28, 0xd4dae0, pbr.brushedAluminum)
    // Interior perimeter curtain plenum bulkhead [27.44, 28.172] sealing the ceiling-to-transom void
    if (w > 0.5) {
      put(0, 27.806, -0.14, w - 0.37, 0.732, 0.08, 0x22262b, pbr.darkCharcoalFrame)
    }

    // Matte-charcoal vertical steel mullions (strictly proud of glass -> 0 coplanar!)
    const n = Math.max(1, Math.round(w / 2.4))
    const pitch = w / n
    for (let i = 0; i <= n; i++) {
      const u = i * pitch - w * 0.5
      put(u, 25.16, 0, 0.082, 6.02, 0.155, 0xffffff, pbr.darkCharcoalFrame)
    }
  })

  // Solid structural roof cap at y = 28.44 over indoor 6F (x >= -287.5)
  const indoorRoofUp = makeUpShape(inogate6fCeilingRing)
  b.block(0, ROOF_TOP_Y, 0, 1, 1, 1, 0x62666b, jrPbr().flamedGranite, 0, -halfPi, 0, indoorRoofUp)

  // Sky Garden perimeter roof overhang cap (open central sky well x in [-302.4, -292.8] x z in [-69.8, -58.8]
  // strictly west of the 7F-8F mechanical transfer crown & PLATEAU 4fbf020a tower face at x = -292.7!)
  const sgOuterRing: Point[] = [
    [-305.67, -72.39],
    [INOGATE_6F_SKY_GARDEN_SPLIT_X, Number(inogateNorthZ(INOGATE_6F_SKY_GARDEN_SPLIT_X).toFixed(2))],
    [INOGATE_6F_SKY_GARDEN_SPLIT_X, -51.96],
    [-292.98, -51.96],
    [-292.98, -56.1],
    [-305.67, -56.1],
  ]
  const sgSkyWellHole = rectRing(-302.4, -292.8, -69.8, -58.8)
  const sgRoofUp = makeUpShape(sgOuterRing, [sgSkyWellHole])
  b.block(0, ROOF_TOP_Y, 0, 1, 1, 1, 0x62666b, jrPbr().flamedGranite, 0, -halfPi, 0, sgRoofUp)

  // Authentic 7F-8F dark-ribbed mechanical transfer crown (y in [28.504, 38.24]) strictly on x >= -292.6
  // (outer pilaster face at -292.78 stays cleanly east of the -292.80 Sky Garden sky-well rim while
  // supporting PLATEAU bldg_4fbf020a at x = -292.67 / base 38.2 seamlessly!)
  const crownRing: Point[] = [
    [-292.6, Number(inogateNorthZ(-292.6).toFixed(2))],
    [-185.44, -85.23],
    [-181.27, -85.3],
    [-181.41, -61.17],
    [-183.76, -61.16],
    [-183.76, -57.73],
    [-198.77, -57.73],
    [-198.76, -51.99],
    [-292.6, -51.96],
  ]
  const crownBaseY = 28.504
  const crownTopY = 38.22
  const crownH = crownTopY - crownBaseY
  const crownMidY = (crownBaseY + crownTopY) * 0.5
  wallRuns(crownRing, (x, z, yaw, w) => {
    const c = Math.cos(yaw)
    const s = Math.sin(yaw)
    const put = (u: number, wy: number, v: number, bw: number, bh: number, bd: number, tint: number, mat: T.Material) => {
      b.block(x + c * u + s * v, wy, z - s * u + c * v, bw, bh, bd, tint, mat, yaw)
    }
    // Matte dark-charcoal mechanical core cladding
    put(0, crownMidY, 0, w, crownH, 0.24, 0x22262b, pbr.darkCharcoalFrame)
    // Horizontal dark-metallic acoustic louver ribs (Obayashi PDF pp. 7-8 transfer floors)
    for (let ry = 29.4; ry <= 37.6; ry += 1.02) {
      put(0, ry, 0, w - 0.04, 0.14, 0.34, 0x383d44, steel)
    }
    // Vertical architectural structural pilasters
    const bays = Math.max(1, Math.round(w / 4.8))
    for (let i = 0; i <= bays; i++) {
      const u = (i / bays - 0.5) * w
      put(u, crownMidY, 0, 0.16, crownH - 0.04, 0.36, 0x2d3238, steel)
    }
    // Top aluminum coping meeting 9F-23F tower at y = 38.22
    put(0, 38.235, 0, w + 0.06, 0.026, 0.38, 0xbec5cc, pbr.brushedAluminum)
  })
  // Solid flat transfer-crown roof deck at y = 38.22 (normal +Y)
  b.block(0, crownTopY, 0, 1, 1, 1, 0x585c62, jrPbr().flamedGranite, 0, -halfPi, 0, makeUpShape(crownRing))

  // Iconic exterior backlit SHARE LOUNGE east window sign visible from LUCUA 1100 & Wind Garden
  b.block(-181.62, 26.25, -76.5, 0.06, 0.88, 5.72, 0x16181c, steel)
  atlasMain.place(edgeGroup, 'shareLoungeExterior', -181.55, 26.25, -76.5, halfPi, { drawDistance: 240 })
}

// ----------------------------------------------------------------------------
// 4. 6F Floors & Authentic 2-Ceiling Contrast (Wood Slats vs Dark Glossy + Open Sky Well)
// ----------------------------------------------------------------------------

function buildFloorsAndCeilings(main: Batch, detail: Batch) {
  const pbr = oscRetailPbr()

  // 1. Indoor continuous warm medium-dark walnut wood floor (y = 22.020)
  //    Clean holes cut out for 5F->6F ESCAホール well AND EV5 interactive shuttle shaft!
  const escaHole = rectRing(
    INOGATE_6F_ESCALATOR_WELL.x0 - 0.05,
    INOGATE_6F_ESCALATOR_WELL.x1 + 0.05,
    INOGATE_6F_ESCALATOR_WELL.z0 - 0.05,
    INOGATE_6F_ESCALATOR_WELL.z1 + 0.05,
  )
  const ev5Hole = rectRing(-224.05, -215.15, -63.65, -60.9)
  const indoorFloorGeo = makeUpShape(inogate6fCeilingRing, [escaHole, ev5Hole])
  main.block(0, FLOOR_INDOOR, 0, 1, 1, 1, 0xd8beaa, pbr.walnut, 0, -halfPi, 0, indoorFloorGeo)

  // 2. Sky Garden grooved warm-brown timber-composite deck (y = 22.030, x <= -287.52)
  const sgDeckRing: Point[] = [
    [-305.55, -72.28],
    [-287.52, Number((inogateNorthZ(-287.52) + 0.1).toFixed(2))],
    [-287.52, -52.08],
    [-292.9, -52.08],
    [-292.9, -56.2],
    [-305.55, -56.2],
  ]
  const sgDeckGeo = makeUpShape(sgDeckRing)
  main.block(0, FLOOR_GARDEN, 0, 1, 1, 1, 0x8d6c52, pbr.warmOak, 0, -halfPi, 0, sgDeckGeo)

  // Architectural bronze threshold bar cleanly separating indoor floor & Sky Garden deck
  main.block(-287.5, Y0 + 0.024, -63.2, 0.032, 0.022, 4.0, 0xffffff, pbr.brushedBronze)

  // 3. Dark acoustic carpet inside SHARE LOUNGE ROOM A & ROOM B (y = 22.036, pebbled matte PBR)
  main.block(-184.0, FLOOR_CARPET, -74.6, 4.7, 0.008, 19.6, 0x9ea2aa, jrPbr().matteRubber)

  // 4. CEILING FINISH A: Sky Lobby 1 & 2 Warm Natural Wood Slatted Louver Ceiling (x in [-242.5, -203.5])
  const lobbyRing: Point[] = [
    [-242.5, Number((inogateNorthZ(-242.5) + 0.12).toFixed(2))],
    [-203.5, Number((inogateNorthZ(-203.5) + 0.12).toFixed(2))],
    [-203.5, -52.12],
    [-242.5, -52.12],
  ]
  const lobbyBackGeo = makeDownShape(lobbyRing)
  main.block(0, CEIL_LOBBY_BACK_Y, 0, 1, 1, 1, 0x1e2024, pbr.darkCharcoalFrame, 0, halfPi, 0, lobbyBackGeo)

  // N-S natural timber louvers (30x180 mm aesthetic rhythm, 0.44 m pitch -> crisp 4K look & low draw cost)
  for (let x = -242.2; x <= -203.8; x += 0.44) {
    const zN = inogateNorthZ(x) + 0.25
    const zS = -52.35
    const span = zS - zN
    main.block(x, 27.33, (zN + zS) * 0.5, 0.046, 0.18, span, 0xdfba8e, pbr.warmOak)
  }
  // Recessed linear warm LED strips tucked cleanly between wood slats at y = 27.48
  for (let x = -240.0; x <= -206.0; x += 4.4) {
    const zN = inogateNorthZ(x) + 1.8
    const zS = -64.5
    detail.block(x + 0.22, 27.49, (zN + zS) * 0.5, 0.055, 0.03, zS - zN, 0xfff0d4, glow)
  }

  // 5. CEILING FINISH B: Dark Glossy Charcoal / Obsidian Panel Ceiling in TSUTAYA/Starbucks & SHARE LOUNGE
  //    Aligned cleanly to x = -287.55, -242.5, and -203.5 with vertical step bulkheads closing the 10 cm seams.
  const westDarkRing: Point[] = [
    [-287.55, Number((inogateNorthZ(-287.55) + 0.12).toFixed(2))],
    [-242.5, Number((inogateNorthZ(-242.5) + 0.12).toFixed(2))],
    [-242.5, -52.12],
    [-287.55, -52.12],
  ]
  main.block(0, CEIL_DARK_Y, 0, 1, 1, 1, 0x16181c, pbr.darkCharcoalFrame, 0, halfPi, 0, makeDownShape(westDarkRing))

  const eastDarkRing: Point[] = [
    [-203.5, Number((inogateNorthZ(-203.5) + 0.12).toFixed(2))],
    [-185.44, -85.1],
    [-181.4, -85.16],
    [-181.5, -61.28],
    [-183.85, -61.28],
    [-183.85, -57.85],
    [-198.85, -57.85],
    [-198.85, -52.12],
    [-203.5, -52.12],
  ]
  main.block(0, CEIL_DARK_Y, 0, 1, 1, 1, 0x16181c, pbr.darkCharcoalFrame, 0, halfPi, 0, makeDownShape(eastDarkRing))

  // Close vertical stepped ceiling seams at x = -242.5, x = -203.5, and Sky Garden split x = -287.55
  for (const [sx, yHi] of [
    [-242.5, CEIL_LOBBY_BACK_Y - 0.002],
    [-203.5, CEIL_LOBBY_BACK_Y - 0.002],
    [-287.55, 27.578],
  ] as const) {
    addPlenumBulkhead(main, {
      x0: sx,
      z0: Number((inogateNorthZ(sx) + 0.2).toFixed(2)),
      x1: sx,
      z1: -52.2,
      yLo: CEIL_DARK_Y + 0.002,
      yHi,
      thickness: 0.08,
      color: 0x1e2126,
      material: pbr.darkCharcoalFrame,
      trim: false,
    })
  }

  // Glossy ceiling architectural grid ribs & warm linear LED coves (TSUTAYA/Starbucks + SHARE LOUNGE)
  for (let x = -284.0; x <= -245.0; x += 4.8) {
    const zN = inogateNorthZ(x) + 0.4
    const zS = -59.0
    detail.block(x, 27.39, (zN + zS) * 0.5, 0.08, 0.08, zS - zN, 0x2a2d33, steel)
    detail.block(x + 2.4, 27.34, (zN + zS) * 0.5, 0.045, 0.024, zS - zN - 1.2, 0xffe8c2, glow)
  }
  for (let x = -201.0; x <= -184.0; x += 4.2) {
    const zN = inogateNorthZ(x) + 0.5
    const zS = x > -198.5 ? -58.4 : -61.2
    detail.block(x, 27.39, (zN + zS) * 0.5, 0.08, 0.08, zS - zN, 0x2a2d33, steel)
    detail.block(x + 2.1, 27.34, (zN + zS) * 0.5, 0.045, 0.024, zS - zN - 1.4, 0xffe8c2, glow)
  }
  // Pinpoint ceiling spotlights along East 廊下2
  for (let x = -202.0; x <= -185.0; x += 2.8) {
    detail.block(x, 27.33, -62.2, 0.14, 0.024, 0.14, 0xffefcf, glow, 0, 0, 0, cylGeo)
  }

  // 6. CEILING FINISH C: Sky Garden Perimeter Ribbed Dark-Grey Metal Soffit Overhang (Open Center Sky Well!)
  const sgOuterSoffit: Point[] = [
    [-305.55, -72.28],
    [-287.55, Number((inogateNorthZ(-287.55) + 0.12).toFixed(2))],
    [-287.55, -52.08],
    [-292.9, -52.08],
    [-292.9, -56.2],
    [-305.55, -56.2],
  ]
  const sgHole = rectRing(-302.4, -292.8, -69.8, -58.8)
  main.block(0, 27.58, 0, 1, 1, 1, 0x3b3f44, pbr.darkCharcoalFrame, 0, halfPi, 0, makeDownShape(sgOuterSoffit, [sgHole]))

  // Ribbed perimeter sky-well fascia frame (y in [27.58, 28.40], shifted cleanly to x in [-302.4, -292.8])
  main.block(-297.6, 27.99, -69.84, 9.76, 0.82, 0.12, 0x454a50, steel)
  main.block(-297.6, 27.99, -58.76, 9.76, 0.82, 0.12, 0x454a50, steel)
  main.block(-302.44, 27.99, -64.3, 0.12, 0.82, 10.96, 0x454a50, steel)
  main.block(-292.76, 27.99, -64.3, 0.12, 0.82, 10.96, 0x454a50, steel)
  // Warm perimeter overhang downlights illuminating Sky Garden deck at 18:18 twilight
  for (const [lx, lz] of [
    [-303.4, -70.4],
    [-303.4, -65.0],
    [-303.4, -59.5],
    [-296.5, -71.8],
    [-289.4, -71.4],
    [-289.4, -64.2],
    [-289.4, -56.5],
    [-298.0, -57.4],
  ]) {
    detail.block(lx, 27.54, lz, 0.16, 0.024, 0.16, 0xffebc6, glow, 0, 0, 0, cylGeo)
  }
}

// ----------------------------------------------------------------------------
// 5. Reusable Architectural Prop Helpers (Zero Coplanar, Strictly Grounded)
// ----------------------------------------------------------------------------

function addGroundedChair(
  b: Batch,
  x: number,
  fy: number,
  z: number,
  rotY: number,
  seatColor: number,
  frameMat: T.Material = steel,
  swivel = false,
) {
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  const put = (u: number, y: number, v: number, w: number, h: number, d: number, col: number, mat: T.Material, g?: T.BufferGeometry) => {
    b.block(x + c * u + s * v, y, z - s * u + c * v, w, h, d, col, mat, rotY, 0, 0, g)
  }
  if (swivel) {
    put(0, fy + 0.02, 0, 0.44, 0.036, 0.44, 0x26292d, frameMat, cylGeo)
    put(0, fy + 0.23, 0, 0.06, 0.38, 0.06, 0x2c3035, frameMat, cylGeo)
  } else {
    for (const dx of [-0.18, 0.18]) {
      for (const dz of [-0.18, 0.18]) {
        put(dx, fy + 0.21, dz, 0.036, 0.42, 0.036, 0x242629, frameMat)
      }
    }
  }
  put(0, fy + 0.452, 0, 0.44, 0.06, 0.44, seatColor, archPlasterMat())
  put(0, fy + 0.672, -0.19, 0.44, 0.376, 0.06, seatColor, archPlasterMat())
}

function addBookSpines(detail: Batch, x0: number, x1: number, shelfY: number, z: number, seed: number) {
  const rng = random(seed)
  const palette = [0x9e3b2c, 0x2a4563, 0xe8dec6, 0xc98b34, 0x3a5e48, 0x26282b, 0x733245, 0x627c8c, 0xd8c39b]
  let cur = x0 + 0.08
  while (cur < x1 - 0.18) {
    const bw = 0.08 + rng() * 0.14
    const bh = 0.2 + rng() * 0.14
    const col = palette[Math.floor(rng() * palette.length)]
    detail.block(cur + bw * 0.5, shelfY + bh * 0.5 + 0.002, z, bw - 0.012, bh, 0.2, col, solid)
    cur += bw + 0.015
  }
}

function addWinterTreeInPlanter(
  main: Batch,
  detail: Batch,
  kit: ReturnType<typeof greeneryKit>,
  x: number,
  soilY: number,
  z: number,
  scale: number,
  kind: number,
  yaw: number,
) {
  main.block(x, soilY, z, scale * 0.86, scale, scale * 0.86, 0xf7efd8, kit.mat, yaw, 0, 0, kit.trees[kind])
  detail.block(x, soilY, z, scale * 0.86, scale, scale * 0.86, 0xffedc4, kit.lightMat, yaw, 0, 0, kit.lights[kind])
  // Recessed warm ground up-light puck illuminating winter branches at 18:18
  detail.block(x + 0.34, soilY + 0.025, z + 0.24, 0.16, 0.036, 0.16, 0xffe4a8, glow, 0, 0, 0, cylGeo)
}

function buildEvBankFacade(
  main: Batch,
  detail: Batch,
  atlasGuide: OscSignAtlas,
  f: Inogate6fFixtureSpec,
  pierPanelId: string,
  carCount: number,
  secured: boolean,
) {
  const pbr = oscRetailPbr()
  const cx = (f.x0 + f.x1) * 0.5
  const w = f.x1 - f.x0
  const pierW = 1.45
  const h = 5.436
  const frontZ = f.z0

  // Flanking horizontal-ribbed split-face light-grey stone piers
  for (const side of [-1, 1]) {
    const px = side < 0 ? f.x0 + pierW * 0.5 : f.x1 - pierW * 0.5
    main.block(px, BASE_IN + h * 0.5, frontZ + 0.45, pierW, h, 0.9, 0xd4d7d5, pbr.travertine)
    // Side walls enclosing recessed EV hall back to south facade
    main.block(px, BASE_IN + h * 0.5, (frontZ + 0.92 + f.z1) * 0.5, 0.32, h, f.z1 - (frontZ + 0.92), 0xd4d7d5, pbr.travertine)
  }
  // Horizontal ribbed stone joint accents across piers
  for (let ry = 0.4; ry < 4.9; ry += 0.36) {
    for (const side of [-1, 1]) {
      const px = side < 0 ? f.x0 + pierW * 0.5 : f.x1 - pierW * 0.5
      detail.block(px, BASE_IN + ry, frontZ - 0.014, pierW - 0.06, 0.018, 0.014, 0x9fa3a0, solid)
    }
  }
  // Brushed brass floor numbers plaque high on east ribbed stone pier (facing north -Z into lobby!)
  atlasGuide.stamp(pierPanelId, f.x1 - pierW * 0.5, BASE_IN + 3.45, frontZ - 0.032, pi)

  // Recessed EV hall interior (visible right through the clear glass doors!)
  const innerW = w - pierW * 2 - 0.04
  const backZ = f.z1 - 0.45
  // Dark matte hoistway back wall behind car doors
  main.block(cx, BASE_IN + h * 0.5, backZ, innerW, h, 0.4, 0x202327, pbr.darkCharcoalFrame)
  // Recessed matte-black elevator doors + warm vertical light reveals
  const pitch = innerW / carCount
  for (let i = 0; i < carCount; i++) {
    const dx = f.x0 + pierW + (i + 0.5) * pitch
    main.block(dx, BASE_IN + 1.25, backZ - 0.24, Math.min(1.65, pitch * 0.72), 2.48, 0.06, 0x2f3338, steel)
    detail.block(dx, BASE_IN + 2.66, backZ - 0.26, 0.34, 0.07, 0.04, 0xffe6b6, glow)
  }
  // Recessed linear warm ceiling lights inside EV hall (matches 6f_midrise_ev_security_doors_starbucks_2024.jpg)
  for (let lz = frontZ + 1.6; lz < backZ - 1.2; lz += 2.2) {
    detail.block(cx, 26.85, lz, innerW * 0.78, 0.04, 0.07, 0xfff0d4, glow)
  }

  // Full-height black-framed clear glass portal doors at frontZ + 0.22
  const glassZ = frontZ + 0.22
  const doorH = 3.25
  main.block(cx, BASE_IN + doorH + (h - doorH) * 0.5 + 0.004, glassZ, innerW, h - doorH - 0.004, 0.12, 0xffffff, pbr.darkCharcoalFrame)
  main.block(cx, BASE_IN + doorH * 0.5, glassZ, innerW - 0.06, doorH - 0.04, 0.03, 0xffffff, pbr.clearGlass)
  // Black vertical door mullions
  const panes = 4
  for (let i = 0; i <= panes; i++) {
    const mx = f.x0 + pierW + (i * innerW) / panes
    main.block(mx, BASE_IN + doorH * 0.5, glassZ, 0.07, doorH, 0.11, 0xffffff, pbr.darkCharcoalFrame)
  }
  main.block(cx, BASE_IN + doorH, glassZ, innerW, 0.08, 0.12, 0xffffff, pbr.darkCharcoalFrame)

  if (secured) {
    // Office security ICOCA card-reader post mounted cleanly on the right-hand stone jamb
    const postX = f.x1 - pierW - 0.22
    const postZ = frontZ - 0.08
    detail.block(postX, BASE_IN + 0.58, postZ, 0.16, 1.16, 0.16, 0xffffff, pbr.darkCharcoalFrame)
    detail.block(postX, BASE_IN + 1.02, postZ - 0.092, 0.11, 0.16, 0.016, 0x5bc6f5, glow)
    // Centered strictly on a single glass pane (cx + innerW/8) proud of mullions (z = glassZ - 0.068) -> 0 slicing!
    atlasGuide.stamp('evSecurityNote', cx + innerW / 8, BASE_IN + 1.62, glassZ - 0.068, pi)
  }
}

// ----------------------------------------------------------------------------
// 6. Build All 6F Architectural Fixtures & Paid SHARE LOUNGE Showcase
// ----------------------------------------------------------------------------

function placeRoundAtlasDisc(
  group: T.Object3D,
  atlas: OscSignAtlas,
  panelId: string,
  x: number,
  y: number,
  z: number,
  radius: number,
  rotY: number,
) {
  const mat = atlas.buildMaterial()
  const m = atlas.getPanel(panelId)
  const geo = new T.CircleGeometry(radius, 32)
  const uv = geo.getAttribute('uv') as T.BufferAttribute
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, m.u0 + uv.getX(i) * (m.u1 - m.u0), m.v0 + uv.getY(i) * (m.v1 - m.v0))
  }
  uv.needsUpdate = true
  const mesh = new T.Mesh(geo, mat)
  mesh.name = `${atlas.name}: ${panelId} (disc)`
  mesh.position.set(x, y, z)
  mesh.rotation.y = rotY
  mesh.userData.drawDistance = 110
  group.add(mesh)
}

function buildFixture(
  main: Batch,
  detail: Batch,
  atlasMain: OscSignAtlas,
  atlasGuide: OscSignAtlas,
  mainGroup: T.Group,
  kit: ReturnType<typeof greeneryKit>,
  f: Inogate6fFixtureSpec,
) {
  const pbr = oscRetailPbr()
  const cx = (f.x0 + f.x1) * 0.5
  const cz = (f.z0 + f.z1) * 0.5
  const w = f.x1 - f.x0
  const d = f.z1 - f.z0

  switch (f.kind) {
    case 'skyGardenCenterPlanter': {
      // Galvanized steel raised planter box + soil + cantilevered matte-white wrap bench + up-lit winter trees
      main.block(cx, BASE_SG + 0.26, cz, w - 0.9, 0.52, d - 0.9, 0xb2b8be, pbr.brushedAluminum)
      main.block(cx, BASE_SG + 0.54, cz, w - 1.06, 0.036, d - 1.06, 0x352c22, solid)
      // Cantilevered matte-white wrap bench around all 4 sides (strictly disjoint corners -> 0 coplanar!)
      const bY = BASE_SG + 0.44
      main.block(cx, bY, f.z0 + 0.24, w - 0.04, 0.08, 0.44, 0xffffff, pbr.matteWhiteCeiling)
      main.block(cx, bY, f.z1 - 0.24, w - 0.04, 0.08, 0.44, 0xffffff, pbr.matteWhiteCeiling)
      main.block(f.x0 + 0.24, bY, cz, 0.44, 0.08, d - 0.94, 0xffffff, pbr.matteWhiteCeiling)
      main.block(f.x1 - 0.24, bY, cz, 0.44, 0.08, d - 0.94, 0xffffff, pbr.matteWhiteCeiling)
      // Subtle under-bench warm glow strips
      detail.block(cx, BASE_SG + 0.16, f.z0 + 0.42, w - 1.2, 0.03, 0.04, 0xffe4b4, glow)
      detail.block(cx, BASE_SG + 0.16, f.z1 - 0.42, w - 1.2, 0.03, 0.04, 0xffe4b4, glow)
      // 3 up-lit winter deciduous trees + low evergreen/winter shrubs from shared greeneryKit
      const soilY = BASE_SG + 0.56
      addWinterTreeInPlanter(main, detail, kit, cx - 1.25, soilY, cz - 0.7, 0.68, 3, 0.4)
      addWinterTreeInPlanter(main, detail, kit, cx + 1.1, soilY, cz + 0.55, 0.62, 0, 2.3)
      addWinterTreeInPlanter(main, detail, kit, cx + 0.1, soilY, cz - 1.15, 0.54, 2, 4.1)
      const rng = random(66101)
      for (let i = 0; i < 16; i++) {
        const sx = cx + (rng() - 0.5) * (w - 1.45)
        const sz = cz + (rng() - 0.5) * (d - 1.45)
        const sc = 0.52 + rng() * 0.38
        main.block(sx, soilY, sz, sc, sc * 0.78, sc, i % 3 === 0 ? 0xc5ba7c : 0x99b574, kit.mat, rng() * 6.28, 0, 0, i % 4 === 0 ? kit.grass : kit.shrubbery)
      }
      break
    }

    case 'skyGardenWestPlanter': {
      // Tall galvanized steel standing-desk planter box (6f_sky_garden_deck_planters_2024.jpg)
      main.block(cx - 0.16, BASE_SG + 0.58, cz, w - 0.34, 1.16, d - 0.06, 0xb2b8be, pbr.brushedAluminum)
      main.block(cx - 0.16, BASE_SG + 1.175, cz, w - 0.44, 0.026, d - 0.16, 0x352c22, solid)
      // Cantilevered matte-white standing desk ledge facing east + outdoor AC outlet box beneath
      main.block(f.x1 - 0.2, BASE_SG + 0.96, cz, 0.36, 0.055, d - 0.12, 0xffffff, pbr.matteWhiteCeiling)
      detail.block(f.x1 - 0.3, BASE_SG + 0.72, cz, 0.08, 0.16, 0.12, 0x45494e, steel)
      // Ornamental winter grasses & reeds crowning each tall box
      const rng = random(66120 + (f.variant ?? 0) * 19)
      for (let i = 0; i < 5; i++) {
        const sz = f.z0 + 0.25 + (i / 4) * (d - 0.5)
        const sc = 0.46 + rng() * 0.28
        main.block(cx - 0.16, BASE_SG + 1.19, sz, sc, sc * 0.85, sc, i % 2 ? 0xc9be82 : 0x99b372, kit.mat, rng() * 6.28, 0, 0, kit.grass)
      }
      break
    }

    case 'skyGardenNorthPlanter': {
      main.block(cx, BASE_SG + 0.28, cz - 0.2, w - 0.08, 0.56, d - 0.52, 0xb2b8be, pbr.brushedAluminum)
      main.block(cx, BASE_SG + 0.575, cz - 0.2, w - 0.2, 0.026, d - 0.64, 0x352c22, solid)
      main.block(cx, BASE_SG + 0.44, f.z1 - 0.24, w - 0.04, 0.08, 0.44, 0xffffff, pbr.matteWhiteCeiling)
      addWinterTreeInPlanter(main, detail, kit, cx - 0.8, BASE_SG + 0.59, cz - 0.22, 0.56, 3, 1.1)
      addWinterTreeInPlanter(main, detail, kit, cx + 0.9, BASE_SG + 0.59, cz - 0.22, 0.52, 1, 3.7)
      break
    }

    case 'skyGardenTrainCounter': {
      // Matte-white south Train View counter + galvanized steel legs + square white stools (6f_sky_garden_trainview_counter_2024.jpg)
      const counterZ = f.z1 - 0.26
      const stoolZ = f.z0 + 0.3
      main.block(cx, BASE_SG + 0.98, counterZ, w - 0.04, 0.064, 0.46, 0xffffff, pbr.matteWhiteCeiling)
      const legCount = Math.max(2, Math.round(w / 1.8) + 1)
      for (let i = 0; i < legCount; i++) {
        const lx = f.x0 + 0.18 + (i / (legCount - 1)) * (w - 0.36)
        for (const dz of [-0.16, 0.16]) {
          main.block(lx, BASE_SG + 0.474, counterZ + dz, 0.044, 0.946, 0.044, 0xb6bcc2, pbr.brushedAluminum)
        }
      }
      // Square matte-white stools aligned cleanly inside footprint
      const stools = Math.max(3, Math.floor(w / 1.15))
      for (let i = 0; i < stools; i++) {
        const sx = f.x0 + ((i + 0.5) / stools) * w
        main.block(sx, BASE_SG + 0.66, stoolZ, 0.44, 0.052, 0.44, 0xffffff, pbr.matteWhiteCeiling)
        for (const dx of [-0.17, 0.17]) {
          for (const dz of [-0.17, 0.17]) {
            detail.block(sx + dx, BASE_SG + 0.316, stoolZ + dz, 0.036, 0.632, 0.036, 0xb6bcc2, pbr.brushedAluminum)
          }
        }
      }
      break
    }

    case 'vestibuleWall': {
      // Ribbed-stone & clear-glass 風除室 vestibule framing the open Sky Garden doorway (z in [-65.2, -61.2])
      const h = 5.436
      main.block(cx, BASE_IN + h * 0.5, cz, w - 0.1, h, d - 0.04, 0xd4d7d5, pbr.travertine)
      // Horizontal split-face stone ribs on both west & east vestibule faces
      for (let ry = 0.4; ry < 4.9; ry += 0.38) {
        detail.block(f.x0 + 0.036, BASE_IN + ry, cz, 0.016, 0.018, d - 0.12, 0x9ea29e, solid)
        detail.block(f.x1 - 0.036, BASE_IN + ry, cz, 0.016, 0.018, d - 0.12, 0x9ea29e, solid)
      }
      if (f.variant === 0) {
        // Overhead vestibule door transom lintel spanning the 4.0 m open doorway z in [-65.2, -61.2]
        main.block(cx, 26.22, -63.2, w - 0.08, 2.48, 3.96, 0xffffff, pbr.darkCharcoalFrame)
        // Retracted open sliding glass door leaves parked neatly in north & south jamb pockets
        for (const dz of [-65.05, -61.35]) {
          main.block(cx, BASE_IN + 1.48, dz, 0.08, 2.94, 0.24, 0xffffff, pbr.darkCharcoalFrame)
        }
        // Iconic Sky Garden opening-hours graphic facing east into TSUTAYA / 廊下3
        atlasGuide.stamp('skyGardenSign', f.x1 - 0.01, BASE_IN + 1.65, -66.4, halfPi)
      }
      break
    }

    case 'swServiceCore': {
      // Closed matte-charcoal back-of-house service core (サービスEV / 事務室) with subtle vertical reveals
      const h = 5.436
      main.block(cx, BASE_IN + h * 0.5, cz, w, h, d, 0x26292e, pbr.darkCharcoalFrame)
      for (let rx = f.x0 + 1.5; rx < f.x1 - 0.6; rx += 1.8) {
        detail.block(rx, BASE_IN + h * 0.5, f.z0 - 0.014, 0.03, h - 0.2, 0.02, 0x3b4046, steel)
      }
      break
    }

    case 'tsutayaNorthCounter': {
      // Sleek north Grand Green window reading counter + minimalist counter stools
      const deskZ = f.z0 + 0.28
      const stoolZ = f.z1 - 0.26
      main.block(cx, BASE_IN + 0.74, deskZ, w - 0.04, 0.056, 0.48, 0xd8b489, pbr.walnut)
      for (let lx = f.x0 + 0.25; lx <= f.x1 - 0.2; lx += 2.2) {
        main.block(lx, BASE_IN + 0.355, deskZ, 0.05, 0.71, 0.42, 0xffffff, pbr.darkCharcoalFrame)
      }
      const stools = Math.max(4, Math.floor(w / 1.1))
      for (let i = 0; i < stools; i++) {
        const sx = f.x0 + ((i + 0.5) / stools) * w
        addGroundedChair(detail, sx, BASE_IN, stoolZ, pi, 0x3a3734, steel, false)
      }
      break
    }

    case 'tsutayaBookcase': {
      // Signature matte-black illuminated TSUTAYA BOOKSTORE shelf tower (6f_tsutaya_bookstore_aisle_west_ccc_2024.jpg)
      const h = f.height
      // Base kick plinth
      main.block(cx, BASE_IN + 0.14, cz, w, 0.28, d, 0x181a1d, pbr.darkCharcoalFrame)
      // Central solid divider spine
      main.block(cx, BASE_IN + 0.282 + (h - 0.282) * 0.5, cz, w - 0.04, h - 0.282, 0.08, 0x1c1e22, pbr.darkCharcoalFrame)
      // Vertical black steel shelf uprights
      const bays = Math.max(3, Math.round(w / 1.25))
      for (let i = 0; i <= bays; i++) {
        const ux = f.x0 + 0.03 + (i / bays) * (w - 0.06)
        main.block(ux, BASE_IN + 0.282 + (h - 0.282) * 0.5, cz, 0.05, h - 0.282, d - 0.04, 0x1d2024, pbr.darkCharcoalFrame)
      }
      // 6 illuminated shelf tiers on both north & south faces + colorful book spines!
      const shelfYs = [0.32, 0.76, 1.2, 1.64, 2.08, 2.52, 2.98]
      for (let s = 0; s < shelfYs.length; s++) {
        const sy = BASE_IN + shelfYs[s]
        if (sy > BASE_IN + h - 0.12) continue
        main.block(cx, sy, cz, w - 0.08, 0.032, d - 0.06, 0x24262b, steel)
        // Warm linear under-shelf LED strip on both north & south faces
        if (s > 0) {
          detail.block(cx, sy - 0.024, f.z0 + 0.05, w - 0.14, 0.016, 0.024, 0xffe4b8, glow)
          detail.block(cx, sy - 0.024, f.z1 - 0.05, w - 0.14, 0.016, 0.024, 0xffe4b8, glow)
        }
        // Colorful upright book spine rows on shelves 0..5
        if (s < shelfYs.length - 1) {
          for (let b = 0; b < bays; b++) {
            const bx0 = f.x0 + 0.06 + (b / bays) * (w - 0.12)
            const bx1 = f.x0 + 0.06 + ((b + 1) / bays) * (w - 0.12)
            addBookSpines(detail, bx0, bx1, sy + 0.018, f.z0 + 0.24, 67000 + (f.variant ?? 0) * 500 + s * 31 + b)
            addBookSpines(detail, bx0, bx1, sy + 0.018, f.z1 - 0.24, 68000 + (f.variant ?? 0) * 500 + s * 31 + b)
          }
        }
      }
      // Top cornice cap
      main.block(cx, BASE_IN + h - 0.04, cz, w + 0.04, 0.08, d + 0.04, 0x16181c, steel)
      // Category signage strip on south face of middle bookcases
      if (f.variant === 1 || f.variant === 2) {
        atlasGuide.stamp('bookCategoryRail', cx, BASE_IN + h - 0.22, f.z1 + 0.048, 0)
      }
      // Flagship east bookcase: illuminated white TSUTAYA BOOKSTORE fascia!
      if (f.variant === 3) {
        main.block(cx, BASE_IN + h + 0.42, cz, 4.92, 0.72, 0.22, 0x141619, steel)
        atlasMain.stamp('tsutayaHeader', cx, BASE_IN + h + 0.42, cz + 0.14, 0)
        atlasMain.stamp('tsutayaHeader', cx, BASE_IN + h + 0.42, cz - 0.14, pi)
      }
      break
    }

    case 'tsutayaOakTable': {
      // Warm light-oak display table with stacked art books & stationery trays
      main.block(cx, BASE_IN + 0.76, cz, w - 0.08, 0.07, d - 0.1, 0xdfba8e, pbr.warmOak)
      main.block(cx, BASE_IN + 0.36, cz, w - 0.36, 0.72, d - 0.38, 0x26282c, pbr.darkCharcoalFrame)
      // Curated book display stacks on top
      const colors = [0xd8c39b, 0x9b3e2e, 0x2c4b66, 0x45634f, 0xefe7d6, 0xb87f35]
      for (let i = 0; i < 6; i++) {
        const tx = f.x0 + 0.38 + (i / 5) * (w - 0.76)
        for (const dz of [-0.36, 0.36]) {
          detail.block(tx, BASE_IN + 0.85, cz + dz, 0.36, 0.1, 0.46, colors[(i + (dz > 0 ? 2 : 0)) % colors.length], solid)
        }
      }
      break
    }

    case 'tsutayaSofaNook': {
      // Plush olive-velvet 3-seat sofa + round oak cafe tables & chairs (6f_tsutaya_bookstore_sofa_nook_ccc_2024.jpg)
      const sofaZ = f.front === 'north' ? f.z1 - 0.46 : f.z0 + 0.46
      const backZ = f.front === 'north' ? f.z1 - 0.12 : f.z0 + 0.12
      const tableZ = f.front === 'north' ? f.z0 + 0.42 : f.z1 - 0.42
      const olive = 0x565d3f
      main.block(cx, BASE_IN + 0.12, sofaZ, w - 0.2, 0.24, 0.78, 0x242320, pbr.darkCharcoalFrame)
      main.block(cx, BASE_IN + 0.34, sofaZ, w - 0.22, 0.196, 0.76, olive, archPlasterMat())
      main.block(cx, BASE_IN + 0.64, backZ, w - 0.22, 0.44, 0.18, olive, archPlasterMat())
      for (const side of [-1, 1]) {
        main.block(cx + side * (w * 0.5 - 0.18), BASE_IN + 0.48, sofaZ, 0.16, 0.48, 0.76, olive, archPlasterMat())
      }
      // Paired round oak café tables in front of the sofa
      for (const side of [-1, 1]) {
        const tx = cx + side * (w * 0.24)
        detail.block(tx, BASE_IN + 0.02, tableZ, 0.42, 0.036, 0.42, 0x23262a, steel, 0, 0, 0, cylGeo)
        detail.block(tx, BASE_IN + 0.35, tableZ, 0.055, 0.62, 0.055, 0x26292e, steel, 0, 0, 0, cylGeo)
        detail.block(tx, BASE_IN + 0.68, tableZ, 0.66, 0.04, 0.66, 0xd8b182, pbr.warmOak, 0, 0, 0, cylGeo)
      }
      break
    }

    case 'tsutayaRegisterDesk': {
      // Matte-black checkout counter (leaves center-east pocket open for clerk at (-253.5, -69.1))
      main.block(f.x0 + 0.34, BASE_IN + 0.48, cz, 0.64, 0.96, d - 0.08, 0x1d1f23, pbr.darkCharcoalFrame)
      main.block(f.x0 + 0.34, BASE_IN + 0.985, cz, 0.68, 0.048, d - 0.04, 0xd4ad7e, pbr.warmOak)
      main.block(cx, BASE_IN + 0.48, f.z0 + 0.16, w - 0.08, 0.96, 0.28, 0x1d1f23, pbr.darkCharcoalFrame)
      main.block(cx, BASE_IN + 0.48, f.z1 - 0.16, w - 0.08, 0.96, 0.28, 0x1d1f23, pbr.darkCharcoalFrame)
      detail.block(f.x0 + 0.34, BASE_IN + 1.16, cz - 0.3, 0.34, 0.26, 0.28, 0x26292e, steel)
      break
    }

    case 'starbucksCounter': {
      // Curved off-white + warm wood-mosaic Starbucks Coffee Bar (6f_midrise_ev_security_doors_starbucks_2024.jpg)
      // Leaves inner barista pockets at (-248.0, -66.2) & (-245.2, -68.0) completely open above y = 22.02!
      // South serving counter + north pickup counter + west mosaic feature drum
      main.block(cx - 0.2, BASE_IN + 0.47, f.z1 - 0.34, w - 1.1, 0.94, 0.64, 0x242628, pbr.darkCharcoalFrame)
      main.block(cx - 0.2, BASE_IN + 0.97, f.z1 - 0.34, w - 1.04, 0.056, 0.72, 0xd8b182, pbr.warmOak)
      detail.block(cx - 0.2, BASE_IN + 0.91, f.z1 - 0.01, w - 1.16, 0.024, 0.024, 0xffe4b6, glow)

      main.block(cx - 0.2, BASE_IN + 0.47, f.z0 + 0.34, w - 1.1, 0.94, 0.64, 0x242628, pbr.darkCharcoalFrame)
      main.block(cx - 0.2, BASE_IN + 0.97, f.z0 + 0.34, w - 1.04, 0.056, 0.72, 0xd8b182, pbr.warmOak)

      // Signature curved off-white + staggered warm wood-mosaic east feature pier (east end of Starbucks)
      main.block(f.x1 - 0.46, BASE_IN + 1.72, cz, 0.88, 3.44, d - 0.16, 0xeae4d8, pbr.champagneLimestone)
      // Staggered warm oak mosaic vertical wood tiles on east curved pier face!
      for (let i = 0; i < 12; i++) {
        const mz = f.z0 + 0.32 + (i / 11) * (d - 0.64)
        const mh = 0.65 + ((i * 37) % 10) * 0.14
        detail.block(f.x1 - 0.01, BASE_IN + 1.1 + mh * 0.5, mz, 0.036, mh, 0.22, i % 2 ? 0xcfa06b : 0xb5824d, pbr.warmOak)
      }

      // Matte-black espresso machine + glass pastry vitrine on counter top
      detail.block(cx - 1.4, BASE_IN + 1.24, f.z1 - 0.34, 0.86, 0.48, 0.48, 0x222529, steel)
      detail.block(cx - 1.4, BASE_IN + 1.42, f.z1 - 0.08, 0.8, 0.05, 0.05, 0xffffff, pbr.brushedAluminum)
      detail.block(cx + 0.9, BASE_IN + 1.22, f.z1 - 0.34, 1.35, 0.42, 0.46, 0xffffff, pbr.clearGlass)
      for (let k = -2; k <= 2; k++) {
        detail.block(cx + 0.9 + k * 0.22, BASE_IN + 1.08, f.z1 - 0.34, 0.14, 0.07, 0.18, 0xd4964c, solid)
      }

      // Suspended black menu canopy + STARBUCKS menu board + glowing round green Siren blade sign!
      main.block(cx - 0.3, BASE_IN + 3.05, cz, w - 1.4, 0.12, 1.6, 0x191b1e, steel)
      main.block(cx - 0.3, BASE_IN + 2.6, cz, 2.9, 1.2, 0.12, 0x1b1f1e, steel)
      atlasMain.stamp('starbucksMenu', cx - 0.3, BASE_IN + 2.6, cz + 0.09, 0)
      atlasMain.stamp('starbucksMenu', cx - 0.3, BASE_IN + 2.6, cz - 0.09, pi)
      // Hanging steel suspension rods to ceiling
      for (const sx of [cx - 2.2, cx + 1.6]) {
        for (const sz of [cz - 0.65, cz + 0.65]) {
          detail.block(sx, BASE_IN + 4.28, sz, 0.036, 2.32, 0.036, 0x282b30, steel)
        }
      }
      // Iconic round green Starbucks Siren circular blade sign facing East & West down 廊下3!
      const sirenX = f.x1 - 0.46
      const sirenY = BASE_IN + 3.92
      const sirenZ = f.z1 + 0.02
      detail.block(sirenX, BASE_IN + 4.92, sirenZ, 0.042, 1.02, 0.042, 0x1e2220, steel)
      main.block(sirenX, sirenY, sirenZ, 0.98, 0.11, 0.98, 0x141816, steel, 0, 0, halfPi, fineCylGeo)
      placeRoundAtlasDisc(mainGroup, atlasMain, 'starbucksSiren', sirenX + 0.072, sirenY, sirenZ, 0.465, halfPi)
      placeRoundAtlasDisc(mainGroup, atlasMain, 'starbucksSiren', sirenX - 0.072, sirenY, sirenZ, 0.465, -halfPi)
      break
    }

    case 'starbucksCafeTable': {
      // Communal light-oak café table + grounded matte-black wood chairs
      main.block(cx, BASE_IN + 0.74, cz, w - 0.8, 0.06, 0.92, 0xdfba8e, pbr.warmOak)
      for (const dx of [-w * 0.34, 0, w * 0.34]) {
        main.block(cx + dx, BASE_IN + 0.355, cz, 0.08, 0.71, 0.72, 0x24262a, steel)
      }
      for (let i = 0; i < 5; i++) {
        const ux = f.x0 + 0.7 + (i / 4) * (w - 1.4)
        addGroundedChair(detail, ux, BASE_IN, f.z0 + 0.28, 0, 0x403832)
        addGroundedChair(detail, ux, BASE_IN, f.z1 - 0.28, pi, 0x403832)
      }
      break
    }

    case 'umekitaScope': {
      // Hero ~7 m matte-white hollow C-curved loop interactive kiosk (6f_sky_lobby_umekita_scope_esca_2024.jpg)
      // 1. Recessed matte-black plinth
      main.block(cx, BASE_IN + 0.16, cz + 0.08, w - 0.82, 0.32, d - 0.68, 0x181a1e, pbr.darkCharcoalFrame)
      // 2. Matte-white sculpted lower console body (narrowed clear of hollow C-cheeks)
      main.block(cx, BASE_IN + 0.62, cz + 0.18, 5.66, 0.596, 1.54, 0xffffff, pbr.matteWhiteCeiling)
      // 3. Matte-white upper cantilevered loop beam spanning cleanly into both C-loop arcs
      main.block(cx, BASE_IN + 2.18, cz - 0.16, 6.24, 0.28, 1.04, 0xffffff, pbr.matteWhiteCeiling)
      // 4. Sculpted sleek hollow West & East C-curve end cheeks (inner clearance cx +- 3.04 -> 0 OLED clipping!)
      for (const side of [-1, 1]) {
        const innerX = cx + side * 3.12
        const outerX = cx + side * 3.28
        // Sleek vertical outer shell + angled upper/lower curved shoulders forming an authentic hollow C-loop
        main.block(outerX, BASE_IN + 1.24, cz - 0.16, 0.28, 1.12, 1.04, 0xffffff, pbr.matteWhiteCeiling)
        main.block(innerX, BASE_IN + 1.94, cz - 0.16, 0.34, 0.38, 1.02, 0xffffff, pbr.matteWhiteCeiling, 0, 0, -side * 0.62)
        main.block(innerX, BASE_IN + 0.54, cz - 0.16, 0.34, 0.38, 1.02, 0xffffff, pbr.matteWhiteCeiling, 0, 0, side * 0.62)
        // Signature horizontal black waist band wrapping outer cheek nose
        detail.block(outerX + side * 0.155, BASE_IN + 1.24, cz - 0.16, 0.024, 0.16, 1.04, 0x1b1d20, steel)
      }
      // 5. Rear dark structural frame + translucent glowing OLED upper skyline display strip (4.68 m wide, 0 clipping!)
      main.block(cx, BASE_IN + 1.48, cz - 0.16, 4.74, 1.06, 0.08, 0xffffff, pbr.clearGlass)
      main.block(cx, BASE_IN + 1.48, cz - 0.16, 4.7, 1.0, 0.04, 0x0f2536, steel)
      atlasMain.stamp('umekitaScopeOled', cx, BASE_IN + 1.48, cz - 0.11, 0)
      atlasMain.stamp('umekitaScopeOled', cx, BASE_IN + 1.48, cz - 0.21, pi)
      // 6. Three angled south-facing interactive touchscreens along the sloping front table
      for (const side of [-1, 0, 1]) {
        const tx = cx + side * 1.78
        main.block(tx, BASE_IN + 0.98, cz + 0.62, 1.72, 0.06, 0.94, 0x1a1e24, steel, 0, 0.52)
        atlasMain.stamp('umekitaScopeTouch', tx, BASE_IN + 1.035, cz + 0.645, 0, { pitch: -1.05 })
      }
      // 7. Glowing floor projection plaque cleanly ahead of UMEKITA SCOPE (z = -70.65, y = 22.036)
      atlasMain.stamp('umekitaScopeFloor', cx, FLOOR_INDOOR + 0.016, f.z1 + 0.72, 0, { pitch: -halfPi })
      break
    }

    case 'skyLobbyBench': {
      // North modular dark-grey lounge sofa islands (6f_sky_lobby_shuttle_exit_2026.webp)
      const sofaColor = 0x45474b
      main.block(cx, BASE_IN + 0.08, cz, w - 0.16, 0.16, d - 0.16, 0x242629, pbr.darkCharcoalFrame)
      main.block(cx, BASE_IN + 0.28, cz, w - 0.08, 0.236, d - 0.08, sofaColor, archPlasterMat())
      // Low central backrest spine dividing north-facing & south-facing seats
      main.block(cx, BASE_IN + 0.58, cz, w - 0.6, 0.36, 0.34, 0x3b3d42, archPlasterMat())
      // Integrated warm-oak side-table cap at the east end
      detail.block(f.x1 - 0.32, BASE_IN + 0.44, cz, 0.54, 0.04, d - 0.24, 0xd8b489, pbr.walnut)
      break
    }

    case 'skyLobbyColumn': {
      // Glossy matte-black architectural structural column (6f_sky_lobby_umekita_scope_esca_2024.jpg)
      const h = 5.436
      detail.block(cx, BASE_IN + 0.07, cz, w + 0.03, 0.14, d + 0.03, 0x383c42, steel)
      main.block(cx, BASE_IN + 0.142 + (h - 0.142) * 0.5, cz, w, h - 0.142, d, 0x1a1c20, pbr.darkCharcoalFrame)
      break
    }

    case 'evBankLow':
      buildEvBankFacade(main, detail, atlasGuide, f, 'evPierLow', 3, false)
      break

    case 'evBankMid':
      buildEvBankFacade(main, detail, atlasGuide, f, 'evPierMid', 4, true)
      // Mounted sleek 6F Floor Directory Monolith on WEST stone pier (0 overlap with east pier evPierMid!)
      detail.block(f.x0 + 0.72, BASE_IN + 1.52, f.z0 - 0.08, 1.36, 1.84, 0.09, 0x1e2126, steel)
      atlasGuide.stamp('floorDirectory6f', f.x0 + 0.72, BASE_IN + 1.52, f.z0 - 0.15, pi)
      break

    case 'evBankShuttleFlank':
    case 'evBankShuttleRear': {
      // Clean ribbed-stone side return walls + rear shaft core strictly behind z = -60.92
      // (zero overlap with inogateOfficeShuttleLift 6F monolith [-224.01, -215.19] x [-63.61, -60.95]!)
      const h = 5.436
      main.block(f.x0 + 0.16, BASE_IN + h * 0.5, cz, 0.3, h, d - 0.12, 0xd4d7d5, pbr.travertine)
      main.block(f.x1 - 0.16, BASE_IN + h * 0.5, cz, 0.3, h, d - 0.12, 0xd4d7d5, pbr.travertine)
      main.block(cx, BASE_IN + h * 0.5, -53.55, w - 0.66, h, 2.86, 0x26292e, pbr.darkCharcoalFrame)
      break
    }

    case 'evBankHigh':
      buildEvBankFacade(main, detail, atlasGuide, f, 'evPierHigh', 4, true)
      break

    case 'eastRestroomCore': {
      // Public Restroom (多目的トイレ / MWC1 / WWC1) & Smoking Room (喫煙室) portals along south 廊下2
      const h = 5.436
      main.block(cx, BASE_IN + h * 0.5, cz + 0.16, w, h, d - 0.32, 0x222529, pbr.darkCharcoalFrame)
      // Matte-black vertical slats along the Restroom portal (west two-thirds)
      for (let rx = f.x0 + 0.4; rx <= -189.2; rx += 0.28) {
        detail.block(rx, BASE_IN + 1.85, f.z0 + 0.02, 0.06, 3.66, 0.08, 0x191b1f, steel)
      }
      // Illuminated Restroom & Smoking Room portal headers facing north into 廊下2
      atlasGuide.stamp('wcPortalSign', -193.0, BASE_IN + 2.55, f.z0 - 0.03, pi)
      // Frosted-glass Smoking Room privacy screen + header (east third)
      main.block(-186.3, BASE_IN + 1.4, f.z0 + 0.03, 3.8, 2.76, 0.04, 0xffffff, pbr.frostedGlass)
      atlasGuide.stamp('smokingSign', -186.3, BASE_IN + 2.55, f.z0 - 0.03, pi)
      break
    }

    case 'eastCorridorEndCore': {
      const h = 5.436
      main.block(cx, BASE_IN + h * 0.5, cz, w, h, d, 0x24272c, pbr.darkCharcoalFrame)
      // Glowing green Japanese emergency exit sign at east end of 廊下2 (6f_east_corridor_restroom_portal_2024.jpg)
      detail.block(f.x0 - 0.03, BASE_IN + 3.05, cz, 0.04, 0.28, 0.34, 0x4be38a, glow)
      break
    }

    case 'shareLoungePaidZone': {
      buildShareLoungeInterior(main, detail, atlasMain, f)
      break
    }
  }
}

// ----------------------------------------------------------------------------
// 7. Full Richly Furnished Paid 120-Seat SHARE LOUNGE Showcase (x >= -203.5)
// ----------------------------------------------------------------------------

function buildShareLoungeInterior(
  main: Batch,
  detail: Batch,
  atlasMain: OscSignAtlas,
  f: Inogate6fFixtureSpec,
) {
  const pbr = oscRetailPbr()
  const rx = f.x0 // -203.5 exact public/paid boundary

  // 1. South warm-grey smooth plaster partition wall along 廊下2 (z = -64.4)
  main.block(-193.6, BASE_IN + 2.718, -64.48, 19.6, 5.436, 0.16, 0xcac6be, pbr.champagneLimestone)

  // 2. Exact Public/Paid Boundary at x = -203.5 (6f_share_lounge_entrance_boundary_official.webp):
  //    a) North low ribbed dark-charcoal snack L-counter (z in [-82.5, -73.0], height 1.04 m)
  main.block(rx + 0.42, BASE_IN + 0.49, -77.75, 0.78, 0.98, 9.4, 0x26282c, pbr.darkCharcoalFrame)
  main.block(rx + 0.42, BASE_IN + 1.01, -77.75, 0.84, 0.056, 9.46, 0x3b3e42, steel)
  // Horizontal rib bands + glowing warm amber LED under-lip along west face
  for (const ry of [0.28, 0.56, 0.84]) {
    detail.block(rx + 0.015, BASE_IN + ry, -77.75, 0.02, 0.024, 9.3, 0x3e4146, steel)
  }
  detail.block(rx + 0.015, BASE_IN + 0.96, -77.75, 0.024, 0.024, 9.24, 0xffdfb0, glow)
  // Illuminated snack/nut glass jar dispensers along north return of L-counter
  for (let i = 0; i < 6; i++) {
    detail.block(rx + 0.42, BASE_IN + 1.24, -81.8 + i * 0.45, 0.22, 0.36, 0.22, 0xd8a864, pbr.clearGlass, 0, 0, 0, cylGeo)
  }

  //    b) South matte-black check-in reception desk (z in [-71.0, -64.8], height 1.04 m)
  //       Leaves space behind desk at (-201.9, -68.4) open for receptionist!
  main.block(rx + 0.42, BASE_IN + 0.12, -67.9, 0.72, 0.14, 5.9, 0x15171a, pbr.darkCharcoalFrame)
  detail.block(rx + 0.04, BASE_IN + 0.05, -67.9, 0.03, 0.04, 5.7, 0xffdfb0, glow)
  main.block(rx + 0.42, BASE_IN + 0.6, -67.9, 0.8, 0.82, 6.0, 0x1a1c20, pbr.darkCharcoalFrame)
  main.block(rx + 0.42, BASE_IN + 1.03, -67.9, 0.84, 0.04, 6.04, 0x26282c, steel)
  // Check-in iPad kiosks on reception desk
  for (const iz of [-69.6, -66.8]) {
    detail.block(rx + 0.38, BASE_IN + 1.16, iz, 0.06, 0.28, 0.42, 0x1c2026, steel)
    atlasMain.stamp('shareLoungeIpad', rx + 0.33, BASE_IN + 1.16, iz, -halfPi)
  }
  // Vertical matte-black back accent pier behind reception holding pricing/hours board
  main.block(rx + 2.4, BASE_IN + 2.718, -65.9, 0.24, 5.436, 2.5, 0x181a1e, pbr.darkCharcoalFrame)
  atlasMain.stamp('shareLoungeRates', rx + 2.24, BASE_IN + 1.85, -65.9, -halfPi)

  //    c) Low sleek stanchion ribbon closing the check-in throat (z in [-73.0, -71.0])
  for (const sz of [-72.8, -71.2]) {
    detail.block(rx + 0.2, BASE_IN + 0.44, sz, 0.06, 0.88, 0.06, 0x2a2d32, steel, 0, 0, 0, cylGeo)
  }
  detail.block(rx + 0.2, BASE_IN + 0.78, -72.0, 0.03, 0.05, 1.56, 0x3b3f45, solid)

  //    d) Iconic floating backlit white SHARE LOUNGE header suspended above entrance
  main.block(rx + 0.22, BASE_IN + 3.35, -72.0, 0.14, 0.72, 4.72, 0x141619, steel)
  atlasMain.stamp('shareLoungeHeader', rx + 0.12, BASE_IN + 3.35, -72.0, -halfPi)
  for (const sz of [-73.9, -70.1]) {
    detail.block(rx + 0.22, BASE_IN + 4.54, sz, 0.036, 1.64, 0.036, 0x2a2d32, steel)
  }

  // 3. West Lounge Modular Charcoal Sofas + Veined Marble Coffee Tables + Tan Window Seats
  //    (6f_share_lounge_sofa_twilight_ccc_2024.jpg)
  for (const sx of [-199.4, -195.2]) {
    // Modular charcoal leather sofa facing north/south
    main.block(sx, BASE_IN + 0.26, -74.8, 3.2, 0.44, 0.96, 0x36383c, archPlasterMat())
    main.block(sx, BASE_IN + 0.62, -74.4, 3.2, 0.32, 0.22, 0x2e3034, archPlasterMat())
    // Sculptural veined-marble coffee table
    main.block(sx, BASE_IN + 0.22, -76.35, 2.2, 0.42, 0.88, 0x9ea3a8, pbr.champagneLimestone)
    // Facing fabric lounge armchairs
    for (const dx of [-0.75, 0, 0.75]) {
      addGroundedChair(detail, sx + dx, BASE_IN, -77.6, 0, 0x565452, steel, true)
    }
  }
  // Warm tan/ochre low lounge chairs overlooking Grand Green along the north glass
  for (let i = 0; i < 6; i++) {
    const wx = -200.5 + i * 2.1
    const wz = inogateNorthZ(wx) + 1.35
    main.block(wx, BASE_IN + 0.24, wz, 0.88, 0.36, 0.76, 0x9f7b44, archPlasterMat())
    main.block(wx, BASE_IN + 0.56, wz + 0.28, 0.88, 0.36, 0.18, 0x94703c, archPlasterMat())
  }

  // 4. Central Illuminated Bookcase & Drink/Snack Bar Island (x in [-199.5, -192.0] x z in [-71.5, -66.0])
  main.block(-195.8, BASE_IN + 1.55, -70.6, 6.2, 3.06, 0.76, 0x1c1e22, pbr.darkCharcoalFrame)
  for (let s = 0; s < 5; s++) {
    const sy = BASE_IN + 0.45 + s * 0.52
    detail.block(-195.8, sy, -70.2, 6.0, 0.022, 0.03, 0xffe4b8, glow)
    addBookSpines(detail, -198.6, -193.0, sy + 0.016, -70.38, 69100 + s * 29)
  }
  // Drink & coffee bar island
  main.block(-195.8, BASE_IN + 0.48, -67.6, 5.4, 0.94, 1.24, 0x26282c, pbr.darkCharcoalFrame)
  main.block(-195.8, BASE_IN + 0.98, -67.6, 5.48, 0.056, 1.32, 0xd8b182, pbr.warmOak)
  detail.block(-197.4, BASE_IN + 1.24, -67.6, 0.68, 0.46, 0.5, 0x222529, steel)
  detail.block(-194.6, BASE_IN + 1.22, -67.6, 0.96, 0.42, 0.46, 0xffffff, pbr.clearGlass)

  // 5. East Walnut-Partitioned 1-Person Focus Desks + Suspended Warm Linear LED Bars
  //    (6f_share_lounge_focus_desks_twilight_ccc_2024.jpg)
  for (const colX of [-191.6, -188.6]) {
    // Longitudinal walnut spine divider + desk surfaces
    main.block(colX, BASE_IN + 0.68, -77.6, 0.08, 1.32, 9.2, 0xaa7348, pbr.walnut)
    for (const side of [-1, 1]) {
      main.block(colX + side * 0.42, BASE_IN + 0.72, -77.6, 0.74, 0.044, 9.0, 0xc2b2a0, pbr.walnut)
    }
    // Transverse walnut booth walls & caramel leather swivel chairs
    for (let i = 0; i <= 5; i++) {
      const bz = -82.1 + i * 1.8
      main.block(colX, BASE_IN + 0.68, bz, 1.62, 1.32, 0.06, 0xaa7348, pbr.walnut)
      if (i < 5) {
        addGroundedChair(detail, colX - 0.66, BASE_IN, bz + 0.9, halfPi, 0xb87344, steel, true)
        addGroundedChair(detail, colX + 0.66, BASE_IN, bz + 0.9, -halfPi, 0xb87344, steel, true)
      }
    }
    // Continuous glowing suspended warm linear LED bar hovering above focus desk spine!
    detail.block(colX, BASE_IN + 2.08, -77.6, 0.055, 0.045, 9.2, 0xffe4b6, glow)
    for (const pz of [-82.0, -77.6, -73.2]) {
      detail.block(colX, BASE_IN + 1.7, pz, 0.024, 0.72, 0.024, 0x26292e, steel)
    }
  }

  // 6. South Glazed Focus Booths (ブース1-5, x in [-191.8, -187.0] x z in [-69.6, -65.2])
  main.block(-189.4, BASE_IN + 1.3, -69.5, 4.8, 2.58, 0.06, 0xffffff, pbr.clearGlass)
  for (let i = 0; i <= 4; i++) {
    main.block(-191.8 + i * 1.2, BASE_IN + 1.3, -67.4, 0.06, 2.58, 4.1, 0x222529, pbr.darkCharcoalFrame)
  }

  // 7. Far-East Corner Glass Meeting Rooms: ROOM A (NE, 8-seat) & ROOM B (SE, 10-seat)
  //    (6f_share_lounge_room_a_twilight_ccc_2024.jpg & 6f_share_lounge_room_b_trainview_night_official.jpg)
  // Glazed west partition separating meeting rooms from focus desks (glass inset 0.02 m top/bottom -> 0 coplanar!)
  main.block(-186.35, BASE_IN + 2.718, -74.6, 0.06, 5.396, 19.72, 0xffffff, pbr.clearGlass)
  for (const mz of [-84.2, -79.2, -73.0, -68.6, -64.8]) {
    main.block(-186.35, BASE_IN + 2.718, mz, 0.1, 5.436, 0.1, 0xffffff, pbr.darkCharcoalFrame)
  }
  // Matte-black acoustic divider between ROOM A (north) & ROOM B (south)
  main.block(-184.0, BASE_IN + 2.718, -72.8, 4.6, 5.436, 0.16, 0x1a1c20, pbr.darkCharcoalFrame)

  // ROOM A (NE corner: walnut 8-seat conference table + tan fabric armchairs)
  const roomAY = FLOOR_CARPET + 0.004
  main.block(-184.0, roomAY + 0.74, -78.4, 1.32, 0.064, 5.4, 0x8c6345, pbr.walnut)
  for (const lz of [-80.4, -76.4]) {
    main.block(-184.0, roomAY + 0.355, lz, 0.78, 0.71, 0.1, 0x222428, steel)
  }
  for (let i = 0; i < 4; i++) {
    const cz = -80.4 + i * 1.32
    addGroundedChair(detail, -185.05, roomAY, cz, halfPi, 0xa88a72)
    addGroundedChair(detail, -182.95, roomAY, cz, -halfPi, 0xa88a72)
  }

  // ROOM B (SE corner: natural oak 10-seat table + caramel bentwood chairs + dark wall monitor)
  main.block(-184.0, roomAY + 0.74, -68.6, 1.36, 0.064, 5.6, 0xdfba8e, pbr.warmOak)
  detail.block(-184.0, roomAY + 0.778, -68.6, 0.14, 0.012, 3.8, 0x24262a, steel)
  for (const lz of [-70.6, -66.6]) {
    main.block(-184.0, roomAY + 0.355, lz, 0.78, 0.71, 0.1, 0x222428, steel)
  }
  for (let i = 0; i < 5; i++) {
    const cz = -70.8 + i * 1.1
    addGroundedChair(detail, -185.08, roomAY, cz, halfPi, 0xb87a4b)
    addGroundedChair(detail, -182.92, roomAY, cz, -halfPi, 0xb87a4b)
  }
  // Wall-mounted dark widescreen display on ROOM B north divider wall (facing south)
  detail.block(-184.0, roomAY + 1.85, -72.66, 2.1, 1.18, 0.07, 0x14171c, steel)
}

// ----------------------------------------------------------------------------
// 8. Public Scene Builder Entry Point: inogate6fArt(scene)
// ----------------------------------------------------------------------------

export function inogate6fArt(scene: T.Scene): (p: Pos) => void {
  const { atlasMain, atlasGuide } = createInogate6fAtlases()
  const kit = greeneryKit(scene)

  const atriumEdgeGroup = new T.Group()
  atriumEdgeGroup.name = 'INOGATE Osaka 6F Exterior Shell'
  const mainGroup = new T.Group()
  mainGroup.name = 'INOGATE Osaka 6F Interior'
  const detailGroup = new T.Group()
  detailGroup.name = 'INOGATE Osaka 6F Details'
  scene.add(atriumEdgeGroup, mainGroup, detailGroup)

  const edgeBatch = new Batch(atriumEdgeGroup)
  const mainBatch = new Batch(mainGroup)
  const detailBatch = new Batch(detailGroup)

  buildExteriorShell(edgeBatch, atlasMain, atriumEdgeGroup)
  buildFloorsAndCeilings(mainBatch, detailBatch)

  for (const f of inogate6fFixtures) {
    buildFixture(mainBatch, detailBatch, atlasMain, atlasGuide, mainGroup, kit, f)
  }

  edgeBatch.finish(260)
  mainBatch.finish(125)
  detailBatch.finish(85)
  atlasMain.flush(mainGroup, 125)
  atlasGuide.flush(mainGroup, 110)

  return oscFloorVisibility({
    floorY: INOGATE_6F_Y,
    x0: -306,
    x1: -181,
    z0: -86,
    z1: -51,
    pad: 75,
    dy: 6.2,
    detailPad: 50,
    detailDy: 4.5,
    atriumPad: 260,
    atriumMinY: 0,
  }).attach(mainGroup, detailGroup, atriumEdgeGroup)
}
