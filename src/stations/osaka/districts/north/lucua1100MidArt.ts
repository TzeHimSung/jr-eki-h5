import { lostFlight } from '../../station/lostPropertyLayout.ts'
import { addWellCollar } from '../../station/plenumKit.ts'
import * as T from 'three'
import { Batch, glow, label, onResetArt, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import type { Ink } from '../../signage/index.ts'
import {
  addOscHoarding,
  drawOscFascia,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
  type OscRetailPbrPalette,
} from '../oscSharedArt.ts'
import {
  ceilingHolesFor,
  LUCUA1100_6F_BEAR_POS,
  LUCUA1100_6F_CAMP_DISPLAY,
  LUCUA1100_ESC_SPINES,
  LUCUA1100_LIFT_EXCLUSIONS,
  LUCUA1100_MID_BLADES,
  LUCUA1100_MID_CEILINGS,
  LUCUA1100_MID_COLUMNS,
  LUCUA1100_MID_ENVELOPES,
  LUCUA1100_MID_ESCALATORS,
  LUCUA1100_MID_HOARDINGS,
  LUCUA1100_MID_SHOPS,
  LUCUA1100_MID_VOIDS,
  LUCUA1100_MID_Y,
  lucua1100Soffit2Cuts,
  subtractBoxes,
  type Box2D,
  type Lucua1100BladeSpec,
  type Lucua1100FaceDir,
  type Lucua1100FloorNum,
  type Lucua1100ShopSpec,
} from './lucua1100MidLayout.ts'

// ============================================================================
// 4K Architectural & Interior Art for LUCUA 1100 (West Wing) 1F–6F
//
// Performance & VRAM Guardrails:
//   - Strictly 1 packed OscSignAtlas per floor (6 total, 2048 x <=2048,
//     FrontSide only, <= 12% aspect error, 1 draw call per floor via flush()).
//   - Shared oscRetailPbr() PBR palette (zero per-shop canvas textures).
//   - Strict per-floor culling via oscFloorVisibility (dy=4.8 main, 3.6 detail)
//     plus lightweight texture-free voidRimGroup for the 2F-4F triple-height
//     central void so 2F visitors look straight up at 3F/4F oak balustrades.
//   - Strictly FrontSide only, zero legacy dark-navy board tokens, clean onResetArt() disposal.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const sides = [-1, 1] as const

const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const coneGeo = new T.ConeGeometry(0.5, 1, 12)
const ringGeoCache = new Map<string, T.TorusGeometry>()

function getTorus(radius: number, tube: number): T.TorusGeometry {
  const key = `${radius.toFixed(2)}_${tube.toFixed(3)}`
  let g = ringGeoCache.get(key)
  if (!g) {
    g = new T.TorusGeometry(radius, tube, 10, 36)
    g.rotateX(halfPi)
    ringGeoCache.set(key, g)
  }
  return g
}

onResetArt(() => {
  for (const g of ringGeoCache.values()) g.dispose()
  ringGeoCache.clear()
})

// ----------------------------------------------------------------------------
// Helper: Face Orientation & Shopfront Geometry
// ----------------------------------------------------------------------------

function faceMetrics(shop: Lucua1100ShopSpec, dir: Lucua1100FaceDir) {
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
  label(c, jp, w * 0.5, h * 0.42, h * 0.32, fg, 760, 'center', w * 0.9)
  label(c, en, w * 0.5, h * 0.76, h * 0.19, fg, 540, 'center', w * 0.9)
}

function registerShopPanels(atlas: OscSignAtlas, shop: Lucua1100ShopSpec) {
  // @cosme low tester islands are clean illuminated white tables without side text plaques
  if (shop.theme === 'cosme' && shop.lowCounter) return
  const dirs: Lucua1100FaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
  for (const dir of dirs) {
    const f = faceMetrics(shop, dir)
    const signW = Math.max(1.6, Math.min(f.span - 0.5, shop.lowCounter ? 3.8 : 6.4))
    const signH = shop.lowCounter ? 0.44 : shop.floor <= 4 ? 0.48 : 0.62
    const id = `${shop.id}-${dir}`
    if (atlas.hasPanel(id)) continue
    atlas.addPanel(
      id,
      signW,
      signH,
      (c, cw, ch) => {
        if (shop.theme === 'cosme') {
          c.fillStyle = '#8b7f70'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#98c73a'
          c.fillRect(0, ch - Math.max(4, ch * 0.08), cw, Math.max(4, ch * 0.08))
          label(c, '@cosme', cw * 0.5, ch * 0.42, ch * 0.44, '#ffffff', 800, 'center', cw * 0.86)
          label(c, 'OSAKA', cw * 0.5, ch * 0.78, ch * 0.22, '#f5f2e8', 680, 'center', cw * 0.6)
        } else if (shop.theme === 'montbell') {
          // Rich horizontal cedar wood plank fascia + glowing backlit white-cyan mont-bell sign
          const g = c.createLinearGradient(0, 0, 0, ch)
          g.addColorStop(0, '#553521')
          g.addColorStop(0.5, '#68432b')
          g.addColorStop(1, '#523320')
          c.fillStyle = g
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = 'rgba(28, 16, 8, 0.26)'
          c.fillRect(0, Math.round(ch * 0.34), cw, 2)
          c.fillRect(0, Math.round(ch * 0.68), cw, 2)
          c.fillStyle = '#25292d'
          c.fillRect(0, 0, cw, Math.round(ch * 0.12))
          c.save()
          c.shadowColor = '#aef2ff'
          c.shadowBlur = Math.max(10, ch * 0.2)
          label(c, 'mont-bell', cw * 0.5, ch * 0.56, ch * 0.52, '#f8ffff', 820, 'center', cw * 0.84)
          c.restore()
        } else if (shop.theme === 'oshmans') {
          c.fillStyle = '#8b8d8e'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#626466'
          c.fillRect(0, ch - 4, cw, 4)
          label(c, "OSHMAN'S", cw * 0.5, ch * 0.44, ch * 0.46, '#ffad1e', 840, 'center', cw * 0.86)
          label(c, 'ACTIVE & OUTDOOR  ·  NEW OPEN', cw * 0.5, ch * 0.8, ch * 0.18, '#f4f4f2', 620, 'center', cw * 0.88)
        } else if (shop.theme === 'abcmart') {
          c.fillStyle = '#1e1f21'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#58d672'
          c.fillRect(cw * 0.56, ch * 0.18, Math.max(4, cw * 0.008), ch * 0.64)
          label(c, 'ABC-MART', cw * 0.3, ch * 0.54, ch * 0.48, '#ffffff', 840, 'center', cw * 0.48)
          label(c, 'GRAND STAGE', cw * 0.77, ch * 0.54, ch * 0.34, '#f2f6f3', 740, 'center', cw * 0.38)
        } else if (shop.theme === 'disney') {
          c.fillStyle = '#fbf4e6'
          c.fillRect(0, 0, cw, ch)
          c.strokeStyle = '#d4ae5e'
          c.lineWidth = Math.max(4, ch * 0.06)
          c.strokeRect(8, 8, cw - 16, ch - 16)
          label(c, 'Disney store', cw * 0.5, ch * 0.44, ch * 0.42, '#4a3622', 780, 'center', cw * 0.84)
          label(c, 'LUCUA 1100  5F  FLAGSHIP', cw * 0.5, ch * 0.79, ch * 0.18, '#947442', 620, 'center', cw * 0.82)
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

function registerBlades(atlas: OscSignAtlas, blades: readonly Lucua1100BladeSpec[]) {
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

function placeBlades(b: Batch, atlas: OscSignAtlas, blades: readonly Lucua1100BladeSpec[], ceilingY: number) {
  for (const bl of blades) {
    b.block(bl.x, bl.mountY, bl.z, bl.w, bl.h, 0.08, 0x2a292b, steel, bl.rotY)
    const rodTop = ceilingY - 0.02
    const rodBot = bl.mountY + bl.h / 2
    if (rodTop > rodBot + 0.04) {
      const cosR = Math.cos(bl.rotY)
      const sinR = Math.sin(bl.rotY)
      for (const s of sides) {
        const u = s * (bl.w * 0.36)
        const rx = bl.x + cosR * u
        const rz = bl.z - sinR * u
        b.block(rx, (rodBot + rodTop) / 2, rz, 0.026, rodTop - rodBot, 0.026, 0x9aa0a6, steel)
      }
    }
    const nx = Math.sin(bl.rotY) * 0.052
    const nz = Math.cos(bl.rotY) * 0.052
    atlas.stamp(`${bl.id}-f`, bl.x + nx, bl.mountY, bl.z + nz, bl.rotY)
    atlas.stamp(`${bl.id}-b`, bl.x - nx, bl.mountY, bl.z - nz, bl.rotY + pi)
  }
}

// ----------------------------------------------------------------------------
// Helper: Standard Boutique Shell + Recessed Display Window + Merchandise Detail
// ----------------------------------------------------------------------------

function drawStandardShop(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  pbr: OscRetailPbrPalette,
  shop: Lucua1100ShopSpec,
) {
  const cx = (shop.x0 + shop.x1) / 2
  const cz = (shop.z0 + shop.z1) / 2
  const w = shop.x1 - shop.x0
  const d = shop.z1 - shop.z0
  const h = shop.height
  const y = shop.y

  // Choose refined PBR shell material by shop theme
  const shellMat =
    shop.theme === 'montbell' || shop.theme === 'baum' || shop.theme === 'aesop' || shop.theme === 'outdoor'
      ? pbr.warmOak
      : shop.theme === 'barbour' || shop.theme === 'tullys' || shop.theme === 'qpot' || shop.theme === 'largo'
        ? pbr.walnut
        : shop.theme === 'restroom' || shop.theme === 'officeLobby' || shop.theme === 'oshmans'
          ? pbr.travertine
          : pbr.champagneLimestone

  const shellTint =
    shop.theme === 'dior' || shop.theme === 'casetify' || shop.theme === 'ragtag' || shop.theme === 'charlesKeith'
      ? 0x26282e
      : shop.theme === 'cosme'
        ? 0xf4f1ea
        : shop.theme === 'oshmans'
          ? 0xa2a4a6
          : shop.theme === 'restroom'
            ? 0x5c534a
            : 0xffffff

  if (shop.lowCounter) {
    // Open-concept counter / island kiosk (2F Urban Market, Dior/SHIRO, SABON, Sweets, 3F @cosme, 4F Pathfinder)
    const counterH = Math.min(1.06, h)
    const isCosmeIsland = shop.theme === 'cosme'
    main.block(
      cx,
      y + counterH / 2,
      cz,
      w - 0.12,
      counterH,
      d - 0.12,
      isCosmeIsland ? 0xfbfaf8 : shellTint,
      isCosmeIsland ? pbr.matteWhiteCeiling : shellMat,
    )
    main.block(cx, y + counterH + 0.03, cz, w - 0.06, 0.06, d - 0.06, isCosmeIsland ? 0xffffff : 0xf7f4ee, pbr.champagneLimestone)
    if (isCosmeIsland) {
      // Glowing white under-plinth reveal matching 3f_lucua1100_cosme_osaka_entrance.jpg
      main.block(cx, y + 0.055, cz, w - 0.08, 0.11, d - 0.08, 0xfffaf0, glow)
    } else {
      main.block(cx, y + 0.06, cz, w - 0.08, 0.12, d - 0.08, 0x2b2928, pbr.darkCharcoalFrame)
    }

    if (h > 1.8) {
      // Corner slender canopy posts + illuminated header frame
      const headerH = 0.5
      const headerY = y + h - headerH / 2
      for (const sx of sides) {
        for (const sz of sides) {
          main.block(
            cx + sx * (w / 2 - 0.14),
            y + h / 2,
            cz + sz * (d / 2 - 0.14),
            0.12,
            h - 0.04,
            0.12,
            0xffffff,
            shop.theme === 'dior' ? pbr.darkCharcoalFrame : pbr.brushedBronze,
          )
        }
      }
      main.block(cx, headerY, cz, w - 0.08, headerH, d - 0.08, shellTint, shop.theme === 'dior' ? pbr.darkCharcoalFrame : shellMat)
      main.block(cx, headerY - headerH / 2 - 0.025, cz, w - 0.28, 0.036, d - 0.28, warm, glow)

      const dirs: Lucua1100FaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
      for (const dir of dirs) {
        const f = faceMetrics(shop, dir)
        atlas.stamp(
          `${shop.id}-${dir}`,
          f.x + f.nx * 0.02,
          headerY,
          f.z + f.nz * 0.02,
          f.rotY,
        )
      }
    } else if (!isCosmeIsland) {
      // Low counter plaque mounted cleanly on the front face (omitted on clean white @cosme islands)
      const f = faceMetrics(shop, shop.front)
      atlas.stamp(
        `${shop.id}-${shop.front}`,
        f.x + f.nx * 0.02,
        y + counterH * 0.56,
        f.z + f.nz * 0.02,
        f.rotY,
        { w: Math.min(f.span - 0.5, 2.2), h: 0.44 * (Math.min(f.span - 0.5, 2.2) / Math.max(1.6, Math.min(f.span - 0.5, 3.8))) },
      )
    }

    // Detail merchandise / display items on counter top
    if (isCosmeIsland) {
      // Clean white stepped cosmetic tester riser + colorful yellow/pink/mint skincare testers
      detail.block(cx, y + counterH + 0.15, cz, w - 0.65, 0.18, 0.42, 0xffffff, pbr.matteWhiteCeiling)
      const cols = Math.max(4, Math.min(8, Math.floor(w / 0.55)))
      for (let i = 0; i < cols; i++) {
        const mx = shop.x0 + 0.45 + ((i + 0.5) * (w - 0.9)) / cols
        const col = [0xf2dc5d, 0xf088a8, 0x98c73a, 0x72bce8, 0xf6efe4, 0xe86c52][i % 6]
        detail.block(mx, y + counterH + 0.34, cz, 0.16, 0.2, 0.14, col, solid)
        detail.block(mx, y + counterH + 0.16, cz + 0.48, 0.22, 0.16, 0.2, col, solid)
        detail.block(mx, y + counterH + 0.16, cz - 0.48, 0.22, 0.16, 0.2, 0xf8f5ee, solid)
      }
    } else {
      const cols = Math.max(2, Math.min(6, Math.floor(w / 1.6)))
      for (let i = 0; i < cols; i++) {
        const mx = shop.x0 + ((i + 0.5) * w) / cols
        const col = [0xe8d9c0, 0x3b4958, 0xd88c96, 0x5c7c66, 0xc9a05c, 0xf2f0eb][i % 6]
        detail.block(mx, y + counterH + 0.22, cz, 0.46, 0.32, 0.36, col, solid)
      }
    }
    return
  }

  // Full-height perimeter or island retail boutique
  const fasciaH = shop.floor <= 4 ? 0.56 : 0.72
  const fasciaY = y + h - fasciaH / 2
  const bodyH = h - fasciaH - 0.04

  // Theme-matched architectural header & baseboard (eliminates pitch-black stripes on light walls!)
  const isDarkTheme =
    shop.theme === 'dior' ||
    shop.theme === 'casetify' ||
    shop.theme === 'ragtag' ||
    shop.theme === 'charlesKeith' ||
    shop.theme === 'officeLobby' ||
    shop.theme === 'restroom' ||
    shop.theme === 'abcmart' ||
    shop.theme === 'snowpeak' ||
    shop.theme === 'noseShop'
  const isWoodTheme =
    shop.theme === 'outdoor' ||
    shop.theme === 'baum' ||
    shop.theme === 'aesop' ||
    shop.theme === 'barbour' ||
    shop.theme === 'tullys' ||
    shop.theme === 'qpot' ||
    shop.theme === 'largo' ||
    shop.theme === 'llbean'

  const headerTint =
    shop.theme === 'montbell'
      ? 0x5e3d28
      : shop.theme === 'cosme'
        ? 0x8b7f70
        : shop.theme === 'oshmans'
          ? 0x8b8d8e
          : isDarkTheme
            ? 0x2c2b30
            : isWoodTheme
              ? shop.theme === 'baum' || shop.theme === 'outdoor'
                ? 0x8c694a
                : 0x5c4637
              : 0xebe5da

  const headerMat =
    shop.theme === 'montbell'
      ? pbr.walnut
      : isDarkTheme
        ? pbr.darkCharcoalFrame
        : isWoodTheme
          ? shop.theme === 'baum' || shop.theme === 'outdoor'
            ? pbr.warmOak
            : pbr.walnut
          : pbr.travertine

  const baseTint =
    shop.theme === 'montbell'
      ? 0x4b3324
      : shop.theme === 'cosme'
        ? 0x9b9287
        : shop.theme === 'oshmans'
          ? 0x626466
          : isDarkTheme
            ? 0x28282c
            : isWoodTheme
              ? 0x58483c
              : 0xb8afa2

  const baseMat =
    shop.theme === 'montbell' || isWoodTheme
      ? pbr.walnut
      : isDarkTheme
        ? pbr.darkCharcoalFrame
        : pbr.travertine

  // Slightly inset structural core (0.08 m inset -> zero coplanar overlap with neighbors!)
  main.block(cx, y + bodyH / 2, cz, w - 0.16, bodyH, d - 0.16, shellTint, shellMat)
  if (shop.theme === 'montbell') {
    // Rich cedar fascia with subtle recessed dark-slate upper soffit reveal (6f_lucua1100_montbell_facade.jpg)
    const cedarH = fasciaH - 0.08
    main.block(cx, y + h - 0.08 - cedarH / 2, cz, w - 0.08, cedarH, d - 0.08, headerTint, headerMat)
    main.block(cx, y + h - 0.038, cz, w - 0.12, 0.072, d - 0.12, 0x262a2e, pbr.darkCharcoalFrame)
  } else {
    main.block(cx, fasciaY, cz, w - 0.08, fasciaH, d - 0.08, headerTint, headerMat)
  }
  main.block(cx, y + 0.08, cz, w - 0.1, 0.16, d - 0.1, baseTint, baseMat)

  const dirs: Lucua1100FaceDir[] = shop.secondaryFront ? [shop.front, shop.secondaryFront] : [shop.front]
  for (const dir of dirs) {
    const f = faceMetrics(shop, dir)
    const id = `${shop.id}-${dir}`
    // Crisp atlas-packed shop fascia proud of header box by 0.025 m
    atlas.stamp(id, f.x + f.nx * 0.015, fasciaY, f.z + f.nz * 0.015, f.rotY)
    // Warm recessed under-fascia LED wash
    const stripW = dir === 'north' || dir === 'south' ? f.span - 0.4 : 0.04
    const stripD = dir === 'north' || dir === 'south' ? 0.04 : f.span - 0.4
    main.block(
      f.x - f.nx * 0.06,
      y + bodyH - 0.03,
      f.z - f.nz * 0.06,
      stripW,
      0.036,
      stripD,
      warm,
      glow,
    )

    if (shop.theme === 'restroom') {
      // Warm vertical timber slat portico (no private interior!)
      const slats = Math.max(8, Math.round(f.span / 0.28))
      for (let i = 0; i < slats; i++) {
        const u = -f.span / 2 + 0.22 + ((f.span - 0.44) * i) / (slats - 1)
        const sx = f.x + (dir === 'north' || dir === 'south' ? u : -f.nx * 0.04)
        const sz = f.z + (dir === 'east' || dir === 'west' ? u : -f.nz * 0.04)
        detail.block(sx, y + bodyH / 2, sz, 0.07, bodyH - 0.18, 0.07, 0xffffff, pbr.warmOak)
      }
      continue
    }

    // Glazed showcase vitrine bays along the public shopfront
    const maxBays = shop.theme === 'montbell' ? 8 : 5
    const bays = Math.max(2, Math.min(maxBays, Math.floor(f.span / 2.6)))
    const bayW = (f.span - 0.48) / bays
    const glassH = Math.max(1.4, bodyH - 0.34)
    const glassY = y + 0.24 + glassH / 2
    for (let i = 0; i < bays; i++) {
      const u = -f.span / 2 + 0.24 + (i + 0.5) * bayW
      const gx = f.x + (dir === 'north' || dir === 'south' ? u : -f.nx * 0.05)
      const gz = f.z + (dir === 'east' || dir === 'west' ? u : -f.nz * 0.05)
      const bw = dir === 'north' || dir === 'south' ? bayW - 0.14 : 0.024
      const bd = dir === 'north' || dir === 'south' ? 0.024 : bayW - 0.14
      main.block(gx, glassY, gz, bw, glassH, bd, 0xffffff, pbr.clearGlass)

      // Slim bronze/aluminum vertical mullion divider
      const mu = -f.span / 2 + 0.24 + i * bayW
      const mx = f.x + (dir === 'north' || dir === 'south' ? mu : -f.nx * 0.045)
      const mz = f.z + (dir === 'east' || dir === 'west' ? mu : -f.nz * 0.045)
      main.block(mx, glassY, mz, 0.055, glassH + 0.04, 0.055, 0xffffff, pbr.brushedBronze)

      // Illuminated merchandise shelves & display plinths visible inside the shopfront
      if (shop.theme === 'montbell') {
        // Colorful alpine parka jackets & daypack racks inside mont-bell bays (6f_lucua1100_montbell_facade.jpg)
        const px = gx - f.nx * 0.22
        const pz = gz - f.nz * 0.22
        const pw = Math.min(2.1, bayW * 0.72)
        const jacketPalette = [0x1e66b8, 0xe2a224, 0xd43638, 0x1b888c, 0xd8467a, 0x2e6e42]
        detail.block(px, y + 0.34, pz, pw, 0.32, 0.36, 0xddb98c, pbr.warmOak)
        detail.block(px, y + 1.54, pz, pw * 0.94, 0.04, 0.04, 0x3b3e42, steel)
        for (let k = -1; k <= 1; k++) {
          const jx = px + k * (pw * 0.28)
          const jCol = jacketPalette[(i * 2 + k + 4) % jacketPalette.length]
          detail.block(jx, y + 1.12, pz, 0.42, 0.74, 0.24, jCol, solid)
          detail.block(jx, y + 1.88, pz, 0.26, 0.34, 0.2, jacketPalette[(i + k + 3) % jacketPalette.length], solid)
        }
      } else if (i % 2 === 0 || bays <= 3) {
        const px = gx - f.nx * 0.18
        const pz = gz - f.nz * 0.18
        const pw = dir === 'north' || dir === 'south' ? Math.min(1.4, bayW * 0.58) : 0.28
        const pd = dir === 'north' || dir === 'south' ? 0.28 : Math.min(1.4, bayW * 0.58)
        detail.block(px, y + 0.46, pz, pw, 0.56, pd, 0xeee6d8, pbr.champagneLimestone)
        detail.block(px, y + 0.96, pz, pw * 0.65, 0.42, pd * 0.65, i % 2 === 0 ? 0x38424d : 0xc6885b, solid)
        detail.block(px, y + 1.48, pz, pw * 0.9, 0.04, pd * 0.85, 0xffffff, pbr.warmOak)
      }
    }
  }
}

// ----------------------------------------------------------------------------
// Helper: Floor Ceilings, Perimeter Skins & Atrium Glazed Balcony Overlooks
// ----------------------------------------------------------------------------

function buildFloorCeilingAndShell(
  main: Batch,
  detail: Batch,
  pbr: OscRetailPbrPalette,
  floor: 3 | 4 | 5 | 6,
  corridorFloorColor: number,
  floorAccentZones: readonly Box2D[],
) {
  const y = LUCUA1100_MID_Y[floor]
  const env = LUCUA1100_MID_ENVELOPES[floor]
  const ceil = LUCUA1100_MID_CEILINGS[floor]
  const ceilH = ceil.top - ceil.underside
  const ceilMidY = (ceil.underside + ceil.top) / 2

  // 1. Subtle architectural corridor floor finish overlay (0.012 m proud -> zero z-fighting w/ ground mesh!)
  for (const z of floorAccentZones) {
    main.block(
      (z.x0 + z.x1) / 2,
      y + 0.012,
      (z.z0 + z.z1) / 2,
      z.x1 - z.x0,
      0.008,
      z.z1 - z.z0,
      corridorFloorColor,
      pbr.champagneLimestone,
    )
  }

  // 2. Ceiling slabs strictly cut out around ascending escalators, 3F central void, & lift shafts
  const ceilTiles = subtractBoxes(env, ceilingHolesFor(floor))
  for (const t of ceilTiles) {
    const tw = t.x1 - t.x0
    const td = t.z1 - t.z0
    const tx = (t.x0 + t.x1) / 2
    const tz = (t.z0 + t.z1) / 2
    main.block(tx, ceilMidY, tz, tw, ceilH, td, 0xffffff, pbr.matteWhiteCeiling)

    // Warm 3000K recessed circular downlights distributed cleanly across ceiling tiles
    const nx = Math.max(1, Math.min(6, Math.floor(tw / 6.5)))
    const nz = Math.max(1, Math.min(4, Math.floor(td / 6.5)))
    for (let i = 0; i < nx; i++) {
      const lx = t.x0 + ((i + 0.5) * tw) / nx
      for (let j = 0; j < nz; j++) {
        const lz = t.z0 + ((j + 0.5) * td) / nz
        // Skip downlights inside 3F @cosme circular disc zone & 6F ABC-MART silver slat zone
        if (floor === 3 && lx >= -55.5 && lx <= -35.5 && lz >= -93.0 && lz <= -81.5) continue
        if (floor === 6 && lx <= -94.8 && lz >= -81.2 && lz <= -54.8) continue
        detail.block(lx, ceil.underside - 0.012, lz, 0.24, 0.02, 0.24, 0x3b3835, steel, 0, 0, 0, discGeo)
        detail.block(lx, ceil.underside - 0.024, lz, 0.16, 0.012, 0.16, 0xfff3d8, glow, 0, 0, 0, discGeo)
      }
    }
  }

  // 3. Atrium-facing east glazed balcony wall (x = -27.24) on 4F & 6F (NO bridge!) and beside 3F/5F portals
  const wallH = ceil.underside - y - 0.04
  const eastGaps: readonly [number, number][] =
    floor === 3
      ? [
          [-81.0, -78.0],
          [-68.3, -65.6],
        ]
      : floor === 5
        ? [
            [-81.0, -78.0],
            [-68.6, -65.6],
            [-61.6, -56.4],
          ]
        : [[-81.0, -78.0]]

  let curZ = env.z0
  for (const [g0, g1] of [...eastGaps, [env.z1, env.z1] as [number, number]]) {
    const segLen = g0 - curZ
    if (segLen > 0.4) {
      const sz = (curZ + g0) / 2
      // Low brushed-bronze sill + full-height clear glass overlook + frosted safety lower band + mullions
      main.block(-27.24, y + 0.14, sz, 0.12, 0.28, segLen, 0x3b3530, pbr.darkCharcoalFrame)
      main.block(-27.24, y + 0.68, sz, 0.04, 0.8, segLen - 0.06, 0xffffff, pbr.frostedGlass)
      main.block(-27.24, y + 1.08 + (wallH - 1.1) / 2, sz, 0.036, wallH - 1.12, segLen - 0.06, 0xffffff, pbr.clearGlass)
      main.block(-27.24, y + 1.08, sz, 0.07, 0.055, segLen, 0xffffff, pbr.brushedAluminum)
      const mullions = Math.max(1, Math.round(segLen / 3.2))
      for (let k = 0; k <= mullions; k++) {
        const mz = curZ + (segLen * k) / mullions
        main.block(-27.24, y + wallH / 2, mz, 0.08, wallH, 0.06, 0x3b3530, pbr.darkCharcoalFrame)
      }
    }
    curZ = Math.max(curZ, g1)
  }

  // 4. Clean interior perimeter lining along north (-103.1), west (-118.9), and south (-58.68 / -52.28)
  const wEnv = env.x1 - env.x0
  const dEnv = env.z1 - env.z0
  main.block((env.x0 + env.x1) / 2, y + wallH / 2, env.z0 + 0.08, wEnv - 0.2, wallH, 0.08, 0xf2ede4, pbr.travertine)
  main.block(env.x0 + 0.08, y + wallH / 2, (env.z0 + env.z1) / 2, 0.08, wallH, dEnv - 0.2, 0xf2ede4, pbr.travertine)
  // South wall split around 3F Sky Corridor West portals ([-108.1,-104.9] & [-41.8,-38.6])
  const southGaps: readonly [number, number][] =
    floor === 3
      ? [
          [-108.2, -104.8],
          [-41.9, -38.5],
        ]
      : []
  let curX = env.x0
  for (const [p0, p1] of [...southGaps, [env.x1, env.x1] as [number, number]]) {
    const sw = p0 - curX
    if (sw > 0.4) {
      // Shift 0.20 m north of env.z1 (3F/4F z=-58.80, 5F/6F z=-52.40) so zero face shares
      // z=-58.72 with station.ts's 3F ivory fascia while clearing south shops cleanly.
      main.block((curX + p0) / 2, y + wallH / 2, env.z1 - 0.2, sw, wallH, 0.08, 0xeee9e0, pbr.travertine)
    }
    curX = Math.max(curX, p1)
  }
}

// ----------------------------------------------------------------------------
// Helper: Escalator Core Well Surrounds, Oak Spandrels & Central Dividers
// ----------------------------------------------------------------------------

function buildEscalatorWellDress(
  main: Batch,
  pbr: OscRetailPbrPalette,
  floor: Lucua1100FloorNum,
) {
  const y = LUCUA1100_MID_Y[floor]

  // Central oak-and-glass spine partition between South & North escalator banks
  for (const s of LUCUA1100_ESC_SPINES) {
    if (s.floor !== floor) continue
    const cx = (s.x0 + s.x1) / 2
    const cz = (s.z0 + s.z1) / 2
    const sw = s.x1 - s.x0
    main.block(cx, y + 0.24, cz, sw, 0.48, 0.26, 0x9e7b56, pbr.warmOak)
    main.block(cx, y + 0.78, cz, sw - 0.08, 0.62, 0.045, 0xffffff, pbr.frostedGlass)
    main.block(cx, y + 1.1, cz, sw + 0.04, 0.05, 0.09, 0xffffff, pbr.brushedAluminum)
  }

  // Full dynamic interlayer well collars sealing lowerCeilY..upperFloorY for every ascending escalator
  const ceil = LUCUA1100_MID_CEILINGS[floor]
  for (const esc of LUCUA1100_MID_ESCALATORS) {
    if (esc.fromFloor !== floor) continue
    addWellCollar(main, {
      ...esc.well,
      yLo: ceil.underside - 0.02,
      yHi: esc.toY - 0.005,
      wallColor: 0x9e7b56,
      wallMaterial: pbr.warmOak,
      trimColor: 0x3b3835,
      trimMaterial: pbr.darkCharcoalFrame,
    })
  }
  if (floor === 6) {
    // 6F -> 7F ascending North-bank escalator well collar (25.20..25.995)
    addWellCollar(main, {
      x0: -74.0,
      x1: -66.0,
      z0: -77.92,
      z1: -74.48,
      yLo: ceil.underside - 0.02,
      yHi: 25.995,
      wallColor: 0x9e7b56,
      wallMaterial: pbr.warmOak,
      trimColor: 0x3b3835,
      trimMaterial: pbr.darkCharcoalFrame,
    })
  }
}

// ----------------------------------------------------------------------------
// Lightweight Triple-Height 2F–4F Central `吹抜` Void Rim Architecture
// (Visible from 2F, 3F, AND 4F using shared PBR materials — zero extra VRAM!)
// ----------------------------------------------------------------------------

function buildVoidRimArchitecture(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const g = new T.Group()
  g.name = 'LUCUA 1100 2F-4F Central Void Rim'
  scene.add(g)
  const b = new Batch(g)

  for (const v of LUCUA1100_MID_VOIDS) {
    const box = v.box
    const cx = (box.x0 + box.x1) / 2
    const cz = (box.z0 + box.z1) / 2
    const vw = box.x1 - box.x0
    const vd = box.z1 - box.z0

    for (const floor of v.floors) {
      const y = LUCUA1100_MID_Y[floor]
      const spandrelH = floor === 3 ? 1.1 : 0.64
      // Warm vertical oak-veneer spandrel fascias (#9e7b56) + slim warm cove trim (photo case33/04-05)
      for (const sz of sides) {
        const z = sz < 0 ? box.z0 - 0.09 : box.z1 + 0.09
        b.block(cx, y - spandrelH / 2 - 0.02, z, vw + 0.28, spandrelH, 0.14, 0x9e7b56, pbr.warmOak)
        b.block(cx, y - spandrelH - 0.01, z - sz * 0.05, vw + 0.1, 0.04, 0.04, warm, glow)
        // Frosted-bottom / clear-top glass balustrade + slim stainless handrail (inset 0.06 m outside edge)
        b.block(cx, y + 0.34, z, vw + 0.16, 0.56, 0.045, 0xffffff, pbr.frostedGlass)
        b.block(cx, y + 0.84, z, vw + 0.16, 0.44, 0.036, 0xffffff, pbr.clearGlass)
        b.block(cx, y + 1.09, z, vw + 0.22, 0.048, 0.075, 0xffffff, pbr.brushedAluminum)
      }
      for (const sx of sides) {
        const x = sx < 0 ? box.x0 - 0.09 : box.x1 + 0.09
        b.block(x, y - spandrelH / 2 - 0.02, cz, 0.14, spandrelH, vd + 0.08, 0x9e7b56, pbr.warmOak)
        b.block(x, y - spandrelH - 0.01, cz, 0.04, 0.04, vd, warm, glow)
        b.block(x, y + 0.34, cz, 0.045, 0.56, vd, 0xffffff, pbr.frostedGlass)
        b.block(x, y + 0.84, cz, 0.036, 0.44, vd, 0xffffff, pbr.clearGlass)
        b.block(x, y + 1.09, cz, 0.075, 0.048, vd + 0.12, 0xffffff, pbr.brushedAluminum)
      }
      // Corner oak vertical portal piers framing the double/triple-height void (seat flush into 14.70 / 17.70 ceilings)
      const pierH = 2.72
      for (const sx of sides) {
        for (const sz of sides) {
          b.block(
            sx < 0 ? box.x0 - 0.12 : box.x1 + 0.12,
            y + pierH / 2,
            sz < 0 ? box.z0 - 0.12 : box.z1 + 0.12,
            0.22,
            pierH,
            0.22,
            0x9e7b56,
            pbr.warmOak,
          )
        }
      }
    }

    // Top void ceiling sliced by intersecting black recessed slot-lighting channels + 3000K downlights
    const topY = v.topCeilingY
    b.block(cx, topY + 0.03, cz, vw + 0.2, 0.06, vd + 0.2, 0xffffff, pbr.matteWhiteCeiling)
    // Intersecting matte-black recessed slot channels (photo case33/04)
    for (const offZ of [-vd * 0.22, vd * 0.22]) {
      b.block(cx, topY - 0.015, cz + offZ, vw - 0.2, 0.05, 0.22, 0x1a1c20, pbr.darkCharcoalFrame)
      b.block(cx, topY - 0.036, cz + offZ, vw - 0.5, 0.018, 0.06, 0xfff5e0, glow)
    }
    for (const offX of [-vw * 0.25, vw * 0.25]) {
      b.block(cx + offX, topY - 0.015, cz, 0.22, 0.05, vd - 0.2, 0x1a1c20, pbr.darkCharcoalFrame)
      b.block(cx + offX, topY - 0.036, cz, 0.06, 0.018, vd - 0.5, 0xfff5e0, glow)
    }
    // Recessed circular 3000K downlights in the white skylight quadrants
    for (const dx of [-vw * 0.36, 0, vw * 0.36]) {
      for (const dz of [-vd * 0.34, 0, vd * 0.34]) {
        b.block(cx + dx, topY - 0.015, cz + dz, 0.24, 0.02, 0.24, 0x2e2c2a, steel, 0, 0, 0, discGeo)
        b.block(cx + dx, topY - 0.026, cz + dz, 0.16, 0.012, 0.16, 0xfff2d2, glow, 0, 0, 0, discGeo)
      }
    }
  }

  // Vertical wood louvers along south glass screen overlooking central escalator from the void (case33/04)
  for (let i = 0; i < 16; i++) {
    const lx = -76.5 + i * 1.08
    b.block(lx, 13.34, -81.72, 0.065, 2.66, 0.12, 0x9e7b56, pbr.warmOak)
  }

  b.finish(125)
  return (p: Pos) => {
    g.visible = p.y >= 4 && p.y <= 19.5 && p.x >= -135 && p.x <= -12 && p.z >= -120 && p.z <= -42
  }
}

// ----------------------------------------------------------------------------
// Floor 1 (y = 0): isetan Seasonal Selection Interior Completion
// ----------------------------------------------------------------------------

function buildFloor1(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 1F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 1F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({ name: 'LUCUA 1100 1F Atlas', pxPerMeter: 160, theme: 'lucua' })

  const shops = LUCUA1100_MID_SHOPS.filter((s) => s.floor === 1)
  const blades = LUCUA1100_MID_BLADES.filter((bl) => bl.floor === 1)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Staggered warm sandstone / beige / taupe porcelain runner tiles along 1F corridor (case33/03)
  const tileStrips: readonly [number, number, number, number, number][] = [
    [-95.5, -76.4, -74.6, -68.8, 0xd8c8b2],
    [-64.0, lostFlight.x0, -74.6, -68.8, 0xd8c8b2],
    [lostFlight.x0, -33.6, -74.6, lostFlight.z0 - 0.124, 0xd8c8b2],
    [-76.4, -64.0, -70.2, -68.6, 0xd5c4ac],
  ]
  for (const [x0, x1, z0, z1, col] of tileStrips) {
    main.block((x0 + x1) / 2, 0.012, (z0 + z1) / 2, x1 - x0, 0.008, z1 - z0, col, pbr.travertine)
  }
  // White Carrara marble lobby floor inlay in front of lucua1100Atrium lift apron (1f_lucua1100_atrium_lift_hall)
  main.block(-32.2, 0.014, -79.5, 3.2, 0.008, 4.0, 0xeeeae4, pbr.champagneLimestone)

  // Continuous finished 1F warm-ivory retail ceiling (5.64..5.72) cleanly cut out around esc1to2 & Atrium lift shaft
  const ceil1 = LUCUA1100_MID_CEILINGS[1]
  const ceil1MidY = (ceil1.underside + ceil1.top) / 2
  const ceil1H = ceil1.top - ceil1.underside
  const ceil1Tiles = subtractBoxes(
    { x0: -118.8, x1: -27.2, z0: -81.8, z1: -67.8 },
    [LUCUA1100_MID_ESCALATORS[0].well, LUCUA1100_LIFT_EXCLUSIONS.atrium.shaft],
  )
  for (const t of ceil1Tiles) {
    const tw = t.x1 - t.x0
    const td = t.z1 - t.z0
    const tx = (t.x0 + t.x1) / 2
    const tz = (t.z0 + t.z1) / 2
    main.block(tx, ceil1MidY, tz, tw, ceil1H, td, 0xf6f2ea, pbr.matteWhiteCeiling)
    const nx = Math.max(1, Math.min(7, Math.floor(tw / 6.5)))
    const nz = Math.max(1, Math.min(3, Math.floor(td / 5.5)))
    for (let i = 0; i < nx; i++) {
      const lx = t.x0 + ((i + 0.5) * tw) / nx
      for (let j = 0; j < nz; j++) {
        const lz = t.z0 + ((j + 0.5) * td) / nz
        if (lz >= -74.3 && lz <= -69.3 && ((lx >= -95.2 && lx <= -76.8) || (lx >= -63.7 && lx <= -33.8))) continue
        detail.block(lx, ceil1.underside - 0.012, lz, 0.24, 0.02, 0.24, 0x3b3630, steel, 0, 0, 0, discGeo)
        detail.block(lx, ceil1.underside - 0.024, lz, 0.16, 0.012, 0.16, 0xfff3d8, glow, 0, 0, 0, discGeo)
      }
    }
  }

  // Warm oak-veneer local ceiling coves & recessed downlights cleanly tucked below 5.64 ceiling (clear of 1F->2F well)
  for (const [x0, x1] of [
    [-95.0, -77.0],
    [-63.5, -34.0],
  ]) {
    const cx = (x0 + x1) / 2
    const w = x1 - x0
    main.block(cx, 5.58, -71.8, w, 0.08, 4.6, 0xaa8056, pbr.warmOak)
    const n = Math.max(3, Math.floor(w / 4.2))
    for (let i = 0; i < n; i++) {
      const lx = x0 + ((i + 0.5) * w) / n
      detail.block(lx, 5.525, -71.8, 0.26, 0.02, 0.26, 0x3b3630, steel, 0, 0, 0, discGeo)
      detail.block(lx, 5.51, -71.8, 0.18, 0.014, 0.18, 0xfff3d8, glow, 0, 0, 0, discGeo)
    }
  }

  // Enclosed travertine & oak plinth beneath the high east half of 1F->2F escalator
  main.block(-67.1, 1.25, -72.2, 5.28, 2.5, 3.18, 0xe8e1d5, pbr.travertine)
  main.block(-67.1, 0.09, -72.2, 5.34, 0.18, 3.24, 0x26262a, pbr.darkCharcoalFrame)

  for (const s of shops) drawStandardShop(main, detail, atlas, pbr, s)
  buildEscalatorWellDress(main, pbr, 1)
  placeBlades(main, atlas, blades, ceil1.underside)

  atlas.flush(mainG, 78)
  main.finish(90)
  detail.finish(58)

  const vis = oscFloorVisibility({ floorY: 0, x0: -119, x1: -27, z0: -103, z1: -62, dy: 6.5, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// Floor 2 (y = 6): isetan Urban Market / Cosmetics / Sweets Zone Completion
// ----------------------------------------------------------------------------

function buildFloor2(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 2F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 2F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({ name: 'LUCUA 1100 2F Atlas', pxPerMeter: 150, theme: 'lucua' })

  const shops = LUCUA1100_MID_SHOPS.filter((s) => s.floor === 2)
  const blades = LUCUA1100_MID_BLADES.filter((bl) => bl.floor === 2)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature 2F graphic panels: AND THE FRIET backlit column sign + Iyemon Cafe artwork
  atlas.addPanel(
    '2f-andthefriet-box',
    1.5,
    1.1,
    (c, cw, ch) => {
      c.fillStyle = '#fbfaf6'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#c8aa74'
      c.lineWidth = 6
      c.strokeRect(6, 6, cw - 12, ch - 12)
      label(c, 'AND THE FRIET', cw * 0.5, ch * 0.44, ch * 0.18, '#202226', 800, 'center', cw * 0.84)
      label(c, 'FRENCH FRIES OUR SPECIALITY', cw * 0.5, ch * 0.68, ch * 0.095, '#5c5852', 600, 'center', cw * 0.84)
    },
    { texts: ['AND THE FRIET'] },
  )
  atlas.addPanel(
    '2f-iyemon-canvas',
    2.4,
    1.1,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, cw, ch)
      g.addColorStop(0, '#c8d67a')
      g.addColorStop(0.55, '#e8e28a')
      g.addColorStop(1, '#31424c')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      label(c, 'IYEMON CAFE  ·  KYOTO', cw * 0.5, ch * 0.52, ch * 0.18, '#282624', 700, 'center', cw * 0.82)
    },
    { texts: ['IYEMON CAFE'] },
  )

  // Finished warm-ivory 2F retail ceiling (10.90..10.98) cut cleanly around 2F->3F well, 吹抜 voids & lift shafts
  const ceil2 = LUCUA1100_MID_CEILINGS[2]
  const ceil2MidY = (ceil2.underside + ceil2.top) / 2
  const ceil2H = ceil2.top - ceil2.underside
  const ceil2Holes: Box2D[] = [
    ...lucua1100Soffit2Cuts,
    LUCUA1100_LIFT_EXCLUSIONS.umekita.shaft,
    LUCUA1100_LIFT_EXCLUSIONS.atrium.shaft,
  ]
  const ceil2Tiles = subtractBoxes({ x0: -119.0, x1: -27.2, z0: -103.2, z1: -60.0 }, ceil2Holes)
  for (const t of ceil2Tiles) {
    const tw = t.x1 - t.x0
    const td = t.z1 - t.z0
    const tx = (t.x0 + t.x1) / 2
    const tz = (t.z0 + t.z1) / 2
    main.block(tx, ceil2MidY, tz, tw, ceil2H, td, 0xf7f3eb, pbr.matteWhiteCeiling)
    if (tw > 8 && td > 3.5) {
      detail.block(tx, ceil2.underside - 0.012, tz, tw - 1.2, 0.02, 0.06, 0x3b3d40, steel)
    }
    const nx = Math.max(1, Math.min(7, Math.floor(tw / 6.5)))
    const nz = Math.max(1, Math.min(4, Math.floor(td / 6.5)))
    for (let i = 0; i < nx; i++) {
      const lx = t.x0 + ((i + 0.5) * tw) / nx
      for (let j = 0; j < nz; j++) {
        const lz = t.z0 + ((j + 0.5) * td) / nz
        detail.block(lx, ceil2.underside - 0.012, lz, 0.24, 0.02, 0.24, 0x3b3835, steel, 0, 0, 0, discGeo)
        detail.block(lx, ceil2.underside - 0.024, lz, 0.16, 0.012, 0.16, 0xfff3d8, glow, 0, 0, 0, discGeo)
      }
    }
  }

  // White veined Carrara marble floor inlay beneath Urban Market & central void (#eceef0)
  main.block(-68.0, 6.012, -84.8, 66.0, 0.008, 12.2, 0xf2f4f6, pbr.champagneLimestone)
  // Patterned mosaic inlay around SABON island (2f_lucua1100_sabon_cosmetics)
  main.block(-47.5, 6.014, -93.9, 6.4, 0.008, 4.4, 0xe4dfd4, pbr.travertine)
  // Dark plank lounge inlay at Iyemon Cafe (2f_lucua1100_iyemon_cafe)
  main.block(-35.3, 6.014, -74.2, 7.2, 0.008, 4.0, 0x4b3f36, pbr.walnut)

  // Two Iconic Triple-Ring White Halo Pendant Chandeliers hovering under the 2F–4F void (case33/04-05)
  for (const cx of [-72.0, -65.0]) {
    const cz = -85.2
    for (const [ry, rad] of [
      [10.75, 2.35],
      [10.2, 1.75],
      [9.65, 1.15],
    ] as const) {
      main.block(cx, ry, cz, 1, 1, 1, 0xfffef8, glow, 0, 0, 0, getTorus(rad, 0.065))
      detail.block(cx, ry + 0.075, cz, 1, 1, 1, 0xe6e4de, steel, 0, 0, 0, getTorus(rad, 0.04))
    }
    // Slender vertical suspension rods rising smoothly to the upper void rim
    for (let k = 0; k < 4; k++) {
      const a = (k * pi) / 2 + pi / 4
      const rx = cx + Math.cos(a) * 1.75
      const rz = cz + Math.sin(a) * 1.75
      detail.block(rx, 10.6, rz, 0.024, 2.2, 0.024, 0xe4e6ea, steel)
    }
  }

  // Speckled warm-grey terrazzo square feature columns (#c7c3ba) seated flush into 10.90 ceiling
  for (const [px, pz, withSign] of [
    [-47.3, -73.5, true],
    [-61.5, -80.2, false],
    [-81.0, -76.5, false],
  ] as const) {
    main.block(px, 8.45, pz, 0.96, 4.9, 0.96, 0xc7c3ba, pbr.travertine)
    main.block(px, 6.1, pz, 1.0, 0.2, 1.0, 0x3b3835, pbr.darkCharcoalFrame)
    main.block(px, 10.86, pz, 1.02, 0.08, 1.02, 0x3b3835, pbr.darkCharcoalFrame)
    if (withSign) {
      main.block(px, 8.35, pz + 0.51, 1.58, 1.18, 0.06, 0xc8aa74, pbr.brushedBronze)
      atlas.stamp('2f-andthefriet-box', px, 8.35, pz + 0.555, 0)
    }
  }

  // SABON fluted dark-grey & gold circular sink island + crystal chandelier anchored flush into 10.90 ceiling
  main.block(-47.5, 6.56, -93.9, 1.75, 1.08, 1.75, 0x525558, pbr.darkCharcoalFrame, 0, 0, 0, discGeo)
  main.block(-47.5, 6.08, -93.9, 1.82, 0.12, 1.82, 0xd4b264, pbr.brushedBronze, 0, 0, 0, discGeo)
  main.block(-47.5, 7.22, -93.9, 1.38, 0.26, 1.38, 0xdfd3be, pbr.travertine, 0, 0, 0, discGeo)
  detail.block(-47.5, 9.825, -93.9, 0.04, 2.15, 0.04, 0xd4b264, pbr.brushedBronze)
  detail.block(-47.5, 8.75, -93.9, 1.05, 0.55, 1.05, 0xfff6dd, glow, 0, 0, 0, discGeo)

  // Iyemon Cafe blush pink plaster backdrop (#e4b5aa) + copper Melt globe pendants anchored into 10.90 ceiling
  main.block(-32.35, 7.6, -74.2, 0.14, 3.16, 2.7, 0xe4b5aa, pbr.champagneLimestone)
  atlas.stamp('2f-iyemon-canvas', -32.45, 7.9, -74.2, -halfPi)
  for (const [gx, gz, gy] of [
    [-36.8, -74.8, 8.55],
    [-35.2, -73.8, 8.72],
    [-33.8, -74.7, 8.48],
    [-36.2, -73.4, 8.85],
  ] as const) {
    detail.block(gx, (gy + ceil2.underside) / 2, gz, 0.02, ceil2.underside - gy, 0.02, 0xc98558, pbr.brushedBronze)
    detail.dot(gx, gy, gz, 0.36, 0.34, 0.36, 0xe09b6c, glow)
  }

  for (const s of shops) drawStandardShop(main, detail, atlas, pbr, s)
  buildEscalatorWellDress(main, pbr, 2)
  placeBlades(main, atlas, blades, ceil2.underside)

  atlas.flush(mainG, 82)
  main.finish(95)
  detail.finish(60)

  const vis = oscFloorVisibility({ floorY: 6, x0: -119, x1: -27, z0: -103, z1: -60, dy: 6.5, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// Floor 3 (y = 12): @cosme OSAKA Flagship + Double-Height Voids + Office Lobby
// ----------------------------------------------------------------------------

function buildFloor3(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 3F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 3F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({ name: 'LUCUA 1100 3F Atlas', pxPerMeter: 150, theme: 'lucua' })

  const shops = LUCUA1100_MID_SHOPS.filter((s) => s.floor === 3)
  const blades = LUCUA1100_MID_BLADES.filter((bl) => bl.floor === 3)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature @cosme OSAKA panels: yellow-dot feature column wrap + Awards Wall header + Brand Event lightbox
  atlas.addPanel(
    '3f-cosme-dot-col',
    0.92,
    2.48,
    (c, cw, ch) => {
      c.fillStyle = '#fcfbf5'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#e5df7e'
      const cols = 3
      const rows = 8
      const r = Math.min(cw / (cols * 2.2), ch / (rows * 2.2))
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          c.beginPath()
          c.arc(((i + 0.5) * cw) / cols, ((j + 0.5) * ch) / rows, r, 0, pi * 2)
          c.fill()
        }
      }
      label(c, '@cosme OSAKA', cw * 0.5, ch * 0.5, cw * 0.14, '#2c2924', 800, 'center', cw * 0.86)
    },
    { texts: ['@cosme OSAKA'] },
  )
  atlas.addPanel(
    '3f-cosme-awards-hdr',
    7.4,
    0.42,
    (c, cw, ch) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#98c73a'
      c.fillRect(0, ch - 6, cw, 6)
      label(c, '@cosme  THE BEST COSMETICS AWARDS', cw * 0.5, ch * 0.52, ch * 0.44, '#1b1d20', 820, 'center', cw * 0.92)
    },
    { texts: ['@cosme THE BEST COSMETICS AWARDS'] },
  )
  atlas.addPanel(
    '3f-cosme-brand-event',
    2.6,
    2.2,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch)
      g.addColorStop(0, '#99d2f2')
      g.addColorStop(1, '#58a8e2')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      label(c, 'BRAND', cw * 0.5, ch * 0.34, ch * 0.18, '#ffffff', 800, 'center', cw * 0.82)
      label(c, 'EVENT', cw * 0.5, ch * 0.56, ch * 0.18, '#ffffff', 800, 'center', cw * 0.82)
      label(c, '@cosme OSAKA  3F', cw * 0.5, ch * 0.78, ch * 0.085, '#eff8ff', 640, 'center', cw * 0.82)
    },
    { texts: ['BRAND EVENT', '@cosme OSAKA'] },
  )

  buildFloorCeilingAndShell(main, detail, pbr, 3, 0xdcd3c3, [
    { x0: -110.5, x1: -27.8, z0: -70.2, z1: -65.0 },
    { x0: -56.0, x1: -35.4, z0: -92.8, z1: -80.2 },
    { x0: -91.5, x1: -78.0, z0: -93.0, z1: -65.0 },
  ])

  // Multi-stepped warm oak-plank corridor soffit bands + concealed indirect cove wash (#a8794c)
  for (const [x0, x1, z0, z1] of [
    [-108.0, -35.0, -69.5, -65.4],
    [-56.0, -35.5, -82.0, -78.8],
  ] as const) {
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    const w = x1 - x0
    const d = z1 - z0
    main.block(cx, 14.64, cz, w, 0.07, d, 0x9b7148, pbr.warmOak)
    main.block(cx, 14.575, cz, w - 0.5, 0.055, d - 0.48, 0xb28458, pbr.warmOak)
    for (const sz of sides) {
      detail.block(cx, 14.605, cz + sz * (d / 2 - 0.2), w - 0.8, 0.02, 0.04, 0xfff0d0, glow)
    }
  }

  // ---- @cosme OSAKA Flagship Architectural Hero (East Half: x∈[-55.5,-35.4], z∈[-93.0,-81.5]) ----
  // 1. Matte taupe-bronze perimeter soffit (#8b7f70) framing the @cosme plaza entry
  main.block(-45.5, 14.44, -81.8, 19.6, 0.48, 0.42, 0x8b7f70, pbr.travertine)
  atlas.stamp('3f-cosme-north-east-south', -45.5, 14.44, -81.56, 0)
  // 2. Dedicated white rear core for 3f-cosme-north-east (skipped in drawStandardShop -> zero charcoal bands/sign collision!)
  main.block(-41.15, 13.34, -97.82, 26.54, 2.68, 9.4, 0xf9f8f4, pbr.matteWhiteCeiling)
  // Iconic backlit white square-grid Best Cosmetics Awards Wall (3f_lucua1100_cosme_osaka_entrance.jpg)
  const wallX0 = -54.2
  const wallX1 = -35.4
  const wallW = wallX1 - wallX0
  const wallCx = (wallX0 + wallX1) / 2
  // Clean crisp white upper header band & slim white lower plinth framing the grid (disjoint Z layers)
  main.block(wallCx, 14.44, -93.02, wallW + 0.16, 0.48, 0.08, 0xfbfaf6, pbr.matteWhiteCeiling)
  main.block(wallCx, 12.03, -93.02, wallW + 0.16, 0.06, 0.08, 0xeae7e0, pbr.champagneLimestone)
  // Bright glowing white backlit wall brought forward in front of rear core (z ∈ [-93.09, -93.05])
  main.block(wallCx, 13.13, -93.07, wallW, 2.14, 0.04, 0xffffff, glow)
  // Crisp white square-grid mullions in front of backlit wall (z ∈ [-93.03, -92.95])
  const gridCols = 20
  for (let i = 0; i <= gridCols; i++) {
    const gx = wallX0 + (wallW * i) / gridCols
    main.block(gx, 13.13, -92.99, 0.048, 2.14, 0.08, 0xffffff, solid)
  }
  const shelfYs = [12.08, 12.6, 13.12, 13.64, 14.16]
  for (const gy of shelfYs) {
    main.block(wallCx, gy, -92.99, wallW, 0.044, 0.08, 0xffffff, solid)
  }
  // Clean centered Awards Wall header above the grid with zero colliding @cosme OSAKA panel
  atlas.stamp('3f-cosme-awards-hdr', wallCx, 14.44, -92.955, 0)
  // Vibrant colorful cosmetic bottles & skincare boxes across ALL 4 shelf tiers (disjoint Z from glow & mullions)
  const cosmePalette = [0xe84d72, 0x3694e0, 0xf4c442, 0x94c93a, 0xeb84b4, 0x52c2b8, 0xd65e46, 0x9c72d8, 0xf6efe4, 0x242830]
  const baySpan = wallW / gridCols
  for (let tier = 0; tier < 4; tier++) {
    const baseY = shelfYs[tier] + 0.022
    for (let i = 0; i < gridCols; i++) {
      const cellX = wallX0 + (i + 0.5) * baySpan
      const c1 = cosmePalette[(i * 3 + tier * 2) % cosmePalette.length]
      const c2 = cosmePalette[(i * 5 + tier * 3 + 1) % cosmePalette.length]
      const c3 = cosmePalette[(i * 2 + tier * 4 + 4) % cosmePalette.length]
      detail.block(cellX - 0.24, baseY + 0.13, -93.005, 0.15, 0.26, 0.045, c1, solid)
      detail.block(cellX + 0.02, baseY + 0.1, -93.005, 0.18, 0.2, 0.045, c2, solid)
      detail.block(cellX + 0.25, baseY + 0.145, -93.005, 0.13, 0.29, 0.045, c3, solid)
    }
  }
  // 3. Brand Event blue backlit feature wall cleanly mounted on east flank (x = -35.22)
  main.block(-35.22, 13.3, -87.4, 0.04, 2.28, 2.68, 0xffffff, pbr.matteWhiteCeiling)
  atlas.stamp('3f-cosme-brand-event', -35.26, 13.3, -87.4, -halfPi)
  // 4. Yellow-dot feature columns framing the @cosme entrance (photo 3f_lucua1100_cosme_osaka_official)
  for (const colX of [-54.4, -45.2]) {
    const colZ = -82.6
    main.block(colX, 13.34, colZ, 0.96, 2.66, 0.96, 0xfcfbf5, pbr.champagneLimestone)
    for (const [dx, dz, rotY] of [
      [0, 0.5, 0],
      [0, -0.5, pi],
      [0.5, 0, halfPi],
      [-0.5, 0, -halfPi],
    ] as const) {
      atlas.stamp('3f-cosme-dot-col', colX + dx, 13.34, colZ + dz, rotY)
    }
  }
  // 5. Iconic White Overlapping Circular Disc Ceiling (円盤天井, photo 3f_lucua1100_cosme_osaka_entrance)
  for (let ix = 0; ix < 9; ix++) {
    for (let iz = 0; iz < 5; iz++) {
      const dx = -54.0 + ix * 2.2 + (iz % 2 ? 0.55 : 0)
      const dz = -92.0 + iz * 2.15
      detail.block(dx, 14.56 - ((ix + iz) % 2) * 0.04, dz, 1.55, 0.036, 1.55, 0xfdfcf8, pbr.matteWhiteCeiling, 0, 0, 0, discGeo)
    }
  }

  for (const s of shops) {
    if (s.id === '3f-cosme-north-east') continue
    drawStandardShop(main, detail, atlas, pbr, s)
  }
  buildEscalatorWellDress(main, pbr, 3)
  placeBlades(main, atlas, blades, 14.58)

  atlas.flush(mainG, 82)
  main.finish(95)
  detail.finish(58)

  const vis = oscFloorVisibility({ floorY: 12, x0: -119, x1: -27, z0: -103, z1: -58, dy: 4.8, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// Floor 4 (y = 15): isetan Closet / Accessories / Pathfinder / ※改装中 Hoarding
// ----------------------------------------------------------------------------

function buildFloor4(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 4F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 4F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({ name: 'LUCUA 1100 4F Atlas', pxPerMeter: 150, theme: 'lucua' })

  const shops = LUCUA1100_MID_SHOPS.filter((s) => s.floor === 4)
  const blades = LUCUA1100_MID_BLADES.filter((bl) => bl.floor === 4)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature 4F panels: isetan Closet floating white band + Pathfinder Xnobu menu wall & counter emblem
  atlas.addPanel(
    '4f-closet-band',
    4.6,
    0.48,
    (c, cw, ch) => {
      c.fillStyle = '#faf8f4'
      c.fillRect(0, 0, cw, ch)
      label(c, 'isetan  Closet', cw * 0.5, ch * 0.52, ch * 0.44, '#1f1e22', 520, 'center', cw * 0.86)
    },
    { texts: ['isetan Closet'] },
  )
  atlas.addPanel(
    '4f-pathfinder-menu',
    1.8,
    1.2,
    (c, cw, ch) => {
      c.fillStyle = '#f2efe9'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#2c2926'
      for (let i = 0; i < 4; i++) {
        const y = ch * (0.24 + i * 0.18)
        c.fillRect(cw * 0.1, y, cw * 0.8, 3)
      }
      label(c, 'BLACK  ·  SHORT BLACK  ·  WHITE  ·  LATTE', cw * 0.5, ch * 0.18, ch * 0.08, '#262422', 700, 'center', cw * 0.86)
      label(c, 'LONG BLACK  ·  CAPPUCCINO', cw * 0.5, ch * 0.36, ch * 0.08, '#262422', 700, 'center', cw * 0.86)
      label(c, 'FLAT WHITE  ·  CHAI  ·  MAGIC', cw * 0.5, ch * 0.54, ch * 0.08, '#262422', 700, 'center', cw * 0.86)
      label(c, 'PATHFINDER  XNOBU', cw * 0.5, ch * 0.84, ch * 0.11, '#b6904c', 800, 'center', cw * 0.82)
    },
    { texts: ['PATHFINDER XNOBU'] },
  )

  // Polished medium-warm-grey terrazzo corridor (#7c7873, photo 4f_lucua1100_isetan_closet_corridor)
  buildFloorCeilingAndShell(main, detail, pbr, 4, 0x7c7873, [
    { x0: -109.5, x1: -28.0, z0: -70.2, z1: -65.4 },
    { x0: -91.5, x1: -85.0, z0: -94.0, z1: -65.4 },
  ])
  // Pale birch plank floor inlay (#d8c2a3) inside isetan Closet north zone!
  main.block(-71.2, 15.014, -93.8, 25.0, 0.008, 4.6, 0xd8c2a3, pbr.warmOak)

  // Recessed dark-oak ribbed timber baffle grille coves + dark acoustic backing + silver pipe track lights
  main.block(-72.0, 17.67, -93.6, 26.2, 0.04, 4.5, 0x262422, pbr.darkCharcoalFrame)
  for (let i = 0; i < 24; i++) {
    const sx = -84.6 + i * 1.1
    main.block(sx, 17.59, -93.6, 0.11, 0.14, 4.3, 0x5c3e2b, pbr.walnut)
  }
  main.block(-68.0, 17.67, -67.8, 66.0, 0.04, 3.6, 0x2a2724, pbr.darkCharcoalFrame)
  for (let i = 0; i < 36; i++) {
    const sx = -100.0 + i * 1.82
    main.block(sx, 17.6, -67.8, 0.1, 0.12, 3.4, 0x704e36, pbr.walnut)
  }
  for (const lz of [-68.0, -93.0]) {
    detail.block(-72.0, 17.52, lz, 44.0, 0.04, 0.05, 0xc9ced4, pbr.brushedAluminum)
  }

  // Floating white suspended "isetan Closet" header band + angled support strut
  main.block(-71.2, 17.16, -93.4, 4.72, 0.52, 0.08, 0xfaf8f4, pbr.matteWhiteCeiling)
  atlas.stamp('4f-closet-band', -71.2, 17.16, -93.34, 0)
  atlas.stamp('4f-closet-band', -71.2, 17.16, -93.46, pi)

  // Pathfinder Xnobu espresso machine & elevated menu board backing onto 4F central void (4f_lucua1100_pathfinder_void)
  main.block(-83.6, 16.58, -86.4, 0.18, 1.48, 2.0, 0xf4f1eb, pbr.champagneLimestone)
  atlas.stamp('4f-pathfinder-menu', -83.49, 16.66, -86.4, halfPi)
  detail.block(-81.2, 16.34, -85.1, 0.56, 0.44, 0.72, 0x1c1e22, pbr.darkCharcoalFrame) // La Marzocco espresso unit

  // Authentic 2026 East-Zone ※改装中 Hoarding (addOscHoarding variant: 'renovation' on all 4 public sides!)
  for (const h of LUCUA1100_MID_HOARDINGS) {
    const b = h.box
    const cx = (b.x0 + b.x1) / 2
    const cz = (b.z0 + b.z1) / 2
    const hw = b.x1 - b.x0
    const hd = b.z1 - b.z0
    const shared = {
      y: h.y,
      height: h.height,
      variant: 'renovation' as const,
      brand: h.brand,
      title: h.title,
      subtitle: h.subtitle,
      note: h.note,
    }
    // North (-Z), South (+Z), West (-X), East (+X) disjoint hoarding walls around the renovation block
    addOscHoarding(main, { ...shared, x: cx, z: b.z0 + 0.08, length: hw - 0.18, rotY: pi })
    addOscHoarding(main, { ...shared, x: cx, z: b.z1 - 0.08, length: hw - 0.18, rotY: 0 })
    addOscHoarding(main, { ...shared, x: b.x0 + 0.08, z: cz, length: hd - 0.34, rotY: -halfPi })
    addOscHoarding(main, { ...shared, x: b.x1 - 0.08, z: cz, length: hd - 0.34, rotY: halfPi })
  }

  for (const s of shops) drawStandardShop(main, detail, atlas, pbr, s)
  buildEscalatorWellDress(main, pbr, 4)
  placeBlades(main, atlas, blades, 17.68)

  atlas.flush(mainG, 82)
  main.finish(95)
  detail.finish(58)

  const vis = oscFloorVisibility({ floorY: 15, x0: -119, x1: -27, z0: -103, z1: -58, dy: 4.8, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// Floor 5 (y = 18): Disney Store Castle Flagship + chano-ma + Toki Entry
// ----------------------------------------------------------------------------

function buildFloor5(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 5F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 5F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({ name: 'LUCUA 1100 5F Atlas', pxPerMeter: 145, theme: 'lucua' })

  const shops = LUCUA1100_MID_SHOPS.filter((s) => s.floor === 5)
  const blades = LUCUA1100_MID_BLADES.filter((bl) => bl.floor === 5)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature 5F panels: Disney Cinderella sky-blue rose-garland wall + Toki-no-Hiroba foyer arch header
  atlas.addPanel(
    '5f-disney-cinderella',
    7.6,
    2.4,
    (c, cw, ch) => {
      // Rich fairy-tale sky-blue wall gradient matching 5f_lucua1100_disney_store.jpg
      const bg = c.createRadialGradient(cw * 0.5, ch * 0.48, ch * 0.12, cw * 0.5, ch * 0.5, cw * 0.56)
      bg.addColorStop(0, '#9ad8fb')
      bg.addColorStop(0.58, '#53aae8')
      bg.addColorStop(1, '#2b82cf')
      c.fillStyle = bg
      c.fillRect(0, 0, cw, ch)

      // Pearl-ivory storybook portal screen inside scalloped Baroque frame
      const fx = cw * 0.16
      const fy = ch * 0.13
      const fw = cw * 0.68
      const fh = ch * 0.74
      const screenGrad = c.createRadialGradient(cw * 0.5, ch * 0.44, ch * 0.06, cw * 0.5, ch * 0.52, fw * 0.52)
      screenGrad.addColorStop(0, '#eef7ff')
      screenGrad.addColorStop(0.6, '#d8e7f4')
      screenGrad.addColorStop(1, '#b8cde2')
      c.fillStyle = screenGrad
      c.fillRect(fx, fy, fw, fh)
      c.strokeStyle = '#efe8dc'
      c.lineWidth = Math.max(8, ch * 0.042)
      c.strokeRect(fx, fy, fw, fh)

      // Detailed multi-spired Cinderella Castle silhouette behind Cinderella
      c.fillStyle = '#c5d7ea'
      const towers: readonly [number, number, number, number][] = [
        [0.37, 0.46, 0.04, 0.34],
        [0.42, 0.38, 0.055, 0.42],
        [0.475, 0.32, 0.05, 0.48],
        [0.525, 0.38, 0.055, 0.42],
        [0.59, 0.46, 0.04, 0.34],
      ]
      for (const [tx, ty, tw, th] of towers) {
        c.fillRect(cw * tx, ch * ty, cw * tw, ch * th)
        c.beginPath()
        c.moveTo(cw * (tx + tw * 0.5), ch * (ty - 0.1))
        c.lineTo(cw * (tx + tw * 1.12), ch * (ty + 0.01))
        c.lineTo(cw * (tx - tw * 0.12), ch * (ty + 0.01))
        c.closePath()
        c.fill()
      }
      // Graceful luminous silver-white Cinderella ballgown silhouette at center
      c.fillStyle = '#ffffff'
      // Flowing gown skirt
      c.beginPath()
      c.moveTo(cw * 0.488, ch * 0.47)
      c.lineTo(cw * 0.512, ch * 0.47)
      c.lineTo(cw * 0.585, ch * 0.8)
      c.lineTo(cw * 0.415, ch * 0.8)
      c.closePath()
      c.fill()
      // Waist, bodice, raised arms & head with bun
      c.fillRect(cw * 0.488, ch * 0.36, cw * 0.024, ch * 0.12)
      c.beginPath()
      c.arc(cw * 0.5, ch * 0.32, ch * 0.036, 0, pi * 2)
      c.fill()
      c.beginPath()
      c.arc(cw * 0.506, ch * 0.285, ch * 0.02, 0, pi * 2)
      c.fill()
      // Twinkling golden fairy-dust sparkles
      c.fillStyle = '#fff5be'
      for (const [sx, sy, sr] of [
        [0.34, 0.32, 0.016],
        [0.4, 0.24, 0.02],
        [0.57, 0.26, 0.018],
        [0.64, 0.36, 0.016],
        [0.44, 0.42, 0.012],
        [0.56, 0.44, 0.012],
      ] as const) {
        c.beginPath()
        c.arc(cw * sx, ch * sy, ch * sr, 0, pi * 2)
        c.fill()
      }

      // Lush pink / rose / cream rose-garland & sage-green foliage border framing the entire screen
      const leafColors = ['#7da482', '#9ab89c', '#638c6a']
      const roseColors = ['#e4829c', '#f2b0c2', '#d26282', '#fae0e6', '#e898a8']
      const step = Math.max(14, ch * 0.068)
      const perim: [number, number][] = []
      for (let x = fx; x <= fx + fw; x += step) {
        perim.push([x, fy], [x, fy + fh])
      }
      for (let y = fy + step; y < fy + fh; y += step) {
        perim.push([fx, y], [fx + fw, y])
      }
      perim.forEach(([px, py], idx) => {
        const jx = ((idx * 17) % 7) - 3
        const jy = ((idx * 23) % 7) - 3
        // Sage foliage cluster underneath
        c.fillStyle = leafColors[idx % leafColors.length]
        c.beginPath()
        c.arc(px + jx + step * 0.22, py + jy - step * 0.16, step * 0.38, 0, pi * 2)
        c.fill()
        // Layered rose blossom rosette
        c.fillStyle = roseColors[idx % roseColors.length]
        c.beginPath()
        c.arc(px + jx, py + jy, step * 0.42, 0, pi * 2)
        c.fill()
        c.fillStyle = roseColors[(idx + 2) % roseColors.length]
        c.beginPath()
        c.arc(px + jx - step * 0.08, py + jy - step * 0.08, step * 0.22, 0, pi * 2)
        c.fill()
      })

      label(c, 'Disney store  ·  OSAKA', cw * 0.5, ch * 0.825, ch * 0.075, '#4b6b8e', 740, 'center', cw * 0.48)
    },
    { texts: ['Disney store'] },
  )
  atlas.addPanel(
    '5f-toki-foyer-sign',
    4.6,
    0.58,
    (c, cw, ch) => {
      c.fillStyle = '#222124'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d6b87c'
      c.fillRect(0, 0, cw, 6)
      c.fillRect(0, ch - 6, cw, 6)
      label(c, '時空の広場  ·  TOKI-NO-HIROBA  5F', cw * 0.5, ch * 0.42, ch * 0.36, '#fff8ea', 780, 'center', cw * 0.9)
      label(c, 'DIRECT LEVEL ACCESS  ·  LUCUA 5F / DAIMARU 6F', cw * 0.5, ch * 0.78, ch * 0.2, '#e2cca2', 560, 'center', cw * 0.9)
    },
    { texts: ['時空の広場', 'TOKI-NO-HIROBA'] },
  )

  // Pale light-grey poured terrazzo corridor (#dcdbd8) + brass divider strips (5f_lucua1100_shopin_corridor)
  buildFloorCeilingAndShell(main, detail, pbr, 5, 0xdcdbd8, [
    { x0: -109.5, x1: -27.8, z0: -69.5, z1: -65.2 },
    { x0: -70.0, x1: -27.8, z0: -65.2, z1: -56.0 },
    { x0: -89.5, x1: -76.5, z0: -92.5, z1: -65.2 },
  ])
  for (const bx of [-90.0, -76.5, -58.5, -38.5]) {
    main.block(bx, 18.017, -67.2, 0.04, 0.006, 4.2, 0xc8a464, pbr.brushedBronze)
  }
  // Clear glass smoke-baffle strips (防煙垂れ壁) along 5F corridor lease lines
  for (const bz of [-83.2, -65.0]) {
    main.block(-78.0, 21.26, bz, 48.0, 0.52, 0.025, 0xffffff, pbr.clearGlass)
  }

  // ---- 1. Disney Store Walk-In Castle Boutique (SW: x∈[-92,-72], z∈[-64.5,-52.8]) ----
  // Diagonal cream/tan checkered tile floor inlay (5f_lucua1100_disney_store)
  for (let ix = 0; ix < 10; ix++) {
    for (let iz = 0; iz < 6; iz++) {
      const tx = -91.0 + ix * 1.96
      const tz = -63.6 + iz * 1.72
      const col = (ix + iz) % 2 === 0 ? 0xf6ebd6 : 0xe4cfa8
      main.block(tx, 18.014, tz, 1.94, 0.008, 1.7, col, pbr.champagneLimestone)
    }
  }
  // Back Cinderella cash-wrap & rose-garland sky-blue mural wall (all desks & stanchions strictly
  // inside the z∈[-56.0, -52.8] collision envelope so zero low props protrude into the walkable floor)
  main.block(-82.0, 19.75, -54.0, 19.8, 3.48, 2.32, 0xf8f0e2, pbr.champagneLimestone)
  atlas.stamp('5f-disney-cinderella', -82.0, 19.82, -55.2, pi)
  // Illuminated princess cash-wrap desks + gold stanchions stepped cleanly inside z∈[-56.0, -55.28]
  for (const dx of [-85.5, -82.0, -78.5]) {
    detail.block(dx, 18.52, -55.58, 1.8, 1.0, 0.54, 0xf7efd8, pbr.champagneLimestone)
    detail.block(dx, 19.04, -55.58, 1.88, 0.05, 0.6, 0xfffaf0, pbr.champagneLimestone)
    detail.block(dx, 18.52, -55.87, 1.5, 0.72, 0.03, 0xd8b464, pbr.brushedBronze)
    detail.block(dx + 1.0, 18.46, -55.94, 0.07, 0.92, 0.07, 0xd8b25a, pbr.brushedBronze, 0, 0, 0, discGeo)
  }
  // West & East Baroque ivory shelving walls
  main.block(-90.7, 19.75, -60.2, 2.5, 3.48, 8.3, 0xf7efdf, pbr.champagneLimestone)
  main.block(-73.3, 19.75, -60.2, 2.5, 3.48, 8.3, 0xf7efdf, pbr.champagneLimestone)
  // Storybook Baroque Ivory-and-Gold Castle Portal along z = -64.0 (strictly inside collision flanks!)
  for (const fx of [-87.6, -76.4]) {
    main.block(fx, 19.75, -64.0, 3.48, 3.48, 0.9, 0xfaf2e2, pbr.champagneLimestone)
    main.block(fx, 21.38, -64.0, 3.6, 0.14, 0.98, 0xd8b464, pbr.brushedBronze)
    // Sculpted Baroque ivory & gold recessed decorative wall moldings + glowing globe wall sconce
    detail.block(fx, 19.45, -64.47, 2.0, 1.9, 0.04, 0xd8b464, pbr.brushedBronze)
    detail.block(fx, 19.45, -64.48, 1.82, 1.72, 0.04, 0xfef8ec, pbr.champagneLimestone)
    detail.block(fx, 19.85, -64.5, 0.14, 0.24, 0.06, 0xd8b464, pbr.brushedBronze)
    detail.dot(fx, 20.06, -64.52, 0.2, 0.2, 0.2, 0xfff6dc, glow)
  }
  // Fluted Baroque ivory-and-gold pilasters framing the 7.6 m castle arch opening
  for (const px of [-89.14, -86.02, -77.98, -74.86]) {
    main.block(px, 18.21, -64.0, 0.44, 0.42, 0.98, 0xf5ebd6, pbr.champagneLimestone)
    main.block(px, 19.42, -64.0, 0.34, 2.02, 0.96, 0xfdf6e8, pbr.champagneLimestone)
    main.block(px, 20.54, -64.0, 0.46, 0.22, 1.0, 0xd8b464, pbr.brushedBronze)
    // Vertical gilded flute trim along front of pilaster
    for (const off of [-0.08, 0.08]) {
      detail.block(px + off, 19.42, -64.49, 0.035, 1.9, 0.03, 0xd8b464, pbr.brushedBronze)
    }
  }
  // Arched stepped spandrels softening the rectangular portal corners (>2.5m clear center headroom)
  for (const sx of sides) {
    const innerEdge = -82.0 + sx * 3.82
    main.block(innerEdge - sx * 0.36, 20.46, -64.0, 0.72, 0.38, 0.86, 0xfaf3e4, pbr.champagneLimestone)
    main.block(innerEdge - sx * 0.76, 20.58, -64.0, 0.46, 0.16, 0.86, 0xfaf3e4, pbr.champagneLimestone)
    detail.block(innerEdge - sx * 0.36, 20.26, -64.0, 0.74, 0.05, 0.9, 0xd8b464, pbr.brushedBronze)
  }
  // Baroque Castle Arch Lintel + Stepped Ivory-and-Gold Pediment & Gilded Crest Finial (strictly <= 21.52)
  main.block(-82.0, 21.0, -64.0, 14.8, 0.68, 0.92, 0xfaf3e4, pbr.champagneLimestone)
  main.block(-82.0, 20.64, -64.0, 14.9, 0.07, 0.98, 0xd8b464, pbr.brushedBronze)
  main.block(-82.0, 21.37, -64.0, 9.4, 0.1, 0.98, 0xfdf7ea, pbr.champagneLimestone)
  main.block(-82.0, 21.44, -64.0, 5.8, 0.1, 1.0, 0xd8b464, pbr.brushedBronze)
  main.block(-82.0, 21.48, -64.0, 2.4, 0.08, 1.02, 0xfdf7ea, pbr.champagneLimestone)
  detail.block(-82.0, 21.43, -64.51, 0.44, 0.16, 0.06, 0xe8c468, pbr.brushedBronze, 0, 0, 0, discGeo)
  main.block(-82.0, 20.6, -64.42, 7.2, 0.04, 0.06, warm, glow)
  atlas.stamp('5f-disney-store-north', -82.0, 21.0, -64.5, pi)
  // Central Baroque cream-and-gold commode + D-TECH showcase tower & colorful plush/gift displays
  main.block(-82.0, 18.52, -59.5, 2.86, 1.0, 1.84, 0xf7eedc, pbr.champagneLimestone)
  main.block(-82.0, 19.05, -59.5, 2.94, 0.06, 1.92, 0xfdfaf4, pbr.champagneLimestone)
  // Gilded Baroque drawer-front relief panels on commode
  for (const sz of sides) {
    detail.block(-82.0, 18.54, -59.5 + sz * 0.93, 2.54, 0.74, 0.03, 0xd8b464, pbr.brushedBronze)
    detail.block(-82.0, 18.54, -59.5 + sz * 0.94, 2.4, 0.62, 0.025, 0xfcf5e6, pbr.champagneLimestone)
  }
  // Illuminated D-TECH showcase riser with colorful themed collectible cases (5f_lucua1100_disney_store.jpg)
  detail.block(-82.0, 19.5, -59.5, 1.92, 0.84, 0.4, 0xfdfbf6, pbr.matteWhiteCeiling)
  detail.block(-82.0, 19.95, -59.5, 2.1, 0.08, 0.52, 0xd8b464, pbr.brushedBronze)
  detail.block(-82.0, 19.89, -59.5, 1.82, 0.035, 0.44, 0xfff6dc, glow)
  const disneyPalette = [0xf28ba8, 0x4ca6e8, 0xf4c848, 0x72c898, 0xd84654, 0x9c7ae0, 0x26282e, 0xf6a45c]
  for (const sz of sides) {
    for (let c = 0; c < 5; c++) {
      for (let r = 0; r < 3; r++) {
        const tx = -82.68 + c * 0.34
        const ty = 19.22 + r * 0.23
        detail.block(tx, ty, -59.5 + sz * 0.215, 0.2, 0.16, 0.025, disneyPalette[(c * 3 + r) % disneyPalette.length], solid)
      }
    }
    // Colorful plush figures & ribboned gift boxes arrayed along north & south table ledges
    for (let k = 0; k < 5; k++) {
      const gx = -83.05 + k * 0.52
      const gz = -59.5 + sz * 0.64
      const gCol = disneyPalette[(k * 2 + (sz > 0 ? 1 : 0)) % disneyPalette.length]
      if (k % 2 === 0) {
        // Plush figure (torso + head + ears)
        detail.block(gx, 19.22, gz, 0.22, 0.26, 0.2, gCol, solid)
        detail.dot(gx, 19.42, gz, 0.2, 0.2, 0.18, gCol, solid)
      } else {
        // Ribboned pastel gift box
        detail.block(gx, 19.2, gz, 0.32, 0.24, 0.26, gCol, solid)
        detail.block(gx, 19.33, gz, 0.34, 0.04, 0.28, 0xe8c468, pbr.brushedBronze)
      }
    }
  }

  // ---- 2. chano-ma All-White Serene Lounge (NE: x∈[-42.5,-28.0], z∈[-102.6,-86.8], photo 5f_lucua1100_chanoma) ----
  // Warm birch floor inlay + draped sheer white walls + raised all-white mattress lounge (小上がり)
  main.block(-35.2, 18.014, -94.7, 14.2, 0.008, 15.4, 0xd9bfa0, pbr.warmOak)
  main.block(-35.25, 19.75, -100.7, 14.4, 3.48, 3.7, 0xf9f6f0, pbr.matteWhiteCeiling)
  main.block(-30.1, 18.38, -92.8, 4.1, 0.76, 11.8, 0xfdfbf7, pbr.matteWhiteCeiling) // Raised white mattress deck
  main.block(-28.45, 19.04, -92.8, 0.6, 0.8, 11.6, 0xfbf8f2, pbr.matteWhiteCeiling) // White backrest bolster
  // Row of white cushions & round oak trays on the raised mattress lounge
  for (let i = 0; i < 9; i++) {
    const pz = -97.6 + i * 1.2
    detail.block(-28.95, 18.92, pz, 0.24, 0.42, 0.48, 0xffffff, solid)
    if (i % 3 === 1) detail.block(-30.6, 18.79, pz, 0.66, 0.06, 0.66, 0xc89a64, pbr.warmOak, 0, 0, 0, discGeo)
  }
  // Central oak café dining tables & draped multi-bulb Edison chandelier
  detail.block(-37.3, 18.4, -92.35, 2.6, 0.76, 3.8, 0xf6f0e4, pbr.warmOak)
  for (const [ex, ez] of [
    [-37.8, -93.4],
    [-36.2, -91.8],
    [-34.6, -93.8],
    [-32.8, -92.0],
    [-36.8, -90.2],
  ] as const) {
    detail.block(ex, 20.65, ez, 0.02, 1.7, 0.02, 0xf4eee4, steel)
    detail.dot(ex, 19.78, ez, 0.16, 0.18, 0.16, 0xffe49c, glow)
  }
  main.block(-42.3, 21.12, -94.0, 0.24, 0.72, 11.4, 0xf7f3eb, pbr.champagneLimestone)
  atlas.stamp('5f-chanoma-west', -42.44, 21.12, -94.0, -halfPi)

  // Toki-no-Hiroba direct 5F entry portal header inside the arrival foyer (x = -27.4)
  main.block(-27.45, 21.12, -59.0, 0.2, 0.66, 4.9, 0x222124, pbr.darkCharcoalFrame)
  atlas.stamp('5f-toki-foyer-sign', -27.58, 21.12, -59.0, -halfPi)

  for (const s of shops) {
    if (!s.walkIn) drawStandardShop(main, detail, atlas, pbr, s)
  }
  buildEscalatorWellDress(main, pbr, 5)
  placeBlades(main, atlas, blades, 21.52)

  atlas.flush(mainG, 82)
  main.finish(95)
  detail.finish(58)

  const vis = oscFloorVisibility({ floorY: 18, x0: -119, x1: -27, z0: -103, z1: -52, dy: 4.8, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// Floor 6 (y = 22): LUCUA OUTDOOR from ALBi + ABC-MART GRAND STAGE Flagship
// ----------------------------------------------------------------------------

function buildFloor6(scene: T.Scene, pbr: OscRetailPbrPalette) {
  const mainG = new T.Group()
  mainG.name = 'LUCUA 1100 6F Interior'
  const detailG = new T.Group()
  detailG.name = 'LUCUA 1100 6F Interior Props'
  scene.add(mainG, detailG)

  const main = new Batch(mainG)
  const detail = new Batch(detailG)
  const atlas = new OscSignAtlas({ name: 'LUCUA 1100 6F Atlas', pxPerMeter: 145, theme: 'lucua' })

  const shops = LUCUA1100_MID_SHOPS.filter((s) => s.floor === 6)
  const blades = LUCUA1100_MID_BLADES.filter((bl) => bl.floor === 6)
  for (const s of shops) registerShopPanels(atlas, s)
  registerBlades(atlas, blades)

  // Signature 6F panels: OSHMAN'S oak-slat outdoor LED display + ABC-MART green circular emblem & sneaker hero wall
  atlas.addPanel(
    '6f-oshmans-led',
    2.8,
    1.56,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, cw, ch)
      g.addColorStop(0, '#1e463a')
      g.addColorStop(0.5, '#3d7b5c')
      g.addColorStop(1, '#d88c3a')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      label(c, "OSHMAN'S", cw * 0.5, ch * 0.38, ch * 0.24, '#ffbe38', 840, 'center', cw * 0.84)
      label(c, 'CAMP · SURF · RUN · FITNESS', cw * 0.5, ch * 0.68, ch * 0.13, '#ffffff', 700, 'center', cw * 0.86)
    },
    { texts: ["OSHMAN'S"] },
  )
  atlas.addPanel(
    '6f-abcmart-emblem',
    2.2,
    2.2,
    (c, cw, ch) => {
      c.fillStyle = '#f2f4f5'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#58d672'
      c.lineWidth = Math.max(8, cw * 0.03)
      c.beginPath()
      c.arc(cw * 0.5, ch * 0.5, cw * 0.36, 0, pi * 2)
      c.stroke()
      label(c, 'ABC-MART', cw * 0.5, ch * 0.45, ch * 0.14, '#1b1d20', 840, 'center', cw * 0.64)
      label(c, 'GRAND STAGE', cw * 0.5, ch * 0.62, ch * 0.095, '#3b4248', 740, 'center', cw * 0.6)
    },
    { texts: ['ABC-MART GRAND STAGE'] },
  )
  atlas.addPanel(
    '6f-abcmart-hero',
    5.4,
    2.4,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, cw, ch)
      g.addColorStop(0, '#f8fafc')
      g.addColorStop(0.55, '#e6eef5')
      g.addColorStop(1, '#d2dde8')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#58d672'
      c.fillRect(0, ch - 14, cw, 14)
      c.fillRect(cw * 0.06, ch * 0.22, 8, ch * 0.54)
      label(c, 'GRAND STAGE  OSAKA', cw * 0.5, ch * 0.42, ch * 0.22, '#181a1e', 840, 'center', cw * 0.84)
      label(c, 'LIMITED SNEAKERS & STREET CULTURE', cw * 0.5, ch * 0.72, ch * 0.11, '#2b3238', 660, 'center', cw * 0.84)
    },
    { texts: ['GRAND STAGE'] },
  )
  atlas.addPanel(
    '6f-outdoor-zone-sign',
    4.6,
    0.58,
    (c, cw, ch) => {
      c.fillStyle = '#2d4029'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#e0a448'
      c.fillRect(0, ch - 6, cw, 6)
      label(c, 'LUCUA  OUTDOOR  from ALBi', cw * 0.5, ch * 0.46, ch * 0.4, '#fff8ea', 820, 'center', cw * 0.9)
      label(c, "mont-bell  ·  Snow Peak  ·  KEEN  ·  OSHMAN'S", cw * 0.5, ch * 0.82, ch * 0.19, '#e6d8be', 580, 'center', cw * 0.9)
    },
    { texts: ['LUCUA OUTDOOR from ALBi'] },
  )

  // Neutral stone-grey terrazzo corridor (#9c9890) extended seamlessly west to x0=-95.1 in front of ABC-MART
  buildFloorCeilingAndShell(main, detail, pbr, 6, 0x9c9890, [
    { x0: -95.1, x1: -28.0, z0: -70.0, z1: -63.8 },
    { x0: -95.1, x1: -92.0, z0: -81.0, z1: -70.0 },
    { x0: -95.1, x1: -89.5, z0: -63.8, z1: -55.0 },
    { x0: -92.0, x1: -74.5, z0: -74.2, z1: -70.0 },
  ])
  main.block(-60.5, 22.016, -63.72, 64.0, 0.008, 0.34, 0xf6f5f0, pbr.champagneLimestone) // White lease border (oshmans_2026)

  // LUCUA OUTDOOR rustic light-oak plank walkways (#c9a982, photo 6f_lucua1100_outdoor_zone)
  for (const [x0, x1, z0, z1] of [
    [-92.0, -28.0, -91.8, -85.8],
    [-92.0, -74.5, -85.8, -74.2],
    [-60.0, -34.0, -85.8, -78.0],
  ] as const) {
    main.block((x0 + x1) / 2, 22.014, (z0 + z1) / 2, x1 - x0, 0.008, z1 - z0, 0xc9a982, pbr.warmOak)
  }

  // Suspended natural cedar timber baffle beams (木ルーバー) across LUCUA OUTDOOR (photo 6f_lucua1100_outdoor_zone)
  for (let i = 0; i < 24; i++) {
    const bx = -90.5 + i * 2.55
    main.block(bx, 25.02, -88.8, 0.16, 0.28, 5.4, 0xb88958, pbr.warmOak)
  }
  for (let i = 0; i < 12; i++) {
    const bx = -84.0 + i * 2.2
    if (bx >= -74.4 && bx <= -65.6) continue
    main.block(bx, 25.02, -77.6, 0.16, 0.28, 4.8, 0xb88958, pbr.warmOak)
  }
  // LUCUA OUTDOOR zone gateway header sign raised to y=24.78 with slender steel hanger rods into 25.22 ceiling
  main.block(-56.0, 24.78, -88.8, 0.14, 0.62, 4.7, 0x2d4029, pbr.darkCharcoalFrame)
  for (const sz of sides) {
    main.block(-56.0, 25.155, -88.8 + sz * 1.75, 0.028, 0.13, 0.028, 0x9aa0a6, steel)
  }
  atlas.stamp('6f-outdoor-zone-sign', -56.1, 24.78, -88.8, -halfPi)
  atlas.stamp('6f-outdoor-zone-sign', -55.9, 24.78, -88.8, halfPi)

  // Terracotta-brown feature column wraps (#8f5747) aligned with collided LUCUA1100_MID_COLUMNS
  for (const col of LUCUA1100_MID_COLUMNS) {
    if (col.floor !== 6) continue
    main.block(col.x, 23.58, col.z, 0.86, 3.14, 0.86, 0x8f5747, pbr.travertine)
  }
  // Camp-tent & white patio umbrella outdoor feature island (LUCUA1100_6F_CAMP_DISPLAY)
  const cd = LUCUA1100_6F_CAMP_DISPLAY
  const cdx = (cd.x0 + cd.x1) / 2
  const cdz = (cd.z0 + cd.z1) / 2
  main.block(cdx, 22.05, cdz, cd.x1 - cd.x0, 0.08, cd.z1 - cd.z0, 0x5c7c48, solid) // Turf display mat
  detail.block(cdx - 0.55, 22.66, cdz, 1.75, 1.18, 1.65, 0x627c44, solid, 0.25, 0, 0, coneGeo) // Green dome camp tent
  detail.block(cdx + 0.82, 23.0, cdz + 0.15, 0.06, 1.95, 0.06, 0xc89a64, pbr.warmOak) // White umbrella pole
  detail.block(cdx + 0.82, 23.92, cdz + 0.15, 1.75, 0.38, 1.75, 0xf8f5ee, solid, 0, 0, 0, coneGeo) // White umbrella canopy
  // Festive outdoor pennant bunting strung near the camp island
  for (let i = 0; i < 9; i++) {
    const px = -83.0 + i * 0.9
    const col = [0xd84638, 0xf2c444, 0x387c52, 0xf5f2ea][i % 4]
    detail.block(px, 24.48, -74.6, 0.24, 0.26, 0.02, col, solid, 0, 0, pi)
  }

  // mont-bell Iconic Blue Monta-Bear Mascot at the open flagship entrance (collided via LUCUA1100_6F_BEAR_POS)
  const bearX = LUCUA1100_6F_BEAR_POS.x
  const bearZ = LUCUA1100_6F_BEAR_POS.z
  detail.block(bearX, 22.05, bearZ, 0.78, 0.08, 0.78, 0x3b4244, steel, 0, 0, 0, discGeo) // Plinth
  detail.block(bearX, 22.84, bearZ, 0.58, 0.82, 0.48, 0x1e66b8, solid) // Blue alpine parka torso
  detail.block(bearX, 23.42, bearZ, 0.44, 0.42, 0.42, 0x1e66b8, solid) // Blue parka hood
  detail.dot(bearX, 23.4, bearZ + 0.18, 0.28, 0.26, 0.18, 0x5c3c28, solid) // Bear snout/face
  for (const s of sides) {
    detail.block(bearX + s * 0.18, 22.3, bearZ, 0.18, 0.42, 0.22, 0x1c1c1e, solid) // Bear legs
    detail.block(bearX + s * 0.36, 22.92, bearZ + 0.08, 0.16, 0.5, 0.18, 0x1e66b8, solid, 0, 0, s * 0.35) // Arms
  }

  // OSHMAN'S Vertical Oak-Slat Feature Screen + Glowing Outdoor LED Screen (flush inside z0 = -63.5)
  for (let i = 0; i < 15; i++) {
    const ox = -44.6 + i * 0.46
    detail.block(ox, 23.22, -63.44, 0.09, 2.38, 0.1, 0xc89a64, pbr.warmOak)
  }
  main.block(-41.2, 23.58, -63.47, 2.94, 1.7, 0.06, 0x1c1e22, pbr.darkCharcoalFrame)
  atlas.stamp('6f-oshmans-led', -41.2, 23.58, -63.52, pi)

  // ---- ABC-MART GRAND STAGE Walk-In Flagship (SW: x∈[-118.4,-95.0], z∈[-81.0,-55.0], photo abcmart_2025) ----
  // Polished light-grey concrete floor (#d8dadc)
  main.block(-106.7, 22.014, -68.0, 23.2, 0.008, 25.8, 0xd8dadc, pbr.champagneLimestone)
  // Exposed silver metal-slat ceiling with linear LED bars across ABC-MART interior
  for (let iz = 0; iz < 14; iz++) {
    const sz = -80.0 + iz * 1.85
    main.block(-105.0, 25.06, sz, 18.6, 0.12, 0.12, 0xc5cbd0, pbr.brushedAluminum)
    if (iz % 3 === 1) {
      detail.block(-105.0, 24.98, sz + 0.45, 16.5, 0.036, 0.09, 0xf8fbff, glow)
    }
  }
  // Bright concrete/white West sneaker display wall + illuminated multi-tier sneaker shelving (abcmart_2025)
  // Rear wall core inset to x∈[-118.38, -114.42] so all shelving stays strictly inside x <= -114.20 collision!
  main.block(-116.4, 23.59, -68.0, 3.96, 3.16, 25.8, 0xf0f2f4, pbr.champagneLimestone)
  // Glowing white LED surround behind central hero display
  main.block(-114.37, 23.58, -68.0, 0.05, 2.56, 5.56, 0xf8fbff, glow)
  atlas.stamp('6f-abcmart-hero', -114.31, 23.58, -68.0, halfPi)
  // Illuminated backlit 5-tier sneaker display walls flanking central hero (North & South bays)
  const sneakerPalette = [0xffffff, 0x58d672, 0xe03c3c, 0x2668d6, 0x1e2126, 0xf09224, 0xdce4ee]
  for (const [bz0, bz1] of [
    [-75.8, -71.2],
    [-64.8, -60.2],
  ] as const) {
    const bcz = (bz0 + bz1) / 2
    const bLen = bz1 - bz0
    main.block(-114.39, 23.56, bcz, 0.03, 2.5, bLen, 0xf8fbff, glow)
    for (let tier = 0; tier < 5; tier++) {
      const sy = 22.52 + tier * 0.48
      main.block(-114.3, sy, bcz, 0.16, 0.032, bLen - 0.16, 0xffffff, pbr.brushedAluminum)
      const pairs = 7
      for (let p = 0; p < pairs; p++) {
        const sz = bz0 + 0.36 + ((bLen - 0.72) * p) / (pairs - 1)
        const sCol = sneakerPalette[(p * 2 + tier * 3) % sneakerPalette.length]
        detail.block(-114.29, sy + 0.09, sz, 0.12, 0.13, 0.28, sCol, solid)
      }
    }
  }
  // North & South bright white flank walls + illuminated inner display niches
  for (const fz of [-78.6, -57.4]) {
    main.block(-104.6, 23.59, fz, 19.0, 3.16, 4.68, 0xf2f4f5, pbr.champagneLimestone)
    const innerZ = fz < -68 ? -76.24 : -59.76
    detail.block(-103.5, 23.55, innerZ, 12.0, 2.1, 0.04, 0xf8fbff, glow)
    for (let r = 0; r < 3; r++) {
      detail.block(-103.5, 22.76 + r * 0.68, innerZ, 11.4, 0.04, 0.1, 0xd0d4d8, pbr.brushedAluminum)
    }
  }
  // Glowing green-ring ABC-MART emblem panel on north portal cheek facing East
  atlas.stamp('6f-abcmart-emblem', -94.96, 23.38, -78.6, halfPi)
  // Full-width iconic matte-black fascia (#1e1f21) spanning the 26 m East entrance (x = -95.1)
  main.block(-95.1, 24.84, -68.0, 0.42, 0.72, 25.8, 0x1e1f21, pbr.darkCharcoalFrame)
  atlas.stamp('6f-abcmart-east', -94.86, 24.84, -68.0, halfPi)
  // Two sleek low sneaker display plinths inside ABC-MART
  for (const pz of [-71.0, -65.0]) {
    main.block(-105.7, 22.52, pz, 2.88, 1.0, 2.88, 0xe8eaec, pbr.champagneLimestone)
    detail.block(-105.7, 23.08, pz, 2.4, 0.12, 2.4, 0x1e1f21, pbr.darkCharcoalFrame)
    for (let k = -1; k <= 1; k++) {
      detail.block(-105.7 + k * 0.72, 23.22, pz, 0.34, 0.18, 0.22, k === 0 ? 0x58d672 : 0xffffff, solid)
    }
  }

  for (const s of shops) {
    if (!s.walkIn) drawStandardShop(main, detail, atlas, pbr, s)
  }
  buildEscalatorWellDress(main, pbr, 6)
  placeBlades(main, atlas, blades, 25.2)

  atlas.flush(mainG, 82)
  main.finish(95)
  detail.finish(58)

  const vis = oscFloorVisibility({ floorY: 22, x0: -119, x1: -27, z0: -103, z1: -52, dy: 4.8, detailDy: 3.6 })
  return vis.attach(mainG, detailG)
}

// ----------------------------------------------------------------------------
// Public Entry Point
// ----------------------------------------------------------------------------

export function lucua1100MidArt(scene: T.Scene) {
  const pbr = oscRetailPbr()
  const updates = [
    buildVoidRimArchitecture(scene, pbr),
    buildFloor1(scene, pbr),
    buildFloor2(scene, pbr),
    buildFloor3(scene, pbr),
    buildFloor4(scene, pbr),
    buildFloor5(scene, pbr),
    buildFloor6(scene, pbr),
  ]
  return (p: Pos) => {
    for (const fn of updates) fn(p)
  }
}
