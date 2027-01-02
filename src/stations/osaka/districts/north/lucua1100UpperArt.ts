import * as T from 'three'
import { Batch, glow, label, onResetArt, solid, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import type { Ink } from '../../signage/index.ts'
import { addWellCollar } from '../../station/plenumKit.ts'
import {
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import { subtractBoxes, type Box2D } from './lucua1100MidLayout.ts'
import {
  LUCUA1100_9F_BOOK_CUBE,
  LUCUA1100_9F_OVAL_SHELVES,
  LUCUA1100_9F_SHARE_LOUNGE_CORE,
  LUCUA1100_9F_STARBUCKS,
  LUCUA1100_UPPER_BLADES,
  LUCUA1100_UPPER_CEILINGS,
  LUCUA1100_UPPER_COLUMNS,
  LUCUA1100_UPPER_ENVELOPE,
  LUCUA1100_UPPER_ESC_SPINES,
  LUCUA1100_UPPER_ESCALATORS,
  LUCUA1100_UPPER_FURNITURE,
  LUCUA1100_UPPER_SHOPS,
  LUCUA1100_UPPER_Y,
  upperCeilingHolesFor,
  upperFloorHolesFor,
  type FurnitureClusterSpec,
  type Lucua1100UpperBladeSpec,
  type Lucua1100UpperFaceDir,
  type Lucua1100UpperFloorNum,
  type Lucua1100UpperShopSpec,
} from './lucua1100UpperLayout.ts'

// ============================================================================
// 4K Architectural & Interior Art for LUCUA 1100 (West Wing) 7F–9F
//   - 7F (y = 26): Lifestyle, Furniture & bills Osaka (joins 7F Atrium Bridge)
//   - 8F (y = 29.5): isetan Men's Style & SANWA COFFEE WORKS (dark luxury)
//   - 9F (y = 33, 6.0 m LOFT): 梅田 蔦屋書店 (Walnut Checkerboard Loft Ceiling,
//     155 m Oval Bookshelf Promenade, Circular Copper Starbucks Hub,
//     SHARE LOUNGE w/ Cyan Neon & Silver Ducts, Camera Kitamura Apple ASP,
//     LE GARAGE Pressed-Tin Cafe & Loft Garden Lounge)
//
// Performance, VRAM & Quality Guardrails:
//   - Strictly 3 packed OscSignAtlas instances (1 per floor, <= 2048x1600,
//     FrontSide only, <= 12% aspect error, 1 draw call per floor via flush()).
//   - Shared oscRetailPbr() palette (zero extra canvas textures).
//   - oscFloorVisibility culling (dy=4.8 / detailDy=3.6 on 7F & 8F;
//     dy=6.8 / detailDy=5.6 on 9F so the 6.0 m loft ceiling never pops out).
//   - Strictly grounded furniture legs (0 floating legs), 0 DoubleSide,
//     0 coplanar overlaps, and clean onResetArt() geometry disposal.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const sides = [-1, 1] as const

const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const octDiscGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const bellGeo = new T.ConeGeometry(0.5, 1, 14)

// Module-owned procedural materials lazily created and cleanly disposed on resetArt()
let copperPatinaMat: T.MeshStandardMaterial | null = null
let pressedTinMat: T.MeshStandardMaterial | null = null
let terracottaCarpetMat: T.MeshStandardMaterial | null = null

function getUpperSpecialMats() {
  if (!copperPatinaMat) {
    copperPatinaMat = new T.MeshStandardMaterial({
      name: 'LUCUA 1100 9F Weathered Copper Patina',
      color: 0x8a5430,
      roughness: 0.42,
      metalness: 0.68,
      emissive: 0x26150a,
      emissiveIntensity: 0.22,
      side: T.FrontSide,
    })
  }
  if (!pressedTinMat) {
    pressedTinMat = new T.MeshStandardMaterial({
      name: 'LUCUA 1100 9F LE GARAGE Pressed Tin',
      color: 0xc2c7cb,
      roughness: 0.26,
      metalness: 0.78,
      emissive: 0x282b2e,
      emissiveIntensity: 0.2,
      side: T.FrontSide,
    })
  }
  if (!terracottaCarpetMat) {
    terracottaCarpetMat = new T.MeshStandardMaterial({
      name: 'LUCUA 1100 9F Tsutaya Terracotta Carpet',
      color: 0x7a3b28,
      roughness: 0.92,
      metalness: 0.02,
      emissive: 0x28120c,
      emissiveIntensity: 0.24,
      side: T.FrontSide,
    })
  }
  return { copperPatinaMat, pressedTinMat, terracottaCarpetMat }
}

onResetArt(() => {
  copperPatinaMat?.dispose()
  pressedTinMat?.dispose()
  terracottaCarpetMat?.dispose()
  copperPatinaMat = null
  pressedTinMat = null
  terracottaCarpetMat = null
})

// ----------------------------------------------------------------------------
// Shared Helpers: Face Metrics, Sign Registration, Blades, Grounded Furniture
// ----------------------------------------------------------------------------

function faceMetrics(shop: Lucua1100UpperShopSpec, dir: Lucua1100UpperFaceDir) {
  const cx = (shop.x0 + shop.x1) / 2
  const cz = (shop.z0 + shop.z1) / 2
  const w = shop.x1 - shop.x0
  const d = shop.z1 - shop.z0
  if (dir === 'south') return { x: cx, z: shop.z1, span: w, depth: d, rotY: 0, nx: 0, nz: 1 }
  if (dir === 'north') return { x: cx, z: shop.z0, span: w, depth: d, rotY: pi, nx: 0, nz: -1 }
  if (dir === 'east') return { x: shop.x1, z: cz, span: d, depth: w, rotY: halfPi, nx: 1, nz: 0 }
  return { x: shop.x0, z: cz, span: d, depth: w, rotY: -halfPi, nx: -1, nz: 0 }
}

function drawBladeFace(
  c: Ink,
  w: number,
  h: number,
  bg: string,
  fg: string,
  accent: string,
  jp: string,
  en: string,
) {
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  const bar = Math.max(4, Math.round(h * 0.08))
  c.fillStyle = accent
  c.fillRect(0, 0, w, bar)
  c.fillRect(0, h - bar, w, bar)
  label(c, jp, w * 0.5, h * 0.42, h * 0.31, fg, 760, 'center', w * 0.9)
  label(c, en, w * 0.5, h * 0.76, h * 0.19, fg, 540, 'center', w * 0.9)
}

function registerShopPanels(atlas: OscSignAtlas, shop: Lucua1100UpperShopSpec) {
  const dirs: Lucua1100UpperFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
  for (const dir of dirs) {
    const f = faceMetrics(shop, dir)
    const signW = Math.max(1.8, Math.min(f.span - 0.6, shop.floor === 9 ? 6.8 : 6.0))
    const signH = shop.floor === 9 ? 0.68 : 0.56
    const id = `${shop.id}-${dir}`
    if (atlas.hasPanel(id)) continue
    atlas.addPanel(
      id,
      signW,
      signH,
      (c, cw, ch) => {
        if (shop.theme === 'bills') {
          c.fillStyle = '#f2eadc'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#b97c5a'
          c.fillRect(0, ch - 6, cw, 6)
          label(c, 'bills', cw * 0.5, ch * 0.44, ch * 0.52, '#4c3a2d', 640, 'center', cw * 0.6)
          label(c, 'OSAKA  ·  ALL-DAY DINING', cw * 0.5, ch * 0.8, ch * 0.19, '#7a5d46', 600, 'center', cw * 0.82)
        } else if (shop.theme === 'keyuca') {
          c.fillStyle = '#6c5545'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#c4a472'
          c.fillRect(0, 0, cw, 5)
          c.save()
          c.shadowColor = '#fff6e0'
          c.shadowBlur = Math.max(8, ch * 0.16)
          label(c, 'K E Y U C A', cw * 0.5, ch * 0.54, ch * 0.48, '#ffffff', 760, 'center', cw * 0.82)
          c.restore()
        } else if (shop.theme === 'isetanMens') {
          c.fillStyle = '#1b1a19'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#c2a472'
          c.fillRect(0, ch - 4, cw, 4)
          label(c, shop.name, cw * 0.5, ch * 0.42, ch * 0.36, '#f4ece0', 640, 'center', cw * 0.88)
          label(c, shop.sub, cw * 0.5, ch * 0.77, ch * 0.18, '#c2a472', 540, 'center', cw * 0.88)
        } else if (shop.theme === 'sanwaCoffee') {
          c.fillStyle = '#252422'
          c.fillRect(0, 0, cw, ch)
          c.strokeStyle = '#c49860'
          c.lineWidth = 4
          c.strokeRect(6, 6, cw - 12, ch - 12)
          label(c, 'SANWA COFFEE WORKS', cw * 0.5, ch * 0.46, ch * 0.36, '#ffffff', 800, 'center', cw * 0.86)
          label(c, 'ROASTERY & ESPRESSO BAR', cw * 0.5, ch * 0.79, ch * 0.17, '#dfc49c', 580, 'center', cw * 0.82)
        } else if (shop.theme === 'kitamura') {
          // Matches 9f_lucua1100_kitamura_apple_asp.jpg: sleek matte-black bar embedded in walnut wall
          c.fillStyle = '#151516'
          c.fillRect(0, 0, cw, ch)
          label(c, 'kitamura', cw * 0.34, ch * 0.54, ch * 0.52, '#ffffff', 780, 'center', cw * 0.52)
          c.fillStyle = '#48484c'
          c.fillRect(cw * 0.64, ch * 0.2, 3, ch * 0.6)
          label(c, 'Apple 正規サービス', cw * 0.82, ch * 0.4, ch * 0.22, '#f2f2f2', 640, 'center', cw * 0.32)
          label(c, 'プロバイダ', cw * 0.82, ch * 0.68, ch * 0.2, '#d4d4d8', 560, 'center', cw * 0.3)
        } else if (shop.theme === 'leGarage') {
          c.fillStyle = '#f3f1ec'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#282624'
          c.fillRect(0, ch - 6, cw, 6)
          label(c, 'LE GARAGE', cw * 0.5, ch * 0.46, ch * 0.48, '#262422', 820, 'center', cw * 0.82)
          label(c, 'Cafe & Bar  ·  UMEDA TSUTAYA BOOKS', cw * 0.5, ch * 0.8, ch * 0.17, '#645c54', 580, 'center', cw * 0.86)
        } else {
          drawOscFascia(c, cw, ch, {
            title: shop.name,
            sub: shop.sub,
            bg: shop.fasciaBg,
            fg: shop.fasciaFg,
            accent: shop.accent,
          })
        }
      },
      { texts: [shop.name, shop.sub] },
    )
  }
}

function registerBlades(atlas: OscSignAtlas, blades: readonly Lucua1100UpperBladeSpec[]) {
  for (const bl of blades) {
    atlas.addPanel(
      `${bl.id}-f`,
      bl.w - 0.08,
      bl.h - 0.06,
      (c, cw, ch) => drawBladeFace(c, cw, ch, bl.bg, bl.fg, bl.accent, bl.frontJp, bl.frontEn),
      { texts: [bl.frontJp, bl.frontEn] },
    )
    atlas.addPanel(
      `${bl.id}-b`,
      bl.w - 0.08,
      bl.h - 0.06,
      (c, cw, ch) => drawBladeFace(c, cw, ch, bl.bg, bl.fg, bl.accent, bl.backJp, bl.backEn),
      { texts: [bl.backJp, bl.backEn] },
    )
  }
}

function placeBlades(b: Batch, atlas: OscSignAtlas, blades: readonly Lucua1100UpperBladeSpec[], ceilingY: number) {
  for (const bl of blades) {
    b.block(bl.x, bl.mountY, bl.z, bl.w, bl.h, 0.08, 0x262527, steel, bl.rotY)
    const rodTop = ceilingY - 0.015
    const rodBot = bl.mountY + bl.h / 2 + 0.004
    if (rodTop > rodBot + 0.04) {
      const cosR = Math.cos(bl.rotY)
      const sinR = Math.sin(bl.rotY)
      for (const s of sides) {
        const u = s * (bl.w * 0.36)
        const rx = bl.x + cosR * u
        const rz = bl.z - sinR * u
        b.block(rx, (rodBot + rodTop) / 2, rz, 0.026, rodTop - rodBot, 0.026, 0x8e949a, steel)
      }
    }
    const nx = Math.sin(bl.rotY) * 0.052
    const nz = Math.cos(bl.rotY) * 0.052
    atlas.stamp(`${bl.id}-f`, bl.x + nx, bl.mountY, bl.z + nz, bl.rotY)
    atlas.stamp(`${bl.id}-b`, bl.x - nx, bl.mountY, bl.z - nz, bl.rotY + pi)
  }
}

// Grounded 4-leg rectangular table + optional grounded chairs (ZERO floating legs, ZERO coplanar overlaps!)
function drawGroundedTable(
  b: Batch,
  cx: number,
  y: number,
  cz: number,
  w: number,
  d: number,
  h: number,
  topColor: number,
  legColor: number,
  topMat: T.Material,
  legMat: T.Material,
) {
  const topT = 0.055
  const legH = h - topT - 0.004
  b.block(cx, y + h - topT / 2, cz, w, topT, d, topColor, topMat)
  for (const sx of sides) {
    for (const sz of sides) {
      b.block(
        cx + sx * (w / 2 - 0.07),
        y + legH / 2,
        cz + sz * (d / 2 - 0.07),
        0.052,
        legH,
        0.052,
        legColor,
        legMat,
      )
    }
  }
}

function drawGroundedChair(
  b: Batch,
  cx: number,
  y: number,
  cz: number,
  seatColor: number,
  frameColor: number,
  frameMat: T.Material,
  backDirZ: -1 | 1,
) {
  const seatH = 0.44
  const legH = seatH - 0.044
  const cw = 0.44
  const cd = 0.44
  // Four strictly grounded legs reaching y = floor exact
  for (const sx of sides) {
    for (const sz of sides) {
      b.block(cx + sx * 0.17, y + legH / 2, cz + sz * 0.17, 0.036, legH, 0.036, frameColor, frameMat)
    }
  }
  // Cushion seat & backrest
  b.block(cx, y + seatH, cz, cw, 0.068, cd, seatColor, solid)
  b.block(cx, y + seatH + 0.24, cz + backDirZ * 0.19, cw - 0.02, 0.36, 0.052, seatColor, solid)
}

function drawGroundedBarStool(
  b: Batch,
  cx: number,
  y: number,
  cz: number,
  seatColor: number,
  frameColor: number,
) {
  const seatH = 0.68
  b.block(cx, y + 0.02, cz, 0.36, 0.04, 0.36, frameColor, steel, 0, 0, 0, discGeo)
  b.block(cx, y + 0.04 + (seatH - 0.09) / 2, cz, 0.045, seatH - 0.09, 0.045, frameColor, steel, 0, 0, 0, discGeo)
  b.block(cx, y + seatH - 0.02, cz, 0.34, 0.052, 0.34, seatColor, solid, 0, 0, 0, discGeo)
}

function drawIndoorTree(b: Batch, cx: number, y: number, cz: number, totalH: number, potColor: number) {
  const potH = 0.56
  b.block(cx, y + potH / 2, cz, 0.62, potH, 0.62, potColor, solid, 0, 0, 0, discGeo)
  const trunkH = totalH * 0.55
  b.block(cx, y + potH + trunkH / 2, cz, 0.1, trunkH, 0.1, 0x4c3626, solid, 0, 0, 0, discGeo)
  const canopyBase = y + potH + trunkH * 0.72
  const leaves: readonly [number, number, number, number, number][] = [
    [0, 0.55, 0, 1.05, 0x3b6c34],
    [-0.36, 0.22, 0.24, 0.78, 0x4b7e3e],
    [0.34, 0.32, -0.22, 0.82, 0x2f5a2a],
    [0.2, 0.82, 0.22, 0.72, 0x46793b],
    [-0.24, 0.72, -0.26, 0.74, 0x366530],
  ]
  for (const [dx, dy, dz, r, col] of leaves) {
    b.dot(cx + dx, canopyBase + dy, cz + dz, r, r * 0.78, r, col, solid, true)
  }
}

// ----------------------------------------------------------------------------
// Helper: Standard Retail Boutique Shell (Strictly Disjoint Y Tiers -> 0 Coplanar!)
// ----------------------------------------------------------------------------

function drawStandardShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  shop: Lucua1100UpperShopSpec,
) {
  const cx = (shop.x0 + shop.x1) / 2
  const cz = (shop.z0 + shop.z1) / 2
  const w = shop.x1 - shop.x0
  const d = shop.z1 - shop.z0
  const h = shop.height
  const y = shop.y

  const isDark =
    shop.theme === 'isetanMens' ||
    shop.theme === 'northFace' ||
    shop.theme === 'kashiyama' ||
    shop.theme === 'urbanResearch' ||
    shop.theme === 'mensFashion' ||
    shop.theme === 'unitedTokyo' ||
    shop.theme === 'clarks' ||
    shop.theme === 'restroom'

  const isWalnut =
    shop.theme === 'tsutayaBoutique' ||
    shop.theme === 'kitamura' ||
    shop.theme === 'redWing' ||
    shop.theme === 'timberland' ||
    shop.theme === 'kaneko'

  const isOak =
    shop.theme === 'keyuca' ||
    shop.theme === 'momoNatural' ||
    shop.theme === 'unico' ||
    shop.theme === 'nakagawa' ||
    shop.theme === 'tandey'

  const shellMat = isWalnut ? pbr.walnut : isOak ? pbr.warmOak : isDark ? pbr.darkCharcoalFrame : pbr.champagneLimestone
  const shellTint = isDark ? 0x28282c : isWalnut ? 0x62432e : isOak ? 0xd9b892 : 0xf4efe6

  const baseH = 0.16
  const fasciaH = shop.floor === 9 ? 0.84 : 0.66
  const bodyBot = y + baseH + 0.004
  const bodyTop = y + h - fasciaH - 0.004
  const bodyH = Math.max(1.2, bodyTop - bodyBot)
  const fasciaY = y + h - fasciaH / 2

  // Strictly disjoint Y tiers AND distinct XZ insets -> ZERO coplanar faces!
  main.block(cx, y + baseH / 2, cz, w - 0.1, baseH, d - 0.1, isDark ? 0x222226 : 0x5c4a3c, isDark ? pbr.darkCharcoalFrame : pbr.walnut)
  main.block(cx, (bodyBot + bodyTop) / 2, cz, w - 0.2, bodyH, d - 0.2, shellTint, shellMat)
  main.block(
    cx,
    fasciaY,
    cz,
    w - 0.06,
    fasciaH,
    d - 0.06,
    isDark ? 0x202024 : isWalnut ? 0x4b3322 : isOak ? 0x7a624e : 0xeae3d8,
    isDark ? pbr.darkCharcoalFrame : isWalnut ? pbr.walnut : pbr.travertine,
  )

  const dirs: Lucua1100UpperFaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
  for (const dir of dirs) {
    const f = faceMetrics(shop, dir)
    const id = `${shop.id}-${dir}`
    const signCenterY = shop.floor === 9 ? y + 3.45 : fasciaY
    atlas.stamp(id, f.x + f.nx * 0.012, signCenterY, f.z + f.nz * 0.012, f.rotY)

    // Warm under-fascia LED wash
    const stripW = dir === 'north' || dir === 'south' ? f.span - 0.5 : 0.036
    const stripD = dir === 'north' || dir === 'south' ? 0.036 : f.span - 0.5
    main.block(f.x - f.nx * 0.055, bodyTop - 0.024, f.z - f.nz * 0.055, stripW, 0.032, stripD, warm, glow)

    if (shop.theme === 'restroom' || shop.theme === 'babyRoom') {
      const slats = Math.max(8, Math.round(f.span / 0.34))
      for (let i = 0; i < slats; i++) {
        const u = -f.span / 2 + 0.28 + ((f.span - 0.56) * i) / (slats - 1)
        const sx = f.x + (dir === 'north' || dir === 'south' ? u : -f.nx * 0.05)
        const sz = f.z + (dir === 'east' || dir === 'west' ? u : -f.nz * 0.05)
        detail.block(sx, (bodyBot + bodyTop) / 2, sz, 0.065, bodyH - 0.14, 0.065, 0xffffff, pbr.warmOak)
      }
      continue
    }

    if (shop.theme === 'keyuca' || shop.theme === 'momoNatural') {
      // Bright open brass-framed grid transom & backlit tableware/furniture showcase (7f_lucua1100_keyuca_corridor.jpg)
      const isEW = dir === 'north' || dir === 'south'
      const bays = Math.max(4, Math.min(9, Math.floor(f.span / 2.0)))
      const bayW = (f.span - 0.64) / bays
      const transomY = bodyTop - 0.42
      const winBot = bodyBot + 0.08
      const winTop = transomY - 0.04
      const winH = Math.max(1.2, winTop - winBot)
      const winMidY = (winBot + winTop) / 2
      const homePalette = [0xf5f2eb, 0x8ea29b, 0xc8a47c, 0x627386, 0xdfd4c2, 0xb87a5e]

      // Full-width recessed warm-cream backlit showroom backdrop (strictly proud of shell core at -0.10, zero coplanar!)
      const backW = isEW ? f.span - 0.68 : 0.016
      const backD = isEW ? 0.016 : f.span - 0.68
      main.block(f.x - f.nx * 0.086, winMidY, f.z - f.nz * 0.086, backW, winH, backD, 0xfff5e4, glow)

      // Upper brass horizontal transom rail + intermediate transom mullions matching 7f_lucua1100_keyuca_corridor.jpg
      const railW = isEW ? f.span - 0.6 : 0.036
      const railD = isEW ? 0.036 : f.span - 0.6
      main.block(f.x - f.nx * 0.02, transomY, f.z - f.nz * 0.02, railW, 0.044, railD, 0xffffff, pbr.brushedBronze)

      for (let i = 0; i <= bays; i++) {
        const u = -f.span / 2 + 0.32 + i * bayW
        const mx = f.x + (isEW ? u : -f.nx * 0.02)
        const mz = f.z + (isEW ? -f.nz * 0.02 : u)
        main.block(mx, (bodyBot + bodyTop) / 2, mz, 0.044, bodyH - 0.08, 0.044, 0xffffff, pbr.brushedBronze)
        if (i < bays) {
          // Intermediate upper transom muntin + glazed showcase pane + stocked display shelves
          const cu = u + bayW * 0.5
          const cxBay = f.x + (isEW ? cu : -f.nx * 0.02)
          const czBay = f.z + (isEW ? -f.nz * 0.02 : cu)
          main.block(cxBay, (transomY + bodyTop) / 2, czBay, 0.032, bodyTop - transomY - 0.06, 0.032, 0xffffff, pbr.brushedBronze)

          const gx = f.x + (isEW ? cu : -f.nx * 0.044)
          const gz = f.z + (isEW ? -f.nz * 0.044 : cu)
          main.block(gx, winMidY, gz, isEW ? bayW - 0.1 : 0.016, winH - 0.04, isEW ? 0.016 : bayW - 0.1, 0xffffff, pbr.clearGlass)

          const sx = f.x + (isEW ? cu : -f.nx * 0.064)
          const sz = f.z + (isEW ? -f.nz * 0.064 : cu)
          const shelfSpan = bayW - 0.24
          for (let tier = 0; tier < 3; tier++) {
            const sy = winBot + 0.38 + tier * 0.56
            detail.block(
              sx,
              sy,
              sz,
              isEW ? shelfSpan : 0.024,
              0.032,
              isEW ? 0.024 : shelfSpan,
              0x4c4a48,
              pbr.darkCharcoalFrame,
            )
            // Curated ceramic canisters, baskets & linen ware silhouettes atop each shelf
            for (let k = -1; k <= 1; k++) {
              const itemU = cu + k * (shelfSpan * 0.3)
              const ix = f.x + (isEW ? itemU : -f.nx * 0.064)
              const iz = f.z + (isEW ? -f.nz * 0.064 : itemU)
              const ih = 0.18 + ((i + tier + k + 3) % 3) * 0.06
              const iw = 0.22 + ((i + k + 2) % 2) * 0.08
              const col = homePalette[(i * 2 + tier * 3 + k + 4) % homePalette.length]
              detail.block(
                ix,
                sy + 0.02 + ih / 2,
                iz,
                isEW ? iw : 0.022,
                ih,
                isEW ? 0.022 : iw,
                col,
                solid,
              )
            }
          }
        }
      }
      continue
    }

    if (shop.theme === 'isetanMens') {
      // Matte charcoal-black vertical metal louver fins flanking showcase bays (8f_lucua1100_isetan_mens_style_2026.jpg)
      const fins = Math.max(6, Math.min(18, Math.floor(f.span / 0.9)))
      for (let i = 0; i <= fins; i++) {
        const u = -f.span / 2 + 0.32 + ((f.span - 0.64) * i) / fins
        const fx = f.x + (dir === 'north' || dir === 'south' ? u : -f.nx * 0.045)
        const fz = f.z + (dir === 'east' || dir === 'west' ? u : -f.nz * 0.045)
        main.block(fx, (bodyBot + bodyTop) / 2, fz, 0.055, bodyH - 0.06, 0.055, 0x1e1d1b, pbr.darkCharcoalFrame)
      }
      continue
    }

    // Glazed showcase vitrine bays + warm merchandise shelves
    const bays = Math.max(2, Math.min(6, Math.floor(f.span / 2.8)))
    const bayW = (f.span - 0.56) / bays
    const glassH = Math.min(2.35, Math.max(1.3, bodyH - 0.32))
    const glassY = bodyBot + 0.14 + glassH / 2
    for (let i = 0; i < bays; i++) {
      const u = -f.span / 2 + 0.28 + (i + 0.5) * bayW
      const gx = f.x + (dir === 'north' || dir === 'south' ? u : -f.nx * 0.055)
      const gz = f.z + (dir === 'east' || dir === 'west' ? u : -f.nz * 0.055)
      const bw = dir === 'north' || dir === 'south' ? bayW - 0.16 : 0.022
      const bd = dir === 'north' || dir === 'south' ? 0.022 : bayW - 0.16
      main.block(gx, glassY, gz, bw, glassH, bd, 0xffffff, pbr.clearGlass)

      const mu = -f.span / 2 + 0.28 + i * bayW
      const mx = f.x + (dir === 'north' || dir === 'south' ? mu : -f.nx * 0.048)
      const mz = f.z + (dir === 'east' || dir === 'west' ? mu : -f.nz * 0.048)
      main.block(mx, glassY, mz, 0.052, glassH + 0.04, 0.052, 0xffffff, isDark ? pbr.darkCharcoalFrame : pbr.brushedBronze)

      // Curated showcase display items inside vitrine bays
      const px = gx - f.nx * 0.16
      const pz = gz - f.nz * 0.16
      const pw = dir === 'north' || dir === 'south' ? Math.min(1.5, bayW * 0.58) : 0.22
      const pd = dir === 'north' || dir === 'south' ? 0.22 : Math.min(1.5, bayW * 0.58)
      const itemCol =
        shop.theme === 'iittala'
          ? [0xd63638, 0x2668b8, 0xe8a82e, 0x2f7c54][i % 4]
          : shop.theme === 'redWing' || shop.theme === 'timberland'
            ? [0x6e3a20, 0xb87c38, 0x3b261c][i % 3]
            : shop.theme === 'nakagawa'
              ? [0xa64e3c, 0x3a4c62, 0xd4c8b2][i % 3]
              : [0xdcccb6, 0x343a42, 0xb88656][i % 3]
      detail.block(px, bodyBot + 0.34, pz, pw, 0.44, pd, 0xefe8dc, pbr.champagneLimestone)
      detail.block(px, bodyBot + 0.78, pz, pw * 0.62, 0.38, pd * 0.62, itemCol, solid)
    }
  }
}

// ----------------------------------------------------------------------------
// Helper: Floor Shell, Ceilings (Exact tw, td -> 0 Slits!), Glazed Atrium Edge
// ----------------------------------------------------------------------------

function buildUpperFloorShell(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  floor: Lucua1100UpperFloorNum,
  ceilingColor: number,
  skipDownlights?: (x: number, z: number) => boolean,
) {
  const y = LUCUA1100_UPPER_Y[floor]
  const env = LUCUA1100_UPPER_ENVELOPE
  const ceil = LUCUA1100_UPPER_CEILINGS[floor]
  const ceilH = ceil.top - ceil.underside
  const ceilMidY = (ceil.underside + ceil.top) / 2
  const wallH = ceil.wallH

  // 1. Exact ceiling tiles around ascending escalator well & lift shafts (ZERO 2 cm tile slits!)
  const ceilTiles = subtractBoxes(env, upperCeilingHolesFor(floor))
  for (const t of ceilTiles) {
    const tw = t.x1 - t.x0
    const td = t.z1 - t.z0
    const tx = (t.x0 + t.x1) / 2
    const tz = (t.z0 + t.z1) / 2
    main.block(tx, ceilMidY, tz, tw, ceilH, td, ceilingColor, pbr.matteWhiteCeiling)

    // Recessed warm circular pinhole downlights cleanly offset below underside (zero coplanar!)
    const step = floor === 9 ? 7.5 : 6.2
    const nx = Math.max(1, Math.min(7, Math.floor(tw / step)))
    const nz = Math.max(1, Math.min(5, Math.floor(td / step)))
    for (let i = 0; i < nx; i++) {
      const lx = t.x0 + ((i + 0.5) * tw) / nx
      for (let j = 0; j < nz; j++) {
        const lz = t.z0 + ((j + 0.5) * td) / nz
        if (skipDownlights && skipDownlights(lx, lz)) continue
        detail.block(lx, ceil.underside - 0.018, lz, 0.22, 0.02, 0.22, 0x2a2826, steel, 0, 0, 0, discGeo)
        detail.block(lx, ceil.underside - 0.032, lz, 0.14, 0.008, 0.14, 0xfff0d0, glow, 0, 0, 0, discGeo)
      }
    }
  }

  // 2. East Atrium-facing glazed balcony wall (x = -27.24)
  //    7F opens z ∈ [-76.1, -71.15] onto 7F Atrium Bridge (rays at z=-73.65 & -71.9 100% open!)
  //    8F & 9F stay continuous glazed overlooks (NO cross-wing bridge!), split ONLY around Atrium lift shaft.
  const eastGaps: readonly [number, number][] =
    floor === 7
      ? [
          [-81.0, -78.0],
          [-76.1, -71.15],
        ]
      : [[-81.0, -78.0]]

  let curZ = env.z0
  for (const [g0, g1] of [...eastGaps, [env.z1, env.z1] as [number, number]]) {
    const segLen = g0 - curZ
    if (segLen > 0.4) {
      const sz = (curZ + g0) / 2
      main.block(-27.24, y + 0.13, sz, 0.12, 0.26, segLen, 0x35312e, pbr.darkCharcoalFrame)
      main.block(-27.24, y + 0.67, sz, 0.038, 0.78, segLen - 0.08, 0xffffff, pbr.frostedGlass)
      main.block(-27.24, y + 1.09, sz, 0.072, 0.05, segLen - 0.02, 0xffffff, pbr.brushedAluminum)
      const upperGlassH = wallH - 1.16
      if (upperGlassH > 0.2) {
        main.block(-27.24, y + 1.13 + upperGlassH / 2, sz, 0.034, upperGlassH, segLen - 0.08, 0xffffff, pbr.clearGlass)
      }
      const mullions = Math.max(1, Math.round(segLen / 3.4))
      for (let k = 0; k <= mullions; k++) {
        const mz = curZ + (segLen * k) / mullions
        main.block(-27.24, y + wallH / 2, mz, 0.076, wallH - 0.02, 0.056, 0x35312e, pbr.darkCharcoalFrame)
      }
    }
    curZ = Math.max(curZ, g1)
  }

  // 3. Clean interior perimeter skin along North, West, South (strictly inset inside envelope -> 0 coplanar!)
  const wEnv = env.x1 - env.x0
  const dEnv = env.z1 - env.z0
  const skinCol = floor === 8 ? 0x262524 : floor === 9 ? 0x483121 : 0xefe9e0
  const skinMat = floor === 8 ? pbr.darkCharcoalFrame : floor === 9 ? pbr.walnut : pbr.travertine
  main.block((env.x0 + env.x1) / 2, y + wallH / 2, env.z0 + 0.08, wEnv - 0.3, wallH - 0.04, 0.08, skinCol, skinMat)
  main.block(env.x0 + 0.08, y + wallH / 2, (env.z0 + env.z1) / 2, 0.08, wallH - 0.04, dEnv - 0.3, skinCol, skinMat)
  main.block((env.x0 + env.x1) / 2, y + wallH / 2, env.z1 - 0.14, wEnv - 0.3, wallH - 0.04, 0.08, skinCol, skinMat)
}

// ----------------------------------------------------------------------------
// Helper: Escalator Core Well Surrounds & Central Spines (7F–9F)
// ----------------------------------------------------------------------------

function buildUpperEscalatorDress(
  main: Batch,
  pbr: OscRetailPbrPalette,
  floor: Lucua1100UpperFloorNum,
) {
  const y = LUCUA1100_UPPER_Y[floor]
  const woodTint = floor === 8 ? 0x2a292b : floor === 9 ? 0x5c3d28 : 0x9e7b56
  const woodMat = floor === 8 ? pbr.darkCharcoalFrame : floor === 9 ? pbr.walnut : pbr.warmOak

  for (const s of LUCUA1100_UPPER_ESC_SPINES) {
    if (s.floor !== floor) continue
    const cx = (s.x0 + s.x1) / 2
    const cz = (s.z0 + s.z1) / 2
    const sw = s.x1 - s.x0
    main.block(cx, y + 0.24, cz, sw, 0.48, 0.26, woodTint, woodMat)
    main.block(cx, y + 0.78, cz, sw - 0.08, 0.58, 0.042, 0xffffff, pbr.frostedGlass)
    main.block(cx, y + 1.1, cz, sw + 0.04, 0.048, 0.086, 0xffffff, pbr.brushedAluminum)
  }

  const ceil = LUCUA1100_UPPER_CEILINGS[floor]
  for (const esc of LUCUA1100_UPPER_ESCALATORS) {
    if (esc.fromFloor !== floor) continue
    addWellCollar(main, {
      ...esc.well,
      yLo: ceil.underside - 0.02,
      yHi: esc.toY - 0.005,
      wallColor: woodTint,
      wallMaterial: woodMat,
      trimColor: 0x3b3835,
      trimMaterial: pbr.darkCharcoalFrame,
    })
  }
}

// ----------------------------------------------------------------------------
// FLOOR 7 (y = 26): Lifestyle, Furniture, Ombre Tiles & bills Osaka Flagship
// ----------------------------------------------------------------------------

function buildFloor7(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 7F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 7F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'LUCUA 1100 7F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 140,
    theme: 'lucua',
  })

  const shops = LUCUA1100_UPPER_SHOPS.filter((s) => s.floor === 7)
  const blades = LUCUA1100_UPPER_BLADES.filter((bl) => bl.floor === 7)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature 7F Art Panels (KEYUCA pillar screen, bills menu board, JSF pop-art frames)
  atlas.addPanel(
    '7f-keyuca-pillar-screen',
    0.58,
    1.15,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch)
      g.addColorStop(0, '#1e5094')
      g.addColorStop(1, '#4c88c4')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      label(c, 'KEYUCA', cw * 0.5, ch * 0.28, ch * 0.11, '#ffffff', 780, 'center', cw * 0.86)
      label(c, 'SIMPLE &', cw * 0.5, ch * 0.52, ch * 0.09, '#e8f2ff', 640, 'center', cw * 0.84)
      label(c, 'NATURAL', cw * 0.5, ch * 0.65, ch * 0.09, '#e8f2ff', 640, 'center', cw * 0.84)
      label(c, '7F WEST', cw * 0.5, ch * 0.84, ch * 0.075, '#f6e4bc', 600, 'center', cw * 0.8)
    },
    { texts: ['KEYUCA'] },
  )
  atlas.addPanel(
    '7f-jsf-art-poster',
    1.2,
    1.5,
    (c, cw, ch) => {
      c.fillStyle = '#f6f2e8'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#242220'
      c.fillRect(cw * 0.08, ch * 0.08, cw * 0.84, ch * 0.84)
      c.fillStyle = '#e87838'
      c.beginPath()
      c.arc(cw * 0.5, ch * 0.44, cw * 0.24, 0, pi * 2)
      c.fill()
      c.fillStyle = '#5ca87c'
      c.fillRect(cw * 0.2, ch * 0.62, cw * 0.6, ch * 0.14)
      label(c, 'JS FURNITURE', cw * 0.5, ch * 0.84, ch * 0.075, '#f8f2e4', 700, 'center', cw * 0.76)
    },
    { texts: ['JS FURNITURE'] },
  )
  atlas.addPanel(
    '7f-bills-menu',
    2.4,
    0.84,
    (c, cw, ch) => {
      c.fillStyle = '#f6efe2'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#b97c5a'
      c.lineWidth = 6
      c.strokeRect(8, 8, cw - 16, ch - 16)
      label(c, 'bills  OSAKA', cw * 0.5, ch * 0.36, ch * 0.32, '#4c3a2d', 700, 'center', cw * 0.82)
      label(c, 'RICOTTA HOTCAKES · SCRAMBLED EGGS · COFFEE', cw * 0.5, ch * 0.74, ch * 0.15, '#8c6448', 580, 'center', cw * 0.88)
    },
    { texts: ['bills OSAKA'] },
  )

  // Warm sand-beige flat ceiling (#e6ddd0) — skip standard downlights inside bills bronze trough zone
  buildUpperFloorShell(main, detail, pbr, 7, 0xe6ddd0, (lx, lz) => lx >= -54.8 && lz >= -63.8)

  // Geometric brown/cream ombre-striped corridor tiles (7f_lucua1100_keyuca_corridor.jpg)
  const ombrePalette = [0x5e4e43, 0x887668, 0xb6a899, 0xd8cec0]
  // West KEYUCA boulevard ombre stripes (disjoint non-overlapping Z strips!)
  for (let i = 0; i < 16; i++) {
    const z0 = -91.2 + i * 2.25
    main.block(-104.2, 26.012, z0 + 1.12, 5.8, 0.008, 2.22, ombrePalette[i % 4], pbr.travertine)
  }
  // Main South Furniture boulevard ombre stripes (disjoint non-overlapping X strips!)
  for (let i = 0; i < 24; i++) {
    const x0 = -101.0 + i * 2.6
    main.block(x0 + 1.29, 26.012, -67.1, 2.57, 0.008, 5.8, ombrePalette[i % 4], pbr.travertine)
  }
  // East 7F Atrium Bridge Arrival Promenade ombre stripes (strictly clear of bridge rays y=27.22!)
  for (let i = 0; i < 12; i++) {
    const x0 = -64.0 + i * 3.0
    main.block(x0 + 1.49, 26.012, -73.6, 2.97, 0.008, 5.2, ombrePalette[(i + 1) % 4], pbr.travertine)
  }
  // North corridor warm sandstone runner
  main.block(-72.0, 26.012, -91.5, 62.0, 0.008, 4.4, 0xd6cabe, pbr.travertine)
  // Atrium Lift marble apron inlay
  main.block(-33.5, 26.012, -80.0, 5.6, 0.008, 7.2, 0xeae4da, pbr.champagneLimestone)

  // 3D Fluted Ivory Ceramic Pillars along KEYUCA & Promenade (collided via LUCUA1100_UPPER_COLUMNS)
  for (const col of LUCUA1100_UPPER_COLUMNS) {
    if (col.floor !== 7) continue
    main.block(col.x, 27.58, col.z, 0.84, 3.12, 0.84, 0xf2ebe0, pbr.champagneLimestone)
    main.block(col.x, 26.09, col.z, 0.92, 0.18, 0.92, 0x3b3835, pbr.darkCharcoalFrame)
    main.block(col.x, 29.15, col.z, 0.92, 0.12, 0.92, 0xffffff, pbr.brushedBronze)
    // Slim vertical bronze corner trims + sculpted vertical fluted ribs on all open faces
    for (const sx of sides) {
      for (const sz of sides) {
        detail.block(col.x + sx * 0.43, 27.58, col.z + sz * 0.43, 0.04, 2.9, 0.04, 0xffffff, pbr.brushedBronze)
      }
    }
    for (const off of [-0.26, -0.13, 0, 0.13, 0.26]) {
      for (const s of sides) {
        if (col.id.includes('keyuca') && s > 0) continue
        detail.block(col.x + off, 27.58, col.z + s * 0.43, 0.052, 2.86, 0.032, 0xeae1d3, pbr.travertine)
        detail.block(col.x + s * 0.43, 27.58, col.z + off, 0.032, 2.86, 0.052, 0xeae1d3, pbr.travertine)
      }
    }
    if (col.id.includes('keyuca')) {
      // Sculptural 3D horizontal ceramic tile wave ribs & digital lookbook screen (7f_lucua1100_keyuca_corridor.jpg)
      for (let r = 0; r < 10; r++) {
        const ry = 26.32 + r * 0.26
        detail.block(col.x, ry, col.z + 0.44, 0.78, 0.08, 0.04, 0xe6ddd0, pbr.travertine)
      }
      main.block(col.x + 0.455, 27.52, col.z, 0.036, 1.24, 0.66, 0x1e2024, pbr.darkCharcoalFrame)
      atlas.stamp('7f-keyuca-pillar-screen', col.x + 0.482, 27.52, col.z, halfPi)
    }
  }

  // ---- 1. bills Osaka Walk-In Flagship (SE: x∈[-54.8,-27.8], z∈[-63.8,-52.8], 7f_lucua1100_bills_osaka.jpg) ----
  // Terracotta herringbone tile floor (#b97c5a) + staggered chevron grain accents (strictly disjoint Y!)
  main.block(-41.3, 26.012, -58.3, 26.6, 0.008, 10.6, 0xb97c5a, pbr.travertine)
  for (let i = 0; i < 11; i++) {
    const hx = -50.0 + i * 2.05
    detail.block(hx, 26.021, -58.4, 0.92, 0.006, 8.2, i % 2 === 0 ? 0xc88d6a : 0xa66b4c, pbr.travertine)
  }
  // Warm bronze satin ceiling canopy + iconic suspended linear indirect lighting trough (y = 28.62)
  main.block(-40.5, 29.14, -58.4, 24.4, 0.08, 9.6, 0xc8a47c, pbr.brushedBronze)
  main.block(-40.0, 28.62, -58.8, 17.6, 0.16, 0.62, 0xb08658, pbr.brushedBronze) // Iconic curved/beveled bronze light trough
  main.block(-40.0, 28.72, -58.8, 17.2, 0.04, 0.48, 0xfff0c8, glow) // Warm indirect uplight inside trough
  for (const hx of [-47.2, -42.4, -37.6, -32.8]) {
    detail.block(hx, 28.92, -58.8, 0.03, 0.35, 0.03, 0x8a6d48, steel)
  }
  // West kitchen & espresso counter + bills Osaka backlit menu wall
  main.block(-52.7, 27.58, -58.3, 4.0, 3.14, 10.7, 0xf2ebe0, pbr.champagneLimestone)
  main.block(-50.62, 26.55, -58.3, 0.14, 1.06, 9.6, 0xb97c5a, pbr.travertine) // Terracotta counter apron
  main.block(-50.52, 27.12, -58.3, 0.34, 0.06, 9.8, 0xf6f3ec, pbr.champagneLimestone)
  atlas.stamp('7f-bills-menu', -50.62, 28.18, -58.3, halfPi)
  // Open bills Osaka north entrance fascia portal above the terracotta half-walls
  main.block(-41.3, 28.82, -63.65, 26.4, 0.66, 0.24, 0xf2eadc, pbr.champagneLimestone)
  atlas.stamp('7f-bills-osaka-north', -41.3, 28.82, -63.8, pi)
  // South & East full-height Venetian daylight window blinds (7f_lucua1100_bills_osaka.jpg)
  main.block(-39.2, 26.56, -54.1, 22.4, 1.1, 2.4, 0x4b3f35, pbr.walnut) // South leather banquette base
  main.block(-39.2, 27.16, -53.2, 22.2, 0.56, 0.32, 0x625a48, solid) // Olive banquette backrest
  main.block(-39.2, 28.16, -52.88, 22.2, 1.88, 0.06, 0xe8eff4, glow) // Daylight window backing
  for (let b = 0; b < 9; b++) {
    const by = 27.36 + b * 0.19
    detail.block(-39.2, by, -52.94, 22.0, 0.045, 0.04, 0xc8d2da, pbr.brushedAluminum) // Horizontal Venetian blind slats
  }
  main.block(-28.12, 27.58, -59.6, 0.5, 3.12, 8.2, 0xeef2f6, pbr.frostedGlass)
  for (let b = 0; b < 9; b++) {
    detail.block(-28.4, 27.36 + b * 0.19, -59.6, 0.04, 0.045, 7.8, 0xc8d2da, pbr.brushedAluminum)
  }

  // ---- 2. journal standard Furniture Walk-In Showroom (S: x∈[-80.2,-57.2], z∈[-63.8,-52.8], 7f_lucua1100_js_furniture.jpg) ----
  main.block(-68.7, 26.012, -58.3, 22.8, 0.008, 10.8, 0x909496, pbr.champagneLimestone) // Pale concrete-gray showroom floor
  main.block(-68.7, 27.58, -53.9, 22.8, 3.14, 2.0, 0x7a5438, pbr.walnut) // Warm vertical walnut plank backdrop wall
  main.block(-78.9, 27.58, -59.4, 2.4, 3.14, 8.6, 0x6e4b32, pbr.walnut) // West shelving wing
  main.block(-58.4, 27.58, -59.4, 2.2, 3.14, 8.6, 0x6e4b32, pbr.walnut) // East shelving wing
  // Vertical plank shadow grooves & framed colorful pop-art posters on walnut back wall
  for (let p = 0; p < 16; p++) {
    detail.block(-77.2 + p * 1.14, 27.58, -54.94, 0.024, 3.06, 0.024, 0x3b2618, pbr.walnut)
  }
  for (const ax of [-72.6, -64.8]) {
    main.block(ax, 27.85, -54.96, 1.32, 1.62, 0.04, 0x262422, pbr.darkCharcoalFrame)
    atlas.stamp('7f-jsf-art-poster', ax, 27.85, -55.0, pi)
    // Sculpted bent-plywood pendant chandelier suspended above each vignette
    detail.block(ax, 28.86, -58.5, 0.025, 0.62, 0.025, 0x6c4c32, steel)
    detail.block(ax, 28.48, -58.5, 0.72, 0.28, 0.72, 0xd9a064, pbr.warmOak, 0, 0, 0, bellGeo)
    detail.dot(ax, 28.38, -58.5, 0.22, 0.16, 0.22, 0xffe4a0, glow)
  }
  main.block(-68.7, 28.82, -63.65, 22.8, 0.66, 0.24, 0x3e332a, pbr.walnut)
  atlas.stamp('7f-js-furniture-north', -68.7, 28.82, -63.8, pi)

  // ---- 3. Collided Grounded Furniture Clusters for 7F (bills Osaka & JSF) ----
  for (const f of LUCUA1100_UPPER_FURNITURE) {
    if (f.floor !== 7) continue
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const fw = f.x1 - f.x0
    const fd = f.z1 - f.z0
    if (f.kind === 'billsHalfWall') {
      // Terracotta square-tile half-wall + brass cap + iconic glowing yellow drum table lamps!
      main.block(cx, 26.52, cz, fw - 0.08, 1.04, fd - 0.08, 0xb97c5a, pbr.travertine)
      main.block(cx, 27.07, cz, fw - 0.02, 0.06, fd - 0.02, 0xc8a472, pbr.brushedBronze)
      for (const sx of sides) {
        const lx = cx + sx * (fw * 0.34)
        detail.block(lx, 27.2, cz, 0.08, 0.18, 0.08, 0xc8a472, pbr.brushedBronze, 0, 0, 0, discGeo)
        detail.block(lx, 27.46, cz, 0.42, 0.36, 0.42, 0xfff058, glow, 0, 0, 0, discGeo) // Iconic yellow drum lamp!
      }
    } else if (f.kind === 'billsCredenza') {
      // Warm oak central pastry & coffee service credenza with glass cloche dome
      main.block(cx, 26.46, cz, fw - 0.1, 0.92, fd - 0.1, 0x8e5c36, pbr.warmOak)
      main.block(cx, 26.95, cz, fw - 0.04, 0.05, fd - 0.04, 0x9e6a40, pbr.warmOak)
      detail.block(cx - 0.9, 27.18, cz, 0.48, 0.38, 0.48, 0xf6f8fa, pbr.clearGlass, 0, 0, 0, discGeo)
      detail.block(cx + 0.85, 27.14, cz, 0.32, 0.32, 0.32, 0xd87a38, solid, 0, 0, 0, discGeo)
      detail.block(cx + 1.4, 27.32, cz, 0.44, 0.44, 0.44, 0xd4c09c, solid, 0, 0, 0, bellGeo) // Woven shade lamp
    } else if (f.kind === 'billsTable') {
      // Grounded 4-leg oak dining table + 4 grounded rattan/olive cafe chairs (ZERO floating legs!)
      drawGroundedTable(detail, cx, 26, cz, fw - 0.9, fd - 1.2, 0.75, 0xc49664, 0x5c3e28, pbr.warmOak, pbr.walnut)
      for (const sx of sides) {
        drawGroundedChair(detail, cx + sx * (fw * 0.24), 26, cz - fd * 0.34, 0x626c48, 0x5c3e28, pbr.walnut, -1)
        drawGroundedChair(detail, cx + sx * (fw * 0.24), 26, cz + fd * 0.34, 0x626c48, 0x5c3e28, pbr.walnut, 1)
      }
    } else if (f.kind === 'jsfVignette') {
      // Woven striped rug + oak daybed sofa + grounded walnut coffee table + grounded lounge chair
      main.block(cx, 26.022, cz, fw - 0.16, 0.008, fd - 0.16, 0xd8ccb8, pbr.travertine)
      // Oak daybed sofa (4 grounded black steel legs!)
      drawGroundedTable(detail, cx + 0.55, 26, cz + 0.95, 2.35, 0.95, 0.38, 0xe8e4dc, 0x222326, solid, pbr.darkCharcoalFrame)
      detail.block(cx + 0.55, 26.58, cz + 1.32, 2.35, 0.48, 0.16, 0xb68652, pbr.warmOak) // Oak headboard backrest
      detail.block(cx + 0.95, 26.52, cz + 1.02, 0.42, 0.36, 0.24, 0xe86c28, solid) // Terracotta accent pillow
      // Grounded coffee table & armchair
      drawGroundedTable(detail, cx - 0.45, 26, cz - 0.35, 1.05, 0.85, 0.46, 0x8e5c36, 0x6e4628, pbr.walnut, pbr.walnut)
      drawGroundedChair(detail, cx - 1.75, 26, cz + 0.25, 0x767470, 0x8c5e38, pbr.warmOak, 1)
    }
  }

  for (const s of shops) {
    if (!s.walkIn) drawStandardShop(main, detail, atlas, pbr, s)
  }
  buildUpperEscalatorDress(main, pbr, 7)
  placeBlades(main, atlas, blades, LUCUA1100_UPPER_CEILINGS[7].underside)

  atlas.flush(mainG, 88)
  main.finish(95)
  detail.finish(62)

  const vis = oscFloorVisibility({ floorY: 26, x0: -119, x1: -27, z0: -103, z1: -52, dy: 4.8, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// FLOOR 8 (y = 29.5): isetan Men's Style & SANWA COFFEE WORKS (Dark Luxury)
// ----------------------------------------------------------------------------

function buildFloor8(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 8F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 8F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({
    name: 'LUCUA 1100 8F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 140,
    theme: 'lucua',
  })

  const shops = LUCUA1100_UPPER_SHOPS.filter((s) => s.floor === 8)
  const blades = LUCUA1100_UPPER_BLADES.filter((bl) => bl.floor === 8)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature 8F Art Panels (isetan Men's Style gateway header + vertical category blade + SANWA brick wall plaque)
  atlas.addPanel(
    '8f-isetan-portal-header',
    5.4,
    0.58,
    (c, cw, ch) => {
      c.fillStyle = '#1a1918'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c2a472'
      c.fillRect(0, ch - 4, cw, 4)
      label(c, "isetan Men's Style", cw * 0.5, ch * 0.54, ch * 0.54, '#f5eee0', 600, 'center', cw * 0.86)
    },
    { texts: ["isetan Men's Style"] },
  )
  atlas.addPanel(
    '8f-isetan-cat-blade',
    0.72,
    2.1,
    (c, cw, ch) => {
      c.fillStyle = '#1b1a19'
      c.fillRect(0, 0, cw, ch)
      const cats = ['Accessories', 'Fragrance', 'Leather goods', "Men's bags", "Men's shoes", 'Underwear', 'Socks', 'Ties']
      for (let i = 0; i < cats.length; i++) {
        label(c, cats[i], cw * 0.5, ch * (0.14 + i * 0.105), ch * 0.048, '#e8dfd0', 520, 'center', cw * 0.86)
      }
    },
    { texts: ['Accessories', 'Leather goods'] },
  )
  atlas.addPanel(
    '8f-sanwa-brick-sign',
    3.6,
    0.72,
    (c, cw, ch) => {
      c.fillStyle = '#242322'
      c.fillRect(0, 0, cw, ch)
      label(c, 'SANWA COFFEE WORKS', cw * 0.5, ch * 0.54, ch * 0.42, '#ffffff', 800, 'center', cw * 0.88)
    },
    { texts: ['SANWA COFFEE WORKS'] },
  )

  // Warm sand-taupe ceiling (#c8beb2) — skip standard downlights inside SANWA slotted ceiling zone
  buildUpperFloorShell(main, detail, pbr, 8, 0xc8beb2, (lx, lz) => lx >= -55.8 && lx <= -37.2 && lz >= -89.8 && lz <= -77.2)

  // Dramatic black-veined marble (#18181a) inlaid against pale marble & taupe corridor tiles (8f_lucua1100_isetan_mens_style_2026.jpg)
  // 1. Taupe-slate corridor base tiles (disjoint XZ strips around the central black-marble precinct!)
  main.block(-103.4, 29.512, -80.5, 5.2, 0.008, 24.0, 0x7b746c, pbr.travertine)
  main.block(-68.0, 29.512, -91.8, 66.0, 0.008, 4.4, 0x7b746c, pbr.travertine)
  main.block(-68.0, 29.512, -66.6, 58.0, 0.008, 4.6, 0x7b746c, pbr.travertine)
  main.block(-34.8, 29.512, -79.0, 5.4, 0.008, 21.0, 0xe0dbd2, pbr.champagneLimestone) // Pale marble Atrium lift avenue
  // 2. Signature Black-Veined Marble Precinct framed by crisp pale marble border bands!
  main.block(-82.5, 29.512, -74.2, 16.0, 0.008, 10.6, 0x18181a, pbr.darkCharcoalFrame) // West Men's Style black marble inlay
  main.block(-61.0, 29.512, -74.2, 10.4, 0.008, 10.6, 0xe2ddd4, pbr.champagneLimestone) // East escalator pale marble court
  // Pale marble framing strips bordering the black-veined marble carpet (disjoint Y at +0.021!)
  for (const sz of sides) {
    detail.block(-82.5, 29.521, -74.2 + sz * 5.0, 15.6, 0.006, 0.42, 0xe4dfd6, pbr.champagneLimestone)
  }

  // Dark bronze-veined marble feature columns (LUCUA1100_UPPER_COLUMNS)
  for (const col of LUCUA1100_UPPER_COLUMNS) {
    if (col.floor !== 8) continue
    main.block(col.x, 31.08, col.z, 0.86, 3.12, 0.86, 0x22201f, pbr.darkCharcoalFrame)
    for (const sx of sides) {
      for (const sz of sides) {
        detail.block(col.x + sx * 0.44, 31.08, col.z + sz * 0.44, 0.036, 3.1, 0.036, 0xffffff, pbr.brushedBronze)
      }
    }
  }

  // Iconic isetan Men's Style Overhead Charcoal Louver Gateway Lintel spanning x = -84.7 between N & S vitrines!
  main.block(-84.7, 32.36, -73.3, 0.32, 0.64, 8.6, 0x1b1a19, pbr.darkCharcoalFrame)
  atlas.stamp('8f-isetan-portal-header', -84.52, 32.36, -73.3, halfPi)
  atlas.stamp('8f-isetan-portal-header', -84.88, 32.36, -73.3, -halfPi)

  // ---- SANWA COFFEE WORKS Walk-In Roastery Cafe (NE: x∈[-55.5,-37.5], z∈[-89.5,-77.6], 8f_lucua1100_sanwa_coffee_works.jpg) ----
  // Dark slate tile floor
  main.block(-46.5, 29.512, -83.55, 17.6, 0.008, 11.6, 0x6e6c68, pbr.travertine)
  // Signature warm beige linear-slotted ceiling with matte-black linear slots & track spotlights
  main.block(-46.5, 32.64, -83.55, 17.6, 0.08, 11.6, 0xcab99e, pbr.travertine)
  for (let i = 0; i < 8; i++) {
    const sz = -88.8 + i * 1.48
    main.block(-46.5, 32.57, sz, 17.2, 0.04, 0.075, 0x1c1c1e, pbr.darkCharcoalFrame)
  }
  // Matte-black enamel pendant domes with brass sockets suspended cleanly above head height (>= 2.25 m!)
  for (const [px, pz] of [
    [-46.5, -80.9],
    [-40.5, -84.6],
    [-49.5, -85.8],
    [-42.2, -79.8],
  ] as const) {
    detail.block(px, 32.3, pz, 0.022, 0.52, 0.022, 0x222224, steel)
    detail.block(px, 32.02, pz, 0.12, 0.08, 0.12, 0xc8a464, pbr.brushedBronze, 0, 0, 0, discGeo)
    detail.block(px, 31.88, pz, 0.56, 0.22, 0.56, 0x1b1c1e, steel, 0, 0, 0, bellGeo)
    detail.dot(px, 31.79, pz, 0.16, 0.1, 0.16, 0xffe8b2, glow)
  }
  // West reclaimed-wood plank espresso bar counter + white-brick backlit sign wall
  main.block(-53.4, 31.08, -83.55, 4.0, 3.12, 11.6, 0xf2f0ec, pbr.champagneLimestone) // White-brick back wall
  for (let br = 0; br < 8; br++) {
    detail.block(-51.38, 30.82 + br * 0.24, -83.55, 0.02, 0.018, 9.6, 0xd8d4cc, solid) // Subtle white brick horizontal mortar lines
  }
  main.block(-51.34, 31.68, -83.55, 0.08, 0.78, 3.74, 0x242322, pbr.darkCharcoalFrame)
  atlas.stamp('8f-sanwa-brick-sign', -51.28, 31.68, -83.55, halfPi)
  // Reclaimed plank bar counter apron + stainless espresso machine & glass pastry case
  main.block(-51.3, 30.04, -83.55, 0.54, 1.06, 10.6, 0xa88a68, pbr.warmOak)
  main.block(-51.26, 30.6, -83.55, 0.62, 0.055, 10.7, 0x383430, pbr.darkCharcoalFrame)
  detail.block(-51.35, 30.88, -81.8, 0.44, 0.48, 0.86, 0xc8ced4, pbr.brushedAluminum) // Espresso machine
  detail.block(-51.35, 30.86, -85.4, 0.44, 0.44, 1.1, 0xf4f8fa, pbr.clearGlass) // Pastry glass showcase
  // North banquette backdrop wall + SANWA overhead fascia on South & East open portals
  main.block(-44.4, 31.08, -88.45, 13.4, 3.12, 2.0, 0x3b3530, pbr.walnut)
  main.block(-46.5, 32.32, -77.72, 17.6, 0.62, 0.22, 0x252321, pbr.darkCharcoalFrame)
  atlas.stamp('8f-sanwa-coffee-south', -46.5, 32.32, -77.58, 0)
  main.block(-37.62, 32.32, -83.55, 0.22, 0.62, 11.4, 0x252321, pbr.darkCharcoalFrame)
  atlas.stamp('8f-sanwa-coffee-east', -37.48, 32.32, -83.55, halfPi)

  // ---- Collided 8F Vitrines, Louver Portals & SANWA Grounded Sofas / Trees ----
  for (const f of LUCUA1100_UPPER_FURNITURE) {
    if (f.floor !== 8) continue
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const fw = f.x1 - f.x0
    const fd = f.z1 - f.z0
    if (f.kind === 'isetanVitrine') {
      // Strictly disjoint layout: vertical black louver screen (west) + black-plinth glass showcase (center-west,
      // x1 = cx + 0.34) + full-height matte-black category directory pier (east, x ∈ [cx+0.57, cx+0.67]) so ZERO
      // clipping cuts across the category typography (8f_lucua1100_isetan_mens_style_2026.jpg)!
      const vitX = cx - 0.14
      const vitW = 0.94
      const vitD = fd - 0.34
      main.block(vitX, 30.01, cz, vitW, 1.02, vitD, 0x1a1a1c, pbr.darkCharcoalFrame) // Grounded black plinth (29.50..30.52)
      main.block(vitX, 30.92, cz, vitW - 0.08, 0.74, vitD - 0.08, 0xffffff, pbr.clearGlass) // Clear glass vitrine cube
      detail.block(vitX, 30.72, cz, 0.36, 0.32, 0.36, 0xb88c52, pbr.brushedBronze) // Luxury watch/leather display stand
      // Vertical black metal louver screen bars rising to the portal lintel (strictly west of vitrine x0=cx-0.61)
      for (const sz of [-0.74, -0.37, 0, 0.37, 0.74]) {
        main.block(cx - 0.74, 30.765, cz + sz, 0.055, 2.53, 0.055, 0x1c1b1a, pbr.darkCharcoalFrame)
      }
      // Full-height matte-black category directory pier cleanly east of vitrine (29.50..32.03)
      main.block(cx + 0.62, 30.765, cz, 0.1, 2.53, 0.82, 0x1b1a19, pbr.darkCharcoalFrame)
      atlas.stamp('8f-isetan-cat-blade', cx + 0.69, 30.88, cz, halfPi)
    } else if (f.kind === 'sanwaDivider') {
      // Charcoal matte privacy partition wall between seating zones
      main.block(cx, 30.18, cz, fw - 0.08, 1.34, fd - 0.08, 0x3b3836, pbr.darkCharcoalFrame)
    } else if (f.kind === 'sanwaSofa') {
      // Caramel-leather iron-frame sofas (grounded black-iron legs!) + low oak coffee table
      drawGroundedTable(detail, cx, 29.5, cz, fw * 0.44, 0.68, 0.48, 0xc29868, 0x202124, pbr.warmOak, pbr.darkCharcoalFrame)
      for (const sz of sides) {
        const sofaZ = cz + sz * (fd * 0.34)
        // Grounded black iron tubular legs reaching y = 29.5 exact!
        drawGroundedTable(detail, cx, 29.5, sofaZ, fw * 0.78, 0.72, 0.38, 0x9c5b2c, 0x1c1d20, solid, pbr.darkCharcoalFrame)
        detail.block(cx, 30.06, sofaZ + sz * 0.26, fw * 0.76, 0.44, 0.18, 0xa86432, solid) // Caramel leather tufted backrest
        for (const sx of sides) {
          detail.block(cx + sx * (fw * 0.38), 30.02, sofaZ, 0.06, 0.05, 0.68, 0x8e5c36, pbr.warmOak) // Wood armrest
        }
      }
    } else if (f.kind === 'sanwaTree') {
      drawIndoorTree(detail, cx, 29.5, cz, 2.55, 0xeae4da)
    }
  }

  for (const s of shops) {
    if (!s.walkIn) drawStandardShop(main, detail, atlas, pbr, s)
  }
  buildUpperEscalatorDress(main, pbr, 8)
  placeBlades(main, atlas, blades, LUCUA1100_UPPER_CEILINGS[8].underside)

  atlas.flush(mainG, 88)
  main.finish(95)
  detail.finish(62)

  const vis = oscFloorVisibility({ floorY: 29.5, x0: -119, x1: -27, z0: -103, z1: -52, dy: 4.8, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// FLOOR 9 (y = 33, 6.0 m LOFT!): 梅田 蔦屋書店 (Umeda Tsutaya Books) Showpiece
// ----------------------------------------------------------------------------

function buildFloor9(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 9F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 9F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const special = getUpperSpecialMats()
  const atlas = new OscSignAtlas({
    name: 'LUCUA 1100 9F Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 1600,
    pxPerMeter: 135,
    theme: 'lucua',
  })

  const shops = LUCUA1100_UPPER_SHOPS.filter((s) => s.floor === 9)
  const blades = LUCUA1100_UPPER_BLADES.filter((bl) => bl.floor === 9)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature 9F Tsutaya Books Atlas Panels (all packed cleanly into the single 9F atlas!)
  atlas.addPanel(
    '9f-tsutaya-hero-sign',
    4.6,
    1.15,
    (c, cw, ch) => {
      c.fillStyle = '#241a13'
      c.fillRect(0, 0, cw, ch)
      c.save()
      c.shadowColor = '#fff8e8'
      c.shadowBlur = Math.max(12, ch * 0.14)
      label(c, '蔦 屋 書 店', cw * 0.5, ch * 0.42, ch * 0.44, '#ffffff', 760, 'center', cw * 0.86)
      label(c, 'T S U T A Y A   B O O K S', cw * 0.5, ch * 0.78, ch * 0.18, '#f6efe4', 640, 'center', cw * 0.84)
      c.restore()
    },
    { texts: ['蔦屋書店', 'TSUTAYA BOOKS'] },
  )
  atlas.addPanel(
    '9f-share-lounge-neon',
    4.8,
    0.72,
    (c, cw, ch) => {
      c.fillStyle = '#121820'
      c.fillRect(0, 0, cw, ch)
      c.save()
      c.shadowColor = '#66e2ff'
      c.shadowBlur = Math.max(14, ch * 0.22)
      c.strokeStyle = '#9ef2ff'
      c.lineWidth = Math.max(5, ch * 0.06)
      c.strokeRect(cw * 0.06, ch * 0.18, ch * 0.64, ch * 0.64)
      label(c, 'SHARE LOUNGE', cw * 0.56, ch * 0.55, ch * 0.48, '#e8fbff', 820, 'center', cw * 0.76)
      c.restore()
    },
    { texts: ['SHARE LOUNGE'] },
  )
  atlas.addPanel(
    '9f-starbucks-siren',
    0.96,
    0.96,
    (c, cw, ch) => {
      c.fillStyle = '#c89a3e'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#00704a'
      c.beginPath()
      c.arc(cw * 0.5, ch * 0.5, cw * 0.44, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#ffffff'
      c.lineWidth = Math.max(6, cw * 0.04)
      c.beginPath()
      c.arc(cw * 0.5, ch * 0.5, cw * 0.34, 0, pi * 2)
      c.stroke()
      label(c, 'STARBUCKS', cw * 0.5, ch * 0.46, ch * 0.13, '#ffffff', 820, 'center', cw * 0.64)
      label(c, 'COFFEE', cw * 0.5, ch * 0.64, ch * 0.11, '#e8f5ee', 700, 'center', cw * 0.52)
    },
    { texts: ['STARBUCKS COFFEE'] },
  )
  atlas.addPanel(
    '9f-starbucks-menu',
    1.55,
    1.95,
    (c, cw, ch) => {
      c.fillStyle = '#1c1d1e'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#5c4632'
      c.lineWidth = 8
      c.strokeRect(4, 4, cw - 8, ch - 8)
      label(c, 'STARBUCKS', cw * 0.5, ch * 0.14, ch * 0.09, '#f6efe0', 760, 'center', cw * 0.82)
      const items = ['ESPRESSO & LATTE', 'COLD BREW', 'POUR OVER RESERVE', 'TEA & MATCHA', 'ARTISAN PASTRIES']
      for (let i = 0; i < items.length; i++) {
        label(c, items[i], cw * 0.5, ch * (0.32 + i * 0.125), ch * 0.055, '#dcd6ca', 560, 'center', cw * 0.84)
      }
    },
    { texts: ['STARBUCKS'] },
  )
  atlas.addPanel(
    '9f-legarage-backlit',
    3.6,
    1.2,
    (c, cw, ch) => {
      c.fillStyle = '#f2efe8'
      c.fillRect(0, 0, cw, ch)
      // Subtle white subway tile grid
      c.fillStyle = 'rgba(155, 148, 138, 0.28)'
      for (let y = 0; y < ch; y += 22) c.fillRect(0, y, cw, 2)
      c.save()
      c.shadowColor = '#ffd898'
      c.shadowBlur = 14
      label(c, 'LE GARAGE', cw * 0.5, ch * 0.48, ch * 0.38, '#362e28', 820, 'center', cw * 0.82)
      c.restore()
      label(c, 'Cafe & Bar  ·  PASTA · DRINK · CRAFT BEER', cw * 0.5, ch * 0.8, ch * 0.13, '#6e6258', 600, 'center', cw * 0.86)
    },
    { texts: ['LE GARAGE'] },
  )
  atlas.addPanel(
    '9f-kitamura-portrait',
    1.0,
    1.25,
    (c, cw, ch) => {
      c.fillStyle = '#f8f6f2'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#2c2c2e'
      c.fillRect(cw * 0.12, ch * 0.1, cw * 0.76, ch * 0.8)
      c.fillStyle = '#d4d0c8'
      c.beginPath()
      c.arc(cw * 0.5, ch * 0.42, cw * 0.18, 0, pi * 2)
      c.fill()
      c.fillStyle = '#8c8882'
      c.fillRect(cw * 0.28, ch * 0.62, cw * 0.44, ch * 0.22)
    },
    { texts: ['PHOTO GALLERY'] },
  )
  for (const seg of LUCUA1100_9F_OVAL_SHELVES) {
    atlas.addPanel(
      `9f-cat-${seg.id}`,
      2.6,
      0.44,
      (c, cw, ch) => {
        c.fillStyle = '#1d1a18'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#c89b62'
        c.fillRect(0, ch - 4, cw, 4)
        label(c, seg.categoryJp, cw * 0.5, ch * 0.42, ch * 0.36, '#ffffff', 720, 'center', cw * 0.88)
        label(c, seg.categoryEn, cw * 0.5, ch * 0.78, ch * 0.2, '#d8cab4', 560, 'center', cw * 0.88)
      },
      { texts: [seg.categoryJp, seg.categoryEn] },
    )
  }

  // Base 6.0 m loft ceiling slab (y = 38.62..38.70) cut out cleanly around esc9to10 & lift shafts
  buildUpperFloorShell(main, detail, pbr, 9, 0x3a2c22, () => true)

  // ---- 1. Three Signature 6.0 m Loft Ceiling Treatments (STRICTLY clear of esc9to10 well & lift shafts!) ----
  const esc9Well = LUCUA1100_UPPER_ESCALATORS[3].well // [-76.0, -64.4] x [-73.92, -70.48]
  const inEsc9Well = (x: number, z: number) =>
    x >= esc9Well.x0 - 1.4 && x <= esc9Well.x1 + 1.4 && z >= esc9Well.z0 - 1.4 && z <= esc9Well.z1 + 1.4
  const inLiftShaft9 = (x: number, z: number) =>
    (x >= -91.2 && x <= -85.8 && z >= -98.2 && z <= -92.8) ||
    (x >= -31.8 && x <= -26.5 && z >= -82.2 && z <= -76.8)
  const inShareCore9 = (x: number, z: number) => x >= -78.0 && x <= -59.0 && z >= -88.2 && z <= -79.8
  const inShareSe9 = (x: number, z: number) => x >= -48.0 && x <= -27.5 && z >= -63.5 && z <= -52.5
  const inEastSlat9 = (x: number, z: number) => x >= -44.6 && x <= -30.8 && z >= -84.0 && z <= -66.0
  const inStarbucksHalo = (x: number, z: number) =>
    Math.hypot(x - LUCUA1100_9F_STARBUCKS.cx, z - LUCUA1100_9F_STARBUCKS.cz) <= 5.2

  // 1A. Iconic Double-Height Walnut Checkerboard Ceiling (#6E4930 / #1D1B1A, 9f_lucua1100_tsutaya_loft_lounge.jpg)
  //     Sits at y = 38.48 (top 38.55 < 38.62 underside -> ZERO coplanar faces!)
  const tileW = 2.6
  const tileD = 2.4
  for (let gx = -117.2; gx <= -31.0; gx += tileW) {
    for (let gz = -101.6; gz <= -54.0; gz += tileD) {
      if (inEsc9Well(gx, gz) || inLiftShaft9(gx, gz) || inShareCore9(gx, gz) || inShareSe9(gx, gz) || inEastSlat9(gx, gz) || inStarbucksHalo(gx, gz)) {
        continue
      }
      const ix = Math.round((gx + 120) / tileW)
      const iz = Math.round((gz + 104) / tileD)
      const isWalnutTile = (ix + iz) % 2 === 0
      if (isWalnutTile) {
        main.block(gx, 38.45, gz, tileW - 0.12, 0.18, tileD - 0.12, 0x6e4930, pbr.walnut)
        detail.block(gx, 38.345, gz, tileW - 0.44, 0.035, tileD - 0.44, 0x4b3120, pbr.walnut)
        if ((ix + iz) % 4 === 0) {
          detail.block(gx, 38.318, gz, 0.2, 0.016, 0.2, 0xffefcc, glow, 0, 0, 0, discGeo)
        }
      } else {
        main.block(gx, 38.53, gz, tileW - 0.2, 0.1, tileD - 0.2, 0x1d1b1a, pbr.darkCharcoalFrame)
        detail.block(gx, 38.47, gz, tileW - 0.46, 0.025, 0.06, 0xffffff, pbr.brushedBronze)
      }
    }
  }

  // 1B. Ribbed Walnut Louver Slat Canopy over East Atrium Lift Entrance (9f_lucua1100_tsutaya_entrance_slat.jpg)
  for (let i = 0; i < 20; i++) {
    const sz = -83.2 + i * 0.88
    main.block(-38.0, 37.96, sz, 11.4, 0.24, 0.12, 0x563926, pbr.walnut)
  }
  // Floating glowing white 蔦屋書店 / TSUTAYA BOOKS Hero Sign suspended at East Entrance!
  main.block(-41.8, 36.85, -76.5, 0.16, 1.24, 4.74, 0x241a13, pbr.walnut)
  for (const sz of sides) {
    main.block(-41.8, 37.96, -76.5 + sz * 1.8, 0.028, 0.96, 0.028, 0x262628, steel)
  }
  atlas.stamp('9f-tsutaya-hero-sign', -41.7, 36.85, -76.5, halfPi)
  atlas.stamp('9f-tsutaya-hero-sign', -41.9, 36.85, -76.5, -halfPi)

  // 1C. Exposed Silver-Foil Industrial Ductwork over SHARE LOUNGE Central & SE Annex (9f_lucua1100_tsutaya_share_lounge.jpg)
  //     dz = -87.0/-84.2/-81.6 strictly clears concrete columns (z ∈ [-86.24, -85.36]); dark-steel hangers anchor to 38.61!
  for (const dz of [-87.0, -84.2, -81.6]) {
    main.pipe(-77.0, 37.92, dz, -60.0, 37.92, dz, 0.56, 0xbec4ca, pbr.brushedAluminum)
    detail.block(-68.5, 37.42, dz, 16.4, 0.05, 0.08, 0x242628, pbr.darkCharcoalFrame)
    for (const hx of [-74.0, -68.5, -63.0]) {
      detail.block(hx, 38.4, dz, 0.032, 0.42, 0.032, 0x242628, steel)
    }
  }
  for (const dz of [-61.2, -58.2, -55.4]) {
    main.pipe(-46.9, 37.92, dz, -28.7, 37.92, dz, 0.52, 0xbec4ca, pbr.brushedAluminum)
    for (const hx of [-44.0, -37.8, -31.6]) {
      detail.block(hx, 38.4, dz, 0.032, 0.42, 0.032, 0x242628, steel)
    }
  }
  // Iconic Glowing Ice-White/Cyan SHARE LOUNGE Hanging Neon Sign (Central Core)
  main.block(-68.5, 36.18, -86.9, 4.92, 0.78, 0.12, 0x121820, pbr.darkCharcoalFrame)
  main.block(-68.5, 36.18, -86.9, 5.0, 0.04, 0.16, 0x7ce8ff, glow) // Cyan halo rim
  for (const sx of sides) {
    main.block(-68.5 + sx * 1.9, 37.42, -86.9, 0.03, 1.66, 0.03, 0x1e2024, steel)
  }
  atlas.stamp('9f-share-lounge-neon', -68.5, 36.18, -86.82, 0)
  atlas.stamp('9f-share-lounge-neon', -68.5, 36.18, -86.98, pi)

  // ---- 2. Distinct Floor Zones (Strictly Disjoint XZ -> ZERO Coplanar!) ----
  // Dark slate inner oval floor (#36383b) strictly cut out around arriving esc8to9 well!
  const slateTiles = subtractBoxes({ x0: -82.5, x1: -48.5, z0: -80.3, z1: -67.9 }, upperFloorHolesFor(9))
  for (const t of slateTiles) {
    main.block((t.x0 + t.x1) / 2, 33.012, (t.z0 + t.z1) / 2, t.x1 - t.x0, 0.008, t.z1 - t.z0, 0x36383b, pbr.travertine)
  }
  // Poured raw concrete floor (#c2beb8) inside SHARE LOUNGE Central & SE Annex
  const sl = LUCUA1100_9F_SHARE_LOUNGE_CORE
  main.block((sl.x0 + sl.x1) / 2, 33.012, (sl.z0 + sl.z1) / 2, sl.x1 - sl.x0, 0.008, sl.z1 - sl.z0, 0xc2beb8, pbr.champagneLimestone)
  main.block(-37.6, 33.012, -58.0, 19.4, 0.008, 10.2, 0xc2beb8, pbr.champagneLimestone)
  // Warm oak wood plank outer promenade & East Entrance threshold (9f_lucua1100_tsutaya_entrance_slat.jpg)
  main.block(-38.0, 33.012, -76.5, 11.4, 0.008, 16.0, 0x8c6643, pbr.warmOak)
  main.block(-68.5, 33.012, -93.6, 62.0, 0.008, 5.0, 0x8a6442, pbr.warmOak)
  main.block(-103.5, 33.012, -77.5, 9.0, 0.008, 31.0, 0x8a6442, pbr.warmOak)
  main.block(-68.5, 33.012, -62.1, 40.0, 0.008, 3.0, 0x8a6442, pbr.warmOak)
  // Terracotta-rust lounge carpet (#7a3b28) in SW Loft Garden Lounge (9f_lucua1100_tsutaya_loft_lounge.jpg)
  main.block(-85.25, 33.012, -56.65, 26.2, 0.008, 7.6, 0xffffff, special.terracottaCarpetMat)
  // Pale stone tile floor inside LE GARAGE Cafe & Bar
  main.block(-60.0, 33.012, -56.65, 18.6, 0.008, 7.6, 0xdedbd4, pbr.champagneLimestone)

  // ---- 3. 155 m Oval Ring Floor-to-Ceiling Walnut Bookshelves (9f_lucua1100_tsutaya_oval_corridor.jpg) ----
  const bookPalette = [
    0xf2ede2, 0xc84836, 0x2c4a6e, 0xd8a43e, 0x3b6446, 0x26262a, 0x8c4a32, 0x728ca2, 0xe8d8c0, 0x9c384e,
  ]
  for (const [segIdx, seg] of LUCUA1100_9F_OVAL_SHELVES.entries()) {
    const len = seg.length
    const d = seg.depth
    // Dark walnut solid central spine + plinth + top crown
    main.block(seg.cx, 33.12, seg.cz, len, 0.24, d - 0.04, 0x3b2618, pbr.walnut, seg.rotY)
    main.block(seg.cx, 35.62, seg.cz, len - 0.16, 4.72, 0.14, 0x462e1e, pbr.walnut, seg.rotY) // Central divider panel
    main.block(seg.cx, 38.2, seg.cz, len, 0.36, d - 0.04, 0x4e3423, pbr.walnut, seg.rotY) // Upper walnut crown header
    // Vertical walnut bookcase upright dividers along the segment
    const bays = Math.max(4, Math.round(len / 1.85))
    for (let i = 0; i <= bays; i++) {
      const u = -len / 2 + 0.08 + ((len - 0.16) * i) / bays
      const [ux, uz] = localPoint(seg.cx, seg.cz, seg.rotY, u, 0)
      main.block(ux, 35.62, uz, 0.09, 4.7, d - 0.08, 0x4e3423, pbr.walnut, seg.rotY)
    }
    // 6 horizontal bookshelves + continuous warm 2700K shelf-edge LED coves + vibrant packed book spines on BOTH faces!
    const shelfYs = [33.36, 33.94, 34.52, 35.1, 35.68, 36.26, 36.96]
    for (const [sIdx, sy] of shelfYs.entries()) {
      main.block(seg.cx, sy, seg.cz, len - 0.12, 0.048, d - 0.06, 0x563926, pbr.walnut, seg.rotY)
      // Continuous warm 2700K LED strip tucked under the reading shelf lips
      if (sIdx === 1 || sIdx === 3 || sIdx === 5 || sIdx === 6) {
        for (const side of sides) {
          const [lx, lz] = localPoint(seg.cx, seg.cz, seg.rotY, 0, side * (d / 2 - 0.05))
          main.block(lx, sy - 0.036, lz, len - 0.3, 0.022, 0.028, 0xffe0a4, glow, seg.rotY)
        }
      }
      // Vibrant packed book-spine blocks arrayed along each shelf bay (both sides!)
      if (sIdx < 6) {
        const blocksPerSide = Math.max(8, Math.round(len * 1.45))
        for (const side of sides) {
          for (let k = 0; k < blocksPerSide; k++) {
            const u = -len / 2 + 0.36 + ((len - 0.72) * k) / (blocksPerSide - 1)
            const [bx, bz] = localPoint(seg.cx, seg.cz, seg.rotY, u, side * (d * 0.27))
            const bh = 0.24 + ((k * 7 + sIdx * 3 + segIdx) % 4) * 0.045
            const bw = 0.32 + ((k + sIdx) % 3) * 0.08
            const bCol = bookPalette[(k * 3 + sIdx * 5 + segIdx * 2 + (side > 0 ? 1 : 0)) % bookPalette.length]
            detail.block(bx, sy + 0.028 + bh / 2, bz, bw, bh, 0.24, bCol, solid, seg.rotY)
          }
        }
      }
    }
    // Dark translucent hanging category blade suspended cleanly on both faces at y = 37.55
    for (const side of sides) {
      const [sx, sz] = localPoint(seg.cx, seg.cz, seg.rotY, 0, side * (d / 2 + 0.14))
      main.block(sx, 37.55, sz, 2.7, 0.48, 0.06, 0x1d1a18, pbr.darkCharcoalFrame, seg.rotY)
      const [fx, fz] = localPoint(seg.cx, seg.cz, seg.rotY, 0, side * (d / 2 + 0.182))
      atlas.stamp(`9f-cat-${seg.id}`, fx, 37.55, fz, side > 0 ? seg.rotY : seg.rotY + pi)
    }
  }

  // ---- 4. Central Circular Starbucks Coffee Hub (9f_lucua1100_tsutaya_starbucks_hub.jpg) ----
  const sb = LUCUA1100_9F_STARBUCKS
  // 12-faceted weathered-copper patina circular bar counter (#7D4B2A) + dark granite countertop
  main.block(sb.cx, 33.08, sb.cz, sb.barRadius * 1.94, 0.16, sb.barRadius * 1.94, 0x1b1b1d, pbr.darkCharcoalFrame, 0, 0, 0, octDiscGeo)
  main.block(sb.cx, 33.58, sb.cz, sb.barRadius * 2.0, 0.84, sb.barRadius * 2.0, 0xffffff, special.copperPatinaMat, 0, 0, 0, octDiscGeo)
  main.block(sb.cx, 34.04, sb.cz, sb.barRadius * 2.04, 0.08, sb.barRadius * 2.04, 0x1e1f22, pbr.darkCharcoalFrame, 0, 0, 0, octDiscGeo)
  // Espresso machines, stainless pitchers & illuminated glass pastry display on the copper bar!
  detail.block(sb.cx - 2.1, 34.34, sb.cz - 1.1, 0.72, 0.52, 0.92, 0xc4cad0, pbr.brushedAluminum)
  detail.block(sb.cx + 2.0, 34.32, sb.cz + 1.1, 0.88, 0.48, 1.15, 0xf6fafc, pbr.clearGlass)
  detail.block(sb.cx - 1.6, 34.26, sb.cz + 1.8, 0.65, 0.34, 0.42, 0xf4eee2, solid)
  // Iconic Ochre-Yellow Glazed Brick Central Pillar (#C89A3E) rising to ceiling + Glowing Green Siren Badge & Menu Boards!
  main.block(sb.cx, 35.72, sb.cz, sb.pillarSize, 5.4, sb.pillarSize, 0xc89a3e, pbr.travertine)
  for (let r = 0; r < 14; r++) {
    detail.block(sb.cx, 33.42 + r * 0.32, sb.cz, sb.pillarSize + 0.02, 0.016, sb.pillarSize + 0.02, 0x846020, solid)
  }
  // Glowing green Starbucks Siren circular emblem on West & East brick pillar faces
  // (discGeo local Y = cylinder axis -> after rz=halfPi, h becomes X thickness and w/d become Y/Z diameter!)
  for (const sx of sides) {
    main.block(sb.cx + sx * (sb.pillarSize / 2 + 0.03), 35.65, sb.cz, 1.0, 0.06, 1.0, 0x00704a, solid, 0, 0, halfPi, discGeo)
    atlas.stamp('9f-starbucks-siren', sb.cx + sx * (sb.pillarSize / 2 + 0.072), 35.65, sb.cz, sx > 0 ? halfPi : -halfPi)
  }
  // Chalkboard coffee menu boards on North & South faces of the ochre brick pillar
  for (const sz of sides) {
    main.block(sb.cx, 35.48, sb.cz + sz * (sb.pillarSize / 2 + 0.03), 1.64, 2.04, 0.05, 0x1c1d1e, pbr.darkCharcoalFrame)
    atlas.stamp('9f-starbucks-menu', sb.cx, 35.48, sb.cz + sz * (sb.pillarSize / 2 + 0.068), sz > 0 ? 0 : pi)
  }
  // Dark Matte-Black Circular Recessed Soffit Halo + 16 Ring Spotlights + 6 Black Bell Pendants!
  main.block(sb.cx, 37.58, sb.cz, sb.canopyRadius * 2, 0.24, sb.canopyRadius * 2, 0x1a1a1c, pbr.darkCharcoalFrame, 0, 0, 0, octDiscGeo)
  main.block(sb.cx, 38.12, sb.cz, sb.canopyRadius * 1.4, 0.84, sb.canopyRadius * 1.4, 0x161618, pbr.darkCharcoalFrame, 0, 0, 0, octDiscGeo)
  for (let i = 0; i < 16; i++) {
    const a = (i * pi * 2) / 16
    const rx = sb.cx + Math.cos(a) * (sb.canopyRadius - 0.36)
    const rz = sb.cz + Math.sin(a) * (sb.canopyRadius - 0.36)
    detail.block(rx, 37.44, rz, 0.16, 0.02, 0.16, 0xfff0c8, glow, 0, 0, 0, discGeo)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * pi * 2) / 6 + 0.25
    const px = sb.cx + Math.cos(a) * (sb.barRadius + 0.15)
    const pz = sb.cz + Math.sin(a) * (sb.barRadius + 0.15)
    detail.block(px, 36.68, pz, 0.024, 1.56, 0.024, 0x1c1c1e, steel)
    detail.block(px, 35.78, pz, 0.62, 0.36, 0.62, 0x1a1a1c, steel, 0, 0, 0, bellGeo)
    detail.dot(px, 35.64, pz, 0.24, 0.14, 0.24, 0xffe2a0, glow)
  }

  // ---- 5. Illuminated Glass Book Vitrine Cube beside East Entrance (9f_lucua1100_tsutaya_entrance_slat.jpg) ----
  const bc = LUCUA1100_9F_BOOK_CUBE
  const bcx = (bc.x0 + bc.x1) / 2
  const bcz = (bc.z0 + bc.z1) / 2
  const bcw = bc.x1 - bc.x0
  const bcd = bc.z1 - bc.z0
  main.block(bcx, 33.21, bcz, bcw - 0.08, 0.42, bcd - 0.08, 0x261d17, pbr.walnut) // Dark plinth base
  main.block(bcx, 34.72, bcz, bcw - 0.24, 2.56, bcd - 0.24, 0xffffff, pbr.clearGlass) // Full-height clear glass vitrine cube
  main.block(bcx, 36.52, bcz, bcw - 0.06, 0.96, bcd - 0.06, 0x4e3423, pbr.walnut) // Upper walnut display frieze
  main.block(bcx, 36.02, bcz, bcw - 0.22, 0.04, bcd - 0.22, 0xffe8b0, glow) // Warm showcase downlight
  for (const sx of sides) {
    for (const sz of sides) {
      main.block(bcx + sx * (bcw / 2 - 0.14), 34.72, bcz + sz * (bcd / 2 - 0.14), 0.075, 2.6, 0.075, 0x22201f, pbr.darkCharcoalFrame)
    }
  }
  // Glowing vertical book stacks & art volumes displayed inside the glass book cube
  for (const [dx, dz, h, col] of [
    [-0.9, -0.7, 1.85, 0xf6efe0],
    [0.8, -0.6, 1.65, 0xc84836],
    [-0.6, 0.8, 1.45, 0x2e4a6a],
    [0.7, 0.7, 1.95, 0xe8d4b0],
    [0.0, 0.0, 2.15, 0xfff6dc],
  ] as const) {
    detail.block(bcx + dx, 33.44 + h / 2, bcz + dz, 0.56, h, 0.56, col, col === 0xfff6dc ? glow : solid)
  }

  // ---- 6. Camera Kitamura Apple ASP Photo Gallery Wall (North: 9f_lucua1100_kitamura_apple_asp.jpg) ----
  // Embedded sleek matte-black kitamura / Apple fascia + warm-white backlit gallery w/ framed monochrome portraits!
  main.block(-69.75, 34.55, -96.46, 13.8, 2.32, 0.06, 0xfff8ee, glow) // Recessed backlit warm-white gallery wall
  main.block(-69.75, 33.36, -96.52, 14.2, 0.12, 0.34, 0x62432e, pbr.walnut) // Gallery walnut counter ledge
  for (let p = 0; p < 5; p++) {
    const px = -74.8 + p * 2.52
    main.block(px, 34.62, -96.41, 1.12, 1.38, 0.04, 0x8e6b4a, pbr.warmOak)
    atlas.stamp('9f-kitamura-portrait', px, 34.62, -96.37, 0)
  }

  // ---- 7. SW Double-Height Loft Garden Lounge (9f_lucua1100_tsutaya_loft_lounge.jpg) ----
  // Full 5.56 m walnut checkerboard back wall + floating white 蔦屋書店 hero sign + W/E walnut bookshelf bookends
  main.block(-85.25, 35.78, -53.6, 26.2, 5.52, 1.48, 0x462e1e, pbr.walnut)
  for (let c = 0; c < 10; c++) {
    for (let r = 0; r < 4; r++) {
      const wx = -96.6 + c * 2.52
      const wy = 33.85 + r * 1.24
      const isDarkSq = (c + r) % 2 === 1
      detail.block(
        wx,
        wy,
        -54.39,
        2.32,
        1.08,
        0.04,
        isDarkSq ? 0x1d1b1a : 0x6e4930,
        isDarkSq ? pbr.darkCharcoalFrame : pbr.walnut,
      )
    }
  }
  main.block(-97.35, 35.72, -57.45, 2.1, 5.4, 5.9, 0x4e3423, pbr.walnut) // West wing bookcase
  main.block(-73.1, 35.72, -57.45, 2.0, 5.4, 5.9, 0x4e3423, pbr.walnut) // East wing bookcase
  // Suspended white 蔦屋書店 / TSUTAYA BOOKS hero sign centered above the Loft Garden Lounge!
  main.block(-85.25, 36.75, -59.8, 4.74, 1.24, 0.16, 0x241a13, pbr.walnut)
  for (const sx of sides) {
    main.block(-85.25 + sx * 1.8, 37.9, -59.8, 0.028, 1.06, 0.028, 0x242426, steel)
  }
  atlas.stamp('9f-tsutaya-hero-sign', -85.25, 36.75, -59.9, pi)
  atlas.stamp('9f-tsutaya-hero-sign', -85.25, 36.75, -59.7, 0)

  // ---- 8. LE GARAGE Cafe & Bar (South: 9f_lucua1100_tsutaya_legarage.jpg) ----
  // Reflective stamped silver pressed-tin ceiling canopy (#BFC4C8) + grid ribs
  main.block(-60.0, 36.88, -56.65, 18.6, 0.14, 7.6, 0xffffff, special.pressedTinMat)
  for (let i = 0; i < 11; i++) {
    detail.block(-68.5 + i * 1.7, 36.79, -56.65, 0.05, 0.04, 7.3, 0xa8aeb4, pbr.brushedAluminum)
  }
  for (let j = 0; j < 5; j++) {
    detail.block(-60.0, 36.79, -59.8 + j * 1.56, 18.2, 0.04, 0.05, 0xa8aeb4, pbr.brushedAluminum)
  }
  // White subway-tile back wall + warm backlit LE GARAGE sign + vertical oak-slat bar counter
  main.block(-60.0, 35.12, -54.1, 18.4, 4.2, 2.3, 0xf2efe8, pbr.champagneLimestone)
  atlas.stamp('9f-legarage-backlit', -60.0, 35.18, -55.28, pi)
  main.block(-60.0, 33.54, -55.75, 17.8, 1.06, 0.96, 0x8e643e, pbr.warmOak) // Oak counter core
  main.block(-60.0, 34.1, -55.75, 18.0, 0.06, 1.08, 0x383a3e, pbr.darkCharcoalFrame) // Dark slate bar top
  for (let s = 0; s < 32; s++) {
    detail.block(-68.6 + s * 0.55, 33.54, -56.26, 0.08, 0.98, 0.05, 0xb88652, pbr.warmOak) // Vertical oak slats
  }
  for (const lx of [-65.5, -61.8, -58.2, -54.5]) {
    detail.block(lx, 36.02, -56.3, 0.024, 1.5, 0.024, 0x222224, steel)
    detail.block(lx, 35.2, -56.3, 0.52, 0.32, 0.52, 0x26282a, steel, 0, 0, 0, bellGeo)
    detail.dot(lx, 35.08, -56.3, 0.18, 0.12, 0.18, 0xffe4a0, glow)
  }
  // West & East LE GARAGE partitions
  main.block(-68.65, 35.08, -58.45, 1.5, 4.14, 3.8, 0x4e3423, pbr.walnut)
  main.block(-51.35, 35.08, -58.45, 1.5, 4.14, 3.8, 0x4e3423, pbr.walnut)

  // ---- 9. SHARE LOUNGE SE Reading Annex (x∈[-47.5,-27.8], z∈[-63.2,-52.8]) ----
  main.block(-37.65, 35.78, -53.7, 19.4, 5.52, 1.68, 0x4a3222, pbr.walnut) // South reading wall
  main.block(-46.55, 35.7, -58.9, 1.75, 5.38, 8.2, 0x4e3423, pbr.walnut) // West book divider
  // Glazed glass partition cheeks flanking the 6.2 m wide open North entrance
  for (const [gx0, gx1] of [
    [-45.4, -40.9],
    [-34.5, -28.0],
  ] as const) {
    const gcx = (gx0 + gx1) / 2
    const gw = gx1 - gx0
    main.block(gcx, 33.12, -62.85, gw, 0.24, 0.16, 0x242628, pbr.darkCharcoalFrame)
    main.block(gcx, 34.72, -62.85, gw - 0.08, 2.94, 0.04, 0xffffff, pbr.clearGlass)
    main.block(gcx, 36.26, -62.85, gw, 0.12, 0.16, 0x242628, pbr.darkCharcoalFrame)
  }

  // ---- 10. Raw Concrete SHARE LOUNGE Columns & Walnut Outer Piers ----
  for (const col of LUCUA1100_UPPER_COLUMNS) {
    if (col.floor !== 9) continue
    if (col.id.includes('share')) {
      main.block(col.x, 35.78, col.z, 0.88, 5.52, 0.88, 0xb8b4ae, pbr.champagneLimestone) // Raw poured concrete column
    } else {
      main.block(col.x, 35.78, col.z, 0.9, 5.52, 0.9, 0x4e3423, pbr.walnut) // Walnut loft pier
    }
  }

  // ---- 11. All Collided Grounded 9F Furniture Clusters (ZERO floating legs!) ----
  for (const f of LUCUA1100_UPPER_FURNITURE) {
    if (f.floor !== 9) continue
    const cx = (f.x0 + f.x1) / 2
    const cz = (f.z0 + f.z1) / 2
    const fw = f.x1 - f.x0
    const fd = f.z1 - f.z0
    if (f.kind === 'shareLoungeCounter') {
      // Angled low walnut magazine display counter w/ colorful magazine covers & rectangular white glowing table lamps!
      main.block(cx, 33.52, cz, fw - 0.08, 1.02, fd - 0.08, 0x563926, pbr.walnut)
      main.block(cx, 34.06, cz, fw - 0.02, 0.055, fd - 0.02, 0x6c4830, pbr.walnut)
      const isEW = fw > fd
      const span = isEW ? fw : fd
      const slots = Math.max(4, Math.floor(span / 0.85))
      for (let i = 0; i < slots; i++) {
        const u = -span / 2 + 0.42 + ((span - 0.84) * i) / Math.max(1, slots - 1)
        const mx = isEW ? cx + u : cx - fw / 2 - 0.02
        const mz = isEW ? cz - fd / 2 - 0.02 : cz + u
        detail.block(mx, 33.62, mz, isEW ? 0.34 : 0.03, 0.44, isEW ? 0.03 : 0.34, bookPalette[i % bookPalette.length], solid)
      }
      // White linen rectangular table lamps atop counter (9f_lucua1100_tsutaya_share_lounge.jpg)
      for (const s of sides) {
        const lx = isEW ? cx + s * (fw * 0.32) : cx
        const lz = isEW ? cz : cz + s * (fd * 0.32)
        detail.block(lx, 34.2, lz, 0.06, 0.2, 0.06, 0x262628, steel)
        detail.block(lx, 34.5, lz, 0.32, 0.42, 0.32, 0xfff8e6, glow)
      }
    } else if (f.kind === 'shareLoungeDesk') {
      // Dark-wood communal desk + 4 grounded 4-leg crimson chairs (#b82e2c)
      drawGroundedTable(detail, cx, 33, cz, fw - 0.6, fd - 1.1, 0.74, 0x4e3423, 0x222224, pbr.walnut, pbr.darkCharcoalFrame)
      for (const sx of sides) {
        drawGroundedChair(detail, cx + sx * (fw * 0.24), 33, cz - fd * 0.34, 0xb82e2c, 0x222224, pbr.darkCharcoalFrame, -1)
        drawGroundedChair(detail, cx + sx * (fw * 0.24), 33, cz + fd * 0.34, 0xb82e2c, 0x222224, pbr.darkCharcoalFrame, 1)
      }
    } else if (f.kind === 'starbucksTable') {
      // Wooden round reading table (grounded pedestal base) + 2 grounded cafe chairs
      detail.block(cx, 33.025, cz, 0.62, 0.05, 0.62, 0x242426, steel, 0, 0, 0, discGeo)
      detail.block(cx, 33.39, cz, 0.1, 0.68, 0.1, 0x242426, steel, 0, 0, 0, discGeo)
      detail.block(cx, 33.76, cz, 1.08, 0.055, 1.08, 0x8e5c36, pbr.warmOak, 0, 0, 0, discGeo)
      for (const sz of sides) {
        drawGroundedChair(detail, cx, 33, cz + sz * 0.82, 0x8a3a2a, 0x3b2618, pbr.walnut, sz)
      }
    } else if (f.kind === 'tsutayaLowShelf') {
      // Low walnut backlit face-out art-book shelf fronting the Loft Garden Lounge
      main.block(cx, 33.54, cz, fw - 0.1, 1.08, fd - 0.1, 0x4e3423, pbr.walnut)
      main.block(cx, 34.09, cz, fw - 0.04, 0.04, fd - 0.04, 0x62432e, pbr.walnut)
      for (let i = 0; i < 12; i++) {
        const bx = f.x0 + 0.55 + i * 0.8
        detail.block(bx, 33.62, cz - fd / 2 - 0.01, 0.42, 0.52, 0.03, bookPalette[i % bookPalette.length], solid)
      }
    } else if (f.kind === 'tsutayaTree') {
      drawIndoorTree(detail, cx, 33, cz, 4.15, 0x222224)
    } else if (f.kind === 'tsutayaLoungeTable') {
      // Low walnut reading table + grounded black-leather lounge armchairs (9f_lucua1100_tsutaya_loft_lounge.jpg)
      drawGroundedTable(detail, cx, 33, cz, fw * 0.54, fd * 0.44, 0.52, 0x6c4830, 0x262422, pbr.walnut, pbr.darkCharcoalFrame)
      for (const sx of sides) {
        drawGroundedChair(detail, cx + sx * (fw * 0.24), 33, cz - fd * 0.34, 0x262528, 0x262422, pbr.darkCharcoalFrame, -1)
        drawGroundedChair(detail, cx + sx * (fw * 0.24), 33, cz + fd * 0.34, 0xc8482e, 0x262422, pbr.darkCharcoalFrame, 1)
      }
    } else if (f.kind === 'leGarageTable') {
      // Oak box communal high-table (grounded side cheeks!) + grounded black & bright terracotta-orange bar stools
      const tw = fw - 0.6
      const td = 0.88
      const th = 0.96
      main.block(cx, 33 + th - 0.03, cz, tw, 0.06, td, 0xc49a68, pbr.warmOak) // Oak tabletop
      for (const sx of sides) {
        main.block(cx + sx * (tw / 2 - 0.04), 33 + (th - 0.064) / 2, cz, 0.075, th - 0.064, td - 0.04, 0xc49a68, pbr.warmOak) // Grounded side panel!
      }
      for (const sx of sides) {
        drawGroundedBarStool(detail, cx + sx * (tw * 0.26), 33, cz - 0.68, sx > 0 ? 0xe05428 : 0x202124, 0x202124)
        drawGroundedBarStool(detail, cx + sx * (tw * 0.26), 33, cz + 0.68, sx < 0 ? 0xe05428 : 0x202124, 0x202124)
      }
    }
  }

  for (const s of shops) {
    if (!s.walkIn) drawStandardShop(main, detail, atlas, pbr, s)
  }
  buildUpperEscalatorDress(main, pbr, 9)
  placeBlades(main, atlas, blades, LUCUA1100_UPPER_CEILINGS[9].underside)

  atlas.flush(mainG, 96)
  main.finish(105)
  detail.finish(70)

  // 9F uses dy=6.8, detailDy=5.6 so the 6.0 m loft ceiling never pops out when looking up on 9F!
  const vis = oscFloorVisibility({ floorY: 33, x0: -119, x1: -27, z0: -103, z1: -52, dy: 6.8, detailDy: 5.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// Public Entry Point
// ----------------------------------------------------------------------------

export function lucua1100UpperArt(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const updates = [buildFloor7(scene, pbr), buildFloor8(scene, pbr), buildFloor9(scene, pbr)]
  return (p: Pos) => {
    for (const fn of updates) fn(p)
  }
}
