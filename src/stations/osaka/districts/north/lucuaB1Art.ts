import * as T from 'three'
import { Batch, glow, label, solid, steel, steelGray, warm } from '../../../../core/art.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import type { Pos } from '../../../../core/world.ts'
import { signMaterial, umedaFaceMaterial, umedaHangingSign, umedaWallSign } from '../../signage/index.ts'
import {
  ATRIUM_LIFT_SHAFT_BOX,
  LUCUA_B1_CEIL_LOCAL_Y,
  LUCUA_B1_EAST_BOUNDS,
  LUCUA_B1_WEST_BOUNDS,
  LUCUA_B1_WEST_EAST_NORTH_SEAM,
  LUCUA_B1_WEST_EAST_SOUTH_SEAM,
  LUCUA_B1_WEST_NORTH_LINK,
  LUCUA_B1_Y,
  LUCUA_B2_WELL_HOLES,
  inLucuaB2Well,
  type Bounds2D,
} from './lucuaUndergroundLinks.ts'
import { subtractBoxes } from './lucua1100MidLayout.ts'
import {
  lucua1100Columns,
  lucua1100Tables,
  lucuaB1Portals,
  lucuaB1Shops,
  type Lucua1100TableSpec,
  type LucuaB1FaceDir,
  type LucuaB1ShopSpec,
  type LucuaB1ShopStyle,
} from './lucuaB1Layout.ts'

const pi = Math.PI
const halfPi = pi / 2
const disc = new T.CylinderGeometry(0.5, 0.5, 1, 14)

// Shared architectural palette tokens (all verified against 2026 B1F photos)
const eastPlasterWhite = 0xf5f2ec
const eastWarmShadow = 0xdad3c6
const eastStonePortal = 0x5d5953
const eastStoneGroove = 0x3b3834
const eastTravertine = 0xd9d1c3
const eastBronze = 0x6f5f4e
const eastCoveGlow = 0xffebd0
const tactileYellow = 0xf0fa2e

const westCeilWhite = 0xf3f6fa
const westCoolGlow = 0xf4faff
const westStonePier = 0x9b958b
const westStoneJoint = 0x5d5852
const westCharcoal = 0x26282d
const oakWood = 0xaa7f54
const walnutWood = 0x3e2a1f
const mcdOrange = 0xe84a20
const munchenRedGlow = 0xff3240

const getMattePlaster = () => archPlasterMat()
const getCoolPlaster = () => oscRetailPbr().matteWhiteCeiling
const getWindowPane = () => archGlass()

type ShopVisualPalette = {
  readonly shell: number
  readonly fasciaBg: string
  readonly fasciaFg: string
  readonly fasciaSub: string
  readonly trim: number
  readonly accent: string
  readonly windowBg: string
  readonly warmLight: boolean
}

const SHOP_PALETTES: Record<LucuaB1ShopStyle, ShopVisualPalette> = {
  gu: {
    shell: 0xf1f3f6,
    fasciaBg: '#f6f8fb',
    fasciaFg: '#14171d',
    fasciaSub: '#1425d4',
    trim: 0xd8dce2,
    accent: '#1425d4',
    windowBg: '#f4f6f9',
    warmLight: false,
  },
  uniqlo: {
    shell: 0xf4f5f7,
    fasciaBg: '#ffffff',
    fasciaFg: '#18191d',
    fasciaSub: '#d91525',
    trim: 0xd9dde3,
    accent: '#d91525',
    windowBg: '#f7f8fa',
    warmLight: false,
  },
  uniqloShowcase: {
    shell: 0xf5f6f8,
    fasciaBg: '#ffffff',
    fasciaFg: '#181a1f',
    fasciaSub: '#555b66',
    trim: 0xdce0e6,
    accent: '#d91525',
    windowBg: '#fafbfc',
    warmLight: false,
  },
  naturalKitchen: {
    shell: 0xe9dec9,
    fasciaBg: '#f4ecdc',
    fasciaFg: '#4c3a29',
    fasciaSub: '#7a6349',
    trim: 0x9c7c58,
    accent: '#7a8c5c',
    windowBg: '#f6efe2',
    warmLight: true,
  },
  mcdonalds: {
    shell: 0x26262a,
    fasciaBg: '#1c1d21',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffbc0d',
    trim: 0xb9c0c8,
    accent: '#e84a20',
    windowBg: '#f4efe6',
    warmLight: true,
  },
  restroomWest: {
    shell: 0xcfc9be,
    fasciaBg: '#27292e',
    fasciaFg: '#f8f7f3',
    fasciaSub: '#c9cfd6',
    trim: 0x5c5b58,
    accent: '#2c6fb8',
    windowBg: '#ded8ce',
    warmLight: false,
  },
  munchen: {
    shell: 0x2a2320,
    fasciaBg: '#1c1819',
    fasciaFg: '#ff424e',
    fasciaSub: '#f3d9b8',
    trim: 0x4b3b30,
    accent: '#ff3240',
    windowBg: '#3a291f',
    warmLight: true,
  },
  raffine: {
    shell: 0xece6da,
    fasciaBg: '#f5f0e4',
    fasciaFg: '#4b5a44',
    fasciaSub: '#7d8774',
    trim: 0xb8ad97,
    accent: '#7c9a6e',
    windowBg: '#f7f3e9',
    warmLight: true,
  },
  lindt: {
    shell: 0x3f291c,
    fasciaBg: '#2d1c13',
    fasciaFg: '#e8c47a',
    fasciaSub: '#f7ebd2',
    trim: 0xc29c5c,
    accent: '#d9a441',
    windowBg: '#4c3020',
    warmLight: true,
  },
  galleryWall: {
    shell: 0xdad3c6,
    fasciaBg: '#252324',
    fasciaFg: '#f7f3ec',
    fasciaSub: '#de7891',
    trim: 0x7c6e5c,
    accent: '#de7891',
    windowBg: '#ece6da',
    warmLight: true,
  },
  bensCookies: {
    shell: 0x8b1e28,
    fasciaBg: '#981b27',
    fasciaFg: '#fff8ec',
    fasciaSub: '#f4d3a4',
    trim: 0x5b1920,
    accent: '#e0a958',
    windowBg: '#f6ebd8',
    warmLight: true,
  },
  bagel: {
    shell: 0x3a4658,
    fasciaBg: '#263345',
    fasciaFg: '#fff9ef',
    fasciaSub: '#e3bd7f',
    trim: 0x8d6c4c,
    accent: '#c98849',
    windowBg: '#f4e8d2',
    warmLight: true,
  },
  sweetsBox: {
    shell: 0xf1e6db,
    fasciaBg: '#faf4ec',
    fasciaFg: '#6c4049',
    fasciaSub: '#b87684',
    trim: 0xc8a47e,
    accent: '#d98a9a',
    windowBg: '#fbf5ee',
    warmLight: true,
  },
  boosKitchen: {
    shell: 0xe3cf9a,
    fasciaBg: '#453524',
    fasciaFg: '#ffd976',
    fasciaSub: '#fff4da',
    trim: 0xa48050,
    accent: '#e6a83a',
    windowBg: '#f6ecd4',
    warmLight: true,
  },
  pressButter: {
    shell: 0x202125,
    fasciaBg: '#191a1d',
    fasciaFg: '#ffffff',
    fasciaSub: '#c8cacf',
    trim: 0x2a2c30,
    accent: '#e09a4b',
    windowBg: '#d8d6d2',
    warmLight: false,
  },
  soupStock: {
    shell: 0xeee8dc,
    fasciaBg: '#f6f2e8',
    fasciaFg: '#242321',
    fasciaSub: '#6b655c',
    trim: 0xc9b493,
    accent: '#cf7444',
    windowBg: '#f6f1e6',
    warmLight: true,
  },
  sanwa: {
    shell: 0x3b2a20,
    fasciaBg: '#2b1e16',
    fasciaFg: '#fff4dc',
    fasciaSub: '#e0b068',
    trim: 0x5c402c,
    accent: '#b83226',
    windowBg: '#4e3727',
    warmLight: true,
  },
  ringo: {
    shell: 0xd4261c,
    fasciaBg: '#d4261c',
    fasciaFg: '#ffffff',
    fasciaSub: '#ffe5d6',
    trim: 0xf2f0ec,
    accent: '#f2b84b',
    windowBg: '#f7f5f1',
    warmLight: true,
  },
  cinnabon: {
    shell: 0x264b59,
    fasciaBg: '#1d4452',
    fasciaFg: '#fff7eb',
    fasciaSub: '#e6be8a',
    trim: 0x5e402c,
    accent: '#c98849',
    windowBg: '#efe4d4',
    warmLight: true,
  },
  tuhacci: {
    shell: 0xebdce0,
    fasciaBg: '#f8eff1',
    fasciaFg: '#4c353b',
    fasciaSub: '#a37280',
    trim: 0xc7a78e,
    accent: '#d69ba9',
    windowBg: '#faf2f4',
    warmLight: true,
  },
  hbPlace: {
    shell: 0xeef3f1,
    fasciaBg: '#ffffff',
    fasciaFg: '#243c36',
    fasciaSub: '#519280',
    trim: 0xa4bdb4,
    accent: '#4ea38a',
    windowBg: '#f4f8f6',
    warmLight: false,
  },
  biople: {
    shell: 0xe6dac5,
    fasciaBg: '#f7f3e8',
    fasciaFg: '#3f5139',
    fasciaSub: '#7a8a6c',
    trim: 0xb68b5d,
    accent: '#6a965c',
    windowBg: '#efe4cf',
    warmLight: true,
  },
  alcoveEast: {
    shell: 0xd7cfc2,
    fasciaBg: '#272629',
    fasciaFg: '#f8f5ef',
    fasciaSub: '#d8b779',
    trim: 0x6f5f4e,
    accent: '#d8b779',
    windowBg: '#e4ddd2',
    warmLight: true,
  },
  kiehls: {
    shell: 0x1a1b1f,
    fasciaBg: '#16171a',
    fasciaFg: '#ffffff',
    fasciaSub: '#4ec6ff',
    trim: 0x23252a,
    accent: '#28a8f0',
    windowBg: '#5e2c24',
    warmLight: true,
  },
  orbis: {
    shell: 0xf1f3f4,
    fasciaBg: '#fbfcfc',
    fasciaFg: '#242a30',
    fasciaSub: '#7c8690',
    trim: 0xc9cfd4,
    accent: '#8db2c4',
    windowBg: '#f5f7f8',
    warmLight: false,
  },
  akomeya: {
    shell: 0xe5d7be,
    fasciaBg: '#f5efe2',
    fasciaFg: '#2b241d',
    fasciaSub: '#7b6852',
    trim: 0xb39168,
    accent: '#9c7848',
    windowBg: '#f2e8d5',
    warmLight: true,
  },
  maisonKayser: {
    shell: 0x3e2a1f,
    fasciaBg: '#2f1f17',
    fasciaFg: '#fff8ec',
    fasciaSub: '#d9bc8c',
    trim: 0x4c3426,
    accent: '#e0b36a',
    windowBg: '#f4efe6',
    warmLight: true,
  },
  albion: {
    shell: 0xf4eff0,
    fasciaBg: '#fcf9fa',
    fasciaFg: '#2c2529',
    fasciaSub: '#b8768a',
    trim: 0xd1b398,
    accent: '#d48ca0',
    windowBg: '#faf5f6',
    warmLight: true,
  },
  threeCoins: {
    shell: 0xf2f4f2,
    fasciaBg: '#ffffff',
    fasciaFg: '#23282a',
    fasciaSub: '#49a89a',
    trim: 0xd0d6d4,
    accent: '#eb7a64',
    windowBg: '#f8f9f8',
    warmLight: false,
  },
}

// ----------------------------------------------------------------------------
// 1. Escalator Well Clearance Sampler (3x3 footprint check)
// ----------------------------------------------------------------------------

function panelHitsWell(x0: number, x1: number, z0: number, z1: number, pad = 0.55): boolean {
  for (let ix = 0; ix <= 2; ix++) {
    const x = x0 + ((x1 - x0) * ix) / 2
    for (let iz = 0; iz <= 2; iz++) {
      const z = z0 + ((z1 - z0) * iz) / 2
      if (inLucuaB2Well(x, z, pad)) return true
    }
  }
  return false
}

// ----------------------------------------------------------------------------
// 2. Signage & Showcase Canvas Materials (strict signage-audit compliance)
// ----------------------------------------------------------------------------

function makeLucuaPortalFascia(w: number, h: number) {
  return signMaterial(
    `lucua-b1-portal-rose-${w.toFixed(2)}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#fffdfb'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#e5dbd6'
      c.lineWidth = Math.max(4, ch * 0.04)
      c.strokeRect(4, 4, cw - 8, ch - 8)
      // Delicate rose-pink spaced LUCUA logotype (matching b1f_lucua_east_arcade_01.webp)
      label(c, 'L  U  C  U  A', cw * 0.5, ch * 0.52, ch * 0.54, '#df768f', 620, 'center', cw * 0.78)
    },
    {
      pxPerMeter: 240,
      maxW: 1280,
      maxH: 256,
      name: 'LUCUA B1 West Portal Fascia',
      theme: 'lucua',
      texts: ['LUCUA'],
      role: 'lucua-b1-portal',
    },
  )
}

function makeEastExitFascia(w: number, h: number) {
  return signMaterial(
    `lucua-b1-east-exit-${w.toFixed(2)}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1e2024'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#de768f'
      c.fillRect(0, 0, cw, Math.max(4, ch * 0.08))
      label(c, 'LUCUA B1  →  御堂筋線 梅田駅・LINKS', cw * 0.5, ch * 0.42, ch * 0.34, '#ffffff', 760, 'center', cw * 0.9)
      label(c, 'Osaka Metro Midosuji Line (M16) · Carillon Lift · Hankyu', cw * 0.5, ch * 0.78, ch * 0.2, '#d9dce2', 560, 'center', cw * 0.9)
    },
    {
      pxPerMeter: 240,
      maxW: 1280,
      maxH: 256,
      name: 'LUCUA B1 East Exit Portal',
      theme: 'lucua',
      texts: ['LUCUA B1', '御堂筋線 梅田駅', 'M16'],
      role: 'lucua-b1-portal',
    },
  )
}

function makeCubeLogoMat(brand: 'gu' | 'uniqlo', size: number) {
  return signMaterial(
    `lucua1100-cube-${brand}`,
    size,
    size,
    (c, cw, ch) => {
      c.fillStyle = brand === 'gu' ? '#1324cf' : '#d91525'
      c.fillRect(0, 0, cw, ch)
      if (brand === 'gu') {
        label(c, 'GU', cw * 0.5, ch * 0.52, ch * 0.54, '#ffffff', 820, 'center', cw * 0.82)
      } else {
        label(c, 'UNI', cw * 0.5, ch * 0.31, ch * 0.38, '#ffffff', 820, 'center', cw * 0.82)
        label(c, 'QLO', cw * 0.5, ch * 0.71, ch * 0.38, '#ffffff', 820, 'center', cw * 0.82)
      }
    },
    {
      pxPerMeter: 300,
      maxW: 256,
      maxH: 256,
      name: `LUCUA 1100 ${brand.toUpperCase()} Cube`,
      theme: 'lucua',
      texts: [brand.toUpperCase()],
      role: 'lucua1100-brand-cube',
    },
  )
}

function makeMcDonaldsArchMat(w: number, h: number) {
  return signMaterial(
    'lucua1100-mcd-arch',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#18181b'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#ffbc0d'
      c.lineWidth = Math.max(10, cw * 0.09)
      c.lineCap = 'round'
      // Stylized Golden Arches M
      c.beginPath()
      c.moveTo(cw * 0.2, ch * 0.82)
      c.quadraticCurveTo(cw * 0.28, ch * 0.12, cw * 0.5, ch * 0.52)
      c.quadraticCurveTo(cw * 0.72, ch * 0.12, cw * 0.8, ch * 0.82)
      c.stroke()
    },
    {
      pxPerMeter: 300,
      maxW: 256,
      maxH: 256,
      name: "McDonald's Golden Arches",
      theme: 'lucua',
      texts: ['M'],
      role: 'lucua1100-mcd',
    },
  )
}

function makeEmergencyExitMat(w: number, h: number) {
  return signMaterial(
    'lucua-b1-emergency-exit',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#008c4a'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#ffffff'
      c.lineWidth = Math.max(4, ch * 0.06)
      c.strokeRect(4, 4, cw - 8, ch - 8)
      // Running exit pictogram (clean geometric white figure + door frame)
      c.fillStyle = '#ffffff'
      c.fillRect(cw * 0.16, ch * 0.18, cw * 0.28, ch * 0.64)
      c.fillStyle = '#008c4a'
      c.beginPath()
      c.arc(cw * 0.31, ch * 0.33, ch * 0.08, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#008c4a'
      c.lineWidth = Math.max(4, ch * 0.07)
      c.beginPath()
      c.moveTo(cw * 0.3, ch * 0.42)
      c.lineTo(cw * 0.26, ch * 0.62)
      c.lineTo(cw * 0.19, ch * 0.76)
      c.moveTo(cw * 0.26, ch * 0.62)
      c.lineTo(cw * 0.36, ch * 0.76)
      c.moveTo(cw * 0.22, ch * 0.5)
      c.lineTo(cw * 0.37, ch * 0.48)
      c.stroke()
      label(c, '非常口', cw * 0.72, ch * 0.42, ch * 0.3, '#ffffff', 780, 'center', cw * 0.46)
      label(c, 'EXIT', cw * 0.72, ch * 0.74, ch * 0.2, '#e2faec', 700, 'center', cw * 0.46)
    },
    {
      pxPerMeter: 300,
      maxW: 256,
      maxH: 128,
      name: 'LUCUA B1 Emergency Exit',
      theme: 'jrGreen',
      texts: ['非常口', 'EXIT'],
      role: 'lucua-b1-exit',
    },
  )
}

function makeShopFasciaMat(shop: LucuaB1ShopSpec, w: number, h: number) {
  const pal = SHOP_PALETTES[shop.style]
  return signMaterial(
    `lucua-b1-fascia-${shop.id}-${w.toFixed(2)}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = pal.fasciaBg
      c.fillRect(0, 0, cw, ch)

      if (shop.style === 'gu' || shop.style === 'uniqlo' || shop.style === 'uniqloShowcase') {
        const sq = ch * 0.72
        const y0 = (ch - sq) * 0.5
        if (shop.style === 'uniqloShowcase') {
          c.fillStyle = '#d91525'
          c.fillRect(cw * 0.08, y0, sq, sq)
          label(c, 'UNI', cw * 0.08 + sq * 0.5, y0 + sq * 0.31, sq * 0.36, '#ffffff', 820, 'center', sq * 0.85)
          label(c, 'QLO', cw * 0.08 + sq * 0.5, y0 + sq * 0.71, sq * 0.36, '#ffffff', 820, 'center', sq * 0.85)
          c.fillStyle = '#1324cf'
          c.fillRect(cw * 0.92 - sq, y0, sq, sq)
          label(c, 'GU', cw * 0.92 - sq * 0.5, y0 + sq * 0.52, sq * 0.52, '#ffffff', 820, 'center', sq * 0.85)
          label(c, 'LUCUA 1100  B1F', cw * 0.5, ch * 0.44, ch * 0.34, '#181a1f', 780, 'center', cw * 0.58)
          label(c, 'UNIQLO · GU FLAGSHIP', cw * 0.5, ch * 0.76, ch * 0.19, '#5b616e', 600, 'center', cw * 0.58)
        } else {
          const isGu = shop.style === 'gu'
          c.fillStyle = isGu ? '#1324cf' : '#d91525'
          c.fillRect(cw * 0.04, y0, sq, sq)
          if (isGu) {
            label(c, 'GU', cw * 0.04 + sq * 0.5, y0 + sq * 0.52, sq * 0.52, '#ffffff', 820, 'center', sq * 0.85)
          } else {
            label(c, 'UNI', cw * 0.04 + sq * 0.5, y0 + sq * 0.31, sq * 0.36, '#ffffff', 820, 'center', sq * 0.85)
            label(c, 'QLO', cw * 0.04 + sq * 0.5, y0 + sq * 0.71, sq * 0.36, '#ffffff', 820, 'center', sq * 0.85)
          }
          const tx = cw * 0.04 + sq + ch * 0.4
          label(c, `${shop.en}  ${shop.name}`, tx, ch * 0.43, ch * 0.35, pal.fasciaFg, 780, 'left', cw - tx - 24)
          label(c, shop.sub, tx, ch * 0.76, ch * 0.2, pal.fasciaSub, 650, 'left', cw - tx - 24)
        }
        c.fillStyle = pal.accent
        c.fillRect(0, ch - Math.max(4, ch * 0.07), cw, Math.max(4, ch * 0.07))
        return
      }

      if (shop.style === 'kiehls') {
        label(c, 'SINCE 1851', cw * 0.5, ch * 0.22, ch * 0.16, '#8bd4ff', 620, 'center', cw * 0.82)
        label(c, "Kiehl's", cw * 0.5, ch * 0.56, ch * 0.48, '#ffffff', 780, 'center', cw * 0.84)
        label(c, 'キールズ', cw * 0.5, ch * 0.85, ch * 0.16, '#c6e4f8', 560, 'center', cw * 0.8)
        return
      }

      if (shop.style === 'maisonKayser') {
        c.strokeStyle = '#9c7d52'
        c.lineWidth = Math.max(3, ch * 0.035)
        c.strokeRect(8, 8, cw - 16, ch - 16)
        label(c, 'MAISON KAYSER', cw * 0.5, ch * 0.4, ch * 0.36, '#fff8ec', 720, 'center', cw * 0.86)
        label(c, '— PARIS · メゾンカイザー —', cw * 0.5, ch * 0.75, ch * 0.2, '#e2c593', 560, 'center', cw * 0.86)
        return
      }

      if (shop.style === 'munchen') {
        c.strokeStyle = '#ff3240'
        c.lineWidth = Math.max(4, ch * 0.05)
        c.strokeRect(6, 6, cw - 12, ch - 12)
        label(c, shop.name, cw * 0.5, ch * 0.42, ch * 0.35, '#ff4d58', 800, 'center', cw * 0.9)
        label(c, `${shop.en} · ${shop.sub}`, cw * 0.5, ch * 0.76, ch * 0.2, '#f5d9b6', 600, 'center', cw * 0.9)
        return
      }

      if (shop.style === 'pressButter') {
        c.fillStyle = '#e09a4b'
        c.fillRect(cw * 0.1, ch * 0.86, cw * 0.8, Math.max(3, ch * 0.04))
        label(c, 'PRESS BUTTER SAND', cw * 0.5, ch * 0.42, ch * 0.34, '#ffffff', 720, 'center', cw * 0.9)
        label(c, 'プレスバターサンド', cw * 0.5, ch * 0.72, ch * 0.18, '#cfd2d8', 540, 'center', cw * 0.86)
        return
      }

      // Standard boutique fascia with brand accent rule
      c.fillStyle = pal.accent
      c.fillRect(0, ch - Math.max(4, ch * 0.08), cw, Math.max(4, ch * 0.08))
      const mainTitle =
        shop.style === 'albion' ||
        shop.style === 'threeCoins' ||
        shop.style === 'soupStock' ||
        shop.style === 'ringo' ||
        shop.style === 'biople' ||
        shop.style === 'orbis' ||
        shop.style === 'akomeya' ||
        shop.style === 'lindt' ||
        shop.style === 'mcdonalds' ||
        shop.style === 'naturalKitchen'
          ? shop.en
          : shop.name
      const subTitle =
        mainTitle === shop.en ? `${shop.name} · ${shop.sub}` : `${shop.en} · ${shop.sub}`
      label(c, mainTitle, cw * 0.5, ch * 0.41, ch * 0.36, pal.fasciaFg, 760, 'center', cw * 0.9)
      label(c, subTitle, cw * 0.5, ch * 0.76, ch * 0.19, pal.fasciaSub, 580, 'center', cw * 0.9)
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 192,
      name: `LUCUA B1 Fascia ${shop.name}`,
      theme: 'lucua',
      texts: [shop.name, shop.en],
      role: 'lucua-b1-fascia',
    },
  )
}

function makeShopWindowMat(shop: LucuaB1ShopSpec, w: number, h: number) {
  const pal = SHOP_PALETTES[shop.style]
  return signMaterial(
    `lucua-b1-win-${shop.id}-${w.toFixed(2)}`,
    w,
    h,
    (c, cw, ch) => {
      const grad = c.createLinearGradient(0, 0, 0, ch)
      grad.addColorStop(0, pal.warmLight ? '#fcf7ed' : '#f9fbfe')
      grad.addColorStop(1, pal.windowBg)
      c.fillStyle = grad
      c.fillRect(0, 0, cw, ch)

      if (shop.style === 'gu' || shop.style === 'uniqlo' || shop.style === 'uniqloShowcase') {
        // High-key 4000K white showcase wall with colorful winter mannequins & apparel grid
        c.fillStyle = '#e7ebf0'
        c.fillRect(0, ch * 0.84, cw, ch * 0.16)
        const nCols = Math.max(3, Math.round(w / 1.8))
        const coats =
          shop.style === 'gu'
            ? ['#2d3c52', '#c85b48', '#4d5d46', '#e2d7c5', '#2a2d34']
            : ['#a8282f', '#22354f', '#d9c6a5', '#34473a', '#484a52']
        for (let i = 0; i < nCols; i++) {
          const cx = cw * ((i + 0.5) / nCols)
          // Illuminated vertical showcase panel
          c.fillStyle = '#ffffff'
          c.fillRect(cx - cw / (nCols * 2.4), ch * 0.08, cw / (nCols * 1.2), ch * 0.74)
          // Stylized mannequin silhouette in winter outerwear
          c.fillStyle = '#d4d8df'
          c.beginPath()
          c.arc(cx, ch * 0.24, Math.min(cw / nCols, ch) * 0.075, 0, pi * 2)
          c.fill()
          c.fillStyle = coats[i % coats.length]
          c.fillRect(cx - cw / (nCols * 5.2), ch * 0.31, cw / (nCols * 2.6), ch * 0.3)
          c.fillStyle = i % 2 ? '#232832' : '#5e5a54'
          c.fillRect(cx - cw / (nCols * 6.5), ch * 0.61, cw / (nCols * 3.25), ch * 0.22)
        }
        // Subtle brand badge accent inside glass
        if (shop.style === 'uniqloShowcase') {
          c.fillStyle = '#1324cf'
          c.fillRect(cw * 0.76, ch * 0.22, ch * 0.18, ch * 0.18)
          label(c, 'GU', cw * 0.76 + ch * 0.09, ch * 0.31, ch * 0.09, '#ffffff', 800, 'center', ch * 0.15)
        }
        return
      }

      if (shop.style === 'mcdonalds') {
        // Warm illuminated cafe interior + signature bright orange geometric screen + menu boards
        c.fillStyle = '#ebe2d4'
        c.fillRect(0, 0, cw, ch)
        // Overhead glowing digital menu panels
        for (let i = 0; i < 4; i++) {
          const mx = cw * (0.38 + i * 0.145)
          c.fillStyle = '#1e1f23'
          c.fillRect(mx, ch * 0.14, cw * 0.125, ch * 0.22)
          c.fillStyle = i % 2 ? '#ffbc0d' : '#e84a20'
          c.fillRect(mx + 4, ch * 0.16, cw * 0.05, ch * 0.08)
          c.fillStyle = '#fff5e0'
          c.fillRect(mx + cw * 0.06, ch * 0.16, cw * 0.05, ch * 0.16)
        }
        // Iconic bright orange geometric cutout screen on left/center (b1f_lucua1100_concourse_04.jpg)
        c.fillStyle = '#e84a20'
        c.fillRect(cw * 0.08, ch * 0.06, cw * 0.22, ch * 0.88)
        c.fillStyle = '#f4ead8'
        c.beginPath()
        c.moveTo(cw * 0.11, ch * 0.14)
        c.lineTo(cw * 0.27, ch * 0.14)
        c.lineTo(cw * 0.11, ch * 0.44)
        c.closePath()
        c.fill()
        c.beginPath()
        c.moveTo(cw * 0.27, ch * 0.5)
        c.lineTo(cw * 0.27, ch * 0.8)
        c.lineTo(cw * 0.11, ch * 0.8)
        c.closePath()
        c.fill()
        // Counter base
        c.fillStyle = '#b9976d'
        c.fillRect(cw * 0.34, ch * 0.58, cw * 0.62, ch * 0.36)
        c.fillStyle = '#33302d'
        c.fillRect(cw * 0.34, ch * 0.56, cw * 0.62, ch * 0.04)
        return
      }

      if (shop.style === 'kiehls') {
        // Red brick New York apothecary wall + glowing blue FORMULAS screen (b1f_lucua_east_arcade_03.webp)
        c.fillStyle = '#6c342a'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#53251e'
        for (let r = 0; r < 14; r++) {
          const y = (ch * r) / 14
          c.fillRect(0, y, cw, 2)
          for (let k = 0; k < 10; k++) {
            const x = ((k + (r % 2) * 0.5) * cw) / 10
            c.fillRect(x, y, 2, ch / 14)
          }
        }
        // Bright cyan-blue illuminated Kiehl's screen
        c.fillStyle = '#0e589c'
        c.fillRect(cw * 0.12, ch * 0.16, cw * 0.26, ch * 0.58)
        c.fillStyle = '#28a8f0'
        c.fillRect(cw * 0.14, ch * 0.18, cw * 0.22, ch * 0.54)
        label(c, 'FORMULAS', cw * 0.25, ch * 0.32, ch * 0.07, '#ffffff', 780, 'center', cw * 0.2)
        label(c, 'TO TRY', cw * 0.25, ch * 0.42, ch * 0.07, '#e2f7ff', 760, 'center', cw * 0.2)
        // White apothecary skincare shelves
        for (let s = 0; s < 3; s++) {
          const sy = ch * (0.28 + s * 0.2)
          c.fillStyle = '#232428'
          c.fillRect(cw * 0.46, sy, cw * 0.46, 5)
          for (let j = 0; j < 6; j++) {
            c.fillStyle = j % 2 ? '#ffffff' : '#f2d974'
            c.fillRect(cw * (0.49 + j * 0.07), sy - ch * 0.11, cw * 0.045, ch * 0.11)
          }
        }
        return
      }

      if (shop.style === 'maisonKayser') {
        // White subway tile bakery + warm bread baskets + dark walnut counter (b1f_lucua_east_arcade_04.webp)
        c.fillStyle = '#f5f2ec'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#dcd7ce'
        for (let r = 0; r < 10; r++) c.fillRect(0, (ch * r) / 10, cw, 2)
        // Bakery chalkboard menu
        c.fillStyle = '#2b241f'
        c.fillRect(cw * 0.12, ch * 0.1, cw * 0.76, ch * 0.22)
        label(c, 'BAGUETTE · CROISSANT · PAIN AU CHOCOLAT', cw * 0.5, ch * 0.21, ch * 0.07, '#f2d8a8', 620, 'center', cw * 0.7)
        // Warm golden bread displays
        for (let i = 0; i < 4; i++) {
          const bx = cw * (0.1 + i * 0.21)
          c.fillStyle = '#b98249'
          c.fillRect(bx, ch * 0.5, cw * 0.17, ch * 0.12)
          c.fillStyle = '#d8a45c'
          c.fillRect(bx + 4, ch * 0.44, cw * 0.15, ch * 0.07)
        }
        c.fillStyle = '#3e2a1f'
        c.fillRect(0, ch * 0.64, cw, ch * 0.36)
        return
      }

      if (shop.style === 'biople') {
        // Warm honey-oak slatted shelves & organic apothecary bottles (b1f_lucua_east_arcade_02.webp)
        c.fillStyle = '#e7d5b8'
        c.fillRect(0, 0, cw, ch)
        for (let r = 0; r < 4; r++) {
          const sy = ch * (0.24 + r * 0.19)
          c.fillStyle = '#a47549'
          c.fillRect(cw * 0.06, sy, cw * 0.88, 7)
          for (let i = 0; i < 7; i++) {
            c.fillStyle = ['#6e9460', '#c79252', '#faf6ec', '#4a6b48'][i % 4]
            c.fillRect(cw * (0.1 + i * 0.118), sy - ch * 0.11, cw * 0.065, ch * 0.11)
          }
        }
        c.fillStyle = '#9c6e44'
        c.fillRect(0, ch * 0.84, cw, ch * 0.16)
        return
      }

      if (shop.style === 'ringo') {
        // Crisp white square tiles + bright red apple-pie oven glow
        c.fillStyle = '#f8f6f2'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#e0dcd5'
        for (let r = 0; r < 8; r++) c.fillRect(0, (ch * r) / 8, cw, 2)
        c.fillStyle = '#d4261c'
        c.fillRect(0, ch * 0.64, cw, ch * 0.36)
        // Golden apple pie trays
        for (let i = 0; i < 5; i++) {
          const px = cw * (0.08 + i * 0.175)
          c.fillStyle = '#e3a246'
          c.fillRect(px, ch * 0.44, cw * 0.13, ch * 0.14)
          c.fillStyle = '#f5ca72'
          c.fillRect(px + 4, ch * 0.46, cw * 0.11, ch * 0.06)
        }
        return
      }

      if (shop.style === 'munchen') {
        // Warm timber beer hall & deli glow + red neon bar
        c.fillStyle = '#332319'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#ff3240'
        c.fillRect(cw * 0.08, ch * 0.12, cw * 0.84, ch * 0.05)
        for (let i = 0; i < 4; i++) {
          const wx = cw * (0.1 + i * 0.22)
          c.fillStyle = '#f4cb86'
          c.fillRect(wx, ch * 0.28, cw * 0.15, ch * 0.28)
        }
        c.fillStyle = '#5c3f2b'
        c.fillRect(0, ch * 0.64, cw, ch * 0.36)
        return
      }

      if (shop.style === 'restroomWest') {
        // Architectural warm stone restroom vestibule with recessed dark doorway & AED cabinet
        c.fillStyle = '#ddd6ca'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = '#bfb7a9'
        for (let r = 1; r < 6; r++) c.fillRect(0, (ch * r) / 6, cw, 2)
        // Central recessed entry portal
        c.fillStyle = '#312f2d'
        c.fillRect(cw * 0.34, ch * 0.18, cw * 0.32, ch * 0.82)
        c.fillStyle = '#47433f'
        c.fillRect(cw * 0.37, ch * 0.22, cw * 0.26, ch * 0.78)
        // Accessible & restroom plaques beside portal
        c.fillStyle = '#1e5aa8'
        c.fillRect(cw * 0.16, ch * 0.34, cw * 0.11, ch * 0.18)
        label(c, 'WC', cw * 0.215, ch * 0.43, ch * 0.08, '#ffffff', 780, 'center', cw * 0.09)
        // Red AED emergency station box on right
        c.fillStyle = '#c82824'
        c.fillRect(cw * 0.74, ch * 0.34, cw * 0.11, ch * 0.22)
        label(c, 'AED', cw * 0.795, ch * 0.45, ch * 0.065, '#ffffff', 800, 'center', cw * 0.09)
        return
      }

      if (shop.style === 'galleryWall') {
        // Sleek LUCUA OSAKA B1F architectural travertine showcase & seasonal poster frames
        c.fillStyle = '#dfd8cb'
        c.fillRect(0, 0, cw, ch)
        const posters = [
          { bg: '#222126', accent: '#de768f', top: 'LUCUA OSAKA', sub: 'B1F · B2F BAR & FOODS' },
          { bg: '#f6f2ea', accent: '#c9a468', top: 'WINTER 2026', sub: 'SWEETS & GIFT COLLECTION' },
          { bg: '#1c2b3a', accent: '#62b2d8', top: 'B2F FOOD HALL', sub: 'KITCHEN & MARKET · BARCHICA' },
        ]
        for (let i = 0; i < 3; i++) {
          const px = cw * (0.06 + i * 0.31)
          const pw = cw * 0.26
          const p = posters[i]
          c.fillStyle = '#5c5247'
          c.fillRect(px - 4, ch * 0.14 - 4, pw + 8, ch * 0.68 + 8)
          c.fillStyle = p.bg
          c.fillRect(px, ch * 0.14, pw, ch * 0.68)
          c.fillStyle = p.accent
          c.fillRect(px, ch * 0.14, pw, ch * 0.08)
          label(c, p.top, px + pw * 0.5, ch * 0.44, ch * 0.075, p.bg === '#f6f2ea' ? '#242220' : '#ffffff', 780, 'center', pw * 0.88)
          label(c, p.sub, px + pw * 0.5, ch * 0.58, ch * 0.048, p.accent, 620, 'center', pw * 0.88)
        }
        c.fillStyle = '#5c5247'
        c.fillRect(0, ch * 0.9, cw, ch * 0.1)
        return
      }

      // Refined illuminated retail shelving backdrop for remaining boutiques
      for (let r = 0; r < 3; r++) {
        const sy = ch * (0.28 + r * 0.22)
        c.fillStyle = pal.warmLight ? '#b89f82' : '#b7c0c8'
        c.fillRect(cw * 0.06, sy, cw * 0.88, 6)
        for (let i = 0; i < 6; i++) {
          const bx = cw * (0.1 + i * 0.14)
          const bw = cw * 0.085
          const bh = ch * (0.1 + ((i + r) % 2) * 0.03)
          c.fillStyle = i % 2 ? pal.accent : pal.fasciaFg
          c.fillRect(bx, sy - bh, bw, bh)
          c.fillStyle = 'rgba(255,255,255,0.35)'
          c.fillRect(bx + 2, sy - bh + 3, bw * 0.3, bh - 6)
        }
      }
      c.fillStyle = pal.fasciaBg
      c.fillRect(0, ch * 0.84, cw, ch * 0.16)
    },
    {
      pxPerMeter: 140,
      maxW: 640,
      maxH: 384,
      name: `LUCUA B1 Display ${shop.name}`,
      theme: 'oscLight',
      texts: [],
      role: 'lucua-b1-display',
    },
  )
}

function makePublicBackMat(shop: LucuaB1ShopSpec, w: number, h: number) {
  const pal = SHOP_PALETTES[shop.style]
  return signMaterial(
    `lucua-b1-back-${shop.id}-${w.toFixed(2)}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#e2dbd0'
      c.fillRect(0, 0, cw, ch)
      // Framed architectural travertine showcase recess facing z=-97 or z=-72 public corridors
      c.strokeStyle = '#756656'
      c.lineWidth = 6
      c.strokeRect(cw * 0.06, ch * 0.1, cw * 0.88, ch * 0.78)
      c.fillStyle = '#f8f4ec'
      c.fillRect(cw * 0.08, ch * 0.13, cw * 0.84, ch * 0.72)
      c.fillStyle = pal.accent
      c.fillRect(cw * 0.08, ch * 0.13, cw * 0.84, ch * 0.1)
      label(c, shop.en, cw * 0.5, ch * 0.44, ch * 0.14, '#242220', 760, 'center', cw * 0.76)
      label(c, shop.name, cw * 0.5, ch * 0.62, ch * 0.11, '#5d554c', 600, 'center', cw * 0.76)
      label(c, 'LUCUA B1F', cw * 0.5, ch * 0.77, ch * 0.075, '#de768f', 700, 'center', cw * 0.7)
    },
    {
      pxPerMeter: 130,
      maxW: 512,
      maxH: 384,
      name: `LUCUA B1 Corridor Vitrine ${shop.name}`,
      theme: 'oscLight',
      texts: [shop.en, shop.name, 'LUCUA B1F'],
      role: 'lucua-b1-corridor-vitrine',
    },
  )
}

// ----------------------------------------------------------------------------
// 3. Shopfront & Recessed Alcove 3D Builders (strictly coplanar-free)
// ----------------------------------------------------------------------------

function dirVec(dir: LucuaB1FaceDir): [nx: number, nz: number, yaw: number] {
  switch (dir) {
    case 'south':
      return [0, 1, 0]
    case 'north':
      return [0, -1, pi]
    case 'east':
      return [1, 0, halfPi]
    case 'west':
      return [-1, 0, -halfPi]
  }
}

function drawShopFace(b: Batch, shop: LucuaB1ShopSpec, face: LucuaB1FaceDir) {
  const pal = SHOP_PALETTES[shop.style]
  const [nx, nz, yaw] = dirVec(face)
  const alongX = face === 'north' || face === 'south'
  const span = (alongX ? shop.x1 - shop.x0 : shop.z1 - shop.z0) - 0.08
  const cx =
    face === 'east' ? shop.x1 : face === 'west' ? shop.x0 : (shop.x0 + shop.x1) / 2
  const cz =
    face === 'south' ? shop.z1 : face === 'north' ? shop.z0 : (shop.z0 + shop.z1) / 2

  const px = (along: number, out: number) => cx + (alongX ? along : nx * out)
  const pz = (along: number, out: number) => cz + (alongX ? nz * out : -along)
  const faceW = Math.max(1.2, span)

  // Upper illuminated fascia box (y = 3.06..3.86) + separated crown rail (y = 3.88..3.96)
  b.block(px(0, -0.04), 3.46, pz(0, -0.04), faceW, 0.78, 0.14, pal.trim, steel, yaw)
  b.block(px(0, 0.01), 3.92, pz(0, 0.01), faceW + 0.04, 0.07, 0.18, pal.trim, steel, yaw)
  // Under-fascia canopy glow strip (y = 2.97..3.01, cleanly below fascia box)
  b.block(
    px(0, -0.02),
    2.99,
    pz(0, -0.02),
    faceW - 0.18,
    0.04,
    0.08,
    pal.warmLight ? warm : westCoolGlow,
    glow,
    yaw,
  )

  // Fascia typography & recessed showcase window bays (subdivide wide fronts > 10 m so
  // signage canvas aspect ratio stays well within <= 12% and lettering remains crisp).
  const segments = Math.max(1, Math.ceil(faceW / 9.5))
  const segW = faceW / segments
  const fW = Math.max(1.0, segW - 0.24)
  const fH = 0.7
  const fasciaMat = makeShopFasciaMat(shop, fW, fH)
  const winW = Math.max(0.9, segW - 0.28)
  const winH = 2.66
  const winMat = makeShopWindowMat(shop, winW, winH)
  for (let s = 0; s < segments; s++) {
    const uCenter = -faceW / 2 + (s + 0.5) * segW
    // Fascia typography plane offset +0.028 m outward from fascia front face (+0.03 -> +0.058)
    b.wall(px(uCenter, 0.058), 3.46, pz(uCenter, 0.058), fW, fH, yaw, fasciaMat)
    // Recessed showcase interior wall (-0.09 m) + transparent glass pane (-0.025 m)
    b.wall(px(uCenter, -0.09), 1.58, pz(uCenter, -0.09), winW, winH, yaw, winMat)
    b.block(px(uCenter, -0.025), 1.58, pz(uCenter, -0.025), winW, winH, 0.022, ARCH_GLASS_COLOR, getWindowPane(), yaw)
  }

  // Lower plinth base (y = 0.02..0.20, separated from window bay y = 0.24..2.92)
  b.block(px(0, -0.02), 0.11, pz(0, -0.02), faceW, 0.18, 0.12, pal.trim, steel, yaw)

  // Vertical mullions / light piers (protruding cleanly +0.03 m, vertical span y = 0.22..2.94)
  const bays = Math.max(2, Math.round(faceW / 2.8))
  const isFlagshipLightPier =
    shop.style === 'gu' || shop.style === 'uniqlo' || shop.style === 'uniqloShowcase'
  for (let i = 0; i <= bays; i++) {
    const u = -faceW / 2 + (faceW * i) / bays
    const end = i === 0 || i === bays
    if (isFlagshipLightPier && (end || i % 2 === 0)) {
      b.block(px(u, 0.01), 1.58, pz(u, 0.01), 0.16, 2.72, 0.1, 0xe8edf2, steel, yaw)
      b.block(px(u, 0.068), 1.58, pz(u, 0.068), 0.1, 2.6, 0.025, westCoolGlow, glow, yaw)
    } else {
      const mCol = shop.style === 'maisonKayser' ? walnutWood : shop.style === 'biople' ? oakWood : pal.trim
      b.block(px(u, -0.01), 1.58, pz(u, -0.01), end ? 0.12 : 0.055, 2.72, 0.1, mCol, steel, yaw)
    }
  }

  // Bespoke real-photo hero storefront 3D accents
  if (shop.style === 'munchen') {
    // Vivid glowing red neon accent bar (b1f_lucua1100_concourse_01.webp)
    b.block(px(0, 0.075), 2.91, pz(0, 0.075), faceW - 0.4, 0.065, 0.04, munchenRedGlow, glow, yaw)
  } else if (shop.style === 'mcdonalds' && face === 'north') {
    // Golden Arches black plaque + suspended glowing white McDonald's bar + orange geometric baffle
    const archMat = makeMcDonaldsArchMat(0.86, 0.86)
    b.block(px(-0.8, 0.08), 2.52, pz(-0.8, 0.08), 0.94, 0.94, 0.09, 0x19191c, steel, yaw)
    b.wall(px(-0.8, 0.155), 2.52, pz(-0.8, 0.155), 0.86, 0.86, yaw, archMat)
    // Signature bright orange internal geometric partition visible behind glass
    b.block(px(-2.1, -0.055), 1.58, pz(-2.1, -0.055), 0.14, 2.56, 0.04, mcdOrange, solid, yaw)
    b.block(px(-1.35, -0.055), 1.58, pz(-1.35, -0.055), 0.14, 2.56, 0.04, mcdOrange, solid, yaw)
  } else if (shop.style === 'pressButter') {
    // Matte-black metal horizontal portal transom bar
    b.block(px(0, 0.03), 2.86, pz(0, 0.03), faceW - 0.16, 0.09, 0.09, 0x1a1b1e, steel, yaw)
  } else if (shop.style === 'biople') {
    // Warm honey-oak header & sill bars
    b.block(px(0, 0.025), 2.86, pz(0, 0.025), faceW - 0.12, 0.08, 0.08, oakWood, solid, yaw)
  } else if (shop.style === 'maisonKayser') {
    // Dark walnut French millwork cornice molding
    b.block(px(0, 0.035), 2.87, pz(0, 0.035), faceW - 0.08, 0.12, 0.11, walnutWood, solid, yaw)
  }
}

function drawEastRestroomAlcove(b: Batch, shop: LucuaB1ShopSpec) {
  // Recessed bay lies at x ∈ [62.0, 66.8], z ∈ [-80.2, -78.4] directly in front of the
  // collision core z ∈ [-78.4, -76.2]. Every floor-level kiosk & portal frame stays
  // strictly inside z ∈ [-78.4, -76.2] so free-walk grid probes (z <= -78.7) stay 100% clear.
  const cx = (shop.x0 + shop.x1) / 2
  const w = shop.x1 - shop.x0
  const nicheBackZ = -77.82 // recessed cabinet back wall (0.58 m behind collision line -78.4)
  const frontZ = -80.2

  // Core solid volume behind the recessed kiosk niche (z ∈ [-77.82, -76.24], inset 0.04 m on sides)
  b.block(cx, 1.96, (nicheBackZ + shop.z1 - 0.04) / 2, w - 0.08, 3.88, shop.z1 - 0.04 - nicheBackZ, 0xd4cdc0, getMattePlaster())

  // Overhead alcove fascia beam spanning x ∈ [62.04, 66.76] at z = -80.12 (y = 3.06..3.88)
  b.block(cx, 3.47, frontZ + 0.08, w - 0.08, 0.8, 0.16, 0x2a282a, steel)
  const headerMat = umedaFaceMaterial(
    { jp: 'お手洗 · ATM · パフューマティック', en: 'Restroom · ATM · PERFUMATIC', icons: ['restroom'], align: 'center' },
    w - 0.24,
    0.66,
    'osc',
    'LUCUA B1 Restroom ATM Perfumatic',
  )
  b.wall(cx, 3.47, frontZ - 0.028, w - 0.24, 0.66, pi, headerMat)

  // Warm recessed alcove ceiling + cove downlight strip (y >= 2.93)
  b.block(cx, 3.01, (frontZ + nicheBackZ) / 2, w - 0.12, 0.08, nicheBackZ - frontZ - 0.04, eastPlasterWhite, getMattePlaster())
  b.block(cx, 2.95, (frontZ + shop.z0) / 2, w - 0.6, 0.03, 0.14, eastCoveGlow, glow)

  // Recessed back wall restroom portal + signage (strictly inside z ∈ [-78.4, -77.82])
  b.block(cx, 1.06, nicheBackZ - 0.05, 1.48, 2.08, 0.06, 0x353230, steel)
  b.block(cx, 1.06, nicheBackZ - 0.1, 1.24, 1.96, 0.02, 0x242220, solid)
  umedaWallSign(b, {
    x: cx,
    y: 2.38,
    z: nicheBackZ - 0.09,
    w: 2.0,
    h: 0.46,
    rot: pi,
    theme: 'osc',
    face: { jp: 'お手洗', en: 'Restroom', icons: ['restroom'], align: 'center' },
    name: 'LUCUA B1 Restroom Door',
  })

  // West recessed ATM terminal (strictly flush inside collision solid: z ∈ [-78.39, -77.86])
  const kioskZ = -78.11
  b.block(shop.x0 + 0.72, 1.15, kioskZ, 0.82, 2.18, 0.5, 0x263e63, steel)
  b.block(shop.x0 + 0.72, 1.38, -78.385, 0.56, 0.42, 0.02, 0xd8f1ff, glow)
  const atmSign = umedaFaceMaterial({ jp: 'ATM', en: 'BANK ATM', align: 'center' }, 0.74, 0.28, 'metro', 'LUCUA B1 ATM')
  b.wall(shop.x0 + 0.72, 2.02, -78.39, 0.74, 0.28, pi, atmSign)

  // East recessed PERFUMATIC fragrance dispenser kiosk (strictly flush inside collision solid: z ∈ [-78.39, -77.86])
  b.block(shop.x1 - 0.72, 1.15, kioskZ, 0.86, 2.18, 0.5, 0x1d1c20, steel)
  b.block(shop.x1 - 0.72, 2.27, kioskZ, 0.88, 0.05, 0.54, 0xd4b26e, steel)
  const perfMat = signMaterial(
    'lucua-b1-perfumatic',
    0.76,
    1.56,
    (c, cw, ch) => {
      c.fillStyle = '#18171b'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#d4b26e'
      c.lineWidth = 6
      c.strokeRect(8, 8, cw - 16, ch - 16)
      label(c, 'PERFUMATIC', cw * 0.5, ch * 0.16, ch * 0.075, '#f2d9a2', 780, 'center', cw * 0.84)
      label(c, 'パフューマティック', cw * 0.5, ch * 0.26, ch * 0.05, '#ffffff', 600, 'center', cw * 0.84)
      // Glowing fragrance mist slots
      for (let r = 0; r < 3; r++) {
        c.fillStyle = '#2e2b33'
        c.fillRect(cw * 0.16, ch * (0.38 + r * 0.16), cw * 0.68, ch * 0.1)
        c.fillStyle = '#f5dfb2'
        c.fillRect(cw * 0.22, ch * (0.41 + r * 0.16), cw * 0.16, ch * 0.04)
      }
      label(c, 'FRAGRANCE MIST', cw * 0.5, ch * 0.88, ch * 0.05, '#d4b26e', 620, 'center', cw * 0.8)
    },
    {
      pxPerMeter: 260,
      maxW: 256,
      maxH: 512,
      name: 'PERFUMATIC Kiosk',
      theme: 'osc',
      texts: ['PERFUMATIC', 'パフューマティック'],
      role: 'lucua-b1-kiosk',
    },
  )
  b.wall(shop.x1 - 0.72, 1.24, -78.39, 0.76, 1.56, pi, perfMat)

  // Public back facing south onto z = -72 corridor
  const backMat = makePublicBackMat(shop, w - 0.36, 2.8)
  b.wall(cx, 1.88, shop.z1 + 0.028, w - 0.36, 2.8, 0, backMat)
}

function drawShop(b: Batch, shop: LucuaB1ShopSpec) {
  if (shop.style === 'alcoveEast') {
    drawEastRestroomAlcove(b, shop)
    return
  }

  const pal = SHOP_PALETTES[shop.style]
  const w = shop.x1 - shop.x0
  const d = shop.z1 - shop.z0
  const cx = (shop.x0 + shop.x1) / 2
  const cz = (shop.z0 + shop.z1) / 2
  const coreH = shop.height - 0.16

  // Recessed interior solid core (inset 0.04 m on sides and 0.11 m behind active faces -> zero coplanar!)
  const padW = shop.front === 'east' || shop.front === 'west' || shop.secondaryFront === 'east' || shop.secondaryFront === 'west' ? 0.22 : 0.08
  const padD = shop.front === 'north' || shop.front === 'south' || shop.secondaryFront === 'north' || shop.secondaryFront === 'south' ? 0.22 : 0.08
  b.block(cx, coreH / 2 + 0.02, cz, Math.max(0.4, w - padW), coreH, Math.max(0.4, d - padD), pal.shell, shop.wing === 'lucua1100' ? getCoolPlaster() : getMattePlaster())

  // Active storefront face(s)
  drawShopFace(b, shop, shop.front)
  if (shop.secondaryFront) {
    drawShopFace(b, shop, shop.secondaryFront)
  }

  // West accessible restroom extra illuminated AED & restroom wall header
  if (shop.style === 'restroomWest') {
    umedaWallSign(b, {
      x: shop.x1 + 0.06,
      y: 2.38,
      z: (shop.z0 + shop.z1) / 2,
      w: 3.4,
      h: 0.62,
      rot: halfPi,
      theme: 'osc',
      face: { jp: 'お手洗 · 多機能トイレ', en: 'Restrooms · Accessible Toilet', icons: ['restroom', 'wheelchair'], align: 'center' },
      name: 'LUCUA 1100 B1 West Restroom',
    })
  }

  // Public-facing rear facade of LUCUA East north (z = -92.8 -> faces north) and south (z = -76.2 -> faces south) rows
  if (shop.publicBack) {
    const backDir: LucuaB1FaceDir = shop.front === 'south' ? 'north' : 'south'
    const backZ = backDir === 'north' ? shop.z0 : shop.z1
    const backSign = backDir === 'north' ? -1 : 1
    const backYaw = backDir === 'north' ? pi : 0
    const backW = Math.max(1.2, w - 0.12)

    // Warm travertine rear wall backing with bronze horizontal reveal rails
    b.block(cx, 1.96, backZ - backSign * 0.06, backW, 3.84, 0.1, eastTravertine, getMattePlaster())
    b.block(cx, 0.11, backZ + backSign * 0.01, backW, 0.18, 0.08, eastBronze, steel)
    b.block(cx, 3.88, backZ + backSign * 0.01, backW, 0.1, 0.08, eastBronze, steel)
    b.block(cx, 3.76, backZ + backSign * 0.018, backW - 0.2, 0.04, 0.03, eastCoveGlow, glow)

    // Framed illuminated corridor showcase vitrine(s)
    const nVitrines = Math.max(1, Math.round(backW / 6.5))
    const baySpan = backW / nVitrines
    const vW = Math.min(baySpan - 0.56, 4.6)
    const vH = 2.64
    const backMat = makePublicBackMat(shop, vW, vH)
    for (let vi = 0; vi < nVitrines; vi++) {
      const vx = shop.x0 + 0.06 + (vi + 0.5) * baySpan
      b.wall(vx, 1.88, backZ + backSign * 0.028, vW, vH, backYaw, backMat)
    }
  }
}

// ----------------------------------------------------------------------------
// 4. LUCUA East B1F Ceiling, Cove Wash, Portals, Exits & Tactile Strip
// ----------------------------------------------------------------------------

function buildLucuaEastArchitecture(b: Batch) {
  const arcadeZ = -84.5
  const mattePlaster = getMattePlaster()
  const windowPane = getWindowPane()
  const wellHoles: Bounds2D[] = [
    ...LUCUA_B2_WELL_HOLES.map((h) => ({ x0: h.x0 - 0.04, x1: h.x1 + 0.04, z0: h.z0 - 0.04, z1: h.z1 + 0.04 })),
    ATRIUM_LIFT_SHAFT_BOX,
  ]

  // 4.0 Continuous seamless ceiling backing slab (local y = 4.13..4.19, world y = -1.87..-1.81)
  //     Closes all 0.70 m panel seam gaps across LUCUA East & West Entrance Foyer while staying clear of B2 wells.
  for (const tile of subtractBoxes({ x0: 6.0, x1: 118.0, z0: -93.0, z1: -76.0 }, wellHoles)) {
    b.block(
      (tile.x0 + tile.x1) / 2,
      4.16,
      (tile.z0 + tile.z1) / 2,
      tile.x1 - tile.x0,
      0.06,
      tile.z1 - tile.z0,
      eastWarmShadow,
      mattePlaster,
    )
  }

  // 4a. Pure white stepped floating ceiling light-box panels (local y = 3.95..4.03)
  //     Strictly skipping any panel overlapping inLucuaB2Well(..., 0.55)
  const panelStep = 4.6
  for (let x = 23.0; x <= 111.5; x += panelStep) {
    const px0 = x - 1.95
    const px1 = x + 1.95
    const pz0 = arcadeZ - 2.65
    const pz1 = arcadeZ + 2.65

    if (!panelHitsWell(px0, px1, pz0, pz1, 0.55)) {
      // Main stepped floating pure-white plaster soffit slab (y = 3.95..4.03)
      b.block(x, 3.99, arcadeZ, 3.9, 0.08, 5.3, eastPlasterWhite, mattePlaster)
      // Upper recessed warm shadow step (y = 4.06..4.11, distinct Y & narrower footprint -> zero coplanar!)
      b.block(x, 4.085, arcadeZ, 3.56, 0.05, 4.86, eastWarmShadow, mattePlaster)
      // Recessed warm-white ceiling downlights (y = 3.92..3.94)
      for (const dz of [-1.65, 1.65]) {
        for (const dx of [-1.05, 1.05]) {
          b.block(x + dx, 3.93, arcadeZ + dz, 0.18, 0.024, 0.18, 0x5c5852, steel, 0, 0, 0, disc)
          b.block(x + dx, 3.912, arcadeZ + dz, 0.13, 0.012, 0.13, 0xfff5e2, glow, 0, 0, 0, disc)
        }
      }
    } else {
      // Above escalator wells: keep well completely open, run sleek lit soffit strips over N & S side aisles
      for (const sz of [-87.55, -81.45]) {
        if (panelHitsWell(px0, px1, sz - 0.6, sz + 0.6, 0.45)) continue
        b.block(x, 4.01, sz, 3.9, 0.07, 1.2, eastPlasterWhite, mattePlaster)
        b.block(x, 3.955, sz, 0.16, 0.02, 0.16, 0x5c5852, steel, 0, 0, 0, disc)
        b.block(x, 3.94, sz, 0.11, 0.01, 0.11, 0xfff5e2, glow, 0, 0, 0, disc)
      }
    }
  }

  // 4b. Continuous warm 3500K indirect cove wash light strips along both arcade flanks
  for (const flankZ of [-88.42, -80.58]) {
    for (let x = 22.0; x < 113.0; x += 6.5) {
      const len = Math.min(6.2, 113.0 - x)
      const cx = x + len / 2
      if (panelHitsWell(x, x + len, flankZ - 0.25, flankZ + 0.25, 0.45)) continue
      b.block(cx, 4.06, flankZ, len, 0.05, 0.24, eastPlasterWhite, mattePlaster)
      b.block(cx, 4.02, flankZ + (flankZ < arcadeZ ? 0.1 : -0.1), len - 0.08, 0.032, 0.075, eastCoveGlow, glow)
    }
  }

  // 4c. West Entrance Foyer tightened aluminum louver slats (0.60 m pitch) with solid dark-plenum backing
  b.block(13.0, 4.105, -85.0, 14.0, 0.03, 13.4, 0x35373a, steel)
  for (let x = 6.4; x <= 19.6; x += 0.6) {
    b.block(x, 4.035, -85.0, 0.085, 0.095, 13.0, 0xe7e5df, steel)
  }
  for (let x = 7.6; x <= 18.8; x += 2.4) {
    for (const dz of [-4.0, 0, 4.0]) {
      b.block(x, 3.975, -85.0 + dz, 0.15, 0.015, 0.15, 0xfff6e8, glow, 0, 0, 0, disc)
    }
  }

  // 4d. Dark warm-grey stone West Portal + Rose-Pink LUCUA fascia (x = 20.6) & East Exit Portal (x = 113.2)
  const portalW = LUCUA_B1_EAST_BOUNDS.z1 - LUCUA_B1_EAST_BOUNDS.z0 // 17 m total, arcade span 8.6 m
  void portalW
  for (const portal of lucuaB1Portals) {
    const isWest = portal.id === 'westPortal'
    const span = portal.z1 - portal.z0 // 8.6 m
    const midZ = (portal.z0 + portal.z1) / 2 // -84.5

    // Two flanking stone / brushed-steel entrance jamb piers + retracted pocket-door frame trim
    // strictly inside each jamb collision solid (x ∈ [portal.x ± 0.48], z ∈ [-89.84, -88.96] & [-80.04, -79.16])
    for (const [idx, jz] of portal.jambZ.entries()) {
      const side = idx === 0 ? -1 : 1
      b.block(portal.x, 1.98, jz, 0.9, 3.92, 0.78, isWest ? eastStonePortal : 0x777c82, isWest ? mattePlaster : steel)
      b.block(portal.x, 0.12, jz, 0.94, 0.22, 0.82, eastStoneGroove, steel)
      // Horizontal architectural stone block mortar grooves (west portal)
      if (isWest) {
        for (const gy of [0.88, 1.64, 2.4, 3.16]) {
          b.block(portal.x, gy, jz, 0.94, 0.032, 0.8, eastStoneGroove, steel)
        }
      }
      // Retracted automatic glass-door pocket frame stiles flush inside jamb inner edge (never entering z ∈ [-88.96, -80.04])
      const stileZ = jz - side * 0.422
      b.block(portal.x, 1.66, stileZ, 0.22, 2.84, 0.032, isWest ? 0x202226 : steelGray, steel)
      b.block(portal.x, 1.66, jz - side * 0.402, 0.04, 2.78, 0.014, ARCH_GLASS_COLOR, windowPane)
    }

    // Overhead portal lintel beam (y = 3.12..3.96) + backlit fascia on BOTH faces
    b.block(portal.x, 3.54, midZ, 0.26, 0.82, span + 0.16, isWest ? 0x222326 : 0x3b3f45, steel)
    b.block(portal.x, 3.09, midZ, 0.18, 0.035, span - 0.3, eastCoveGlow, glow)
    const fasciaW = span - 0.44
    const fasciaH = 0.68
    const mat = isWest ? makeLucuaPortalFascia(fasciaW, fasciaH) : makeEastExitFascia(fasciaW, fasciaH)
    for (const s of [-1, 1]) {
      b.wall(portal.x + s * 0.158, 3.54, midZ, fasciaW, fasciaH, s > 0 ? halfPi : -halfPi, mat)
    }
  }

  // 4e. West Approach Double-Band Transit Sign (b1f_lucua_east_arcade_01.webp) + East Wall Directory
  umedaHangingSign(b, {
    x: 16.2,
    y: 3.24,
    z: arcadeZ,
    w: 4.4,
    h: 0.78,
    rot: -halfPi,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'umedaTransit',
    name: 'LUCUA East B1 West Approach',
    front: {
      jp: '茶屋町方面 · 御堂筋線・阪急電車',
      en: 'For Chayamachi · Midosuji Line / Hankyu',
      badges: ['M16', 'HK'],
      arrow: 'up',
    },
    back: {
      jp: 'JR大阪駅 中央北口 · グランフロント大阪',
      en: 'JR Osaka Central North · Grand Front',
      badges: ['JR'],
      arrow: 'up',
      theme: 'grandFront',
    },
  })

  umedaWallSign(b, {
    x: 117.85,
    y: 2.34,
    z: arcadeZ,
    w: 4.2,
    h: 0.78,
    rot: -halfPi,
    theme: 'umedaTransit',
    face: {
      jp: '御堂筋線 梅田駅 · 御堂筋側EV（B2–2F）· LINKS',
      en: 'Midosuji Line Umeda · Midosuji Lift · LINKS UMEDA',
      badges: ['M16', 'HK'],
      icons: ['elevator'],
      arrow: 'right',
    },
    name: 'LUCUA East B1 East Foyer Directory',
  })

  // 4f. Green Illuminated Emergency Exit Signs (非常口) hanging cleanly anchored into 4.13 ceiling backing
  const exitMat = makeEmergencyExitMat(0.62, 0.28)
  for (const ex of [29.5, 58.0, 86.0, 107.5]) {
    b.block(ex, 3.22, -88.15, 0.68, 0.34, 0.08, 0xdfe2e4, steel)
    b.block(ex, 3.76, -88.15, 0.032, 0.74, 0.032, 0xd8dad6, steel)
    for (const s of [-1, 1]) {
      b.wall(ex, 3.22, -88.15 + s * 0.068, 0.62, 0.28, s > 0 ? 0 : pi, exitMat)
    }
  }

  // 4g. Yellow Central Tactile Guiding Strip (点字ブロック) cleanly routing around escalator wells
  const tactileRuns: readonly [x0: number, z0: number, x1: number, z1: number][] = [
    [14.0, arcadeZ, 32.0, arcadeZ],
    [32.0, arcadeZ, 32.0, -87.4],
    [32.0, -87.4, 48.0, -87.4],
    [48.0, -87.4, 48.0, arcadeZ],
    [48.0, arcadeZ, 80.5, arcadeZ],
    [80.5, arcadeZ, 80.5, -87.4],
    [80.5, -87.4, 96.5, -87.4],
    [96.5, -87.4, 96.5, arcadeZ],
    [96.5, arcadeZ, 115.2, arcadeZ],
  ]
  for (const [x0, z0, x1, z1] of tactileRuns) {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const yaw = Math.atan2(x1 - x0, z1 - z0)
    b.block((x0 + x1) / 2, 0.014, (z0 + z1) / 2, 0.34, 0.02, len - 0.04, tactileYellow, jrPbr().tactilePbr, yaw)
  }

  // 4h. Architectural pilaster dividers between neighboring LUCUA East shops (0.04 m reveal gap -> zero coplanar!)
  const eastPilasters: readonly [x: number, z: number][] = [
    [30.5, -88.82],
    [37.1, -88.82],
    [43.7, -88.82],
    [63.3, -88.82],
    [97.7, -88.82],
    [31.5, -80.18],
    [37.3, -80.18],
    [61.9, -80.18],
    [66.9, -80.18],
    [72.3, -80.18],
    [90.3, -80.18],
    [97.7, -80.18],
    [105.1, -80.18],
    [33.5, -101.57],
    [41.3, -101.57],
  ]
  for (const [px, pz] of eastPilasters) {
    b.block(px, 1.98, pz, 0.12, 3.88, 0.14, eastTravertine, steel)
  }
}

// ----------------------------------------------------------------------------
// 5. LUCUA 1100 B1F High-Key 4000K Ceiling, Brand Cubes, Tables & Stone Piers
// ----------------------------------------------------------------------------

function drawGarmentTable(b: Batch, t: Lucua1100TableSpec) {
  const cx = (t.x0 + t.x1) / 2
  const cz = (t.z0 + t.z1) / 2
  const w = t.x1 - t.x0
  const d = t.z1 - t.z0
  const isGu = t.brand === 'gu'

  // Oak wood retail display table plinth + shelf carcass (strictly separated vertical tiers)
  b.block(cx, 0.08, cz, w - 0.12, 0.14, d - 0.12, 0x3b3835, steel)
  b.block(cx, 0.48, cz, w - 0.04, 0.62, d - 0.04, oakWood, solid)
  b.block(cx, 0.83, cz, w, 0.06, d, isGu ? 0xc2996d : 0xf4f4f2, solid)

  // Folded garment stacks neatly arranged along tabletop (y = 0.87..1.05)
  const palette = isGu
    ? [0x2c3645, 0xe8dfd1, 0x5d6b56, 0x8f3a36, 0x383a40, 0xc9a982]
    : [0xc82a34, 0x223248, 0xf2ede4, 0x455246, 0x6c4c3e, 0x2b2d32]
  const cols = 7
  const stepX = (w - 0.8) / cols
  for (let i = 0; i < cols; i++) {
    const gx = t.x0 + 0.4 + (i + 0.5) * stepX
    for (const row of [-0.46, 0.46]) {
      const col = palette[(i + (row > 0 ? 2 : 0)) % palette.length]
      b.block(gx, 0.94, cz + row, stepX * 0.66, 0.12, 0.56, col, solid)
      b.block(gx, 1.03, cz + row, stepX * 0.58, 0.05, 0.48, palette[(i + 3) % palette.length], solid)
    }
  }

  // Tabletop brand price/promo card holder (y = 0.87..1.16)
  b.block(cx, 1.01, cz, 0.52, 0.28, 0.06, isGu ? 0x1324cf : 0xd91525, steel)
}

function drawHangingCube(b: Batch, x: number, z: number, brand: 'gu' | 'uniqlo') {
  const size = 0.78
  const cy = 3.44
  const mat = makeCubeLogoMat(brand, size - 0.04)
  const coreCol = brand === 'gu' ? 0x1324cf : 0xd91525

  // Cube core + suspension rod up to ceiling
  b.block(x, cy, z, size, size, size, coreCol, steel)
  b.block(x, (cy + size / 2 + LUCUA_B1_CEIL_LOCAL_Y) / 2, z, 0.045, LUCUA_B1_CEIL_LOCAL_Y - (cy + size / 2) - 0.02, 0.045, steelGray, steel)

  // Four glowing vertical sign faces offset +0.028 m outward
  const off = size / 2 + 0.028
  b.wall(x, cy, z + off, size - 0.04, size - 0.04, 0, mat)
  b.wall(x, cy, z - off, size - 0.04, size - 0.04, pi, mat)
  b.wall(x + off, cy, z, size - 0.04, size - 0.04, halfPi, mat)
  b.wall(x - off, cy, z, size - 0.04, size - 0.04, -halfPi, mat)
}

function buildLucua1100Architecture(b: Batch) {
  const mattePlaster = getMattePlaster()
  const coolPlaster = getCoolPlaster()
  const wellHoles: Bounds2D[] = [
    ...LUCUA_B2_WELL_HOLES.map((h) => ({
      x0: h.x0 - 0.04,
      x1: h.x1 + 0.04,
      z0: h.z0 - 0.04,
      z1: h.z1 + 0.04,
    })),
    // B1->1F escalator #128 rising on the south seam east edge (x ≈ -19.98, z ∈ [-70.8, -65.5])
    { x0: -22.2, x1: -18.5, z0: -70.8, z1: -65.5 },
  ]

  // 5.0 Continuous seamless ceiling backing closing all 0.70 m panel gaps & East/West seam corridors (local y = 4.13..4.19)
  for (const zone of [
    LUCUA_B1_WEST_BOUNDS,
    LUCUA_B1_WEST_NORTH_LINK,
    LUCUA_B1_WEST_EAST_NORTH_SEAM,
    LUCUA_B1_WEST_EAST_SOUTH_SEAM,
  ]) {
    for (const tile of subtractBoxes(zone, wellHoles)) {
      b.block(
        (tile.x0 + tile.x1) / 2,
        4.16,
        (tile.z0 + tile.z1) / 2,
        tile.x1 - tile.x0,
        0.06,
        tile.z1 - tile.z0,
        0xe4e9ef,
        coolPlaster,
      )
    }
  }

  // 5a. High-key 4000K cool-white ceiling panel grid & dense round downlights
  //     Strictly skipping any cell overlapping inLucuaB2Well(..., 0.55)
  const cellX = 6.2
  const cellZ = 5.4
  for (let x = LUCUA_B1_WEST_BOUNDS.x0 + 3.4; x <= LUCUA_B1_WEST_BOUNDS.x1 - 2.6; x += cellX) {
    for (let z = LUCUA_B1_WEST_BOUNDS.z0 + 3.0; z <= LUCUA_B1_WEST_BOUNDS.z1 - 3.0; z += cellZ) {
      const px0 = x - 2.75
      const px1 = x + 2.75
      const pz0 = z - 2.35
      const pz1 = z + 2.35
      if (panelHitsWell(px0, px1, pz0, pz1, 0.55)) continue

      // Flat cool-white ceiling panel (y = 3.98..4.05) + crisp linear 4000K glow slot (y = 4.08)
      b.block(x, 4.015, z, 5.5, 0.07, 4.7, westCeilWhite, coolPlaster)
      b.block(x, 4.08, z, 5.1, 0.03, 0.14, westCoolGlow, glow)

      // Dense 2x2 round recessed cool-white downlights per bay (b1f_lucua1100_concourse_03.jpg)
      for (const dx of [-1.45, 1.45]) {
        for (const dz of [-1.15, 1.15]) {
          b.block(x + dx, 3.962, z + dz, 0.18, 0.022, 0.18, 0xc4cbd4, steel, 0, 0, 0, disc)
          b.block(x + dx, 3.946, z + dz, 0.13, 0.01, 0.13, westCoolGlow, glow, 0, 0, 0, disc)
        }
      }
    }
  }

  // 5b. Grand Front North Connector (x ∈ [-64, -50], z ∈ [-117, -104]) tightened aluminum louver ceiling w/ solid backing
  for (let z = LUCUA_B1_WEST_NORTH_LINK.z0 + 0.6; z <= LUCUA_B1_WEST_NORTH_LINK.z1 - 0.6; z += 0.72) {
    b.block(-57.0, 4.05, z, 13.4, 0.08, 0.085, 0xe8edf2, steel)
  }
  for (let z = LUCUA_B1_WEST_NORTH_LINK.z0 + 1.4; z <= LUCUA_B1_WEST_NORTH_LINK.z1 - 0.8; z += 2.4) {
    for (const dx of [-3.8, 0, 3.8]) {
      b.block(-57.0 + dx, 3.98, z, 0.14, 0.015, 0.14, westCoolGlow, glow, 0, 0, 0, disc)
    }
  }

  // 5c. East North Seam (z ∈ [-101.5, -92.5]) & East South Seam (z ∈ [-78, -66]) tightened transition louvers w/ solid backing
  for (let x = LUCUA_B1_WEST_EAST_NORTH_SEAM.x0 + 0.8; x <= LUCUA_B1_WEST_EAST_NORTH_SEAM.x1 - 0.6; x += 0.75) {
    b.block(x, 4.05, -97.0, 0.085, 0.08, 8.6, 0xe8edf2, steel)
  }
  for (let x = LUCUA_B1_WEST_EAST_NORTH_SEAM.x0 + 2.0; x <= LUCUA_B1_WEST_EAST_NORTH_SEAM.x1 - 1.5; x += 2.6) {
    b.block(x, 3.98, -97.0, 0.14, 0.015, 0.14, westCoolGlow, glow, 0, 0, 0, disc)
  }
  const southSeamCx = (LUCUA_B1_WEST_EAST_SOUTH_SEAM.x0 + LUCUA_B1_WEST_EAST_SOUTH_SEAM.x1) / 2
  for (let z = LUCUA_B1_WEST_EAST_SOUTH_SEAM.z0 + 0.8; z <= -71.0; z += 0.75) {
    b.block(southSeamCx, 4.05, z, 5.2, 0.08, 0.085, 0xe8edf2, steel)
  }
  for (const z of [-75.5, -72.0]) {
    b.block(southSeamCx, 3.98, z, 0.14, 0.015, 0.14, westCoolGlow, glow, 0, 0, 0, disc)
  }

  // 5d. Rough-hewn warm-grey stone structural piers (b1f_lucua1100_concourse_02.webp)
  for (const [cx, cz] of lucua1100Columns) {
    b.block(cx, 2.08, cz, 0.88, 3.92, 0.88, westStonePier, mattePlaster)
    b.block(cx, 0.12, cz, 0.94, 0.22, 0.94, westCharcoal, steel)
    for (const jy of [0.85, 1.58, 2.31, 3.04, 3.76]) {
      b.block(cx, jy, cz, 0.92, 0.032, 0.92, westStoneJoint, steel)
    }
  }

  // 5e. 3D Oak Garment Display Tables (GU & UNIQLO)
  for (const t of lucua1100Tables) {
    drawGarmentTable(b, t)
  }

  // 5f. Iconic Suspended Royal-Blue GU & Crimson-Red UNIQLO Cube Lightboxes (overhead y = 3.44)
  const cubes: readonly [x: number, z: number, brand: 'gu' | 'uniqlo'][] = [
    [-93.0, -90.5, 'gu'],
    [-72.0, -90.5, 'gu'],
    [-93.0, -77.5, 'gu'],
    [-72.0, -77.5, 'gu'],
    [-48.0, -90.5, 'uniqlo'],
    [-35.0, -90.5, 'uniqlo'],
    [-54.0, -77.5, 'uniqlo'],
    [-35.0, -77.5, 'uniqlo'],
  ]
  for (const [cx, cz, brand] of cubes) {
    drawHangingCube(b, cx, cz, brand)
  }

  // 5g. Interior LUCUA 1100 Charcoal Hanging Wayfinding Signs (matching b1f_lucua1100_concourse_03.jpg)
  //     Positioned cleanly away from lucuaUndergroundLinks.ts signs (-81.75 & -41.75)
  umedaHangingSign(b, {
    x: -72.0,
    y: 3.16,
    z: -84.0,
    w: 3.8,
    h: 0.72,
    rot: halfPi,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA 1100 B1 Central Concourse Sign',
    front: {
      jp: 'B1 レディス・メンズ（UNIQLO）· 中央北口',
      en: 'B1 UNIQLO · Central North Gate',
      floor: 'B1',
      arrow: 'up',
    },
    back: {
      jp: 'B1 ジーユー（GU）· B2 バル＆Foods',
      en: 'B1 GU · B2 LUCUA Food Hall',
      floor: 'B2',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
  })

  umedaHangingSign(b, {
    x: -34.0,
    y: 3.16,
    z: -84.0,
    w: 3.8,
    h: 0.72,
    rot: -halfPi,
    ceilingY: LUCUA_B1_CEIL_LOCAL_Y,
    theme: 'lucua',
    name: 'LUCUA 1100 B1 East Approach Sign',
    front: {
      jp: 'B2 バル＆Foods · グランフロント大阪',
      en: 'B2 Bar & Foods · Grand Front Osaka',
      floor: 'B2',
      icons: ['escalatorDown'],
      arrow: 'up',
    },
    back: {
      jp: 'JR大阪駅 中央北口 · LUCUA B1',
      en: 'JR Osaka Central North · LUCUA East B1',
      badges: ['JR'],
      arrow: 'up',
      theme: 'umedaTransit',
    },
  })

  // 5h. Yellow Tactile Guiding Strips along LUCUA 1100 Boulevards & Grand Front Connector
  const westTactile: readonly [x0: number, z0: number, x1: number, z1: number][] = [
    [-103.0, -96.8, -10.0, -96.8],
    [-103.0, -70.8, -20.5, -70.8],
    [-57.0, -116.0, -57.0, -96.8],
  ]
  for (const [x0, z0, x1, z1] of westTactile) {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const yaw = Math.atan2(x1 - x0, z1 - z0)
    b.block((x0 + x1) / 2, 0.014, (z0 + z1) / 2, 0.34, 0.02, len - 0.04, tactileYellow, jrPbr().tactilePbr, yaw)
  }
}

// ----------------------------------------------------------------------------
// 6. Public Entry Point
// ----------------------------------------------------------------------------

export function addLucuaB1(root: T.Object3D) {
  const group = new T.Group()
  group.name = 'LUCUA & LUCUA 1100 B1F Shopping Concourses'
  group.position.y = LUCUA_B1_Y
  root.add(group)

  const b = new Batch(group)
  for (const shop of lucuaB1Shops) {
    drawShop(b, shop)
  }
  buildLucuaEastArchitecture(b)
  buildLucua1100Architecture(b)
  b.finish(115)

  return (p: Pos) => {
    group.visible = p.y < -0.5
  }
}
