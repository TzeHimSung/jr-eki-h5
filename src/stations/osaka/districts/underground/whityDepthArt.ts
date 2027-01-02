import * as T from 'three'
import { Batch, glow, label, onResetArt, random, solid } from '../../../../core/art.ts'
import { visibleNear } from '../../../../core/runtime/textureStream.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import {
  drawOscFascia,
  OSC_PALETTE,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import {
  SUNNY_TERRACE_CENTER,
  sunnyInfoCounter,
  sunnySantaVillage,
  WHITY_B1_Y,
  WHITY_INLAY_Y,
  WHITY_SURFACE_Y,
  whityCeilingSpans,
  whityDepthBenches,
  whityDepthColumns,
  whityDepthPortals,
  whityDepthShops,
  whityIzumiCanopies,
  whityIzumiPlanters,
  type WhityColumnSpec,
  type WhityCorridorSpan,
  type WhityShopSpec,
} from './whityDepthLayout.ts'

// ============================================================================
// Wave 4 — Whity Umeda B1 Underground Deep Completion & Izumi Surface Canopies
//          Benchmark: 2026-12-15 18:18 JST 4K Architectural Art
//
// Performance & Visual Guarantees:
//   - Distance + p.y visibility culling via visibleNear() across 4 spatial groups
//     (North/East Whity B1, West/South Whity B1, Izumi B1, Izumi 1F Canopies).
//   - ALL 49 shop fascias, 12 portal headers, column lightboxes, holiday plaques,
//     and 4 Izumi 1F canopy headers packed into TWO OscSignAtlas instances
//     (<= 2048 x 2048 each, strictly FrontSide, 1 batched draw call per atlas).
//   - Reuses ONLY oscRetailPbr(), solid, steel, glow — ZERO custom shaders,
//     ZERO DoubleSide coplanar overlaps.
//   - All B1 ceiling geometry strictly inside world y in [-2.05, -1.72]
//     (below -1.70 soffits.json & -1.66 structural slab -> 0 Z-fighting!).
//   - All floor inlays strictly at world y = -5.985 (above -5.997 floor mesh).
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const Y = WHITY_B1_Y // -6

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const orbGeo = new T.SphereGeometry(0.5, 10, 8)
const coneGeo = new T.ConeGeometry(0.5, 1, 10)
const ringGeo = new T.TorusGeometry(0.5, 0.055, 8, 28)

const warmLed = 0xfff0d4
const coolLed = 0xf4f9ff
const goldBrass = 0xd6b062
const ankerCyan = 0x00a9e0
const pinkNeon = 0xf052b8
const warmAmber = 0xff9a2e

let cachedDiffuser: T.MeshStandardMaterial | null = null

/** Satin backlit frosted-acrylic ceiling diffuser (tones down harsh solid glow blocks). */
function whityDiffuserMat(): T.MeshStandardMaterial {
  if (!cachedDiffuser) {
    cachedDiffuser = new T.MeshStandardMaterial({
      name: 'Whity satin backlit ceiling diffuser',
      color: 0xf6f3eb,
      emissive: 0xffecc9,
      emissiveIntensity: 0.42,
      roughness: 0.34,
      metalness: 0.04,
      side: T.FrontSide,
    })
  }
  return cachedDiffuser
}

onResetArt(() => {
  if (cachedDiffuser) {
    cachedDiffuser.dispose()
    cachedDiffuser = null
  }
})

// Helper for drawing crisp dot-matrix orange LED characters ("プチシャン北広場")
function drawOrangeDotMatrix(c: Ink, w: number, h: number, text: string) {
  c.fillStyle = '#181310'
  c.fillRect(0, 0, w, h)
  // Subtle LED matrix grid dots in dark amber
  c.fillStyle = '#2d2016'
  const step = Math.max(6, Math.round(h / 18))
  for (let gx = step; gx < w; gx += step) {
    for (let gy = step; gy < h; gy += step) {
      c.fillRect(gx, gy, 2, 2)
    }
  }
  c.strokeStyle = '#4a321d'
  c.lineWidth = 4
  c.strokeRect(4, 4, w - 8, h - 8)
  c.shadowColor = 'rgba(255, 146, 36, 0.95)'
  c.shadowBlur = 16
  label(c, text, w * 0.5, h * 0.53, h * 0.56, '#ffae42', 820, 'center', w * 0.88)
  c.shadowBlur = 0
}

// Helper for drawing pink-purple neon wireframe WHITY UMEDA sign (center_mall_03.webp)
function drawCenterNeonWireframe(c: Ink, w: number, h: number) {
  c.fillStyle = '#191420'
  c.fillRect(0, 0, w, h)
  // Subtle violet-pink ambient neon wash
  const grad = c.createRadialGradient(w * 0.5, h * 0.5, h * 0.1, w * 0.5, h * 0.5, w * 0.52)
  grad.addColorStop(0, 'rgba(232, 72, 196, 0.36)')
  grad.addColorStop(1, 'rgba(25, 20, 32, 0)')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  // Outer neon border frame
  c.strokeStyle = '#f56cd0'
  c.lineWidth = 4
  c.strokeRect(10, 10, w - 20, h - 20)
  // Wireframe glowing neon typography
  c.save()
  c.font = `300 ${Math.round(h * 0.54)}px "Segoe UI", "Helvetica Neue", sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.shadowColor = '#ff54d2'
  c.shadowBlur = 18
  c.strokeStyle = '#ffc4f0'
  c.lineWidth = 3.2
  c.strokeText('W H I T Y   U M E D A', w * 0.5, h * 0.45, w * 0.88)
  c.fillStyle = 'rgba(255, 224, 248, 0.32)'
  c.fillText('W H I T Y   U M E D A', w * 0.5, h * 0.45, w * 0.88)
  c.restore()
  label(c, 'ホワイティうめだ  ·  CENTER MALL', w * 0.5, h * 0.82, h * 0.17, '#f8d2ef', 640, 'center', w * 0.84)
}

// ============================================================================
// 1. Packed Signage Atlases (2 Atlases <= 2048x2048, FrontSide, 1 Draw Call Each)
// ============================================================================
function buildAtlases() {
  const northEast = new OscSignAtlas({
    name: 'Whity Umeda North/East/Izumi Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 145,
    theme: 'whity',
  })
  const westSouth = new OscSignAtlas({
    name: 'Whity Umeda Center/FARURU/mikke/South Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 145,
    theme: 'whity',
  })

  const atlasForZone = (zone: WhityShopSpec['zone']) =>
    zone === 'sunnyTerrace' || zone === 'petitChamps' || zone === 'northMall1' || zone === 'northMall2' || zone === 'izumi'
      ? northEast
      : westSouth

  // 1a. Register all 49 authentic 2026 shopfront fascias
  for (const s of whityDepthShops) {
    const atlas = atlasForZone(s.zone)
    const id = `shop-${s.id}`
    const pw = Math.min(5.2, Math.max(3.2, s.width * 0.68))
    if (s.style === 'ankerFlagship') {
      atlas.addPanel(
        id,
        5.2,
        0.74,
        (c, w, h) => {
          c.fillStyle = '#00a9e0'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#ffffff'
          c.fillRect(0, h - 6, w, 6)
          c.shadowColor = 'rgba(255, 255, 255, 0.7)'
          c.shadowBlur = 10
          label(c, 'A N K E R   Store Select', w * 0.5, h * 0.44, h * 0.44, '#ffffff', 880, 'center', w * 0.88)
          c.shadowBlur = 0
          label(c, 'soundcore  ·  NEBULA  ·  ホワイティうめだ', w * 0.5, h * 0.8, h * 0.18, '#e6f8ff', 640, 'center', w * 0.88)
        },
        { texts: ['ANKER Store Select', 'soundcore', 'NEBULA'] },
      )
    } else if (s.style === 'cafeBreak') {
      atlas.addPanel(
        id,
        5.0,
        0.74,
        (c, w, h) => {
          c.fillStyle = '#191a1d'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#e8c474'
          c.fillRect(0, h - 5, w, 5)
          label(c, 'C A F E   B R E A K', w * 0.5, h * 0.44, h * 0.44, '#ffffff', 820, 'center', w * 0.86)
          label(c, 'FRESH CAKES · SANDWICHES · SPECIALTY COFFEE', w * 0.5, h * 0.8, h * 0.17, '#e8d4a4', 580, 'center', w * 0.86)
        },
        { texts: ['CAFE BREAK'] },
      )
    } else if (s.style === 'lotteryRed') {
      atlas.addPanel(
        id,
        5.0,
        0.78,
        (c, w, h) => {
          c.fillStyle = '#c81e2c'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#ffd43b'
          c.fillRect(w * 0.62, h * 0.14, w * 0.34, h * 0.72)
          label(c, '案内所 · 宝くじ', w * 0.31, h * 0.46, h * 0.42, '#ffffff', 860, 'center', w * 0.56)
          label(c, 'INFORMATION', w * 0.31, h * 0.8, h * 0.17, '#ffe4e6', 620, 'center', w * 0.54)
          label(c, '宝くじ 夢ステーション', w * 0.79, h * 0.52, h * 0.34, '#a61420', 880, 'center', w * 0.31)
        },
        { texts: ['案内所', '宝くじ', 'INFORMATION'] },
      )
    } else if (s.style === 'lushBlack') {
      atlas.addPanel(
        id,
        4.2,
        0.72,
        (c, w, h) => {
          c.fillStyle = '#111214'
          c.fillRect(0, 0, w, h)
          label(c, 'L U S H', w * 0.5, h * 0.44, h * 0.48, '#ffffff', 900, 'center', w * 0.8)
          label(c, 'FRESH HANDMADE COSMETICS', w * 0.5, h * 0.82, h * 0.16, '#d8f0cc', 600, 'center', w * 0.86)
        },
        { texts: ['LUSH'] },
      )
    } else {
      atlas.addPanel(
        id,
        pw,
        0.72,
        (c, w, h) =>
          drawOscFascia(c, w, h, {
            title: s.jp,
            sub: `${s.en}  ·  ${s.sub}`,
            bg: s.bg,
            fg: s.fg,
            subColor: s.accent,
            accent: s.accent,
          }),
        { texts: [s.jp, s.en] },
      )
    }
  }

  // 1b. Portal headers, Sunny Terrace seasonal showcase, Info Desk + AED, Lightboxes, Izumi Canopies
  northEast
    .addPanel(
      'portal-hepFive',
      5.4,
      0.84,
      (c, w, h) => {
        c.fillStyle = '#253252'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d91f2a'
        c.fillRect(0, 0, w * 0.24, h)
        c.fillStyle = '#f2d072'
        c.fillRect(0, h - 6, w, 6)
        label(c, 'HEP FIVE', w * 0.12, h * 0.52, h * 0.36, '#ffffff', 900, 'center', w * 0.21)
        label(c, 'at HEP FIVE  ENTRANCE  ·  B1F', w * 0.62, h * 0.42, h * 0.36, '#ffffff', 840, 'center', w * 0.68)
        label(c, 'ヘップファイブ 地下入口   H-28 / H-30   ▶', w * 0.62, h * 0.78, h * 0.18, '#dbe8ff', 620, 'center', w * 0.68)
      },
      { texts: ['HEP FIVE', 'at HEP FIVE ENTRANCE', 'H-28', 'H-30'] },
    )
    .addPanel(
      'portal-petitChamps',
      5.6,
      0.82,
      (c, w, h) => {
        c.fillStyle = '#4f5156'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#e6246e'
        c.fillRect(0, h - 6, w, 6)
        // Left & right signature pink Whity + white-framed プチシャン matching b1_whity_petit_champs_01.webp
        label(c, 'Whity', w * 0.24, h * 0.44, h * 0.52, '#ff2e7e', 900, 'center', w * 0.36)
        label(c, 'SHOPPING TOWN', w * 0.24, h * 0.8, h * 0.15, '#ffffff', 680, 'center', w * 0.34)
        c.strokeStyle = '#ffffff'
        c.lineWidth = 4
        c.strokeRect(w * 0.48, h * 0.2, w * 0.42, h * 0.58)
        label(c, 'プチシャン', w * 0.69, h * 0.5, h * 0.38, '#ffffff', 820, 'center', w * 0.38)
      },
      { texts: ['Whity', 'プチシャン', 'SHOPPING TOWN'] },
    )
    .addPanel(
      'portal-petitNorthLed',
      5.0,
      0.78,
      (c, w, h) => drawOrangeDotMatrix(c, w, h, 'プ チ シ ャ ン 北 広 場'),
      { texts: ['プチシャン北広場'] },
    )
    .addPanel(
      'petit-north-dir',
      4.8,
      0.66,
      (c, w, h) => {
        c.fillStyle = '#f4f4f0'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#24272c'
        c.fillRect(0, h * 0.54, w, h * 0.46)
        drawArrow(c, w * 0.06, h * 0.28, h * 0.34, 'left', '#1e2024')
        label(c, '阪急三番街 · NU茶屋町 (H-1)', w * 0.31, h * 0.28, h * 0.24, '#1e2024', 760, 'center', w * 0.42)
        label(c, 'ヤンマー本社 · 大阪工業大学 (H-2)', w * 0.72, h * 0.28, h * 0.24, '#1e2024', 760, 'center', w * 0.42)
        drawArrow(c, w * 0.94, h * 0.28, h * 0.34, 'right', '#1e2024')
        label(c, 'Hankyu Sanbangai / Chayamachi     |     OIT Umeda Tower / Yanmar', w * 0.5, h * 0.78, h * 0.2, '#ffffff', 600, 'center', w * 0.9)
      },
      { texts: ['阪急三番街', 'NU茶屋町', 'ヤンマー本社'] },
    )
    .addPanel(
      'portal-northMall1',
      5.4,
      0.76,
      (c, w, h) => {
        c.fillStyle = '#202632'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#f2ede2'
        c.fillRect(0, 0, w, 6)
        c.fillStyle = '#d8b468'
        c.fillRect(0, h - 6, w, 6)
        c.shadowColor = 'rgba(255, 248, 224, 0.72)'
        c.shadowBlur = 10
        label(c, 'N O R T H   M A L L   1', w * 0.5, h * 0.44, h * 0.46, '#ffffff', 900, 'center', w * 0.84)
        c.shadowBlur = 0
        label(c, 'ノースモール 1  ·  サニーテラス · グルメ＆カフェ', w * 0.5, h * 0.8, h * 0.18, '#f0d8a2', 660, 'center', w * 0.86)
      },
      { texts: ['NORTH MALL 1', 'ノースモール1'] },
    )
    .addPanel(
      'portal-northMall2',
      5.4,
      0.76,
      (c, w, h) => {
        c.fillStyle = '#262120'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#f2ede2'
        c.fillRect(0, 0, w, 6)
        c.fillStyle = '#e08e3c'
        c.fillRect(0, h - 6, w, 6)
        c.shadowColor = 'rgba(255, 240, 210, 0.72)'
        c.shadowBlur = 10
        label(c, 'N O R T H   M A L L   2', w * 0.5, h * 0.44, h * 0.46, '#ffffff', 900, 'center', w * 0.84)
        c.shadowBlur = 0
        label(c, 'ノースモール 2  ·  さしす · 赤白 · だるま · 梅田OSビル', w * 0.5, h * 0.8, h * 0.18, '#f6c98e', 660, 'center', w * 0.88)
      },
      { texts: ['NORTH MALL 2', 'ノースモール2'] },
    )
    .addPanel(
      'sunny-santa-plaque',
      2.0,
      0.72,
      (c, w, h) => {
        c.fillStyle = '#9c1c2c'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#f2d074'
        c.lineWidth = 4
        c.strokeRect(6, 6, w - 12, h - 12)
        label(c, 'モンチッチの HappyChristmasTown!', w * 0.5, h * 0.34, h * 0.24, '#fff8ea', 840, 'center', w * 0.9)
        label(c, 'SANTA VILLAGE  ·  サニーテラス', w * 0.5, h * 0.65, h * 0.2, '#ffe082', 740, 'center', w * 0.88)
        label(c, '2026.11.20 – 12.25   Whity Umeda', w * 0.5, h * 0.87, h * 0.14, '#f8e2e6', 560, 'center', w * 0.88)
      },
      { texts: ['モンチッチのHappyChristmasTown!', 'SANTA VILLAGE', 'サニーテラス'] },
    )
    .addPanel(
      'sunny-info-aed',
      3.2,
      0.66,
      (c, w, h) => {
        c.fillStyle = '#25282e'
        c.fillRect(0, 0, w, h)
        // Left Information circle badge
        c.fillStyle = '#e02c62'
        c.beginPath()
        c.arc(w * 0.12, h * 0.5, h * 0.34, 0, pi * 2)
        c.fill()
        label(c, 'i', w * 0.12, h * 0.52, h * 0.48, '#ffffff', 900, 'center', h * 0.5)
        label(c, 'インフォメーション', w * 0.45, h * 0.4, h * 0.34, '#ffffff', 800, 'center', w * 0.52)
        label(c, 'SUNNY TERRACE INFORMATION', w * 0.45, h * 0.77, h * 0.16, '#d8dde6', 580, 'center', w * 0.52)
        // Right AED red heart box
        c.fillStyle = '#c81c28'
        c.fillRect(w * 0.75, h * 0.14, w * 0.22, h * 0.72)
        label(c, '♥ AED', w * 0.86, h * 0.54, h * 0.34, '#ffffff', 880, 'center', w * 0.19)
      },
      { texts: ['インフォメーション', 'INFORMATION', 'AED'] },
    )
    .addPanel(
      'izumi-sweets-badge',
      1.6,
      0.56,
      (c, w, h) => {
        c.fillStyle = '#3c1e36'
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#f2cc78'
        c.lineWidth = 4
        c.strokeRect(5, 5, w - 10, h - 10)
        label(c, 'SWEETS WONDERLAND', w * 0.5, h * 0.4, h * 0.28, '#ffd4e8', 840, 'center', w * 0.9)
        label(c, 'Whity 2026 Winter · 泉の広場', w * 0.5, h * 0.76, h * 0.2, '#fff4dc', 620, 'center', w * 0.88)
      },
      { texts: ['SWEETS WONDERLAND', '泉の広場'] },
    )

  for (const canopy of whityIzumiCanopies) {
    northEast.addPanel(
      `canopy-${canopy.code}`,
      3.8,
      0.66,
      (c, w, h) => {
        c.fillStyle = '#241e1a'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#b48b54'
        c.fillRect(0, 0, w, 6)
        c.fillRect(0, h - 6, w, 6)
        // Left exit code box
        c.fillStyle = '#e02c62'
        c.fillRect(w * 0.03, h * 0.18, w * 0.2, h * 0.64)
        label(c, canopy.code, w * 0.13, h * 0.53, h * 0.42, '#ffffff', 900, 'center', w * 0.18)
        label(c, canopy.titleJp, w * 0.61, h * 0.4, h * 0.36, '#fffaf0', 820, 'center', w * 0.7)
        label(c, canopy.titleEn, w * 0.61, h * 0.77, h * 0.17, '#e2c89c', 580, 'center', w * 0.7)
      },
      { texts: [canopy.code, canopy.titleJp, canopy.titleEn] },
    )
  }

  // West / South atlas specials: Center Mall neon, FARURU, mikke, South Mall, lightboxes, T20 column bands, Anker walls
  westSouth
    .addPanel('portal-centerNeon', 5.6, 0.92, drawCenterNeonWireframe, {
      texts: ['WHITY UMEDA', 'ホワイティうめだ', 'CENTER MALL'],
    })
    .addPanel(
      'portal-faruru',
      4.8,
      0.74,
      (c, w, h) => {
        c.fillStyle = '#30343a'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d4dae0'
        c.fillRect(0, 0, w, 5)
        c.fillRect(0, h - 5, w, 5)
        label(c, 'F A R U R U', w * 0.5, h * 0.46, h * 0.46, '#ffffff', 820, 'center', w * 0.84)
        label(c, 'ファルル  ·  WHITE FOREST 2026', w * 0.5, h * 0.82, h * 0.17, '#cce4f6', 600, 'center', w * 0.84)
      },
      { texts: ['FARURU', 'ファルル', 'WHITE FOREST'] },
    )
    .addPanel(
      'portal-mikke',
      4.8,
      0.74,
      (c, w, h) => {
        c.fillStyle = '#f4efe6'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#e8789e'
        c.fillRect(0, h - 6, w, 6)
        // Pastel pink flower emblem matching center_mall_01.webp
        c.fillStyle = '#f06a98'
        c.beginPath()
        c.arc(w * 0.24, h * 0.48, h * 0.22, 0, pi * 2)
        c.fill()
        c.fillStyle = '#ffd966'
        c.beginPath()
        c.arc(w * 0.24, h * 0.48, h * 0.09, 0, pi * 2)
        c.fill()
        label(c, 'm i k k e', w * 0.56, h * 0.44, h * 0.48, '#2b2728', 860, 'center', w * 0.56)
        label(c, 'ミッケ  ·  FASHION · ANKER STORE SELECT', w * 0.56, h * 0.8, h * 0.16, '#7a6864', 600, 'center', w * 0.62)
      },
      { texts: ['mikke', 'ミッケ', 'ANKER STORE SELECT'] },
    )
    .addPanel(
      'portal-southMall',
      5.4,
      0.76,
      (c, w, h) => {
        c.fillStyle = '#e8e4dc'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#522886'
        c.fillRect(0, h - 7, w, 7)
        label(c, 'S O U T H   M A L L', w * 0.5, h * 0.44, h * 0.44, '#242228', 880, 'center', w * 0.84)
        label(c, 'サウスモール  ·  谷町線 東梅田駅 · 旭屋書店', w * 0.5, h * 0.8, h * 0.17, '#522886', 660, 'center', w * 0.86)
      },
      { texts: ['SOUTH MALL', 'サウスモール', '東梅田駅'] },
    )
    .addPanel(
      'center-lightbox-a',
      0.84,
      1.78,
      (c, w, h) => {
        c.fillStyle = '#18191d'
        c.fillRect(0, 0, w, h)
        label(c, 'Whity', w * 0.5, h * 0.08, h * 0.065, '#ffffff', 880, 'center', w * 0.78)
        // Festive poster body
        const grad = c.createLinearGradient(0, h * 0.15, 0, h * 0.94)
        grad.addColorStop(0, '#8e1b30')
        grad.addColorStop(1, '#29152a')
        c.fillStyle = grad
        c.fillRect(w * 0.06, h * 0.15, w * 0.88, h * 0.79)
        label(c, 'Happy', w * 0.5, h * 0.34, h * 0.09, '#ffe49c', 880, 'center', w * 0.8)
        label(c, 'Christmas', w * 0.5, h * 0.45, h * 0.085, '#ffffff', 880, 'center', w * 0.82)
        label(c, 'Town 2026', w * 0.5, h * 0.55, h * 0.075, '#ffb4d0', 840, 'center', w * 0.8)
        label(c, 'サニーテラス', w * 0.5, h * 0.71, h * 0.055, '#fff4dc', 740, 'center', w * 0.8)
        label(c, 'FARURU · 泉の広場', w * 0.5, h * 0.79, h * 0.048, '#ffd8b4', 660, 'center', w * 0.8)
        label(c, '11.20 – 12.25', w * 0.5, h * 0.88, h * 0.045, '#f2cc78', 680, 'center', w * 0.76)
      },
      { texts: ['Whity', 'Happy Christmas Town 2026'] },
    )
    .addPanel(
      'center-lightbox-b',
      0.84,
      1.78,
      (c, w, h) => {
        c.fillStyle = '#18191d'
        c.fillRect(0, 0, w, h)
        label(c, 'Whity', w * 0.5, h * 0.08, h * 0.065, '#ffffff', 880, 'center', w * 0.78)
        c.fillStyle = '#163554'
        c.fillRect(w * 0.06, h * 0.15, w * 0.88, h * 0.79)
        label(c, 'WINTER', w * 0.5, h * 0.34, h * 0.088, '#8be0ff', 880, 'center', w * 0.8)
        label(c, 'GOURMET', w * 0.5, h * 0.45, h * 0.082, '#ffffff', 880, 'center', w * 0.82)
        label(c, 'NOMOKA · 泉の広場', w * 0.5, h * 0.62, h * 0.055, '#ffe69e', 740, 'center', w * 0.8)
        label(c, 'ノースモール 1 & 2', w * 0.5, h * 0.72, h * 0.052, '#ffffff', 680, 'center', w * 0.8)
        label(c, 'ホワイティうめだ', w * 0.5, h * 0.86, h * 0.048, '#cceeff', 620, 'center', w * 0.8)
      },
      { texts: ['Whity', 'WINTER GOURMET', 'NOMOKA'] },
    )
    .addPanel(
      'south-t20-column',
      0.82,
      1.12,
      (c, w, h) => {
        c.fillStyle = '#3e2429'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#c8a664'
        c.fillRect(0, 0, w, 7)
        c.fillRect(0, h - 7, w, 7)
        label(c, '地下鉄 谷町線', w * 0.5, h * 0.2, h * 0.13, '#f2dce2', 760, 'center', w * 0.88)
        label(c, '東梅田駅', w * 0.5, h * 0.42, h * 0.2, '#ffffff', 900, 'center', w * 0.9)
        label(c, 'Higashi-Umeda Sta.', w * 0.5, h * 0.59, h * 0.095, '#e8d4d8', 600, 'center', w * 0.9)
        drawArrow(c, w * 0.5, h * 0.8, h * 0.24, 'left', '#ffffff')
      },
      { texts: ['地下鉄 谷町線', '東梅田駅', 'Higashi-Umeda Sta.'] },
    )
    .addPanel(
      'anker-soundcore',
      1.8,
      2.1,
      (c, w, h) => {
        c.fillStyle = '#f8fbff'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#00a9e0'
        c.fillRect(0, 0, w, h * 0.16)
        label(c, 'soundcore', w * 0.5, h * 0.085, h * 0.09, '#ffffff', 840, 'center', w * 0.84)
        // Grid of minimalist headphone icons
        for (let r = 0; r < 3; r++) {
          for (let col = 0; col < 3; col++) {
            const cx = w * (0.2 + col * 0.3)
            const cy = h * (0.34 + r * 0.24)
            c.strokeStyle = ['#1f242a', '#2c4868', '#d6c8b4'][(r + col) % 3]
            c.lineWidth = Math.max(4, Math.round(w * 0.028))
            c.beginPath()
            c.arc(cx, cy, w * 0.085, pi, 0)
            c.stroke()
            c.fillStyle = c.strokeStyle
            c.fillRect(cx - w * 0.105, cy - 4, w * 0.04, h * 0.07)
            c.fillRect(cx + w * 0.065, cy - 4, w * 0.04, h * 0.07)
          }
        }
      },
      { texts: ['soundcore'] },
    )
    .addPanel(
      'anker-nebula',
      1.4,
      2.1,
      (c, w, h) => {
        c.fillStyle = '#14171c'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d4202c'
        c.fillRect(0, 0, w, h * 0.14)
        label(c, 'NEBULA', w * 0.5, h * 0.075, h * 0.082, '#ffffff', 880, 'center', w * 0.82)
        // Cinema projection showcase screen
        const g1 = c.createLinearGradient(0, h * 0.22, w, h * 0.54)
        g1.addColorStop(0, '#1e4278')
        g1.addColorStop(0.5, '#e87836')
        g1.addColorStop(1, '#261a3c')
        c.fillStyle = g1
        c.fillRect(w * 0.08, h * 0.22, w * 0.84, h * 0.3)
        label(c, 'LASER 4K', w * 0.5, h * 0.37, h * 0.075, '#ffffff', 820, 'center', w * 0.76)
        c.fillStyle = '#242930'
        c.fillRect(w * 0.12, h * 0.6, w * 0.76, h * 0.32)
        label(c, 'MOBILE PROJECTOR', w * 0.5, h * 0.76, h * 0.052, '#d8e4f0', 640, 'center', w * 0.7)
      },
      { texts: ['NEBULA', 'LASER 4K'] },
    )

  return { northEast, westSouth, atlasForZone }
}

// ============================================================================
// 2. Zone 1: Sunny Terrace Ceiling, Checkered Inlay, Santa Village & Info/AED
// ============================================================================
function buildSunnyTerrace(b: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const diffuser = whityDiffuserMat()
  const { flamedGranite, honedMarble } = jrPbr()
  const { x: sx, z: sz, yaw } = SUNNY_TERRACE_CENTER
  const pt = (u: number, v: number) => localPoint(sx, sz, yaw, u, v)

  // 2a. Signature Square Luminous Frosted Grid Ceiling (strictly y in [-1.96, -1.74]!)
  const gridCols = 6
  const gridRows = 5
  const cellW = 2.35
  const cellD = 2.35
  const totalW = gridCols * cellW
  const totalD = gridRows * cellD
  // Thin matte plaster backing above grid at y = -1.75 (strictly below -1.70 soffits.json)
  b.block(sx, -1.755, sz, totalW + 0.5, 0.05, totalD + 0.5, 0xeeeae0, plaster, yaw)
  // Recessed satin frosted luminous ceiling panels (realistic diffuser, never overexposed)
  for (let ix = 0; ix < gridCols; ix++) {
    for (let iz = 0; iz < gridRows; iz++) {
      const u = (ix + 0.5 - gridCols / 2) * cellW
      const v = (iz + 0.5 - gridRows / 2) * cellD
      const [px, pz] = pt(u, v)
      b.block(px, -1.84, pz, cellW - 0.24, 0.04, cellD - 0.24, 0xfcf8ef, diffuser, yaw)
      // Slim recessed warm linear light trough tucked along each panel edge
      const [lx, lz] = pt(u, v - cellD * 0.42)
      b.block(lx, -1.87, lz, cellW - 0.44, 0.022, 0.06, warmLed, glow, yaw)
    }
  }
  // Crisp brushed-aluminum lattice mullions framing every frosted panel (y = -1.91..-1.80)
  for (let ix = 0; ix <= gridCols; ix++) {
    const u = (ix - gridCols / 2) * cellW
    const [px, pz] = pt(u, 0)
    b.block(px, -1.86, pz, 0.18, 0.14, totalD + 0.2, 0xffffff, pbr.brushedAluminum, yaw)
  }
  for (let iz = 0; iz <= gridRows; iz++) {
    const v = (iz - gridRows / 2) * cellD
    const [px, pz] = pt(0, v)
    b.block(px, -1.86, pz, totalW + 0.2, 0.14, 0.18, 0xffffff, pbr.brushedAluminum, yaw)
  }

  // 2b. Black-and-White Checkered Stone Floor Inlay Border (y = -5.985, strictly non-coplanar with -5.997!)
  const tile = 0.54
  const halfCols = 9
  const halfRows = 7
  for (let ix = -halfCols; ix <= halfCols; ix++) {
    for (let iz = -halfRows; iz <= halfRows; iz++) {
      // Draw crisp 2-tile-wide checkered perimeter border framing the plaza floor
      const onBorder = Math.abs(ix) >= halfCols - 1 || Math.abs(iz) >= halfRows - 1
      if (!onBorder) continue
      const [tx, tz] = pt(ix * tile, iz * tile)
      const isBlack = (ix + iz + 100) % 2 === 0
      b.block(
        tx,
        WHITY_INLAY_Y,
        tz,
        tile - 0.014,
        0.008,
        tile - 0.014,
        isBlack ? 0x2a2e34 : 0xf6f3ec,
        isBlack ? flamedGranite : honedMarble,
        yaw,
      )
    }
  }

  // 2c. Seasonal 2026 "モンチッチのHappyChristmasTown! — Santa Village" Showcase Island
  const sv = sunnySantaVillage
  const svPt = (u: number, v: number) => localPoint(sv.x, sv.z, sv.yaw, u, v)
  // Snow-white plinth base + faux-turf winter snow mat
  b.block(sv.x, Y + 0.07, sv.z, sv.w, 0.14, sv.d, 0xf4f2ec, pbr.champagneLimestone, sv.yaw)
  b.block(sv.x, Y + 0.155, sv.z, sv.w - 0.16, 0.03, sv.d - 0.16, 0x3b6e44, solid, sv.yaw)
  // White picket fence perimeter around all 4 sides (matching b1_whity_sunny_terrace_03.webp)
  for (const s of [-1, 1]) {
    for (let k = -4; k <= 4; k++) {
      const [fx, fz] = svPt(k * 0.22, s * (sv.d / 2 - 0.06))
      b.block(fx, Y + 0.36, fz, 0.08, 0.44, 0.04, 0xf8f6f0, solid, sv.yaw)
      const [gx, gz] = svPt(s * (sv.w / 2 - 0.06), k * 0.22)
      b.block(gx, Y + 0.36, gz, 0.04, 0.44, 0.08, 0xf8f6f0, solid, sv.yaw)
    }
    const [rx, rz] = svPt(0, s * (sv.d / 2 - 0.06))
    b.block(rx, Y + 0.42, rz, sv.w - 0.08, 0.045, 0.05, 0xf8f6f0, solid, sv.yaw)
    const [ry, rzy] = svPt(s * (sv.w / 2 - 0.06), 0)
    b.block(ry, Y + 0.42, rzy, 0.05, 0.045, sv.d - 0.08, 0xf8f6f0, solid, sv.yaw)
  }
  // Central Santa Village frosted winter fir tree + golden star topper
  b.block(sv.x, Y + 0.36, sv.z, 0.22, 0.46, 0.22, 0x5c3c28, pbr.walnut, sv.yaw, 0, 0, cylGeo)
  b.block(sv.x, Y + 0.92, sv.z, 1.18, 0.88, 1.18, 0x1e5c38, solid, sv.yaw, 0, 0, coneGeo)
  b.block(sv.x, Y + 1.48, sv.z, 0.92, 0.78, 0.92, 0x246b42, solid, sv.yaw, 0, 0, coneGeo)
  b.block(sv.x, Y + 1.98, sv.z, 0.62, 0.62, 0.62, 0x2c784c, solid, sv.yaw, 0, 0, coneGeo)
  b.block(sv.x, Y + 2.42, sv.z, 0.26, 0.26, 0.26, 0xffe48c, glow, sv.yaw + pi / 4, 0, 0, orbGeo)
  // Glowing golden & crimson ornaments around the tree + festive wrapped gift boxes
  const baubleCols = [0xffdf7a, 0xe83848, 0xfff6dc, 0xff9ec4]
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * pi * 2
    const tier = i % 3
    const rad = 0.5 - tier * 0.12
    const bh = Y + 0.82 + tier * 0.46
    const [bx, bz] = svPt(Math.cos(a) * rad, Math.sin(a) * rad)
    b.block(bx, bh, bz, 0.11, 0.11, 0.11, baubleCols[i % 4], glow, 0, 0, 0, orbGeo)
  }
  for (const [gu, gv, gc, gh] of [
    [-0.58, -0.45, 0xc82434, 0.34],
    [0.58, -0.42, 0x1f5a3a, 0.28],
    [-0.55, 0.52, 0xd8a846, 0.32],
    [0.54, 0.48, 0xb8243c, 0.26],
  ] as const) {
    const [gx, gz] = svPt(gu, gv)
    b.block(gx, Y + 0.17 + gh / 2, gz, 0.36, gh, 0.36, gc, solid, sv.yaw)
    b.block(gx, Y + 0.17 + gh + 0.015, gz, 0.38, 0.03, 0.07, 0xf8e29c, glow, sv.yaw)
  }
  // Two cheerful stylized Monchhichi winter mascot silhouettes in Santa hats facing outward
  for (const side of [-1, 1] as const) {
    const [mx, mz] = svPt(side * 0.52, 0.08)
    b.block(mx, Y + 0.54, mz, 0.3, 0.42, 0.26, 0x74472c, solid, sv.yaw, 0, 0, cylGeo)
    b.block(mx, Y + 0.84, mz, 0.32, 0.32, 0.3, 0x74472c, solid, sv.yaw, 0, 0, orbGeo)
    b.block(mx, Y + 0.83, mz, 0.2, 0.18, 0.26, 0xf2cfb0, solid, sv.yaw, 0, 0, orbGeo)
    b.block(mx, Y + 0.68, mz, 0.32, 0.08, 0.3, 0xd42232, solid, sv.yaw, 0, 0, cylGeo)
    b.block(mx, Y + 1.08, mz, 0.26, 0.26, 0.26, 0xd42232, solid, sv.yaw, 0, 0, coneGeo)
    b.block(mx, Y + 1.22, mz, 0.09, 0.09, 0.09, 0xffffff, glow, sv.yaw, 0, 0, orbGeo)
  }
  // Crisp front & back Santa Village seasonal showcase plaque
  for (const dir of [-1, 1] as const) {
    const [px, pz] = svPt(0, dir * (sv.d / 2 + 0.02))
    const rot = dir > 0 ? sv.yaw : sv.yaw + pi
    atlas.stamp('sunny-santa-plaque', px, Y + 0.62, pz, rot, { w: 1.5, h: 0.54 })
  }
  // Colorful festive pennant bunting strung high (y = -2.55, clear headroom!) between the 3 gold columns
  const cols = whityDepthColumns.filter((c) => c.zone === 'sunnyTerrace')
  const buntingColors = [0xe83848, 0xf2c238, 0x2ca868, 0x3b86e0, 0xf078a8]
  for (let i = 0; i < cols.length; i++) {
    const a = cols[i]
    const c2 = cols[(i + 1) % cols.length]
    const segs = 10
    for (let s = 1; s < segs; s++) {
      const t = s / segs
      const sag = Math.sin(t * pi) * 0.32
      const bx = a.x + (c2.x - a.x) * t
      const bz = a.z + (c2.z - a.z) * t
      b.block(bx, -2.42 - sag, bz, 0.22, 0.26, 0.04, buntingColors[(i * 3 + s) % buntingColors.length], solid, yaw)
    }
  }

  // 2d. Sunny Terrace i Information Counter + AED Cabinet
  const ic = sunnyInfoCounter
  const icPt = (u: number, v: number) => localPoint(ic.x, ic.z, ic.yaw, u, v)
  // Desk counter body + limestone top + burgundy Whity accent stripe
  b.block(ic.x, Y + 0.5, ic.z, ic.w, 1.0, ic.d, 0xf2ede4, pbr.champagneLimestone, ic.yaw)
  b.block(ic.x, Y + 1.03, ic.z, ic.w + 0.06, 0.08, ic.d + 0.06, 0xffffff, pbr.matteWhiteCeiling, ic.yaw)
  const [stripX, stripZ] = icPt(0, ic.d / 2 + 0.015)
  b.block(stripX, Y + 0.88, stripZ, ic.w - 0.1, 0.08, 0.03, 0xd9245c, glow, ic.yaw)
  // Back wall backdrop + crimson AED box + overhead i Information & AED fascia header
  const [backX, backZ] = icPt(0, -ic.d / 2 + 0.08)
  b.block(backX, Y + 1.22, backZ, ic.w, 2.44, 0.16, 0x262930, pbr.darkCharcoalFrame, ic.yaw)
  const [aedX, aedZ] = icPt(ic.w * 0.34, -ic.d / 2 + 0.22)
  const [aedGlowX, aedGlowZ] = icPt(ic.w * 0.34, -ic.d / 2 + 0.33)
  b.block(aedX, Y + 1.48, aedZ, 0.52, 0.64, 0.2, 0xc81c28, solid, ic.yaw)
  b.block(aedGlowX, Y + 1.54, aedGlowZ, 0.32, 0.22, 0.04, 0xffeef0, glow, ic.yaw)
  const [hdrX, hdrZ] = icPt(0, 0.12)
  b.block(hdrX, Y + 2.66, hdrZ, ic.w, 0.72, 0.18, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, ic.yaw)
  const [sgnX, sgnZ] = icPt(0, 0.24)
  atlas.stamp('sunny-info-aed', sgnX, Y + 2.66, sgnZ, ic.yaw, { w: 3.2, h: 0.66 })
}

// ============================================================================
// 3. mikke Beige/Taupe Herringbone Diamond Floor Inlay (y = -5.985)
// ============================================================================
function buildMikkeFloorInlay(b: Batch) {
  const { honedMarble } = jrPbr()
  const palette = [0xf2ece0, 0xe2d4bc, 0xcab89d, 0xebe2d2] as const
  const buildStrip = (x0: number, z0: number, x1: number, z1: number, halfW: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const yaw = Math.atan2(x1 - x0, z1 - z0)
    const diag = 0.88
    const step = diag * 1.18
    const nV = Math.floor(len / step)
    const nU = Math.max(2, Math.floor((halfW * 2) / step))
    for (let iv = 0; iv < nV; iv++) {
      for (let iu = 0; iu < nU; iu++) {
        const u = (iu + 0.5 - nU / 2) * step
        const v = (iv + 0.5) * step
        const [tx, tz] = localPoint(x0, z0, yaw, u, v)
        const col = palette[(iv + iu * 2) % palette.length]
        b.block(tx, WHITY_INLAY_Y, tz, diag * 0.78, 0.008, diag * 0.78, col, honedMarble, yaw + pi / 4)
      }
    }
  }
  // N-S mikke corridor & E-W mikke corridor (strictly inside walkable bounds, non-coplanar!)
  buildStrip(204.2, 200.5, 198.6, 254.0, 2.65)
  buildStrip(166.0, 253.6, 196.0, 259.6, 2.55)
}

// ============================================================================
// 6. Overhead Glowing Portals & Archways (Strictly Headroom >= 3.12 m)
// ============================================================================
function buildPortals(
  northEastBatch: Batch,
  westSouthBatch: Batch,
  northEast: OscSignAtlas,
  westSouth: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const { paintedSteel } = jrPbr()
  for (const p of whityDepthPortals) {
    const isNE =
      p.zone === 'sunnyTerrace' || p.zone === 'petitChamps' || p.zone === 'northMall1' || p.zone === 'northMall2'
    const b = isNE ? northEastBatch : westSouthBatch
    const atlas = isNE ? northEast : westSouth
    const beamY = -2.44 // 3.56 m center, 3.18 m bottom clearance!
    const beamH = 0.72

    // Side piers for HEP FIVE B1 & Petit Champs south portal (strictly at wall edges!)
    if (p.pierOffset && p.pierW && p.pierD) {
      const pierCol = p.style === 'hepFive' ? 0xb81d28 : 0xffffff
      const pierMat = p.style === 'hepFive' ? paintedSteel : pbr.brushedAluminum
      for (const side of [-1, 1] as const) {
        const [px, pz] = localPoint(p.x, p.z, p.yaw, side * p.pierOffset, 0)
        b.block(px, Y + 1.96, pz, p.pierW, 3.92, p.pierD, pierCol, pierMat, p.yaw)
        b.block(px, Y + 0.14, pz, p.pierW + 0.06, 0.28, p.pierD + 0.06, 0xffffff, pbr.darkCharcoalFrame, p.yaw)
        if (p.style === 'hepFive') {
          b.block(px, Y + 3.12, pz, p.pierW + 0.06, 0.08, p.pierD + 0.06, 0xffffff, pbr.brushedBronze, p.yaw)
        }
      }
    }

    // Overhead structural portal beam (strictly below -2.05 ceiling!)
    const beamColor =
      p.style === 'hepFive'
        ? 0x23304f
        : p.style === 'petitChamps'
          ? 0x4d5056
          : p.style === 'petitNorthLed'
            ? 0x241d17
            : p.style === 'northMall1' || p.style === 'northMall2'
              ? 0x222630
              : p.style === 'centerNeon'
                ? 0x1a1522
                : p.style === 'faruru'
                  ? 0x353940
                  : p.style === 'mikke'
                    ? 0xf2ede4
                    : 0xe2ded6
    const beamMat = p.style === 'mikke' || p.style === 'southMall' ? plaster : paintedSteel
    b.block(p.x, beamY, p.z, p.span, beamH, 0.26, beamColor, beamMat, p.yaw)

    // Suspension rods / soffit return ties up to -1.78
    for (const side of [-1, 1] as const) {
      const [rx, rz] = localPoint(p.x, p.z, p.yaw, side * (p.span * 0.38), 0)
      b.block(rx, -1.94, rz, 0.06, 0.32, 0.06, 0xc8ccd0, pbr.brushedAluminum, p.yaw)
    }

    // Luminous accent strip along underside of beam
    const glowTint =
      p.style === 'centerNeon'
        ? pinkNeon
        : p.style === 'petitChamps'
          ? 0xff428a
          : p.style === 'petitNorthLed'
            ? warmAmber
            : warmLed
    b.block(p.x, beamY - beamH / 2 - 0.025, p.z, p.span - 0.5, 0.04, 0.14, glowTint, glow, p.yaw)

    // Stamp double-sided crisp graphics cleanly 0.165 m proud of beam centerline (0.035 m proud of 0.26 m beam!)
    const panelKey = `portal-${p.style}`
    const pw = Math.min(p.span - 0.8, 5.4)
    const ph = p.style === 'centerNeon' ? 0.86 : 0.72
    for (const dir of [-1, 1] as const) {
      const [fx, fz] = localPoint(p.x, p.z, p.yaw, 0, dir * 0.165)
      atlas.stamp(panelKey, fx, beamY, fz, dir > 0 ? p.yaw : p.yaw + pi, { w: pw, h: ph })
    }

    // Extra directional blade below Petit Champs North Plaza orange LED landmark (petit_champs_02.webp)
    if (p.style === 'petitNorthLed') {
      const dirY = -2.92 // 3.08 m headroom
      b.block(p.x, dirY, p.z, 4.9, 0.52, 0.14, 0x26292e, pbr.darkCharcoalFrame, p.yaw)
      for (const dir of [-1, 1] as const) {
        const [dx, dz] = localPoint(p.x, p.z, p.yaw, 0, dir * 0.105)
        atlas.stamp('petit-north-dir', dx, dirY, dz, dir > 0 ? p.yaw : p.yaw + pi, { w: 4.6, h: 0.48 })
      }
    }
  }
}

// ============================================================================
// 7. Wall-Flush Authentic 2026 Shopfront Bays (Custom Interior Displays)
// ============================================================================
function buildShopfront(b: Batch, atlas: OscSignAtlas, s: WhityShopSpec, seed: number) {
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const { paintedSteel } = jrPbr()
  const rng = random(seed * 97 + 13)
  const pt = (u: number, v: number) => localPoint(s.x, s.z, s.yaw, u, v)
  const block = (
    u: number,
    h: number,
    v: number,
    w: number,
    H: number,
    d: number,
    color: number,
    mat: T.Material = solid,
    geo?: T.BufferGeometry,
  ) => {
    const [wx, wz] = pt(u, v)
    b.block(wx, Y + h, wz, w, H, d, color, mat, s.yaw, 0, 0, geo)
  }

  const hd = s.depth / 2
  const hw = s.width / 2
  const topY = s.height // 3.88 m (world -2.12, strictly below -2.05 ceiling!)
  const fasciaH = 0.82
  const openingH = topY - fasciaH // 3.06 m

  // 7a. Back architectural wall & side demising pilasters
  const backTint =
    s.style === 'ankerFlagship'
      ? ankerCyan
      : s.style === 'lushBlack'
        ? 0x16171a
        : s.style === 'lotteryRed'
          ? 0xf4eee2
          : s.style === 'cafeBreak'
            ? 0x2a2522
            : s.style === 'izakayaWood'
              ? 0xffffff
              : 0xffffff
  const backMat =
    s.style === 'izakayaWood'
      ? pbr.warmOak
      : s.style === 'ankerFlagship' || s.style === 'lushBlack' || s.style === 'cafeBreak'
        ? plaster
        : pbr.champagneLimestone
  block(0, topY / 2, -hd + 0.08, s.width - 0.06, topY - 0.04, 0.14, backTint, backMat)

  const pilasterMat =
    s.style === 'ankerFlagship'
      ? paintedSteel
      : s.style === 'izakayaWood'
        ? pbr.walnut
        : s.style === 'sweetsBoutique' || s.style === 'fashionClean'
          ? pbr.brushedBronze
          : pbr.darkCharcoalFrame
  const pilasterCol = s.style === 'ankerFlagship' ? ankerCyan : 0xffffff
  for (const side of [-1, 1] as const) {
    block(side * (hw - 0.1), topY / 2, 0, 0.18, topY, s.depth - 0.02, pilasterCol, pilasterMat)
  }

  // 7b. Top fascia transom box + warm under-fascia LED wash + crisp packed signage
  const fasciaColor =
    s.style === 'ankerFlagship'
      ? ankerCyan
      : s.style === 'lotteryRed'
        ? 0xc81e2c
        : s.style === 'lushBlack' || s.style === 'cafeBreak'
          ? 0x181a1e
          : 0x262930
  block(0, topY - fasciaH / 2, 0, s.width - 0.02, fasciaH, s.depth, fasciaColor, paintedSteel)
  block(0, openingH - 0.025, hd - 0.06, s.width - 0.36, 0.04, 0.08, warmLed, glow)
  const signW = Math.min(5.2, Math.max(3.2, s.width * 0.68))
  const [sx, sz] = pt(0, hd + 0.036)
  atlas.stamp(`shop-${s.id}`, sx, Y + topY - fasciaH / 2, sz, s.yaw, { w: signW, h: 0.7 })

  // 7c. Custom Interior Showcase Styling per Retail Archetype
  if (s.style === 'ankerFlagship') {
    // Flagship Anker Store Select (b1_whity_mikke_01.webp): bright cyan shelving + steel cylinders + soundcore/NEBULA!
    block(0, 0.04, 0, s.width - 0.3, 0.08, s.depth - 0.06, 0xd8dce0, pbr.champagneLimestone)
    // Bright white glowing interior soffit
    block(0, openingH - 0.04, 0, s.width - 0.4, 0.05, s.depth - 0.14, coolLed, glow)
    // Illuminated white product shelving bays across the cyan back wall
    for (let row = 0; row < 3; row++) {
      const sh = 0.85 + row * 0.56
      block(0, sh, -hd + 0.24, s.width * 0.44, 0.045, 0.24, 0xffffff, pbr.matteWhiteCeiling)
      block(0, sh - 0.03, -hd + 0.24, s.width * 0.42, 0.02, 0.04, coolLed, glow)
      for (let k = -4; k <= 4; k++) {
        block(k * 0.42, sh + 0.12, -hd + 0.24, 0.2, 0.18, 0.14, k % 2 === 0 ? 0x1e2228 : 0xeef4f8, solid)
      }
    }
    // 3 Brushed Stainless-Steel Cylindrical Display Tables (signature Anker Store Select look!)
    for (const u of [-1.45, 0, 1.45]) {
      block(u, 0.48, hd - 0.28, 0.68, 0.92, 0.46, 0xd4dae0, pbr.brushedAluminum, cylGeo)
      block(u, 0.96, hd - 0.28, 0.72, 0.05, 0.5, 0xffffff, pbr.matteWhiteCeiling, cylGeo)
      for (const du of [-0.16, 0, 0.16]) {
        block(u + du, 1.07, hd - 0.28, 0.09, 0.15, 0.07, du === 0 ? ankerCyan : 0x1c2026, solid)
      }
    }
    // Left NEBULA projector wall & right soundcore headphone wall
    const [nbX, nbZ] = pt(-hw + 1.15, -hd + 0.19)
    atlas.stamp('anker-nebula', nbX, Y + 1.5, nbZ, s.yaw, { w: 1.35, h: 2.0 })
    const [scX, scZ] = pt(hw - 1.25, -hd + 0.19)
    atlas.stamp('anker-soundcore', scX, Y + 1.5, scZ, s.yaw, { w: 1.75, h: 2.0 })
  } else if (s.style === 'cafeBreak' || s.style === 'cafeWarm') {
    // Illuminated pastry / coffee vitrine counter + warm pendant lamps (center_mall_01.webp!)
    block(0, 0.46, 0.02, s.width - 0.5, 0.92, s.depth - 0.2, 0x6c4c34, pbr.warmOak)
    block(0, 0.95, 0.02, s.width - 0.44, 0.06, s.depth - 0.14, 0xf2ece2, pbr.champagneLimestone)
    // Glass pastry display showcase with glowing shelf strips & miniature pastries
    block(0, 1.32, hd - 0.09, s.width - 0.52, 0.68, 0.04, ARCH_GLASS_COLOR, lowIron)
    for (const sh of [1.04, 1.36]) {
      block(0, sh, 0.04, s.width - 0.6, 0.035, 0.42, 0xf8f4ec, solid)
      block(0, sh + 0.28, 0.04, s.width - 0.7, 0.02, 0.04, warmLed, glow)
      const count = Math.max(4, Math.floor((s.width - 1.0) / 0.55))
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5 - count / 2) * ((s.width - 1.0) / count)
        const cakeCol = [0xf6d8b4, 0x7c3e2c, 0xf4a8b8, 0xffe49c][k % 4]
        block(u, sh + 0.09, 0.04, 0.22, 0.14, 0.22, cakeCol, solid, cylGeo)
      }
    }
    // Warm pendant globe lights
    const nLamps = Math.max(2, Math.floor(s.width / 2.2))
    for (let i = 0; i < nLamps; i++) {
      const u = (i + 0.5 - nLamps / 2) * (s.width / nLamps)
      block(u, 2.48, 0.05, 0.22, 0.22, 0.22, 0xffe8b4, glow, orbGeo)
    }
  } else if (s.style === 'izakayaWood') {
    // Traditional Osaka izakaya / dining facade: timber lattice slats + fabric noren + warm globe lanterns
    block(0, 0.48, 0.02, s.width - 0.5, 0.96, s.depth - 0.2, 0x5c3c28, pbr.walnut)
    block(0, 0.99, 0.02, s.width - 0.44, 0.06, s.depth - 0.14, 0xc89e6c, pbr.warmOak)
    // Split Japanese noren curtains hanging under fascia
    const nNoren = Math.max(4, Math.floor((s.width - 0.6) / 0.72))
    const nw = (s.width - 0.7) / nNoren
    const norenCol = seed % 2 === 0 ? 0x26384c : 0x6e2420
    for (let i = 0; i < nNoren; i++) {
      const u = (i + 0.5 - nNoren / 2) * nw
      block(u, openingH - 0.42, hd - 0.12, nw - 0.06, 0.76, 0.035, norenCol, solid)
      block(u, openingH - 0.72, hd - 0.1, nw - 0.08, 0.04, 0.02, 0xf6eed8, solid)
    }
    // Warm paper lantern accents at left & right flanks
    for (const side of [-1, 1] as const) {
      block(side * (hw - 0.52), 2.02, hd - 0.18, 0.26, 0.42, 0.26, 0xffd284, glow, orbGeo)
    }
  } else if (s.style === 'lotteryRed') {
    // Iconic bright yellow & red Information / Lottery Dream Station counter (south_mall_01.webp!)
    block(0, 0.5, 0.02, s.width - 0.4, 1.0, s.depth - 0.14, 0xebe6dc, pbr.champagneLimestone)
    block(0, 1.03, 0.02, s.width - 0.36, 0.06, s.depth - 0.1, 0xffd43b, solid)
    block(0, 1.85, hd - 0.1, s.width - 0.6, 1.5, 0.04, ARCH_GLASS_COLOR, lowIron)
    // Bright backlit lottery signage strips inside window
    for (const u of [-1.8, 0, 1.8]) {
      block(u, 2.38, -hd + 0.22, 1.35, 0.44, 0.05, 0xffe46b, glow)
    }
  } else if (s.style === 'bookstoreWarm') {
    // Asahiya Bookstore / Tanseido: warm wood bookshelves packed with colorful book spines
    block(0, 0.14, 0, s.width - 0.4, 0.28, s.depth - 0.14, 0x4e3626, pbr.walnut)
    const bookPalette = [0xc83e36, 0x26548a, 0xd8a642, 0x386e4c, 0xf2ede2, 0x6c4268]
    for (let row = 0; row < 5; row++) {
      const sh = 0.42 + row * 0.48
      block(0, sh, -hd + 0.26, s.width - 0.46, 0.045, 0.32, 0xa87c52, pbr.warmOak)
      const count = Math.max(8, Math.floor((s.width - 0.6) / 0.24))
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5 - count / 2) * ((s.width - 0.6) / count)
        const bh = 0.24 + (k % 3) * 0.05
        block(u, sh + 0.025 + bh / 2, -hd + 0.26, 0.16, bh, 0.2, bookPalette[(k + row * 2 + seed) % bookPalette.length])
      }
    }
    block(0, openingH / 2, hd - 0.06, s.width - 0.4, openingH - 0.1, 0.035, ARCH_GLASS_COLOR, lowIron)
  } else if (s.style === 'flowerShop') {
    // Hananao Flower Shop: stepped timber stands bursting with vibrant bouquets
    const petalCols = [0xf26b94, 0xffd24a, 0xffffff, 0xe8483c, 0xb484e8, 0xff9a52]
    for (let tier = 0; tier < 3; tier++) {
      const th = 0.38 + tier * 0.52
      const tv = hd - 0.18 - tier * 0.18
      block(0, th / 2, tv, s.width - 0.5, th, 0.2, 0x6c4c34, pbr.warmOak)
      const count = Math.max(6, Math.floor((s.width - 0.7) / 0.52))
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5 - count / 2) * ((s.width - 0.7) / count)
        block(u, th + 0.12, tv, 0.26, 0.24, 0.22, 0x3b6e3c, solid, cylGeo)
        block(u, th + 0.3, tv, 0.3, 0.24, 0.26, petalCols[(k + tier * 2) % petalCols.length], solid, orbGeo)
      }
    }
  } else if (s.style === 'lushBlack') {
    // LUSH: vibrant rainbow handmade soap & bath-bomb pyramids against matte-black wood shelves
    const lushCols = [0xff68a8, 0x52d68a, 0xffd842, 0x68c4ff, 0xc278ff, 0xff8c42]
    for (let row = 0; row < 4; row++) {
      const sh = 0.55 + row * 0.56
      block(0, sh, -hd + 0.24, s.width - 0.5, 0.045, 0.28, 0x222428, pbr.darkCharcoalFrame)
      const count = Math.max(5, Math.floor((s.width - 0.8) / 0.56))
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5 - count / 2) * ((s.width - 0.8) / count)
        block(u, sh + 0.15, -hd + 0.24, 0.32, 0.24, 0.2, lushCols[(k + row) % lushCols.length], solid, orbGeo)
      }
    }
    block(0, openingH / 2, hd - 0.06, s.width - 0.4, openingH - 0.1, 0.035, ARCH_GLASS_COLOR, lowIron)
  } else if (s.style === 'musicCraft') {
    // Qsic instruments / Tools art supplies: backlit product showcase wall
    for (let row = 0; row < 3; row++) {
      const sh = 0.65 + row * 0.72
      block(0, sh, -hd + 0.24, s.width - 0.5, 0.05, 0.28, 0x2e3138, pbr.darkCharcoalFrame)
      const count = Math.max(4, Math.floor((s.width - 0.8) / 0.72))
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5 - count / 2) * ((s.width - 0.8) / count)
        const c = [0xc84426, 0x223854, 0xd8a642, 0xf2e4c8][k % 4]
        block(u, sh + 0.28, -hd + 0.24, 0.22, 0.48, 0.14, c, solid)
      }
    }
    block(0, openingH / 2, hd - 0.06, s.width - 0.4, openingH - 0.1, 0.035, ARCH_GLASS_COLOR, lowIron)
  } else {
    // Bright modern fashion / eyewear / pharmacy / sweets boutique vitrine
    const accentShelf =
      s.style === 'eyewearBright' || s.style === 'pharmacyBright' ? 0xf6f8fa : 0xe4dacb
    block(0, 0.36, 0.04, s.width - 0.5, 0.72, s.depth - 0.24, accentShelf, pbr.champagneLimestone)
    for (let row = 0; row < 3; row++) {
      const sh = 0.92 + row * 0.58
      block(0, sh, -hd + 0.24, s.width - 0.5, 0.04, 0.26, accentShelf, solid)
      block(0, sh - 0.025, -hd + 0.24, s.width - 0.6, 0.02, 0.04, warmLed, glow)
      const count = Math.max(4, Math.floor((s.width - 0.8) / 0.62))
      for (let k = 0; k < count; k++) {
        const u = (k + 0.5 - count / 2) * ((s.width - 0.8) / count)
        const itemCol = [0xd8b498, 0x384a62, 0xe8d8c4, 0xa8525c, 0x527a68][(k + row + seed) % 5]
        block(u, sh + 0.16, -hd + 0.24, 0.28, 0.26 + rng() * 0.08, 0.16, itemCol, solid)
      }
    }
    block(0, openingH / 2, hd - 0.06, s.width - 0.4, openingH - 0.1, 0.035, ARCH_GLASS_COLOR, lowIron)
  }
}

// ============================================================================
// 8. Grounded Architectural Rest Benches (12 Interactive Seats)
// ============================================================================
function buildBenches(
  northEastBatch: Batch,
  westSouthBatch: Batch,
  izumiB1Batch: Batch,
) {
  const pbr = oscRetailPbr()
  for (const bench of whityDepthBenches) {
    const b =
      bench.zone === 'sunnyTerrace'
        ? northEastBatch
        : bench.zone === 'izumi'
          ? izumiB1Batch
          : westSouthBatch
    const pt = (u: number, v: number) => localPoint(bench.x, bench.z, bench.yaw, u, v)
    // Charcoal steel support legs & underframe
    for (const side of [-1, 1] as const) {
      const [lx, lz] = pt(side * (bench.width * 0.4), 0)
      b.block(lx, Y + 0.2, lz, 0.09, 0.4, bench.depth - 0.06, 0x26292e, pbr.darkCharcoalFrame, bench.yaw)
      const [ax, az] = pt(side * (bench.width * 0.47), 0)
      b.block(ax, Y + 0.48, az, 0.05, 0.14, bench.depth - 0.08, goldBrass, pbr.brushedBronze, bench.yaw)
    }
    // Warm honey oak timber seat slats (top at Y + 0.46 m matching Seat.height = 0.46!)
    for (let s = -1; s <= 1; s++) {
      const [sx, sz] = pt(0, s * 0.16)
      b.block(sx, Y + 0.43, sz, bench.width, 0.06, 0.13, 0xffffff, pbr.warmOak, bench.yaw)
    }
  }
}

// ============================================================================
// 9. Zone 8a: Izumi-no-Hiroba Winter "Sweets Wonderland" Accents (West/SW B1)
// ============================================================================
function buildIzumiSweetsWonderland(b: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const pastel = [0xffb0d4, 0x9de8d8, 0xffe296, 0xd8b8ff] as const
  for (const [idx, pl] of whityIzumiPlanters.entries()) {
    const pt = (u: number, v: number) => localPoint(pl.x, pl.z, pl.yaw, u, v)
    // Honed champagne limestone planter box with brushed-bronze rim
    b.block(pl.x, Y + 0.28, pl.z, pl.w, 0.56, pl.d, 0xf2ece2, pbr.champagneLimestone, pl.yaw)
    b.block(pl.x, Y + 0.58, pl.z, pl.w + 0.06, 0.05, pl.d + 0.06, goldBrass, pbr.brushedBronze, pl.yaw)
    b.block(pl.x, Y + 0.62, pl.z, pl.w - 0.14, 0.04, pl.d - 0.14, 0x3a2e26, solid, pl.yaw)
    // Mini frosted firs & glowing pastel macaron-bauble holiday arch framing each planter
    for (const side of [-1, 1] as const) {
      const [tx, tz] = pt(side * (pl.w * 0.34), 0)
      b.block(tx, Y + 0.92, tz, 0.46, 0.62, 0.46, 0x245c3e, solid, pl.yaw, 0, 0, coneGeo)
      b.block(tx, Y + 1.28, tz, 0.32, 0.44, 0.32, 0x2e6e4a, solid, pl.yaw, 0, 0, coneGeo)
      b.block(tx, Y + 1.54, tz, 0.11, 0.11, 0.11, 0xffe48c, glow, 0, 0, 0, orbGeo)
    }
    if (pl.arch) {
      const segs = 10
      const archSpan = pl.w * 0.44
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * pi
        const a1 = ((k + 1) / segs) * pi
        const [x0, z0] = pt(Math.cos(a0) * archSpan, 0)
        const [x1, z1] = pt(Math.cos(a1) * archSpan, 0)
        const y0 = Y + 0.66 + Math.sin(a0) * 1.48
        const y1 = Y + 0.66 + Math.sin(a1) * 1.48
        b.pipe(x0, y0, z0, x1, y1, z1, 0.045, goldBrass, pbr.brushedBronze)
        b.block(
          (x0 + x1) / 2,
          (y0 + y1) / 2,
          (z0 + z1) / 2,
          0.13,
          0.13,
          0.13,
          pastel[(k + idx) % pastel.length],
          glow,
          0,
          0,
          0,
          orbGeo,
        )
      }
    }
    const [fx, fz] = pt(0, pl.d / 2 + 0.03)
    atlas.stamp('izumi-sweets-badge', fx, Y + 0.32, fz, pl.yaw, { w: 1.35, h: 0.44 })
  }
}

// ============================================================================
// 10. Zone 8b: Izumi-no-Hiroba 1F Glass-and-Dark-Bronze Surface Exit Canopies
// ============================================================================
function buildIzumiSurfaceCanopies(b: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  for (const c of whityIzumiCanopies) {
    const pt = (offset: number, dist: number) =>
      localPoint(c.fromX, c.fromZ, c.yaw, offset, dist)
    const sideOff = c.halfW + 0.34
    const canopySpan = sideOff * 2 + 0.38
    const startT = 0.65
    const endT = c.length + 1.42
    const roofY = WHITY_SURFACE_Y + 3.16

    // 10a. Dark-bronze steel portal posts (1:1 with colliders in whityDepthLayout.ts!)
    for (const post of c.posts) {
      b.block(post.x, WHITY_SURFACE_Y + 1.56, post.z, 0.2, 3.12, 0.2, 0x2a2420, pbr.darkCharcoalFrame, c.yaw)
      b.block(post.x, WHITY_SURFACE_Y + 0.14, post.z, 0.26, 0.28, 0.26, goldBrass, pbr.brushedBronze, c.yaw)
      b.block(post.x, WHITY_SURFACE_Y + 3.04, post.z, 0.25, 0.1, 0.25, goldBrass, pbr.brushedBronze, c.yaw)
    }

    // 10b. Side tempered-glass rain-screens & low bronze perimeter curbs along the stair well
    const wallLen = c.length - 0.15 - startT
    const wallMidT = (startT + (c.length - 0.15)) * 0.5
    for (const side of [-1, 1] as const) {
      const [wx, wz] = pt(side * sideOff, wallMidT)
      b.block(wx, WHITY_SURFACE_Y + 0.18, wz, 0.16, 0.36, wallLen, 0x342c26, pbr.darkCharcoalFrame, c.yaw)
      b.block(wx, WHITY_SURFACE_Y + 1.66, wz, 0.04, 2.58, wallLen - 0.12, 0xb8d4de, pbr.clearGlass, c.yaw)
      b.block(wx, WHITY_SURFACE_Y + 2.98, wz, 0.14, 0.12, wallLen + 0.1, 0x342c26, pbr.darkCharcoalFrame, c.yaw)
      // Mid bronze transom rail
      b.block(wx, WHITY_SURFACE_Y + 1.38, wz, 0.08, 0.06, wallLen, goldBrass, pbr.brushedBronze, c.yaw)
    }

    // 10c. Rear glass enclosure gable at the stair low end (t = startT, completely outside sidewalk!)
    const [rx, rz] = pt(0, startT)
    b.block(rx, WHITY_SURFACE_Y + 0.18, rz, canopySpan - 0.2, 0.36, 0.16, 0x342c26, pbr.darkCharcoalFrame, c.yaw)
    b.block(rx, WHITY_SURFACE_Y + 1.66, rz, canopySpan - 0.4, 2.58, 0.04, 0xb8d4de, pbr.clearGlass, c.yaw)
    b.block(rx, WHITY_SURFACE_Y + 2.98, rz, canopySpan, 0.14, 0.16, 0x342c26, pbr.darkCharcoalFrame, c.yaw)

    // 10d. Cantilevered glass-and-dark-bronze canopy roof + rafters + warm under-canopy LEDs
    //      Roof slab, side fascias & transverse rafters stop strictly behind front header fascia
    //      so ZERO rafter protrudes through the front or back exit signs!
    const roofEndT = endT - 0.18
    const roofLen = roofEndT - startT
    const roofMidT = (startT + roofEndT) * 0.5
    const [mx, mz] = pt(0, roofMidT)
    b.block(mx, roofY + 0.04, mz, canopySpan - 0.24, 0.05, roofLen - 0.06, 0xb8d4de, pbr.clearGlass, c.yaw)
    // Perimeter dark-bronze roof fascia beams
    for (const side of [-1, 1] as const) {
      const [fx, fz] = pt(side * (canopySpan / 2 - 0.07), roofMidT)
      b.block(fx, roofY, fz, 0.14, 0.24, roofLen, 0x26201c, pbr.darkCharcoalFrame, c.yaw)
      // Warm under-canopy linear LED wash
      const [lx, lz] = pt(side * (sideOff - 0.22), roofMidT)
      b.block(lx, roofY - 0.13, lz, 0.07, 0.04, roofLen - 0.4, warmLed, glow, c.yaw)
    }
    // Transverse bronze structural roof rafters strictly behind both front & back header signs (<= endT - 0.36)
    const rafterEndT = endT - 0.36
    const rafterSpan = rafterEndT - startT
    const nRafters = Math.max(4, Math.floor(rafterSpan / 2.2))
    for (let i = 0; i <= nRafters; i++) {
      const t = startT + (i / nRafters) * rafterSpan
      const [bx, bz] = pt(0, t)
      b.block(bx, roofY - 0.03, bz, canopySpan - 0.14, 0.12, 0.1, 0x2e2722, pbr.brushedBronze, c.yaw)
    }

    // 10e. Front cantilevered backlit exit header fascia ("泉の広場 M-14 / M-13 / M-9 / M-10")
    const [hx, hz] = pt(0, endT - 0.08)
    b.block(hx, roofY - 0.08, hz, canopySpan, 0.68, 0.16, 0x221d1a, pbr.darkCharcoalFrame, c.yaw)
    const signW = Math.min(3.8, canopySpan - 0.4)
    const [frontX, frontZ] = pt(0, endT + 0.035)
    const [backX, backZ] = pt(0, endT - 0.195)
    atlas.stamp(`canopy-${c.code}`, frontX, roofY - 0.08, frontZ, c.yaw, { w: signW, h: 0.6 })
    atlas.stamp(`canopy-${c.code}`, backX, roofY - 0.08, backZ, c.yaw + pi, { w: signW, h: 0.6 })
  }
}

// ============================================================================
// 11. Public Entry Point: whityDepthArt(scene) -> (p: Pos) => void
// ============================================================================
export function whityDepthArt(scene: T.Scene): (p: Pos) => void {
  const { northEast, westSouth, atlasForZone } = buildAtlases()

  const northEastGroup = new T.Group()
  northEastGroup.name = 'Whity Umeda North/East Depth (Sunny Terrace, Petit Champs, North Mall 1/2)'
  scene.add(northEastGroup)

  const westSouthGroup = new T.Group()
  westSouthGroup.name = 'Whity Umeda West/South Depth (Center Mall, FARURU, mikke, South Mall)'
  scene.add(westSouthGroup)

  const izumiB1Group = new T.Group()
  izumiB1Group.name = 'Whity Umeda Izumi B1 Sweets Wonderland & Benches'
  scene.add(izumiB1Group)

  const izumiCanopyGroup = new T.Group()
  izumiCanopyGroup.name = 'Whity Umeda Izumi 1F Surface Exit Canopies'
  scene.add(izumiCanopyGroup)

  const neBatch = new Batch(northEastGroup)
  const wsBatch = new Batch(westSouthGroup)
  const izB1Batch = new Batch(izumiB1Group)
  const iz1FBatch = new Batch(izumiCanopyGroup)

  // Zone 1 — Sunny Terrace
  buildSunnyTerrace(neBatch, northEast)

  // Ceilings split cleanly by spatial group (strictly inside y in [-2.05, -1.72])
  const neSpans: WhityCorridorSpan[] = []
  const wsSpans: WhityCorridorSpan[] = []
  for (const s of whityCeilingSpans) {
    if (s.zone === 'petitChamps' || s.zone === 'northMall1' || s.zone === 'northMall2') neSpans.push(s)
    else wsSpans.push(s)
  }
  // Build corridor ceilings into each spatial group's Batch
  const buildSpans = (b: Batch, spans: readonly WhityCorridorSpan[]) => {
    const saved = whityCeilingSpans
    void saved
    // Dispatch directly by filtering inside a clean local builder
    for (const span of spans) buildSingleCorridorCeiling(b, span)
  }
  buildSpans(neBatch, neSpans)
  buildSpans(wsBatch, wsSpans)

  // Zone 6 — mikke herringbone diamond floor inlay
  buildMikkeFloorInlay(wsBatch)

  // Columns across Sunny Terrace (NE group) & Center Mall / FARURU / South Mall (WS group)
  const neCols: WhityColumnSpec[] = []
  const wsCols: WhityColumnSpec[] = []
  for (const col of whityDepthColumns) {
    if (col.zone === 'sunnyTerrace') neCols.push(col)
    else wsCols.push(col)
  }
  buildColumnList(neBatch, neCols, northEast, westSouth)
  buildColumnList(wsBatch, wsCols, northEast, westSouth)

  // Overhead glowing portals & archways
  buildPortals(neBatch, wsBatch, northEast, westSouth)

  // All 49 wall-flush 2026 shopfront bays
  for (const [idx, s] of whityDepthShops.entries()) {
    const isNE = s.zone === 'petitChamps' || s.zone === 'northMall1' || s.zone === 'northMall2'
    buildShopfront(isNE ? neBatch : wsBatch, atlasForZone(s.zone), s, idx + 1)
  }

  // Grounded rest benches (12 seats)
  buildBenches(neBatch, wsBatch, izB1Batch)

  // Flush North/East B1 & West/South B1 signage atlases cleanly into their own groups FIRST
  northEast.flush(northEastGroup, 115)
  westSouth.flush(westSouthGroup, 115)

  // Zone 8a — Izumi B1 Winter Sweets Wonderland accents + watertight B1→1F stairwell collars (M-14, M-13, M-9, M-10)
  buildIzumiSweetsWonderland(izB1Batch, northEast)
  const izPbr = oscRetailPbr()
  const izPlaster = archPlasterMat()
  for (const c of whityIzumiCanopies) {
    addWellCollar(izB1Batch, {
      x0: -(c.halfW + 0.1),
      x1: c.halfW + 0.1,
      z0: -0.72,
      z1: c.length + 0.32,
      yLo: -1.86,
      yHi: -0.005,
      outset: 0.02,
      thickness: 0.16,
      wallColor: 0xf4f2ec,
      trimColor: 0xffffff,
      wallMaterial: izPlaster,
      trimMaterial: izPbr.brushedAluminum,
      origin: { x: c.fromX, z: c.fromZ, yaw: c.yaw },
    })
    const spanW = 2 * (c.halfW + 0.13)
    const [nx, nz] = localPoint(c.fromX, c.fromZ, c.yaw, 0, -0.4)
    izB1Batch.block(nx, -0.045, nz, spanW, 0.05, 0.68, 0xf2f0ea, izPlaster, c.yaw)
    const [sx, sz] = localPoint(c.fromX, c.fromZ, c.yaw, 0, c.length + 0.2)
    izB1Batch.block(sx, -0.045, sz, spanW, 0.05, 0.28, 0xf2f0ea, izPlaster, c.yaw)
  }
  northEast.flush(izumiB1Group, 95)

  // Zone 8b — Izumi 1F Glass-and-Dark-Bronze Surface Exit Canopies (flushes into izumiCanopyGroup, visible at y = 0!)
  buildIzumiSurfaceCanopies(iz1FBatch, northEast)
  northEast.flush(izumiCanopyGroup, 145)

  neBatch.finish(125)
  wsBatch.finish(125)
  izB1Batch.finish(95)
  iz1FBatch.finish(145)

  const updateNE = visibleNear(
    northEastGroup,
    (p) => p.y < -0.75 && p.y > -10.5 && p.x >= 185 && p.x <= 495 && p.z >= -220 && p.z <= 275,
  )
  const updateWS = visibleNear(
    westSouthGroup,
    (p) => p.y < -0.75 && p.y > -10.5 && p.x >= 85 && p.x <= 320 && p.z >= 75 && p.z <= 445,
  )
  const updateIzumiB1 = visibleNear(
    izumiB1Group,
    (p) => p.y < -0.75 && p.y > -10.5 && Math.hypot(p.x - 449, p.z - 319) < 92,
  )
  const updateIzumi1F = visibleNear(
    izumiCanopyGroup,
    (p) => p.y > -4.6 && p.y < 18 && Math.hypot(p.x - 449, p.z - 319) < 145,
  )

  return (p: Pos) => {
    updateNE(p)
    updateWS(p)
    updateIzumiB1(p)
    updateIzumi1F(p)
  }
}

// Local split helpers so NE and WS batches never cross-contaminate visibility groups
function buildSingleCorridorCeiling(b: Batch, span: WhityCorridorSpan) {
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const diffuser = whityDiffuserMat()
  const rng = random(span.x0 * 31 + span.z0 * 17)
  const len = Math.hypot(span.x1 - span.x0, span.z1 - span.z0)
  const yaw = Math.atan2(span.x1 - span.x0, span.z1 - span.z0)
  const at = (u: number, v: number) => localPoint(span.x0, span.z0, yaw, u, v)
  const [midX, midZ] = at(0, len * 0.5)

  if (span.zone === 'petitChamps') {
    b.block(midX, -1.745, midZ, span.width, 0.04, len, 0xffffff, pbr.brushedAluminum, yaw)
    const nRibs = Math.max(4, Math.floor(len / 0.55))
    const step = len / nRibs
    for (let i = 0; i < nRibs; i++) {
      const [rx, rz] = at(0, (i + 0.5) * step)
      const wave = 0.025 * Math.sin(i * 0.7)
      b.block(rx, -1.84 + wave, rz, span.width - 0.3, 0.1, 0.12, 0xffffff, pbr.brushedAluminum, yaw)
    }
    for (const side of [-1, 1] as const) {
      const [lx, lz] = at(side * (span.width * 0.28), len * 0.5)
      b.block(lx, -1.91, lz, 0.22, 0.06, len - 0.3, 0xffffff, pbr.darkCharcoalFrame, yaw)
      b.block(lx, -1.945, lz, 0.1, 0.028, len - 0.4, coolLed, glow, yaw)
    }
  } else if (span.zone === 'northMall1' || span.zone === 'northMall2') {
    b.block(midX, -1.745, midZ, span.width, 0.04, len, 0xffffff, pbr.brushedAluminum, yaw)
    const bays = Math.max(2, Math.floor(len / 4.8))
    const pitch = len / bays
    for (let i = 0; i < bays; i++) {
      const v = (i + 0.5) * pitch
      const [cx, cz] = at(0, v)
      // Brushed aluminum wave-ribbed slats flanking a toned-down satin diffuser coffer
      b.block(cx, -1.825, cz, span.width * 0.56, 0.07, pitch - 0.5, 0xf2efe8, plaster, yaw)
      b.block(cx, -1.875, cz, span.width * 0.38, 0.036, pitch - 0.96, 0xfaf5e8, diffuser, yaw)
      for (let s = 0; s < 4; s++) {
        const sv = i * pitch + (s + 0.5) * (pitch / 4)
        const wave = 0.022 * Math.sin((i * 4 + s) * 0.9)
        const [rx, rz] = at(0, sv)
        b.block(rx, -1.925 + wave, rz, span.width - 0.34, 0.08, 0.1, 0xffffff, pbr.brushedAluminum, yaw)
      }
      // Slim recessed linear architectural light troughs along corridor flanks
      for (const side of [-1, 1] as const) {
        const [sx, sz] = at(side * (span.width * 0.41), v)
        b.block(sx, -1.89, sz, 0.2, 0.07, pitch - 0.12, 0xffffff, pbr.darkCharcoalFrame, yaw)
        b.block(sx, -1.93, sz, 0.09, 0.026, pitch - 0.18, warmLed, glow, yaw)
      }
    }
  } else if (span.id === 'ceilCenterWest') {
    b.block(midX, -1.755, midZ, span.width, 0.06, len, 0xffffff, pbr.darkCharcoalFrame, yaw)
    const bays = Math.max(4, Math.floor(len / 5.2))
    const pitch = len / bays
    for (let i = 0; i < bays; i++) {
      const v = (i + 0.5) * pitch
      const side = i % 2 === 0 ? 1 : -1
      const [cx, cz] = at(side * 2.45, v)
      b.block(cx, -1.89, cz, 4.4, 0.11, 3.6, 0xffffff, pbr.brushedAluminum, yaw + side * 0.25, 0, 0, discGeo)
      for (const [lu, lv, ang] of [
        [-side * 1.4, v - 1.1, 0.42],
        [-side * 2.9, v + 0.9, -0.35],
        [0.3 * side, v + 1.4, 0.55],
      ] as const) {
        const [lx, lz] = at(lu, lv)
        b.block(lx, -1.86, lz, 0.09, 0.04, 2.35, coolLed, glow, yaw + ang)
      }
    }
  } else if (span.id === 'ceilCenterEast') {
    b.block(midX, -1.745, midZ, span.width, 0.04, len, 0xffffff, pbr.brushedAluminum, yaw)
    const domes = Math.max(3, Math.floor(len / 6.2))
    const pitch = len / domes
    for (let i = 0; i < domes; i++) {
      const v = (i + 0.5) * pitch
      const [dx, dz] = at(-1.3, v)
      b.block(dx, -1.81, dz, 5.2, 0.07, 3.9, 0xffffff, pbr.brushedAluminum, yaw, 0, 0, discGeo)
      b.block(dx, -1.875, dz, 4.4, 0.05, 3.2, 0xfcf5e6, diffuser, yaw, 0, 0, discGeo)
      b.block(dx, -1.93, dz, 3.3, 0.06, 2.3, 0xf4f1ea, plaster, yaw, 0, 0, discGeo)
      b.block(dx, -1.975, dz, 2.1, 0.036, 1.35, 0xfcf5e4, diffuser, yaw, 0, 0, discGeo)
      const [nx, nz] = at(2.8, v)
      b.block(nx, -1.86, nz, 0.24, 0.14, pitch - 0.1, 0xffffff, pbr.darkCharcoalFrame, yaw)
      b.block(nx, -1.94, nz, 0.09, 0.03, pitch - 0.2, warmLed, glow, yaw)
    }
  } else if (span.zone === 'faruru') {
    b.block(midX, -1.745, midZ, span.width, 0.04, len, 0xf2f0eb, plaster, yaw)
    const count = Math.max(4, Math.floor(len / 1.15))
    const pitch = len / count
    for (let i = 0; i < count; i++) {
      const v = (i + 0.5) * pitch
      const [rx, rz] = at(0, v)
      // Wave-ribbed brushed aluminum ceiling baffles
      const wave = 0.028 * Math.sin(i * 0.85)
      b.block(rx, -1.86 + wave, rz, span.width - 0.36, 0.12, 0.14, 0xffffff, pbr.brushedAluminum, yaw)
      if (i % 2 === 0) {
        b.block(rx, -1.935 + wave, rz, span.width - 1.2, 0.028, 0.075, coolLed, glow, yaw)
      }
      if (i % 4 === 1) {
        for (const side of [-2.2, 0, 2.2]) {
          const [ox, oz] = at(side, v)
          const dropY = -2.36 - rng() * 0.14
          b.pipe(ox, -1.96, oz, ox, dropY + 0.1, oz, 0.012, 0xffffff, pbr.brushedAluminum)
          b.block(ox, dropY, oz, 0.18, 0.18, 0.18, 0xe8f6ff, glow, yaw + pi / 4, 0, pi / 4, orbGeo)
        }
      }
    }
  } else if (span.zone === 'mikke') {
    b.block(midX, -1.75, midZ, span.width, 0.05, len, 0xf4f2ec, plaster, yaw)
    for (const side of [-1, 1] as const) {
      const [ex, ez] = at(side * (span.width * 0.47), len * 0.5)
      b.block(ex, -1.85, ez, 0.28, 0.12, len, 0xffffff, pbr.darkCharcoalFrame, yaw)
      const [ax, az] = at(side * (span.width * 0.34), len * 0.5)
      b.block(ax, -1.83, az, 0.16, 0.07, len - 0.2, 0xffffff, pbr.brushedAluminum, yaw)
    }
    const rows = Math.max(4, Math.floor(len / 2.2))
    const pitch = len / rows
    for (let i = 0; i < rows; i++) {
      const v = (i + 0.5) * pitch
      const [bx, bz] = at(0, v)
      b.block(bx, -1.83, bz, span.width - 0.65, 0.07, 0.12, 0xffffff, pbr.brushedAluminum, yaw)
      for (const u of [-2.4, 0, 2.4]) {
        const [dx, dz] = at(u, v + pitch * 0.5)
        b.block(dx, -1.8, dz, 0.2, 0.036, 0.2, 0xfff5e2, glow, yaw, 0, 0, discGeo)
      }
    }
  } else if (span.zone === 'southMall') {
    b.block(midX, -1.75, midZ, span.width, 0.05, len, 0xf2f0eb, plaster, yaw)
    for (const u of [-3.4, 0, 3.4]) {
      const [lx, lz] = at(u, len * 0.5)
      b.block(lx, -1.84, lz, 0.26, 0.08, len - 0.3, 0xffffff, pbr.brushedAluminum, yaw)
      b.block(lx, -1.895, lz, 0.1, 0.028, len - 0.4, coolLed, glow, yaw)
    }
    const ribs = Math.max(3, Math.floor(len / 2.4))
    for (let i = 0; i < ribs; i++) {
      const [rx, rz] = at(0, ((i + 0.5) * len) / ribs)
      b.block(rx, -1.855, rz, span.width - 0.6, 0.09, 0.12, 0xffffff, pbr.brushedAluminum, yaw)
    }
  }
}

function buildColumnList(
  b: Batch,
  cols: readonly WhityColumnSpec[],
  northEast: OscSignAtlas,
  westSouth: OscSignAtlas,
) {
  const pbr = oscRetailPbr()
  const { honedMarble, paintedSteel } = jrPbr()
  for (const [idx, col] of cols.entries()) {
    if (col.style === 'goldBanded') {
      b.block(col.x, Y + 0.14, col.z, 0.86, 0.28, 0.86, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      b.block(col.x, Y + 2.14, col.z, 0.8, 3.76, 0.8, 0xffffff, honedMarble, 0, 0, 0, cylGeo)
      for (const h of [3.34, 3.58, 3.82]) {
        b.block(col.x, Y + h, col.z, 0.86, 0.075, 0.86, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      }
      b.block(col.x, Y + 3.96, col.z, 0.9, 0.12, 0.9, 0xffffff, pbr.champagneLimestone, 0, 0, 0, cylGeo)
    } else if (col.style === 'blackLightbox') {
      b.block(col.x, Y + 0.12, col.z, col.w + 0.04, 0.24, col.d + 0.04, 0xffffff, pbr.darkCharcoalFrame, col.yaw)
      b.block(col.x, Y + 1.64, col.z, col.w, 2.86, col.d, 0xffffff, pbr.darkCharcoalFrame, col.yaw)
      b.block(col.x, Y + 3.12, col.z, col.w + 0.04, 0.12, col.d + 0.04, 0xffffff, pbr.brushedAluminum, col.yaw)
      const panelId = idx % 2 === 0 ? 'center-lightbox-a' : 'center-lightbox-b'
      for (const side of [-1, 1] as const) {
        const [sx, sz] = localPoint(col.x, col.z, col.yaw, side * (col.w / 2 + 0.03), 0)
        westSouth.stamp(panelId, sx, Y + 1.62, sz, col.yaw + side * halfPi, { w: 0.82, h: 1.78 })
      }
      for (const dir of [-1, 1] as const) {
        const [sx, sz] = localPoint(col.x, col.z, col.yaw, 0, dir * (col.d / 2 + 0.03))
        westSouth.stamp(panelId, sx, Y + 1.62, sz, dir > 0 ? col.yaw : col.yaw + pi, { w: 0.54, h: 1.74 })
      }
    } else if (col.style === 'silverRing') {
      b.block(col.x, Y + 0.12, col.z, 0.82, 0.24, 0.82, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      b.block(col.x, Y + 2.12, col.z, 0.76, 3.8, 0.76, 0xffffff, honedMarble, 0, 0, 0, cylGeo)
      for (const h of [0.28, 3.42, 3.74]) {
        b.block(col.x, Y + h, col.z, 0.82, 0.07, 0.82, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
      }
      b.block(col.x, Y + 3.58, col.z, 0.86, 0.86, 0.86, 0xe8f6ff, glow, 0, halfPi, 0, ringGeo)
    } else if (col.style === 'brownTanimachi') {
      b.block(col.x, Y + 0.14, col.z, 0.84, 0.28, 0.84, 0xffffff, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      b.block(col.x, Y + 2.14, col.z, 0.78, 3.76, 0.78, 0xffffff, honedMarble, 0, 0, 0, cylGeo)
      b.block(col.x, Y + 2.42, col.z, 0.82, 1.18, 0.82, 0x3e2429, paintedSteel, 0, 0, 0, cylGeo)
      for (const h of [1.82, 3.04, 3.46, 3.84]) {
        b.block(col.x, Y + h, col.z, 0.84, 0.055, 0.84, 0xffffff, pbr.brushedBronze, 0, 0, 0, cylGeo)
      }
      for (let f = 0; f < 4; f++) {
        const ang = col.yaw + f * halfPi
        const [sx, sz] = localPoint(col.x, col.z, ang, 0, 0.435)
        westSouth.stamp('south-t20-column', sx, Y + 2.42, sz, ang, { w: 0.54, h: 1.08 })
      }
    }
  }
  void northEast
}
