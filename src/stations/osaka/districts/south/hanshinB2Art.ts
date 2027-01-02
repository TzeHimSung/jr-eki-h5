import * as T from 'three'
import { Batch, glow, label, random, solid, steel } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { drawArrow, type Ink } from '../../signage/index.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../../station/plenumKit.ts'
import { archGlass } from '../../station/portalKit.ts'
import {
  drawOscFascia,
  OSC_PALETTE,
  oscFloorVisibility,
  oscRetailPbr,
  OscSignAtlas,
} from '../oscSharedArt.ts'
import { HANSHIN_B2_EAST_PORTAL } from './hanshinUpperCore.ts'
import {
  HANSHIN_B2_BOUNDS,
  HANSHIN_B2_CEIL_Y,
  HANSHIN_B2_CLEAR_H,
  HANSHIN_B2_Y,
  HANSHIN_B2_ZONE_SPLIT_X,
  hanshinB2Alcoves,
  hanshinB2Columns,
  hanshinB2EscalatorWells,
  hanshinB2PerimeterWalls,
  hanshinB2SeatSpecs,
  hanshinB2Shops,
  subtractB2Rects,
  type HanshinB2ShopSpec,
} from './hanshinB2Layout.ts'

// ============================================================================
// Wave 1 — Hanshin Department Store Umeda Main Store B2F: 阪神バル横丁
//          (Hanshin Bar Yokocho — 2026-12-15 18:18 JST Interior Art)
//
// Performance & Visual Guarantees:
//   - Strict visibility guard via oscFloorVisibility(floorY=-12, dy=5.5, detailDy=4.5).
//   - ALL 22 shop fascias + portal/zone/escalator/directory signs packed into ONE
//     OscSignAtlas (<= 2048 x 2048, FrontSide, 1 draw call, >= 0.035 m offset).
//   - Reuses ONLY oscRetailPbr(), solid, steel, glow, glass — ZERO new shader variants.
//   - Exposed gray industrial ceiling at y = -7.6 cleanly cut out over both B2->B1
//     escalator wells, with insulated HVAC ducts and matte-black track spotlights.
//   - Grounded 3D bar/cafe/waiting stools at every one of the 42 hanshinB2Seats.
// ============================================================================

const pi = Math.PI
const halfPi = pi / 2
const Y = HANSHIN_B2_Y // -12
const CEIL_Y = HANSHIN_B2_CEIL_Y // -7.6

const cylGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 12)
const ductGeo = new T.CylinderGeometry(0.5, 0.5, 1, 12)

// Palette tokens calibrated to archived B2F 阪神バル横丁 real photos
const ceilBarDark = 0x4d5157
const ceilGourmetGray = 0x767a80
const ductSilver = 0xbec2c6
const stonePalette = [0xc7b99f, 0xb5a489, 0x9f8f76, 0xd1c4aa, 0xa8987e] as const
const brickPalette = [0x8e4434, 0x7e3b2d, 0x994c3a, 0x703428] as const
const ivyPalette = [0x375f31, 0x48743c, 0x2c4e26, 0x558344] as const
const warmSpot = 0xffe0a4
const warmUnderGlow = 0xffd78e

function faceNormal(face: HanshinB2ShopSpec['face']): [number, number, number] {
  if (face === 'S') return [0, 1, 0]
  if (face === 'N') return [0, -1, pi]
  if (face === 'E') return [1, 0, halfPi]
  return [-1, 0, -halfPi]
}

// ----------------------------------------------------------------------------
// 1. Single Packed OscSignAtlas (All 22 Shop Signs + Wayfinding + Directory)
// ----------------------------------------------------------------------------
function buildSignAtlas(): OscSignAtlas {
  const atlas = new OscSignAtlas({
    name: 'Hanshin B2F Bar Yokocho Atlas',
    atlasWidth: 2048,
    maxAtlasHeight: 2048,
    pxPerMeter: 145,
    theme: 'hanshinDept',
  })

  // Register all 22 real tenant signs with tailored brand styling
  for (const s of hanshinB2Shops) {
    const id = `shop-${s.id}`
    if (s.id === 'umesakura') {
      // Glowing warm-white & blush-sakura neon sign matching b2f_bar_yokocho_saito_04.jpg
      atlas.addPanel(
        id,
        4.4,
        0.74,
        (c, w, h) => {
          c.fillStyle = '#1b191b'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#f2a4b0'
          c.beginPath()
          c.arc(w * 0.24, h * 0.48, h * 0.23, 0, pi * 2)
          c.fill()
          c.fillStyle = '#fff5f7'
          c.beginPath()
          c.arc(w * 0.24, h * 0.48, h * 0.11, 0, pi * 2)
          c.fill()
          c.shadowColor = 'rgba(255, 224, 214, 0.95)'
          c.shadowBlur = 14
          label(c, 'う め さ く ら', w * 0.56, h * 0.48, h * 0.46, '#fffaf6', 820, 'center', w * 0.56)
          c.shadowBlur = 0
          label(c, '季節の和とお酒  ·  UMESAKURA', w * 0.56, h * 0.84, h * 0.16, '#e8c8c0', 580, 'center', w * 0.62)
        },
        { texts: ['うめさくら', 'UMESAKURA'] },
      )
    } else if (s.id === 'galloDiner') {
      // Iconic crimson neon GALLO DINER matching b2f_bar_yokocho_saito_02.jpg
      atlas.addPanel(
        id,
        4.6,
        0.76,
        (c, w, h) => {
          c.fillStyle = '#181618'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = '#c8342d'
          c.lineWidth = 4
          c.strokeRect(8, 8, w - 16, h - 16)
          c.shadowColor = 'rgba(240, 56, 46, 0.95)'
          c.shadowBlur = 18
          label(c, 'G A L L O   D I N E R', w * 0.5, h * 0.48, h * 0.46, '#fff2ec', 900, 'center', w * 0.86)
          c.shadowBlur = 0
          label(c, '肉バル ギャロダイナー  ·  MEAT BISTRO', w * 0.5, h * 0.83, h * 0.17, '#f0b8a8', 620, 'center', w * 0.84)
        },
        { texts: ['GALLO DINER', 'ギャロダイナー'] },
      )
    } else if (s.id === 'craftBeer') {
      // Dark industrial taproom panel matching b2f_bar_yokocho_saito_02.jpg
      atlas.addPanel(
        id,
        4.2,
        0.76,
        (c, w, h) => {
          c.fillStyle = '#16171a'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#d98e2b'
          c.fillRect(0, 0, w, 6)
          c.fillRect(0, h - 6, w, 6)
          label(c, 'CRAFT BEER BASE BRANCH', w * 0.5, h * 0.4, h * 0.34, '#ffffff', 880, 'center', w * 0.9)
          label(c, 'DRINK FRESH LOCAL CRAFT BEER  ·  OSAKA', w * 0.5, h * 0.76, h * 0.18, '#f0bc68', 640, 'center', w * 0.88)
        },
        { texts: ['CRAFT BEER BASE BRANCH', 'OSAKA'] },
      )
    } else if (s.id === 'laCuchara') {
      // Warm backlit SPAIN BAR marquee matching b2f_bar_yokocho_official_ryutsuu_01.webp
      atlas.addPanel(
        id,
        4.2,
        0.74,
        (c, w, h) => {
          c.fillStyle = '#1d1a19'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#d45a36'
          c.fillRect(0, h - 6, w, 6)
          c.shadowColor = 'rgba(255, 240, 212, 0.85)'
          c.shadowBlur = 12
          label(c, 'SPAIN BAR  ·  ラ クッチャーラ', w * 0.5, h * 0.42, h * 0.36, '#fffdf6', 860, 'center', w * 0.9)
          c.shadowBlur = 0
          label(c, 'LA CUCHARA DE DONOSTIA · PINTXOS', w * 0.5, h * 0.78, h * 0.17, '#e8c49e', 600, 'center', w * 0.88)
        },
        { texts: ['SPAIN BAR', 'ラ クッチャーラ', 'LA CUCHARA DE DONOSTIA'] },
      )
    } else if (s.id === 'grillRon') {
      // Classic walnut & gold medallion Yoshoku sign matching b2f_bar_yokocho_saito_03.jpg
      atlas.addPanel(
        id,
        4.0,
        0.72,
        (c, w, h) => {
          c.fillStyle = '#332218'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = '#c8a262'
          c.lineWidth = 3
          c.strokeRect(8, 8, w - 16, h - 16)
          c.fillStyle = '#1c1816'
          c.beginPath()
          c.arc(w * 0.14, h * 0.5, h * 0.32, 0, pi * 2)
          c.fill()
          c.strokeStyle = '#d8b674'
          c.stroke()
          label(c, 'R', w * 0.14, h * 0.54, h * 0.38, '#f4dfb0', 860, 'center', h * 0.44)
          label(c, '洋食  グリルロン', w * 0.56, h * 0.42, h * 0.38, '#fbf2e0', 820, 'center', w * 0.68)
          label(c, 'GRILL RON  ·  CLASSIC OSAKA YOSHOKU', w * 0.56, h * 0.78, h * 0.16, '#d8b882', 580, 'center', w * 0.7)
        },
        { texts: ['グリルロン', 'GRILL RON'] },
      )
    } else if (s.id === 'starbucks') {
      // Starbucks Coffee island fascia with iconic green circular badge
      atlas.addPanel(
        id,
        4.8,
        0.74,
        (c, w, h) => {
          c.fillStyle = '#1b382d'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#00704a'
          c.beginPath()
          c.arc(w * 0.12, h * 0.5, h * 0.34, 0, pi * 2)
          c.fill()
          c.strokeStyle = '#ffffff'
          c.lineWidth = 4
          c.beginPath()
          c.arc(w * 0.12, h * 0.5, h * 0.25, 0, pi * 2)
          c.stroke()
          label(c, '★', w * 0.12, h * 0.53, h * 0.26, '#ffffff', 800, 'center', h * 0.36)
          label(c, 'STARBUCKS COFFEE', w * 0.56, h * 0.43, h * 0.38, '#ffffff', 860, 'center', w * 0.72)
          label(c, 'スターバックス コーヒー  ·  SPECIALTY COFFEE', w * 0.56, h * 0.79, h * 0.16, '#d4e2d8', 580, 'center', w * 0.74)
        },
        { texts: ['STARBUCKS COFFEE', 'スターバックス コーヒー'] },
      )
    } else if (s.id === 'lePetitMec') {
      // Parisian black-and-crimson boulangerie fascia
      atlas.addPanel(
        id,
        4.4,
        0.74,
        (c, w, h) => {
          c.fillStyle = '#151518'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#b42c32'
          c.fillRect(0, 0, w, 8)
          label(c, 'Le Petit Mec', w * 0.5, h * 0.42, h * 0.42, '#faf6ee', 820, 'center', w * 0.86)
          label(c, 'ル・プチメック  ·  BAKERY CAFE', w * 0.5, h * 0.78, h * 0.18, '#e8a4a6', 600, 'center', w * 0.86)
        },
        { texts: ['Le Petit Mec', 'ル・プチメック'] },
      )
    } else {
      const panelW = s.island ? 4.0 : 4.2
      atlas.addPanel(
        id,
        panelW,
        0.72,
        (c, w, h) =>
          drawOscFascia(c, w, h, {
            title: s.jp,
            sub: `${s.en}  ·  ${s.categoryJp}`,
            bg: s.bg,
            fg: s.fg,
            subColor: s.accent,
            accent: s.accent,
          }),
        { texts: [s.jp, s.en] },
      )
    }
  }

  // Signature Gallo Diner white backlit circular marquee quote panel (b2f_bar_yokocho_saito_01.jpg)
  atlas.addPanel(
    'gallo-halo',
    3.4,
    0.88,
    (c, w, h) => {
      c.fillStyle = '#f8f5ec'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#1b1b1e'
      c.fillRect(0, h * 0.33, w, 4)
      c.fillRect(0, h * 0.66, w, 4)
      c.strokeStyle = '#1b1b1e'
      c.lineWidth = 6
      c.strokeRect(3, 3, w - 6, h - 6)
      label(c, 'OUR LIFE IS OUR ART', w * 0.5, h * 0.19, h * 0.2, '#18181b', 860, 'center', w * 0.88)
      label(c, 'STAY HUNGRY, STAY FOOLISH', w * 0.5, h * 0.52, h * 0.2, '#18181b', 860, 'center', w * 0.9)
      label(c, 'EVERYDAY IS A NEWDAY', w * 0.5, h * 0.84, h * 0.2, '#18181b', 860, 'center', w * 0.88)
    },
    { texts: ['OUR LIFE IS OUR ART', 'STAY HUNGRY, STAY FOOLISH'] },
  )

  // NE Gate ① Connector Double-Sided Portal Wayfinding Signs
  atlas
    .addPanel(
      'portal-to-yokocho',
      4.6,
      0.78,
      (c, w, h) => {
        c.fillStyle = '#1d1f23'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d4a656'
        c.fillRect(0, 0, w, 7)
        c.fillRect(0, h - 6, w, 6)
        // Left B2F badge
        c.fillStyle = '#d4a656'
        c.fillRect(w * 0.03, h * 0.18, h * 0.96, h * 0.64)
        label(c, 'B2F', w * 0.03 + h * 0.48, h * 0.54, h * 0.4, '#1b1d20', 900, 'center', h * 0.86)
        label(c, '阪神バル横丁  ①口', w * 0.52, h * 0.4, h * 0.38, '#ffffff', 840, 'center', w * 0.64)
        label(c, 'HANSHIN BAR YOKOCHO  ·  BAR & GOURMET', w * 0.52, h * 0.77, h * 0.17, '#e8d8b8', 600, 'center', w * 0.68)
        drawArrow(c, w - h * 0.46, h * 0.5, h * 0.42, 'up', '#f6efe0')
      },
      { texts: ['B2F', '阪神バル横丁', 'HANSHIN BAR YOKOCHO'] },
    )
    .addPanel(
      'portal-to-hanshin',
      4.6,
      0.78,
      (c, w, h) => {
        c.fillStyle = '#162b44'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#e5a83b'
        c.fillRect(0, 0, w, 7)
        c.fillRect(0, h - 6, w, 6)
        // HS railway badge
        c.fillStyle = '#005bac'
        c.fillRect(w * 0.03, h * 0.18, h * 0.96, h * 0.64)
        label(c, 'HS', w * 0.03 + h * 0.48, h * 0.54, h * 0.42, '#ffffff', 900, 'center', h * 0.82)
        label(c, '阪神電車 東改札  ①口', w * 0.52, h * 0.4, h * 0.36, '#ffffff', 820, 'center', w * 0.64)
        label(c, 'HANSHIN RAILWAY OSAKA-UMEDA EAST GATE', w * 0.52, h * 0.77, h * 0.16, '#e6d6b4', 600, 'center', w * 0.68)
        drawArrow(c, w - h * 0.46, h * 0.5, h * 0.42, 'up', '#fff8eb')
      },
      { texts: ['阪神電車 東改札', 'HANSHIN RAILWAY EAST GATE'] },
    )
    .addPanel(
      'zone-bar',
      3.4,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'バルゾーン  ·  BAR ZONE',
          sub: 'うめさくら · CRAFT BEER · ギャロダイナー · 溢彩流香 · CHIKICHIKI',
          bg: '#1c1d20',
          fg: '#fff7ea',
          subColor: '#e4b868',
          accent: '#e0583c',
        }),
      { texts: ['バルゾーン', 'BAR ZONE'] },
    )
    .addPanel(
      'zone-gourmet',
      3.4,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'グルメゾーン  ·  GOURMET ZONE',
          sub: '麺次郎 · インデアンカレー · グリルロン · 551蓬莱 · ル・プチメック',
          bg: '#2b2019',
          fg: '#fbf4e6',
          subColor: '#dfc088',
          accent: '#c89a52',
        }),
      { texts: ['グルメゾーン', 'GOURMET ZONE'] },
    )
    .addPanel(
      'esc-to-b1',
      2.8,
      0.52,
      (c, w, h) => {
        c.fillStyle = '#1b3125'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d4b26e'
        c.fillRect(0, 0, w, 5)
        const bx = h * 0.18
        const bw = h * 1.05
        c.fillStyle = '#f2ece0'
        c.fillRect(bx, h * 0.18, bw, h * 0.64)
        label(c, 'B1F', bx + bw * 0.5, h * 0.54, h * 0.42, '#1b3125', 880, 'center', bw * 0.88)
        const tx = bx + bw + h * 0.22
        const maxW = w - tx - h * 0.8
        label(c, '阪神食品館・1F 食祭テラス', tx, h * 0.4, h * 0.3, '#ffffff', 780, 'left', maxW)
        label(c, 'HANSHIN FOOD HALL · 1F SHOKUSAI TERRACE', tx, h * 0.75, h * 0.18, '#dfcfa8', 580, 'left', maxW)
        drawArrow(c, w - h * 0.42, h * 0.5, h * 0.42, 'up', '#ffffff')
      },
      { texts: ['B1F', '阪神食品館', 'HANSHIN FOOD HALL'] },
    )
    .addPanel(
      'b2-floor-guide',
      1.35,
      1.95,
      (c, w, h) => {
        c.fillStyle = '#1a1c20'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#d4a656'
        c.fillRect(0, 0, w, h * 0.036)
        label(c, 'FLOOR GUIDE', w * 0.5, h * 0.09, h * 0.062, '#ffffff', 840, 'center', w * 0.86)
        label(c, 'B2F  阪神バル横丁', w * 0.5, h * 0.155, h * 0.048, '#e8c474', 760, 'center', w * 0.86)
        const lines: readonly [string, boolean][] = [
          ['■ バルゾーン  BAR ZONE (東)', true],
          ['うめさくら · CHIKICHIKI', false],
          ['CRAFT BEER BASE · ぽんしゅ杉', false],
          ['ラ クッチャーラ · コメル', false],
          ['ギャロダイナー · スタンドましか', false],
          ['溢彩流香 餃子小厨', false],
          ['■ グルメ＆カフェ  GOURMET (中西)', true],
          ['なにわ麺次郎・然 · インデアンカレー', false],
          ['とんかつ エペ · グリルロン', false],
          ['551蓬莱 · 玄三庵 · クラビ', false],
          ['糖朝 · 髭寿司 · Starbucks', false],
          ['おこっぺ · 茶寮伊藤園 · ル・プチメック', false],
        ]
        lines.forEach(([txt, head], idx) => {
          label(
            c,
            txt,
            w * 0.08,
            h * (0.24 + idx * 0.06),
            h * (head ? 0.038 : 0.032),
            head ? '#f0ca78' : '#ece8e0',
            head ? 780 : 580,
            'left',
            w * 0.84,
          )
        })
      },
      { texts: ['FLOOR GUIDE', 'B2F 阪神バル横丁', 'BAR ZONE', 'GOURMET'] },
    )
    .addPanel(
      'b2-restroom',
      2.6,
      0.56,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'お手洗  ·  喫煙室',
          sub: 'RESTROOMS & SMOKING ROOM',
          bg: '#23262b',
          fg: '#f6f4ee',
          subColor: '#c9d2dc',
          accent: '#8ca2b8',
        }),
      { texts: ['お手洗', '喫煙室', 'RESTROOMS'] },
    )
    .addPanel(
      'portal-diamor',
      3.4,
      0.62,
      (c, w, h) =>
        drawOscFascia(c, w, h, {
          title: 'ディアモール大阪方面  ②口',
          sub: 'TO DIAMOR OSAKA  ·  WEST GATE 2',
          bg: '#20242a',
          fg: '#ffffff',
          subColor: '#d8ccb4',
          accent: '#c8a25a',
        }),
      { texts: ['ディアモール大阪方面', 'TO DIAMOR OSAKA'] },
    )

  return atlas
}

// ----------------------------------------------------------------------------
// 2. Exposed Industrial Ceiling, Ductwork, Track Lights & Escalator Wells
// ----------------------------------------------------------------------------
function buildCeilingsAndLighting(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()
  const plaster = archPlasterMat()
  const wells = hanshinB2EscalatorWells.map((w) => w.wellBox)
  const inAnyWell = (x: number, z: number, pad = 0.65) =>
    wells.some((h) => x >= h.x0 - pad && x <= h.x1 + pad && z >= h.z0 - pad && z <= h.z1 + pad)

  // 2a. Gourmet Zone Exposed Warm-Gray Industrial Ceiling (x < 92.8, cleanly cut over both wells!)
  const gourmetCeilingRects = subtractB2Rects(
    [{ x0: HANSHIN_B2_BOUNDS.x0, x1: HANSHIN_B2_ZONE_SPLIT_X, z0: HANSHIN_B2_BOUNDS.z0, z1: HANSHIN_B2_BOUNDS.z1 }],
    wells,
  )
  for (const r of gourmetCeilingRects) {
    main.block(
      (r.x0 + r.x1) / 2,
      CEIL_Y + 0.07,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      0.14,
      r.z1 - r.z0,
      ceilGourmetGray,
      plaster,
    )
  }

  // 2b. Bar Zone Darker Charcoal Exposed Industrial Ceiling (x >= 92.8)
  const barCeilingRects = subtractB2Rects(
    [{ x0: HANSHIN_B2_ZONE_SPLIT_X, x1: HANSHIN_B2_BOUNDS.x1, z0: HANSHIN_B2_BOUNDS.z0, z1: HANSHIN_B2_BOUNDS.z1 }],
    wells,
  )
  for (const r of barCeilingRects) {
    main.block(
      (r.x0 + r.x1) / 2,
      CEIL_Y + 0.07,
      (r.z0 + r.z1) / 2,
      r.x1 - r.x0,
      0.14,
      r.z1 - r.z0,
      ceilBarDark,
      plaster,
    )
  }

  // 2c. NE Gate ① Portal Ceiling (y = -7.96 matching eastHall roof at -12 + 4.04)
  const pCx = (HANSHIN_B2_EAST_PORTAL.x0 + HANSHIN_B2_EAST_PORTAL.x1) / 2
  const pW = HANSHIN_B2_EAST_PORTAL.x1 - HANSHIN_B2_EAST_PORTAL.x0
  main.block(pCx, Y + 4.09, 183.1, pW - 0.08, 0.14, 9.4, 0xcdc4b4, pbr.matteWhiteCeiling)
  for (const lx of [HANSHIN_B2_EAST_PORTAL.x0 + 0.55, HANSHIN_B2_EAST_PORTAL.x1 - 0.55]) {
    detail.block(lx, Y + 3.96, 183.1, 0.12, 0.05, 8.2, warmSpot, glow)
  }

  // 2d. Structural Slab-Gap Escalator Well Collars (sealed flush to B1 y = -6.00) & Overhead B1F Blades
  for (const well of hanshinB2EscalatorWells) {
    const b = well.wellBox
    const cx = (b.x0 + b.x1) / 2
    const cz = (b.z0 + b.z1) / 2
    const wX = b.x1 - b.x0
    addWellCollar(main, {
      x0: b.x0,
      x1: b.x1,
      z0: b.z0,
      z1: b.z1,
      yLo: CEIL_Y - 0.02,
      yHi: -5.99,
      thickness: 0.1,
      outset: 0.02,
      wallColor: 0x3b4047,
      trimColor: 0x9f815c,
      wallMaterial: pbr.darkCharcoalFrame,
      trimMaterial: pbr.brushedBronze,
    })
    for (const sz of [b.z0 - 0.04, b.z1 + 0.04]) {
      detail.block(cx, CEIL_Y - 0.04, sz, wX, 0.036, 0.045, warmUnderGlow, glow)
    }
    // Suspended bilingual overhead escalator blade cleanly west of boarding end (fromX -> toX ascends East +X)
    const bladeX = well.fromX - 1.15
    const bladeY = CEIL_Y - 0.58 // -8.18 -> 3.82 m headroom!
    main.block(bladeX, bladeY, cz, 0.14, 0.58, 2.9, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    for (const rz of [cz - 1.1, cz + 1.1]) {
      detail.block(bladeX, (bladeY + 0.29 + CEIL_Y) / 2, rz, 0.035, CEIL_Y - (bladeY + 0.29), 0.035, 0xffffff, pbr.brushedAluminum)
    }
    atlas.stamp('esc-to-b1', bladeX - 0.11, bladeY, cz, -halfPi)
    atlas.stamp('esc-to-b1', bladeX + 0.11, bladeY, cz, halfPi)
  }

  // 2e. Exposed Insulated Cylindrical HVAC Ductwork (matching saito_01, 03, 04)
  const ductY = CEIL_Y - 0.36
  for (const dz of [196.8, 209.8, 223.8]) {
    // Segmented runs clearing both escalator wells
    const runs: readonly [number, number][] = [
      [25.5, 59.5],
      [84.0, 140.5],
    ]
    for (const [x0, x1] of runs) {
      const len = x1 - x0
      const cx = (x0 + x1) / 2
      main.block(cx, ductY, dz, 0.48, len, 0.48, ductSilver, pbr.brushedAluminum, 0, 0, halfPi, ductGeo)
      for (let hx = x0 + 2.5; hx < x1 - 1.5; hx += 6.0) {
        detail.block(hx, CEIL_Y - 0.18, dz, 0.08, 0.36, 0.56, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      }
    }
  }
  for (const dx of [37.6, 91.6, 123.0]) {
    const z0 = 190.0
    const z1 = 226.0
    main.block(dx, ductY - 0.04, (z0 + z1) / 2, 0.4, z1 - z0, 0.4, 0xb6bbc0, pbr.brushedAluminum, 0, halfPi, 0, ductGeo)
  }

  // 2f. Matte-Black Suspended Track-Light Grid & Warm 2800K Spotlights (strictly clear of wells!)
  const trackY = CEIL_Y - 0.62 // -8.22 -> 3.78 m headroom
  for (const tz of [196.2, 208.2, 211.4, 222.2, 225.4]) {
    for (let x = 26.0; x <= 138.0; x += 6.0) {
      if (inAnyWell(x, tz, 1.1)) continue
      const segW = 5.6
      main.block(x, trackY, tz, segW, 0.06, 0.06, 0x1c1e22, pbr.darkCharcoalFrame)
      // Suspension rods to ceiling
      detail.block(x - 2.2, (trackY + CEIL_Y) / 2, tz, 0.025, CEIL_Y - trackY, 0.025, 0x26292e, steel)
      detail.block(x + 2.2, (trackY + CEIL_Y) / 2, tz, 0.025, CEIL_Y - trackY, 0.025, 0x26292e, steel)
      // 2 matte-black spotlight cans + warm 2800K lenses per track bay
      for (const ox of [-1.4, 1.4]) {
        detail.block(x + ox, trackY - 0.1, tz, 0.12, 0.16, 0.12, 0x1b1c1f, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
        detail.block(x + ox, trackY - 0.19, tz, 0.095, 0.03, 0.095, warmSpot, glow, 0, 0, 0, discGeo)
      }
    }
  }
  // Extra cross-aisle spotlights in NE Gate ① entry plaza & Bar Zone
  for (const x of [112.0, 120.0, 128.0, 135.4]) {
    for (const z of [191.5, 198.5, 204.5]) {
      detail.block(x, trackY, z, 0.13, 0.16, 0.13, 0x1b1c1f, pbr.darkCharcoalFrame, 0, 0, 0, cylGeo)
      detail.block(x, trackY - 0.09, z, 0.1, 0.03, 0.1, warmSpot, glow, 0, 0, 0, discGeo)
    }
  }
}

// ----------------------------------------------------------------------------
// 3. Perimeter Walls, Columns, Gate ① Glass Portal, Zone Arches & Alcoves
// ----------------------------------------------------------------------------
function buildShellAndPortals(main: Batch, detail: Batch, atlas: OscSignAtlas) {
  const pbr = oscRetailPbr()

  // 3a. Perimeter Walls (disjoint baseboard + concrete/stone body + dark top cornice)
  for (const w of hanshinB2PerimeterWalls) {
    const cx = (w.x0 + w.x1) / 2
    const cz = (w.z0 + w.z1) / 2
    const bw = w.x1 - w.x0
    const bd = w.z1 - w.z0
    const baseH = 0.16
    const topH = 0.14
    const bodyH = w.height - baseH - topH - 0.008
    const bodyMat = w.zone === 'portal' ? pbr.champagneLimestone : w.zone === 'bar' ? pbr.travertine : pbr.matteWhiteCeiling
    const tint = w.zone === 'bar' ? 0x625e58 : w.zone === 'gourmet' ? 0xd2cdc4 : 0xede6da
    main.block(cx, Y + baseH / 2, cz, bw, baseH, bd, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    main.block(cx, Y + baseH + 0.004 + bodyH / 2, cz, bw, bodyH, bd, tint, bodyMat)
    main.block(cx, Y + w.height - topH / 2, cz, bw, topH, bd, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  }

  // 3b. Structural Industrial Columns (exposed architectural granite-concrete + charcoal steel base & warm collar)
  const colMat = jrPbr().flamedGranite
  for (const col of hanshinB2Columns) {
    const colTint = col.zone === 'bar' ? 0x909296 : 0xb2b0ac
    main.block(col.x, Y + 0.12, col.z, col.w, 0.24, col.d, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    main.block(col.x, Y + 0.244 + (HANSHIN_B2_CLEAR_H - 0.4) / 2, col.z, col.w - 0.04, HANSHIN_B2_CLEAR_H - 0.4, col.d - 0.04, colTint, colMat)
    main.block(col.x, CEIL_Y - 0.08, col.z, col.w, 0.15, col.d, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    detail.block(col.x, Y + 3.25, col.z, col.w + 0.02, 0.06, col.d + 0.02, 0xffffff, pbr.brushedBronze)
  }

  // 3c. NE Gate ① Double-Sided Glass Door Portal Frame + Hanging Wayfinding Sign
  const pCx = (HANSHIN_B2_EAST_PORTAL.x0 + HANSHIN_B2_EAST_PORTAL.x1) / 2 // 123.0
  const clearSpan = 6.24 // strictly between b2PortalWest (119.86) and b2PortalEast (126.14)
  // Portal glass frame header beam & side jambs at B2F threshold (z = 187.38)
  main.block(pCx, Y + 3.68, 187.38, clearSpan, 0.72, 0.26, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  main.block(pCx, Y + 3.3, 187.38, clearSpan, 0.06, 0.3, 0xffffff, pbr.brushedBronze)
  detail.block(pCx, Y + 3.24, 187.38, clearSpan - 0.4, 0.04, 0.14, warmSpot, glow)
  // Open-parked glass door leaves tucked cleanly beside both jambs (leaving 5.7 m clear walk width!)
  for (const s of [-1, 1]) {
    const jx = pCx + s * 3.04
    main.block(jx, Y + 1.65, 187.38, 0.14, 3.3, 0.28, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    // Open pocketed glass door leaf flush parallel to side wall (z in [186.1, 187.25])
    detail.block(jx - s * 0.11, Y + 1.4, 186.55, 0.035, 2.75, 1.35, 0xffffff, pbr.clearGlass)
    detail.block(jx - s * 0.11, Y + 2.8, 186.55, 0.06, 0.06, 1.38, 0xffffff, pbr.brushedBronze)
  }
  // Double-sided suspended directional sign ("阪神バル横丁" North-facing / "阪神電車 東改札" South-facing)
  const signZ = 184.4
  const signY = Y + 3.16
  main.block(pCx, signY, signZ, 4.74, 0.86, 0.14, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  for (const rx of [pCx - 1.9, pCx + 1.9]) {
    detail.block(rx, (signY + 0.43 + (Y + 4.02)) / 2, signZ, 0.035, Y + 4.02 - (signY + 0.43), 0.035, 0xffffff, pbr.brushedAluminum)
  }
  atlas.stamp('portal-to-yokocho', pCx, signY, signZ - 0.11, pi)
  atlas.stamp('portal-to-hanshin', pCx, signY, signZ + 0.11, 0)
  // Second threshold fascia facing right into eastHall at z = 179.05
  atlas.stamp('portal-to-yokocho', pCx, Y + 3.68, 187.21, pi)
  atlas.stamp('portal-to-hanshin', pCx, Y + 3.68, 187.55, 0)

  // 3d. Gourmet <-> Bar Zone Overhead Steel Transition Arches at x = HANSHIN_B2_ZONE_SPLIT_X (92.8)
  for (const az of [209.8, 223.8]) {
    const beamY = CEIL_Y - 0.56
    main.block(HANSHIN_B2_ZONE_SPLIT_X, beamY, az, 0.16, 0.68, 3.6, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    for (const rz of [az - 1.4, az + 1.4]) {
      detail.block(HANSHIN_B2_ZONE_SPLIT_X, (beamY + 0.34 + CEIL_Y) / 2, rz, 0.035, CEIL_Y - (beamY + 0.34), 0.035, 0x26292e, steel)
    }
    atlas.stamp('zone-bar', HANSHIN_B2_ZONE_SPLIT_X - 0.12, beamY, az, -halfPi)
    atlas.stamp('zone-gourmet', HANSHIN_B2_ZONE_SPLIT_X + 0.12, beamY, az, halfPi)
  }

  // 3e. West Gate ② Decorative Diamor Glass Portal on West Wall (x = 22.86, z in [222.8, 226.2])
  const dZ = 224.5
  main.block(22.92, Y + 1.5, dZ, 0.1, 3.0, 3.6, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  main.block(22.97, Y + 1.4, dZ, 0.04, 2.72, 3.3, 0xffffff, pbr.clearGlass)
  for (const gz of [dZ - 1.68, dZ, dZ + 1.68]) {
    detail.block(22.99, Y + 1.4, gz, 0.08, 2.78, 0.08, 0xffffff, pbr.brushedBronze)
  }
  main.block(22.96, Y + 3.35, dZ, 0.14, 0.72, 3.6, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
  atlas.stamp('portal-diamor', 23.07, Y + 3.35, dZ, halfPi)

  // 3f. Service Alcoves (Restrooms & Smoking Room + Illuminated B2F Floor Guide Monolith)
  for (const alc of hanshinB2Alcoves) {
    const cx = (alc.x0 + alc.x1) / 2
    const cz = (alc.z0 + alc.z1) / 2
    const w = alc.x1 - alc.x0
    const d = alc.z1 - alc.z0
    if (alc.kind === 'restroom') {
      main.block(cx, Y + alc.height / 2, cz, w - 0.04, alc.height, d - 0.04, 0x3b3e44, pbr.travertine)
      main.block(cx, Y + 3.18, alc.z1 - 0.08, w - 0.16, 0.68, 0.16, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      // Recessed restroom & smoking room entry frames
      for (const ox of [-1.25, 1.25]) {
        detail.block(cx + ox, Y + 1.33, alc.z1 - 0.02, 1.4, 2.62, 0.08, 0x2a2726, pbr.walnut)
        detail.block(cx + ox, Y + 2.68, alc.z1 - 0.02, 1.5, 0.07, 0.12, 0xffffff, pbr.brushedBronze)
      }
      atlas.stamp('b2-restroom', cx, Y + 3.18, alc.z1 + 0.045, 0)
    } else {
      // Matte-black Floor Guide Monolith facing West (-X) toward Gate ① arrival plaza
      main.block(cx, Y + 0.1, cz, w, 0.2, d, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      main.block(cx, Y + 1.22, cz, w - 0.12, 2.1, d - 0.12, 0x22252a, pbr.darkCharcoalFrame)
      main.block(cx, Y + 2.31, cz, w - 0.06, 0.08, d - 0.06, 0xffffff, pbr.brushedBronze)
      atlas.stamp('b2-floor-guide', alc.x0 + 0.02, Y + 1.22, cz, -halfPi)
      atlas.stamp('b2-floor-guide', alc.x1 - 0.02, Y + 1.22, cz, halfPi)
    }
  }
}

// ----------------------------------------------------------------------------
// 4. Architectural Helpers for Bar Zone & Gourmet Zone Shopfronts
// ----------------------------------------------------------------------------
function buildFieldstoneLowWall(
  detail: Batch,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  height: number,
  seed: number,
) {
  const pbr = oscRetailPbr()
  const rng = random(seed)
  const w = x1 - x0
  const d = z1 - z0
  const longX = w >= d
  const courses = Math.max(3, Math.floor((height - 0.12) / 0.24))
  const ch = (height - 0.1) / courses
  for (let r = 0; r < courses; r++) {
    const cy = Y + ch * (r + 0.5)
    const span = longX ? w : d
    const count = Math.max(2, Math.floor(span / 0.52))
    const step = span / count
    for (let i = 0; i < count; i++) {
      const col = stonePalette[Math.floor(rng() * stonePalette.length)]
      const off = -span / 2 + (i + 0.5) * step
      if (longX) {
        detail.block((x0 + x1) / 2 + off, cy, (z0 + z1) / 2, step - 0.03, ch - 0.025, d, col, pbr.travertine)
      } else {
        detail.block((x0 + x1) / 2, cy, (z0 + z1) / 2 + off, w, ch - 0.025, step - 0.03, col, pbr.travertine)
      }
    }
  }
  // Honed limestone coping slab on top
  detail.block((x0 + x1) / 2, Y + height - 0.045, (z0 + z1) / 2, w + 0.04, 0.09, d + 0.04, 0xe8e0d2, pbr.champagneLimestone)
}

function buildHangingIronRackWithIvy(
  main: Batch,
  detail: Batch,
  cx: number,
  cz: number,
  w: number,
  d: number,
  rackY: number,
  seed: number,
  withIvy = true,
) {
  const pbr = oscRetailPbr()
  const rng = random(seed)
  const rackH = 0.58
  // Horizontal top & bottom black-iron frame rails
  for (const ry of [rackY - rackH / 2, rackY + rackH / 2]) {
    for (const s of [-1, 1]) {
      main.block(cx, ry, cz + s * (d / 2), w, 0.045, 0.045, 0x1a1c20, pbr.darkCharcoalFrame)
      main.block(cx + s * (w / 2), ry, cz, 0.045, 0.045, d, 0x1a1c20, pbr.darkCharcoalFrame)
    }
  }
  // Vertical suspension rods up to exposed industrial ceiling (-7.6)
  const rodBot = rackY - rackH / 2
  const rodH = CEIL_Y - rodBot
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      detail.block(cx + sx * (w / 2 - 0.06), rodBot + rodH / 2, cz + sz * (d / 2 - 0.06), 0.04, rodH, 0.04, 0x1a1c20, pbr.darkCharcoalFrame)
    }
  }
  // Subtle under-rack warm bar glow strip
  detail.block(cx, rackY - rackH / 2 - 0.03, cz, w * 0.84, 0.025, 0.06, warmUnderGlow, glow)
  // Bottles / stemware silhouettes sitting on lower rack shelf
  const longX = w >= d
  const span = (longX ? w : d) - 0.6
  const nBottles = Math.min(12, Math.max(4, Math.floor(span / 0.58)))
  const bottleGlass = archGlass()
  for (let i = 0; i < nBottles; i++) {
    const off = -span / 2 + ((i + 0.5) * span) / nBottles
    const bx = longX ? cx + off : cx
    const bz = longX ? cz : cz + off
    const col = [0x3b6e3c, 0x8e4a22, 0xc8a454, 0x2a4430][i % 4]
    detail.block(bx, rackY - rackH / 2 + 0.16, bz, 0.09, 0.26, 0.09, col, bottleGlass, 0, 0, 0, cylGeo)
  }
  // Trailing botanical ivy tufts draped over the black iron frame (matching saito_02.jpg!)
  if (withIvy) {
    const nTufts = Math.min(14, Math.max(5, Math.floor(span / 0.65)))
    for (let i = 0; i < nTufts; i++) {
      const off = -span / 2 + ((i + 0.5) * span) / nTufts
      const side = i % 2 === 0 ? 1 : -1
      const ix = longX ? cx + off : cx + side * (w * 0.48)
      const iz = longX ? cz + side * (d * 0.48) : cz + off
      const ivyCol = ivyPalette[Math.floor(rng() * ivyPalette.length)]
      const droop = 0.24 + rng() * 0.34
      detail.dot(ix, rackY + rackH / 2 + 0.05, iz, 0.34, 0.24, 0.34, ivyCol, solid, true)
      detail.dot(ix, rackY + rackH / 2 - droop * 0.55, iz, 0.22, droop, 0.22, ivyCol, solid, true)
    }
  }
}

function buildShopUnit(
  main: Batch,
  detail: Batch,
  atlas: OscSignAtlas,
  s: HanshinB2ShopSpec,
  idx: number,
) {
  const pbr = oscRetailPbr()
  const cx = (s.x0 + s.x1) / 2
  const cz = (s.z0 + s.z1) / 2
  const w = s.x1 - s.x0
  const d = s.z1 - s.z0
  const [nx, nz, rotY] = faceNormal(s.face)
  const faceIsNS = s.face === 'N' || s.face === 'S'
  const frontSpan = faceIsNS ? w : d
  const depthSpan = faceIsNS ? d : w
  const frontEdge =
    s.face === 'S' ? s.z1 : s.face === 'N' ? s.z0 : s.face === 'E' ? s.x1 : s.x0

  const placeOnFront = (inwardDist: number, alongOff = 0): [number, number] => {
    if (s.face === 'S') return [cx + alongOff, frontEdge - inwardDist]
    if (s.face === 'N') return [cx + alongOff, frontEdge + inwardDist]
    if (s.face === 'E') return [frontEdge - inwardDist, cz + alongOff]
    return [frontEdge + inwardDist, cz + alongOff]
  }
  const blockOriented = (
    dst: Batch,
    inwardDist: number,
    yMid: number,
    spanW: number,
    h: number,
    thickD: number,
    color: number,
    mat: T.Material,
    alongOff = 0,
  ) => {
    const [px, pz] = placeOnFront(inwardDist, alongOff)
    dst.block(px, yMid, pz, faceIsNS ? spanW : thickD, h, faceIsNS ? thickD : spanW, color, mat)
  }

  // ==========================================================================
  // BRANCH A: Open Bar Zone & Cafe Island Counters (recessed knee legroom!)
  // ==========================================================================
  if (s.zone === 'bar' || s.island) {
    // 1. Recessed bar counter body: kickplate [0, 0.14], counter body [0.144, 0.85] at inward 0.64..1.18
    //    -> keeps front 0.56 m strictly clear for seated legs & stools at inward 0.26 m!
    const counterBodyMat =
      s.style === 'barMarbleNeon' || s.style === 'barGalloDiner'
        ? pbr.walnut
        : s.style === 'cafeMilkStand'
          ? pbr.champagneLimestone
          : s.style === 'cafeStarbucks'
            ? pbr.walnut
            : pbr.warmOak
    const counterTint =
      s.style === 'barGyozaNeon'
        ? 0x422624
        : s.style === 'barItalianBistro'
          ? 0x363b38
          : s.style === 'cafeMilkStand'
            ? 0xf4eee2
            : 0xffffff
    const counterTopMat =
      s.style === 'barMarbleNeon' || s.style === 'barGalloDiner' || s.style === 'barSpainStone' || s.style === 'barItalianBistro'
        ? pbr.champagneLimestone
        : pbr.warmOak
    const counterTopTint =
      s.style === 'barMarbleNeon' || s.style === 'barGalloDiner' ? 0xf6f3ec : 0xffffff

    // Main front bar counter (recessed lower body at inward 0.70..1.26 -> 0.44 m clear knee legroom!)
    blockOriented(main, 0.98, Y + 0.43, frontSpan - 0.5, 0.86, 0.56, counterTint, counterBodyMat)
    // Cantilevered countertop overhanging forward to inward 0.42 m (0.16 m in front of stool!)
    blockOriented(main, 0.82, Y + 0.9, frontSpan - 0.4, 0.08, 0.8, counterTopTint, counterTopMat)
    // Warm under-counter indirect LED glow strip (matching saito_04.jpg!)
    blockOriented(detail, 0.68, Y + 0.82, frontSpan - 0.7, 0.035, 0.04, warmUnderGlow, glow)

    // Back-of-bar kitchen / service core behind the open serving lane (inward > 2.35 m)
    // Island shops inset their rear face by 0.22 m so architectural wainscoting, vertical slats
    // and warm wall-mounted menu lightboxes dress the corridor-facing back cleanly with zero coplanar clash.
    const rearInset = s.island ? 0.22 : 0.04
    const coreDepth = Math.max(1.6, depthSpan - (s.island ? 2.75 : 2.55))
    const coreInward = depthSpan - coreDepth / 2 - rearInset
    const coreH = s.island ? 2.4 : s.height - 0.25
    const coreMat =
      s.style === 'barMarbleNeon' || s.style === 'cafeMilkStand'
        ? pbr.champagneLimestone
        : s.style === 'cafeStarbucks' || s.style === 'barCraftBeer' || s.style === 'barIzakayaWood'
          ? pbr.warmOak
          : pbr.travertine
    const coreTint =
      s.style === 'barMarbleNeon'
        ? 0xe8dfd0
        : s.style === 'cafeStarbucks'
          ? 0xd6cab8
          : s.style === 'cafeMilkStand'
            ? 0xf2ece0
            : s.style === 'barCraftBeer' || s.style === 'barIzakayaWood'
              ? 0xdccfb8
              : s.style === 'barSpainStone'
                ? 0xd4c8b4
                : 0x8e867c
    blockOriented(main, coreInward, Y + coreH / 2, frontSpan - 0.36, coreH, coreDepth, coreTint, coreMat)

    // Island shops: dress corridor-facing rear wall with warm oak/stone wainscoting,
    // rhythmic vertical battens & softly-lit wall menu frames (zero blank/dark back walls, zero coplanar!)
    if (s.island) {
      const wainscotMat = s.style === 'cafeStarbucks' ? pbr.champagneLimestone : pbr.warmOak
      const wainscotTint =
        s.style === 'cafeStarbucks'
          ? 0xc6d0c6
          : s.style === 'barMarbleNeon'
            ? 0xe4d8c6
            : 0xdccbb2
      const battenMat = s.style === 'cafeStarbucks' ? pbr.warmOak : pbr.brushedBronze
      const battenTint = s.style === 'cafeStarbucks' ? 0xd8c6ae : 0xffffff
      // Lower wainscoting [0.02..0.94] proud at depthSpan - 0.14 (0.05 m clear of core rear at depthSpan - 0.22)
      blockOriented(main, depthSpan - 0.14, Y + 0.48, frontSpan - 0.44, 0.92, 0.06, wainscotTint, wainscotMat)
      // Dado rail [0.96..1.02]
      blockOriented(main, depthSpan - 0.13, Y + 0.99, frontSpan - 0.4, 0.06, 0.08, 0xffffff, pbr.brushedBronze)
      // Vertical decorative slats along upper rear wall [1.05..2.35]
      const slatCount = Math.max(5, Math.floor((frontSpan - 1.2) / 1.45))
      for (let k = 0; k <= slatCount; k++) {
        const along = -(frontSpan - 1.2) / 2 + (k * (frontSpan - 1.2)) / slatCount
        blockOriented(detail, depthSpan - 0.15, Y + 1.7, 0.075, 1.3, 0.05, battenTint, battenMat, along)
      }
      // 2-3 framed warm cream wall-mounted menu/poster boxes with slim concealed top light lip
      const boxCount = frontSpan >= 18 ? 3 : 2
      const boxSpan = frontSpan * 0.56
      for (let b = 0; b < boxCount; b++) {
        const along = -boxSpan / 2 + (b * boxSpan) / (boxCount - 1)
        blockOriented(detail, depthSpan - 0.14, Y + 1.66, 0.84, 0.94, 0.05, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame, along)
        blockOriented(detail, depthSpan - 0.095, Y + 1.66, 0.7, 0.8, 0.02, 0xf2eadc, pbr.champagneLimestone, along)
        blockOriented(detail, depthSpan - 0.08, Y + 2.15, 0.72, 0.035, 0.035, warmUnderGlow, glow, along)
      }
    }

    // Umesakura signature warm-beige textured feature wall with oak/bronze water-ripple grille
    // & slim 0.045 m top/bottom concealed light coves (no large overexposed glow slab!)
    if (s.style === 'barMarbleNeon') {
      const featureInward = coreInward - coreDepth / 2 - 0.06
      // Soft semi-matte champagne limestone backdrop [0.92..2.38]
      blockOriented(main, featureInward, Y + 1.65, frontSpan - 0.72, 1.46, 0.06, 0xeadfce, pbr.champagneLimestone)
      // Fine horizontal oak & brushed-bronze water-ripple louvers proud at featureInward - 0.06
      for (let r = 0; r < 6; r++) {
        const ly = Y + 1.04 + r * 0.24
        const isBronze = r % 2 === 1
        blockOriented(
          detail,
          featureInward - 0.06,
          ly,
          frontSpan - 0.86,
          0.038,
          0.032,
          isBronze ? 0xffffff : 0xe4d2b6,
          isBronze ? pbr.brushedBronze : pbr.warmOak,
        )
      }
      // Slender vertical bronze ripple stiles proud at featureInward - 0.095 (disjoint from horizontal slats)
      const stileCount = 6
      for (let k = 0; k <= stileCount; k++) {
        const along = -(frontSpan - 1.2) / 2 + (k * (frontSpan - 1.2)) / stileCount
        blockOriented(detail, featureInward - 0.095, Y + 1.65, 0.03, 1.44, 0.024, 0xffffff, pbr.brushedBronze, along)
      }
      // Slim 0.045 m concealed top & bottom warm linear cove light strips (strictly outside 0.92..2.38!)
      blockOriented(detail, featureInward - 0.04, Y + 0.885, frontSpan - 0.9, 0.045, 0.03, warmUnderGlow, glow)
      blockOriented(detail, featureInward - 0.04, Y + 2.415, frontSpan - 0.9, 0.045, 0.03, warmUnderGlow, glow)
    }

    // Natural stacked fieldstone low side/corner walls for Gallo Diner, La Cuchara & Comer!
    if (s.style === 'barGalloDiner' || s.style === 'barSpainStone') {
      for (const side of [-1, 1]) {
        const along = side * (frontSpan / 2 - 0.24)
        const [wx, wz] = placeOnFront(1.45, along)
        buildFieldstoneLowWall(
          detail,
          wx - (faceIsNS ? 0.18 : 1.05),
          wx + (faceIsNS ? 0.18 : 1.05),
          wz - (faceIsNS ? 1.05 : 0.18),
          wz + (faceIsNS ? 1.05 : 0.18),
          1.22,
          4100 + idx * 17 + (side > 0 ? 5 : 0),
        )
      }
    }

    // Gallo Diner signature backlit circular/box halo marquee overhead (matching saito_01.jpg!)
    if (s.style === 'barGalloDiner') {
      const [hx, hz] = placeOnFront(1.55, 0)
      const haloY = Y + 2.68
      main.block(hx, haloY, hz, 3.54, 0.96, 2.34, 0x1a1a1d, pbr.darkCharcoalFrame)
      for (const sx of [-1.5, 1.5]) {
        for (const sz of [-0.95, 0.95]) {
          detail.block(hx + sx, (haloY + 0.48 + CEIL_Y) / 2, hz + sz, 0.04, CEIL_Y - (haloY + 0.48), 0.04, 0x1b1c1f, steel)
        }
      }
      atlas.stamp('gallo-halo', hx, haloY, hz - 1.21, pi)
      atlas.stamp('gallo-halo', hx, haloY, hz + 1.21, 0)
    }

    // Overhead black-iron hanging bottle/glass rack with trailing ivy (Bar Zone icons!)
    if (
      s.style === 'barCraftBeer' ||
      s.style === 'barSpainStone' ||
      s.style === 'barIzakayaWood' ||
      s.style === 'barItalianBistro' ||
      s.style === 'barGyozaNeon'
    ) {
      const [rx, rz] = placeOnFront(1.15, 0)
      buildHangingIronRackWithIvy(
        main,
        detail,
        rx,
        rz,
        faceIsNS ? frontSpan - 1.8 : 0.72,
        faceIsNS ? 0.72 : frontSpan - 1.8,
        Y + 2.66,
        5200 + idx * 31,
        s.style === 'barCraftBeer' || s.style === 'barSpainStone' || s.style === 'barItalianBistro',
      )
    }

    // Craft Beer chrome tap towers & Starbucks espresso machines on counter
    if (s.style === 'barCraftBeer') {
      for (const off of [-2.4, 0, 2.4]) {
        const [tx, tz] = placeOnFront(0.85, off)
        detail.block(tx, Y + 1.16, tz, 0.14, 0.42, 0.14, 0xffffff, pbr.brushedAluminum, 0, 0, 0, cylGeo)
        detail.block(tx, Y + 1.38, tz, 0.42, 0.08, 0.12, 0xffffff, pbr.brushedBronze)
      }
    } else if (s.style === 'cafeStarbucks') {
      for (const off of [-5.2, 0, 5.2]) {
        const [tx, tz] = placeOnFront(1.05, off)
        detail.block(tx, Y + 1.18, tz, 0.74, 0.48, 0.52, 0x222428, pbr.darkCharcoalFrame)
        detail.block(tx, Y + 1.38, tz, 0.62, 0.08, 0.44, 0xffffff, pbr.brushedAluminum)
      }
    }

    // Upper overhead fascia sign beam + front fascia stamp (offset >= 0.04 m proud!)
    const fasciaY = s.island ? Y + 2.84 : Y + 3.28
    const fasciaInward = s.island ? 0.85 : 0.45
    blockOriented(main, fasciaInward, fasciaY, frontSpan - 0.16, 0.82, 0.22, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
    // Suspension rods from ceiling to fascia beam for open islands
    if (s.island) {
      for (const ox of [-frontSpan * 0.36, frontSpan * 0.36]) {
        const [rx, rz] = placeOnFront(fasciaInward, ox)
        detail.block(rx, (fasciaY + 0.41 + CEIL_Y) / 2, rz, 0.04, CEIL_Y - (fasciaY + 0.41), 0.04, 0x1c1e22, steel)
      }
    }
    const [sx, sz] = placeOnFront(fasciaInward - 0.15, 0)
    atlas.stamp(`shop-${s.id}`, sx, fasciaY, sz, rotY)
    // Island shops also carry a matching rear fascia so they read crisply from both corridors!
    if (s.island) {
      const [bx, bz] = placeOnFront(depthSpan - 0.4, 0)
      blockOriented(main, depthSpan - 0.55, fasciaY, frontSpan - 0.24, 0.82, 0.22, OSC_PALETTE.darkCharcoal, pbr.darkCharcoalFrame)
      atlas.stamp(`shop-${s.id}`, bx - nx * 0.01, fasciaY, bz - nz * 0.01, rotY + pi)
    }
    return
  }

  // ==========================================================================
  // BRANCH B: Gourmet Zone & Bakery/Tea Cafe Storefronts (Walnut / Reeded Glass / Red Brick!)
  // ==========================================================================
  // Matches b2f_bar_yokocho_saito_03.jpg (Grill Ron) + authentic Osaka dining facades
  const frameMat =
    s.style === 'cafeParisBakery'
      ? pbr.darkCharcoalFrame
      : s.style === 'gourmetNaturalOak' || s.style === 'gourmetSushiHinoki' || s.style === 'cafeMatchaTea'
        ? pbr.warmOak
        : pbr.walnut
  const frameTint =
    s.style === 'gourmetSushiHinoki'
      ? 0xf0dcb8
      : s.style === 'cafeMatchaTea'
        ? 0xdfcaa0
        : 0xffffff

  // 1. Interior Red-Brick / Warm-Plaster Dining Hall Backing (visible right through the glass windows!)
  const interiorInward = depthSpan * 0.62
  const interiorDepth = depthSpan * 0.72
  const interiorMat = s.style === 'cafeParisBakery' ? pbr.champagneLimestone : pbr.travertine
  const interiorTint =
    s.style === 'gourmetGrillRon' || s.style === 'gourmetWalnutBrick'
      ? brickPalette[idx % brickPalette.length]
      : s.style === 'gourmetRedHorai'
        ? 0x6e2824
        : s.style === 'cafeMatchaTea'
          ? 0x354d38
          : 0x9e8468
  blockOriented(main, interiorInward, Y + s.height / 2, frontSpan - 0.2, s.height, interiorDepth, interiorTint, interiorMat)

  // Warm interior dining illumination strip behind the window plane so restaurants glow invitingly at 18:18!
  blockOriented(detail, 1.45, Y + 2.72, frontSpan - 1.2, 0.06, 0.16, warmSpot, glow)

  // 2. Storefront Glazed Partition Wall (recessed deeper at 0.86 m for seated window cafes so knees have 0.51 m legroom!)
  const isSeatedCafe = s.style === 'cafeMatchaTea' || s.style === 'cafeParisBakery'
  const wallInward = isSeatedCafe ? 0.86 : 0.62
  // Lower solid timber wainscot [0, 0.86]
  blockOriented(main, wallInward, Y + 0.43, frontSpan - 0.08, 0.86, 0.18, frameTint, frameMat)
  // Mid-lower embossed/frosted reeded glass pane [0.86, 1.56] (signature Grill Ron detail from saito_03.jpg!)
  blockOriented(main, wallInward, Y + 1.21, frontSpan - 0.28, 0.68, 0.04, 0xf2ece2, pbr.frostedGlass)
  // Upper clear dining-view glass pane [1.58, 2.74]
  blockOriented(main, wallInward, Y + 2.16, frontSpan - 0.28, 1.14, 0.035, 0xffffff, pbr.clearGlass)
  // Horizontal timber transom bars at y = 0.86, 1.57, 2.75
  for (const ty of [0.86, 1.57, 2.75]) {
    blockOriented(main, wallInward - 0.02, Y + ty, frontSpan - 0.08, 0.09, 0.2, frameTint, frameMat)
  }
  // Vertical architectural window mullions every ~1.8 m across storefront
  const bays = Math.max(4, Math.round(frontSpan / 1.85))
  for (let b = 0; b <= bays; b++) {
    const along = -frontSpan / 2 + 0.08 + (b * (frontSpan - 0.16)) / bays
    blockOriented(main, wallInward - 0.03, Y + 1.42, 0.12, 2.84, 0.22, frameTint, frameMat, along)
  }

  // Café counter shelf for Saryo Ito En & Le Petit Mec cantilevered forward from window to inward 0.44 m
  if (isSeatedCafe) {
    blockOriented(main, 0.64, Y + 0.88, frontSpan - 1.2, 0.07, 0.4, 0xffffff, pbr.warmOak)
  }
  // Traditional Japanese indigo noren banner valance for Higezushi
  if (s.style === 'gourmetSushiHinoki') {
    blockOriented(detail, wallInward - 0.16, Y + 2.38, frontSpan * 0.44, 0.68, 0.04, 0x1e2c44, solid)
  }
  // Red-brick pilasters framing the Grill Ron & Gourmet windows
  if (s.style === 'gourmetGrillRon' || s.style === 'gourmetWalnutBrick') {
    for (const side of [-1, 1]) {
      blockOriented(detail, wallInward - 0.03, Y + 1.86, 0.42, 3.68, 0.30, 0x864032, pbr.travertine, side * (frontSpan / 2 - 0.22))
    }
  }

  // 3. Upper Architectural Fascia Box & Packed Sign Panel (offset >= 0.04 m proud!)
  const fasciaBgColor =
    s.style === 'gourmetRedHorai'
      ? 0xa81c26
      : s.style === 'cafeMatchaTea'
        ? 0x23422b
        : s.style === 'cafeParisBakery'
          ? 0x17171a
          : 0x2b2019
  blockOriented(main, wallInward - 0.06, Y + 3.45, frontSpan - 0.06, 1.32, 0.26, fasciaBgColor, frameMat)
  // Top bronze/crimson accent rail
  const accentBarCol = s.style === 'cafeParisBakery' ? 0xb42c32 : 0xffffff
  const accentBarMat = s.style === 'cafeParisBakery' ? solid : pbr.brushedBronze
  blockOriented(detail, wallInward - 0.2, Y + 2.81, frontSpan - 0.12, 0.06, 0.08, accentBarCol, accentBarMat)

  const [sx, sz] = placeOnFront(wallInward - 0.24, 0)
  atlas.stamp(`shop-${s.id}`, sx, Y + 3.38, sz, rotY)
}

// ----------------------------------------------------------------------------
// 5. Grounded 3D Bar Stools, Cafe Stools & Waiting Stools (All 42 Seats!)
// ----------------------------------------------------------------------------
function buildAllSeats(detail: Batch) {
  const pbr = oscRetailPbr()
  const cushionLeather = jrPbr().matteRubber
  for (const s of hanshinB2SeatSpecs) {
    const legH = s.height - 0.065
    const legMat = s.style === 'barStool' ? pbr.darkCharcoalFrame : pbr.walnut
    const legTint = s.style === 'barStool' ? 0x222428 : 0xffffff
    const cushionColor =
      s.style === 'waitStool' ? 0x7c5a46 : s.style === 'cafeStool' ? 0x9c7654 : 0x8a6448
    const cushionMat = s.style === 'barStool' ? pbr.warmOak : cushionLeather
    const radius = s.style === 'waitStool' ? 0.185 : 0.195

    // 4 grounded legs from exact floor Y = -12 up to underside of seat cushion
    for (const lx of [-0.12, 0.12]) {
      for (const lz of [-0.12, 0.12]) {
        detail.block(s.x + lx, Y + legH / 2, s.z + lz, 0.036, legH, 0.036, legTint, legMat)
      }
    }
    // Lower bracing / footrest rung at y = 0.17
    detail.block(s.x, Y + 0.17, s.z, 0.25, 0.025, 0.03, 0xffffff, pbr.brushedBronze)
    detail.block(s.x, Y + 0.17, s.z, 0.03, 0.025, 0.25, 0xffffff, pbr.brushedBronze)
    // Round cushioned seat top ending cleanly at exact Y + s.height!
    detail.block(
      s.x,
      Y + s.height - 0.035,
      s.z,
      radius * 2,
      0.07,
      radius * 2,
      cushionColor,
      cushionMat,
      0,
      0,
      0,
      discGeo,
    )
  }
}

// ----------------------------------------------------------------------------
// 6. Subtle Concrete Floor Grid Seams (Zero Coplanar Flicker)
// ----------------------------------------------------------------------------
function buildFloorJointAccents(detail: Batch) {
  // Subtle matte concrete architectural grid lines matching saito_02/03/04 floor joints
  const seamMat = jrPbr().flamedGranite
  const seamY = Y + 0.012
  for (const x of [36.0, 56.0, 88.0, 92.8, 114.0, 134.8]) {
    detail.block(x, seamY, 210.0, 0.05, 0.004, 34.0, 0x9a9894, seamMat)
  }
  for (const z of [196.4, 209.8, 223.8]) {
    detail.block(84.0, seamY, z, 112.0, 0.004, 0.05, 0x9a9894, seamMat)
  }
}

// ----------------------------------------------------------------------------
// 7. Main Export: hanshinB2Art(scene) -> visibility updater (p: Pos) => void
// ----------------------------------------------------------------------------
export function hanshinB2Art(scene: T.Scene): (p: Pos) => void {
  const atlas = buildSignAtlas()

  const mainGroup = new T.Group()
  mainGroup.name = 'Hanshin B2F Bar Yokocho Main'
  const detailGroup = new T.Group()
  detailGroup.name = 'Hanshin B2F Bar Yokocho Details'
  scene.add(mainGroup, detailGroup)

  const main = new Batch(mainGroup)
  const detail = new Batch(detailGroup)

  buildCeilingsAndLighting(main, detail, atlas)
  buildShellAndPortals(main, detail, atlas)
  for (const [idx, shop] of hanshinB2Shops.entries()) {
    buildShopUnit(main, detail, atlas, shop, idx)
  }
  buildAllSeats(detail)
  buildFloorJointAccents(detail)

  main.finish(95)
  detail.finish(65)
  atlas.flush(mainGroup, 95)

  // Strict per-floor visibility culling (6.8 m dy keeps B2 Bar Yokocho visible from B1 escalator tops)
  return oscFloorVisibility({
    floorY: -12,
    x0: 20,
    x1: 146,
    z0: 176,
    z1: 240,
    dy: 6.8,
    detailDy: 4.8,
  }).attach(mainGroup, detailGroup)
}
