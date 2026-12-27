import * as T from 'three'
import { Batch, canvas, contact, glass, glow, label, random, solid, steel, warm } from '../../../../core/art.ts'
import type { Pos } from '../../../../core/world.ts'
import { crostEntrances } from '../underground/crostLayout.ts'
import {
  drawArrow,
  drawPictogram,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../../signage/index.ts'
import {
  EKI_Y,
  ekiHighBays,
  ekiLowDeck,
  ekiLowFront,
  ekiMarcheBlocks,
  ekiMarcheTenants,
  ekiSoffitY,
  ekiStairPockets,
  gatePaidCheeks,
  sakuraPaidBenches,
  sakuraPaidColumns,
  sakuraWell,
  type EkiFace,
  type EkiTenant,
} from './ekiMarcheLayout.ts'

// ============================================================================
// Eki Marche Osaka 1F Indoor Shopping Street, Eki Marche Gate Paid Approach,
// and 1F Sakurabashi Gate Paid Hall (2026-12-15 verified interior completion)
//
// Zero DoubleSide on signage, exact world aspect ratio via signMaterial /
// umedaFaceMaterial, zero legacy navy hex, zero CJK in en strings, >= 0.02 m offsets.
// ============================================================================

const pi = Math.PI
const honeyOak = 0xb98d5c
const warmOak = 0x9b7146
const darkOak = 0x5c3f28
const walnut = 0x4a3324
const charcoal = 0x22252b
const matteBlack = 0x1b1d22
const warmStone = 0xe4d9c6
const travertine = 0xdcd1be
const creamPlaster = 0xf0e8d9
const burgundy = 0x6b202b
const forestGreen = 0x254938
const whiteTile = 0xf1f2ef
const silverMetal = 0xc3c8cc
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const potGeo = new T.CylinderGeometry(0.28, 0.21, 0.42, 12)
const barrelGeo = new T.CylinderGeometry(0.32, 0.29, 0.72, 14)

const clearGlass = new T.MeshStandardMaterial({
  color: 0xa6cad6,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  metalness: 0.35,
  roughness: 0.14,
})

const frostedGlass = new T.MeshStandardMaterial({
  color: 0xfff7e8,
  emissive: 0xffeacc,
  emissiveIntensity: 0.55,
  roughness: 0.35,
  metalness: 0.08,
})

// ----------------------------------------------------------------------------
// Shared Procedural Architectural Materials
// ----------------------------------------------------------------------------
function beigeTileFloorMaterial() {
  const rng = random(20260714)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#e4d8c4'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        const v = Math.floor((rng() - 0.5) * 10)
        c.fillStyle = `rgb(${228 + v},${216 + v},${196 + v})`
        c.fillRect(x + 2, y + 2, 124, 124)
      }
    }
    c.fillStyle = '#bfb19b'
    for (let i = 0; i < 512; i += 128) {
      c.fillRect(0, i, 512, 2)
      c.fillRect(i, 0, 2, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: 0.44, metalness: 0.05 })
}

function timberPlankFloorMaterial() {
  const rng = random(20260717)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#a97e52'
    c.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 16; row++) {
      const y = row * 32
      const shade = Math.floor((rng() - 0.5) * 26)
      c.fillStyle = `rgb(${168 + shade},${124 + Math.floor(shade * 0.8)},${80 + Math.floor(shade * 0.6)})`
      c.fillRect(0, y + 1, 512, 30)
      c.fillStyle = '#735131'
      c.fillRect(0, y, 512, 1.5)
      const seam = ((row * 173) % 440) + 36
      c.fillRect(seam, y, 2, 32)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: 0.54, metalness: 0.04 })
}

function sakuraGraniteFloorMaterial(repeatX = 1, repeatZ = 1) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#cacbc7'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#a4a6a2'
    for (let i = 0; i < 512; i += 128) {
      c.fillRect(0, i, 512, 2)
      c.fillRect(i, 0, 2, 512)
    }
    // Signature Sakurabashi small charcoal square accent inserts at grid intersections
    c.fillStyle = '#33363b'
    for (const [x, y] of [
      [128, 128],
      [384, 384],
    ]) {
      c.fillRect(x - 16, y - 16, 32, 32)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.06 })
}

function oakCeilingMaterial() {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#cfa472'
    c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 32) {
      c.fillStyle = x % 64 === 0 ? '#c39562' : '#d5ad7c'
      c.fillRect(x + 2, 0, 28, 512)
      c.fillStyle = '#8b633c'
      c.fillRect(x, 0, 2, 512)
    }
    for (let y = 0; y < 512; y += 256) {
      c.fillStyle = '#996e45'
      c.fillRect(0, y, 512, 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.56,
    metalness: 0.04,
    emissive: 0x3c2b1a,
    emissiveIntensity: 0.22,
  })
}

function whiteGridSoffitMaterial() {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#f2f2ee'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#c4c6c8'
    for (let i = 0; i < 512; i += 128) {
      c.fillRect(0, i, 512, 2)
      c.fillRect(i, 0, 2, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.44,
    metalness: 0.14,
    emissive: 0x3b3d40,
    emissiveIntensity: 0.24,
  })
}

function travertineWallMaterial() {
  const rng = random(20261215)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#ded3c0'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 64) {
      const shift = Math.floor((rng() - 0.5) * 14)
      c.fillStyle = `rgb(${222 + shift},${211 + shift},${192 + shift})`
      c.fillRect(0, y + 1, 512, 62)
      c.fillStyle = '#b4a792'
      c.fillRect(0, y, 512, 2)
      const joint = (y * 3 + 180) % 512
      c.fillRect(joint, y, 2, 64)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0.05 })
}

function hirobaStripePanelMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-hiroba-diagonal-column',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#c89b66'
      c.fillRect(0, 0, w, h)
      // Vertical timber plank seams
      for (let x = 0; x < w; x += Math.max(18, w / 16)) {
        c.fillStyle = 'rgba(118, 78, 42, 0.28)'
        c.fillRect(x, 0, 2, h)
      }
      // Iconic diagonal burgundy stripes inlaid across warm oak planks
      c.save()
      c.fillStyle = '#742029'
      for (const off of [-w * 0.52, w * 0.08, w * 0.68]) {
        c.beginPath()
        c.moveTo(off, 0)
        c.lineTo(off + w * 0.16, 0)
        c.lineTo(off + w * 0.62, h)
        c.lineTo(off + w * 0.46, h)
        c.closePath()
        c.fill()
      }
      // Crisp white vertical-diagonal EKI MARCHE emblem pill on center stripe
      c.translate(w * 0.44, h * 0.42)
      c.rotate(0.45)
      c.fillStyle = '#fff9ef'
      c.beginPath()
      c.arc(0, -34, 16, 0, pi * 2)
      c.strokeStyle = '#fff9ef'
      c.lineWidth = 3
      c.stroke()
      label(c, 'エキ', 0, -34, 13, '#fff9ef', 780, 'center')
      label(c, 'EKI MARCHÉ', 0, 20, 18, '#fff9ef', 720, 'center')
      c.restore()
    },
    {
      pxPerMeter: 180,
      maxW: 512,
      maxH: 768,
      lit: false,
      name: 'Eki Maru Hiroba diagonal stripe oak cladding',
      theme: 'osc',
      texts: ['EKI MARCHÉ'],
      role: 'architectural-cladding',
    },
  )
}

function hirobaEmblemMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-hiroba-circle-logo',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#c89b66'
      c.fillRect(0, 0, w, h)
      // Circular black ring with bold calligraphic "エキマルひろば" + "EKI MARU HIROBA"
      const cx = w * 0.25
      const cy = h * 0.44
      const r = h * 0.34
      c.strokeStyle = '#1b1d20'
      c.lineWidth = Math.max(4, h * 0.045)
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.stroke()
      label(c, 'エキ', cx, cy, r * 0.84, '#1b1d20', 860, 'center')
      label(c, 'ひろば', w * 0.64, h * 0.42, h * 0.44, '#1b1d20', 840, 'center', w * 0.56)
      c.fillStyle = '#1b1d20'
      c.fillRect(w * 0.38, h * 0.72, w * 0.54, h * 0.22)
      label(c, 'EKI MARU HIROBA', w * 0.65, h * 0.83, h * 0.16, '#fff8ed', 720, 'center', w * 0.5)
    },
    {
      pxPerMeter: 260,
      maxW: 512,
      maxH: 256,
      lit: true,
      name: 'Eki Maru Hiroba emblem sign',
      theme: 'oscLight',
      texts: ['エキマルひろば', 'EKI MARU HIROBA'],
      role: 'mall-landmark',
    },
  )
}

function wovenWoodFrontMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-info-woven-wood',
    worldW,
    worldH,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, h, 0, 0)
      grad.addColorStop(0, '#fff0c4')
      grad.addColorStop(0.55, '#d5a866')
      grad.addColorStop(1, '#9c6e3b')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      const step = 20
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const alt = ((x / step + y / step) & 1) === 0
          c.fillStyle = alt ? 'rgba(110, 68, 28, 0.28)' : 'rgba(255, 240, 198, 0.32)'
          c.fillRect(x + 2, y + 2, step - 4, step - 4)
        }
      }
      c.strokeStyle = '#5e3c1e'
      c.lineWidth = 4
      c.strokeRect(2, 2, w - 4, h - 4)
    },
    {
      pxPerMeter: 180,
      maxW: 768,
      maxH: 256,
      lit: true,
      name: 'Eki Marche backlit woven wood counter front',
      theme: 'osc',
      texts: [],
      role: 'architectural-cladding',
    },
  )
}

function withGreenSaladMedallion(worldW: number, worldH: number) {
  return signMaterial(
    'eki-r12-withgreen-medallion',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#3f3a34'
      c.fillRect(0, 0, w, h)
      const cx = w * 0.5
      const cy = h * 0.5
      const r = Math.min(w, h) * 0.45
      c.fillStyle = '#fcfbf7'
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#252320'
      c.lineWidth = 4
      c.stroke()
      // Crisp illustrated salad bowl ring
      c.fillStyle = '#6db33f'
      c.beginPath()
      c.arc(cx, cy, r * 0.58, 0, pi * 2)
      c.fill()
      const slices: [number, number, string][] = [
        [-pi * 0.9, -pi * 0.4, '#e65532'],
        [-pi * 0.4, pi * 0.05, '#f2c94c'],
        [pi * 0.05, pi * 0.48, '#8d3b8c'],
        [pi * 0.48, pi * 0.9, '#ebe0c2'],
        [pi * 0.9, pi * 1.1, '#f0823c'],
      ]
      for (const [a0, a1, col] of slices) {
        c.fillStyle = col
        c.beginPath()
        c.moveTo(cx, cy)
        c.arc(cx, cy, r * 0.44, a0, a1)
        c.closePath()
        c.fill()
      }
      label(c, 'サラダボウル専門店', cx, cy - r * 0.72, r * 0.19, '#1f2320', 760, 'center', r * 1.35)
      label(c, 'With Green', cx, cy + r * 0.75, r * 0.24, '#1f2320', 760, 'center', r * 1.2)
    },
    {
      pxPerMeter: 320,
      maxW: 384,
      maxH: 384,
      lit: true,
      name: 'R12 With Green salad bowl emblem',
      theme: 'oscLight',
      texts: ['サラダボウル専門店', 'With Green'],
      role: 'tenant-fascia',
    },
  )
}

function bioralPlankSignMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-f17-bioral-sign',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#c99f6b'
      c.fillRect(0, 0, w, h)
      for (let x = 0; x < w; x += Math.max(16, w / 22)) {
        c.fillStyle = x % 32 === 0 ? 'rgba(130, 86, 44, 0.22)' : 'rgba(246, 224, 186, 0.16)'
        c.fillRect(x, 0, w / 24, h)
      }
      c.strokeStyle = '#7b7c7a'
      c.lineWidth = Math.max(6, h * 0.04)
      c.strokeRect(w * 0.14, h * 0.34, w * 0.72, h * 0.5)
      label(c, 'Natural Supermarket', w * 0.5, h * 0.2, h * 0.17, '#ffffff', 720, 'center', w * 0.82)
      label(c, 'BIO-RAL', w * 0.5, h * 0.6, h * 0.44, '#ffffff', 900, 'center', w * 0.68)
    },
    {
      pxPerMeter: 260,
      maxW: 1024,
      maxH: 512,
      lit: true,
      name: 'F17 BIO-RAL Natural Supermarket wood-plank fascia',
      theme: 'osc',
      texts: ['Natural Supermarket', 'BIO-RAL'],
      role: 'tenant-fascia',
    },
  )
}

function sevenElevenFasciaMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-g02-7eleven-fascia',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#fafaf8'
      c.fillRect(0, 0, w, h)
      const bandTop = h * 0.26
      const bandH = h * 0.15
      c.fillStyle = '#f07822'
      c.fillRect(0, bandTop, w, bandH)
      c.fillStyle = '#008161'
      c.fillRect(0, bandTop + bandH + 4, w, bandH)
      c.fillStyle = '#df2329'
      c.fillRect(0, bandTop + (bandH + 4) * 2, w, bandH)
      // 7-ELEVEN Heart-in emblem badge on left & center
      for (const cx of [w * 0.18, w * 0.56]) {
        c.fillStyle = '#ffffff'
        c.fillRect(cx - h * 0.42, h * 0.08, h * 0.84, h * 0.84)
        c.fillStyle = '#008161'
        c.fillRect(cx - h * 0.36, h * 0.13, h * 0.72, h * 0.54)
        label(c, '7', cx, h * 0.38, h * 0.44, '#f07822', 900, 'center')
        label(c, 'ELEVEN', cx, h * 0.56, h * 0.13, '#ffffff', 800, 'center', h * 0.68)
        label(c, 'Heart-in', cx, h * 0.81, h * 0.18, '#df2329', 760, 'center', h * 0.76)
      }
      label(c, 'ATM · 外貨両替 / Currency Exchange', w * 0.83, h * 0.5, h * 0.22, '#ffffff', 720, 'center', w * 0.3)
    },
    {
      pxPerMeter: 220,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: 'G02 7-Eleven Heart-in fascia',
      theme: 'jrWhite',
      texts: ['7-ELEVEN', 'Heart-in', 'ATM', 'Currency Exchange'],
      role: 'tenant-fascia',
    },
  )
}

function frostedEkiPortalMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-gate-frosted-portal-2026',
    worldW,
    worldH,
    (c, w, h) => {
      // Textured warm-taupe fluted frosted glass backdrop so pure-white illuminated
      // "エキ EKI MARCHÉ OSAKA" lettering pops sharply (matching 2026 gate closeup photo).
      const grad = c.createLinearGradient(0, 0, w, 0)
      grad.addColorStop(0, '#6a655e')
      grad.addColorStop(0.28, '#817b72')
      grad.addColorStop(0.5, '#928b80')
      grad.addColorStop(0.72, '#817b72')
      grad.addColorStop(1, '#6a655e')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      for (let x = 0; x < w; x += Math.max(14, w / 56)) {
        c.fillStyle = 'rgba(42, 38, 34, 0.22)'
        c.fillRect(x, 0, 2, h)
        c.fillStyle = 'rgba(255, 250, 240, 0.14)'
        c.fillRect(x + 2, 0, 2, h)
      }
      // Subtle horizontal brushed-glass bands top & bottom
      c.fillStyle = 'rgba(34, 30, 26, 0.35)'
      c.fillRect(0, 0, w, 6)
      c.fillRect(0, h - 6, w, 6)
      // Circular white "エキ" emblem + crisp white "EKI MARCHÉ OSAKA" w/ soft dark drop shadow
      const cx = w * 0.245
      const cy = h * 0.5
      const r = h * 0.36
      c.save()
      c.shadowColor = 'rgba(24, 21, 18, 0.65)'
      c.shadowBlur = 10
      c.shadowOffsetY = 2
      c.strokeStyle = '#ffffff'
      c.lineWidth = Math.max(6, h * 0.055)
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.stroke()
      label(c, 'エキ', cx, cy, r * 0.85, '#ffffff', 860, 'center')
      label(c, 'EKI MARCHÉ', w * 0.6, h * 0.4, h * 0.44, '#ffffff', 820, 'center', w * 0.48)
      label(c, 'OSAKA', w * 0.6, h * 0.78, h * 0.26, '#ffffff', 720, 'center', w * 0.3)
      c.restore()
    },
    {
      pxPerMeter: 200,
      maxW: 1280,
      maxH: 192,
      lit: true,
      name: 'Eki Marche Osaka frosted glass gate portal',
      theme: 'oscLight',
      texts: ['EKI MARCHÉ', 'OSAKA'],
      role: 'mall-landmark',
    },
  )
}

// Non-blinding illustrated storefront interiors for Kitchen Marche, Deli Street,
// BIO-RAL chillers, G01 Eki Donki, R01 Starbucks, and Retail/Service units.
function kitchenInteriorMaterial(t: EkiTenant, worldW: number, worldH: number) {
  return signMaterial(
    `eki-kitchen-int-${t.code}-${Math.round(worldW * 10)}x${Math.round(worldH * 10)}`,
    worldW,
    worldH,
    (c, w, h) => {
      // Warm semi-open Japanese restaurant interior behind glass & slats
      const bg = c.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, '#6a4b32')
      bg.addColorStop(0.32, '#9a714c')
      bg.addColorStop(0.68, '#7e5a3a')
      bg.addColorStop(1, '#3b291c')
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      // Warm recessed ceiling downlight cones
      const lamps = Math.max(3, Math.round(worldW / 1.15))
      for (let i = 0; i < lamps; i++) {
        const lx = ((i + 0.5) / lamps) * w
        const lg = c.createRadialGradient(lx, h * 0.12, 2, lx, h * 0.22, h * 0.38)
        lg.addColorStop(0, 'rgba(255, 232, 178, 0.75)')
        lg.addColorStop(1, 'rgba(255, 210, 140, 0)')
        c.fillStyle = lg
        c.fillRect(lx - h * 0.4, 0, h * 0.8, h * 0.65)
        c.fillStyle = '#fff0c8'
        c.beginPath()
        c.arc(lx, h * 0.14, Math.max(4, h * 0.025), 0, pi * 2)
        c.fill()
      }
      // Kitchen pass-through window & wooden menu slats inside
      c.fillStyle = '#d4b587'
      c.fillRect(w * 0.06, h * 0.28, w * 0.88, h * 0.34)
      c.fillStyle = '#4a3525'
      c.fillRect(w * 0.08, h * 0.32, w * 0.84, h * 0.26)
      // Subtle warm kitchen counter interior + hanging pendant bulbs
      c.fillStyle = '#b98b58'
      c.fillRect(w * 0.08, h * 0.5, w * 0.84, h * 0.08)
      // Menu board plaques on left & right of counter
      c.fillStyle = t.bg
      c.fillRect(w * 0.1, h * 0.35, w * 0.24, h * 0.14)
      label(c, t.jp, w * 0.22, h * 0.42, h * 0.055, t.fg, 760, 'center', w * 0.21)
      // Food sample vitrine & wooden dining booths along lower section
      c.fillStyle = '#5c3f28'
      c.fillRect(0, h * 0.64, w, h * 0.36)
      c.fillStyle = '#d9bc8c'
      c.fillRect(w * 0.08, h * 0.66, w * 0.84, h * 0.16)
      const dishes = ['#c84a2a', '#e0a838', '#4e7d3c', '#f0dec0', '#8c3424']
      const bowls = Math.max(4, Math.round(worldW * 1.6))
      for (let i = 0; i < bowls; i++) {
        const bx = w * (0.12 + (i * 0.76) / Math.max(1, bowls - 1))
        c.fillStyle = '#26211e'
        c.beginPath()
        c.ellipse(bx, h * 0.75, Math.min(26, w * 0.045), h * 0.036, 0, 0, pi * 2)
        c.fill()
        c.fillStyle = dishes[i % dishes.length]
        c.beginPath()
        c.ellipse(bx, h * 0.735, Math.min(20, w * 0.034), h * 0.025, 0, 0, pi * 2)
        c.fill()
      }
      // Subtle translucent glass sheen streak
      c.fillStyle = 'rgba(255, 250, 240, 0.08)'
      c.fillRect(0, h * 0.22, w, h * 0.42)
    },
    {
      pxPerMeter: 180,
      maxW: 768,
      maxH: 384,
      lit: true,
      name: `Kitchen Marche interior ${t.code}`,
      theme: 'osc',
      texts: [t.jp],
      role: 'storefront-interior',
    },
  )
}

function deliShowcaseMaterial(t: EkiTenant, worldW: number, worldH: number) {
  return signMaterial(
    `eki-deli-show-${t.code}-${Math.round(worldW * 10)}x${Math.round(worldH * 10)}`,
    worldW,
    worldH,
    (c, w, h) => {
      // Back wall (warm limestone / sage for F14 Maikon) + wooden display counter + lit glass trays
      c.fillStyle = t.code === 'F14' ? '#6a755b' : '#c9bda8'
      c.fillRect(0, 0, w, h * 0.56)
      // Back menu boards & warm wood shelf
      c.fillStyle = '#4e3929'
      c.fillRect(w * 0.08, h * 0.14, w * 0.84, h * 0.05)
      c.fillStyle = t.bg
      c.fillRect(w * 0.14, h * 0.22, w * 0.72, h * 0.22)
      label(c, t.jp, w * 0.5, h * 0.31, h * 0.095, t.fg, 800, 'center', w * 0.66)
      label(c, t.sub, w * 0.5, h * 0.4, h * 0.05, t.fg, 580, 'center', w * 0.66)
      // Lit glass display case with two shelves of colorful packaged bento / wagashi / donuts
      c.fillStyle = '#e8dcc4'
      c.fillRect(w * 0.04, h * 0.52, w * 0.92, h * 0.24)
      c.strokeStyle = '#756654'
      c.lineWidth = 4
      c.strokeRect(w * 0.04, h * 0.52, w * 0.92, h * 0.24)
      const trays = Math.max(4, Math.round(worldW * 1.8))
      const colors = ['#c94e32', '#dfab3a', '#4d8242', '#7d3a2c', '#e6c89c', '#985c3a']
      for (const row of [0, 1]) {
        const ry = h * (0.56 + row * 0.1)
        c.fillStyle = '#a89a84'
        c.fillRect(w * 0.05, ry + h * 0.068, w * 0.9, 3)
        for (let i = 0; i < trays; i++) {
          const tx = w * (0.08 + (i * 0.82) / Math.max(1, trays - 1))
          const tw = Math.min(48, (w * 0.72) / trays)
          c.fillStyle = '#2a2420'
          c.fillRect(tx - tw / 2, ry + h * 0.02, tw, h * 0.048)
          c.fillStyle = colors[(i + row * 2) % colors.length]
          c.fillRect(tx - tw * 0.4, ry, tw * 0.8, h * 0.038)
        }
      }
      // Rich wood counter base (gold wave band for F14 Maikon)
      c.fillStyle = t.code === 'F14' ? '#6d391c' : '#4d3627'
      c.fillRect(0, h * 0.76, w, h * 0.24)
      if (t.code === 'F14') {
        c.strokeStyle = '#d4a644'
        c.lineWidth = 3
        for (let x = 16; x < w; x += 36) {
          c.beginPath()
          c.arc(x, h * 0.94, 18, pi, pi * 2)
          c.stroke()
        }
      }
    },
    {
      pxPerMeter: 180,
      maxW: 768,
      maxH: 384,
      lit: true,
      name: `Deli showcase ${t.code}`,
      theme: 'osc',
      texts: [t.jp, t.sub],
      role: 'storefront-interior',
    },
  )
}

function retailShowcaseMaterial(t: EkiTenant, worldW: number, worldH: number) {
  return signMaterial(
    `eki-retail-show-${t.code}-${Math.round(worldW * 10)}x${Math.round(worldH * 10)}`,
    worldW,
    worldH,
    (c, w, h) => {
      const isTiger = t.code === 'F07'
      const isStarbucks = t.code === 'R01'
      const isPokemon = t.code === 'S04'
      c.fillStyle = isStarbucks ? '#3b2c22' : isPokemon ? '#f4e6b8' : isTiger ? '#e6e1d8' : '#dfd7ca'
      c.fillRect(0, 0, w, h)
      // Architectural glass mullion bays with realistic warm shelving & products (non-blinding!)
      const bays = Math.max(2, Math.round(worldW / 1.5))
      const bw = w / bays
      for (let bIdx = 0; bIdx < bays; bIdx++) {
        const x0 = bIdx * bw + 8
        const innerW = bw - 16
        c.fillStyle = isStarbucks ? '#5a4230' : '#cfc5b4'
        c.fillRect(x0, h * 0.08, innerW, h * 0.84)
        // Warm overhead display light wash
        const wash = c.createLinearGradient(0, h * 0.08, 0, h * 0.55)
        wash.addColorStop(0, isStarbucks ? 'rgba(255, 224, 168, 0.35)' : 'rgba(255, 248, 232, 0.45)')
        wash.addColorStop(1, 'rgba(255, 244, 224, 0)')
        c.fillStyle = wash
        c.fillRect(x0, h * 0.08, innerW, h * 0.47)
        // 4 display shelves populated with varied goods
        const palette = isStarbucks
          ? ['#234f38', '#8c5a34', '#d8b98a', '#302824']
          : isTiger
            ? ['#e03c58', '#2a85c8', '#f0b828', '#4aa862', '#8a4ca8']
            : isPokemon
              ? ['#e02c26', '#ffd228', '#246ec2', '#f2f2ee']
              : ['#7c6a58', '#42505c', '#a88c6c', '#58483c', '#c8b69c']
        for (let r = 0; r < 4; r++) {
          const sy = h * (0.24 + r * 0.17)
          c.fillStyle = isStarbucks ? '#2c1f16' : '#58524a'
          c.fillRect(x0 + 6, sy, innerW - 12, 4)
          for (let k = 0; k < 4; k++) {
            const px = x0 + 12 + (k * (innerW - 24)) / 4
            const pw = (innerW - 36) / 4
            c.fillStyle = palette[(bIdx * 3 + r + k) % palette.length]
            c.fillRect(px, sy - h * 0.1, pw, h * 0.092)
          }
        }
        // Subtle window mullion divider
        c.fillStyle = isStarbucks ? '#221a14' : '#3a3c42'
        c.fillRect(bIdx * bw, 0, 6, h)
      }
      if (isStarbucks) {
        // Signature green Starbucks siren emblem in center window
        const r = Math.min(w, h) * 0.16
        c.fillStyle = '#006241'
        c.beginPath()
        c.arc(w * 0.5, h * 0.34, r, 0, pi * 2)
        c.fill()
        c.strokeStyle = '#ffffff'
        c.lineWidth = 4
        c.beginPath()
        c.arc(w * 0.5, h * 0.34, r * 0.78, 0, pi * 2)
        c.stroke()
        label(c, 'STARBUCKS', w * 0.5, h * 0.34, r * 0.3, '#ffffff', 800, 'center', r * 1.4)
      } else {
        // Clean mid-band brand decal across shop window
        c.fillStyle = 'rgba(26, 28, 34, 0.82)'
        c.fillRect(w * 0.12, h * 0.11, w * 0.76, h * 0.12)
        label(c, t.en, w * 0.5, h * 0.17, h * 0.062, '#ffffff', 720, 'center', w * 0.7)
      }
    },
    {
      pxPerMeter: 180,
      maxW: 768,
      maxH: 384,
      lit: true,
      name: `Retail showcase ${t.code}`,
      theme: 'osc',
      texts: [t.en],
      role: 'storefront-interior',
    },
  )
}

function donkiStorefrontMaterial(worldW: number, worldH: number) {
  return signMaterial(
    `eki-g01-donki-front-${Math.round(worldW * 10)}x${Math.round(worldH * 10)}`,
    worldW,
    worldH,
    (c, w, h) => {
      // Authentic vibrant Don Quijote station-mart frontage (packed shelves + POP banners, non-blinding)
      c.fillStyle = '#192b49'
      c.fillRect(0, 0, w, h)
      // Top yellow/red Donki promo valance
      c.fillStyle = '#ffd628'
      c.fillRect(0, 0, w, h * 0.18)
      c.fillStyle = '#d92826'
      c.fillRect(0, h * 0.18, w, h * 0.06)
      label(c, 'エキドンキ  EKI DONKI · SNACKS · COSMETICS · TAX FREE', w * 0.5, h * 0.095, h * 0.085, '#14223b', 900, 'center', w * 0.94)
      // Packed station-mart shelves visible through framed bays
      const bays = Math.max(2, Math.round(worldW / 2.2))
      const bw = w / bays
      const cols = ['#e63b2e', '#f5c624', '#2684d4', '#42a854', '#f07c28', '#e8d8be', '#9b44a8']
      for (let i = 0; i < bays; i++) {
        const x0 = i * bw + 10
        const iw = bw - 20
        c.fillStyle = '#d6cfc2'
        c.fillRect(x0, h * 0.28, iw, h * 0.66)
        for (let r = 0; r < 5; r++) {
          const sy = h * (0.38 + r * 0.115)
          c.fillStyle = '#252930'
          c.fillRect(x0 + 4, sy, iw - 8, 4)
          for (let k = 0; k < 6; k++) {
            const px = x0 + 8 + (k * (iw - 16)) / 6
            const pw = (iw - 22) / 6
            c.fillStyle = cols[(i * 5 + r * 3 + k) % cols.length]
            c.fillRect(px, sy - h * 0.085, pw, h * 0.08)
          }
        }
        // Signature yellow-and-red Donki price POP cards on every bay
        c.fillStyle = '#ffd628'
        c.fillRect(x0 + iw * 0.14, h * 0.31, iw * 0.72, h * 0.13)
        c.strokeStyle = '#d92826'
        c.lineWidth = 4
        c.strokeRect(x0 + iw * 0.14, h * 0.31, iw * 0.72, h * 0.13)
        label(c, i % 2 === 0 ? '驚安プライス!' : 'お土産・日用品', x0 + iw * 0.5, h * 0.375, h * 0.072, '#c81c1e', 880, 'center', iw * 0.66)
      }
    },
    {
      pxPerMeter: 180,
      maxW: 1024,
      maxH: 384,
      lit: true,
      name: 'G01 Eki Donki flagship storefront',
      theme: 'osc',
      texts: ['エキドンキ', 'EKI DONKI', 'TAX FREE'],
      role: 'storefront-interior',
    },
  )
}

function bioralChillerMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-f17-bioral-chiller-shelves',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#222528'
      c.fillRect(0, 0, w, h)
      // 4 warm-lit refrigerated organic shelves (non-blinding realistic contrast!)
      const rows = 4
      const rowH = h / rows
      const itemCols = ['#5c9842', '#d8762c', '#e6b83e', '#c84232', '#ede4cf', '#7ca854', '#8e5a38']
      for (let r = 0; r < rows; r++) {
        const y0 = r * rowH + 6
        const innerH = rowH - 12
        const g = c.createLinearGradient(0, y0, 0, y0 + innerH)
        g.addColorStop(0, '#e8dfc9')
        g.addColorStop(0.25, '#cfc3ab')
        g.addColorStop(1, '#7a7060')
        c.fillStyle = g
        c.fillRect(8, y0, w - 16, innerH)
        // Warm shelf LED bar
        c.fillStyle = '#fff3d4'
        c.fillRect(10, y0 + 2, w - 20, 4)
        // Organic deli boxes, jars, salads & drinks
        const cols = 22
        const cw = (w - 32) / cols
        for (let k = 0; k < cols; k++) {
          const x = 16 + k * cw
          c.fillStyle = itemCols[(r * 5 + k) % itemCols.length]
          c.fillRect(x + 2, y0 + innerH * 0.24, cw - 6, innerH * 0.58)
          c.fillStyle = '#f8f5ec'
          c.fillRect(x + 5, y0 + innerH * 0.42, cw - 12, innerH * 0.16)
        }
        // Black chiller shelf lip + tiny organic price tags
        c.fillStyle = '#1b1d20'
        c.fillRect(8, y0 + innerH - 10, w - 16, 10)
        c.fillStyle = '#82b650'
        for (let k = 0; k < cols; k += 2) c.fillRect(20 + k * cw, y0 + innerH - 8, 16, 6)
      }
    },
    {
      pxPerMeter: 160,
      maxW: 1280,
      maxH: 384,
      lit: true,
      name: 'F17 BIO-RAL refrigerated chiller shelves',
      theme: 'osc',
      texts: [],
      role: 'storefront-interior',
    },
  )
}

function sakuraOfficeInteriorMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'sakura-station-office-interior-2026',
    worldW,
    worldH,
    (c, w, h) => {
      // Warm bright JR West staffed station office interior behind dark-framed glass
      const wall = c.createLinearGradient(0, 0, 0, h)
      wall.addColorStop(0, '#d8d2c5')
      wall.addColorStop(0.6, '#ece6da')
      wall.addColorStop(1, '#c8c0b2')
      c.fillStyle = wall
      c.fillRect(0, 0, w, h)
      // Office ceiling fluorescent light bars
      c.fillStyle = '#c4c2bc'
      c.fillRect(0, 0, w, h * 0.12)
      for (const lx of [0.18, 0.5, 0.82]) {
        c.fillStyle = '#fffaf0'
        c.fillRect(w * lx - w * 0.1, h * 0.04, w * 0.2, h * 0.04)
      }
      // JR West schedule & station diagram wall boards
      c.fillStyle = '#ffffff'
      c.fillRect(w * 0.1, h * 0.22, w * 0.28, h * 0.3)
      c.strokeStyle = '#6c727a'
      c.lineWidth = 3
      c.strokeRect(w * 0.1, h * 0.22, w * 0.28, h * 0.3)
      c.fillStyle = '#0072bc'
      c.fillRect(w * 0.1, h * 0.22, w * 0.28, h * 0.055)
      label(c, 'JR-WEST OSAKA', w * 0.24, h * 0.248, h * 0.032, '#ffffff', 720, 'center', w * 0.25)
      c.fillStyle = '#252930'
      c.fillRect(w * 0.48, h * 0.24, w * 0.2, h * 0.24)
      c.fillStyle = '#2f5f8f'
      c.fillRect(w * 0.495, h * 0.26, w * 0.17, h * 0.2)
      // Staffed counter desk + dual ticketing monitors along lower half
      c.fillStyle = '#8b7054'
      c.fillRect(0, h * 0.64, w, h * 0.36)
      c.fillStyle = '#e6dfd2'
      c.fillRect(0, h * 0.62, w, h * 0.04)
      for (const mx of [0.22, 0.52, 0.78]) {
        c.fillStyle = '#24272d'
        c.fillRect(w * mx - w * 0.06, h * 0.44, w * 0.12, h * 0.15)
        c.fillStyle = '#9ecae6'
        c.fillRect(w * mx - w * 0.052, h * 0.455, w * 0.104, h * 0.115)
        c.fillStyle = '#3a3e46'
        c.fillRect(w * mx - w * 0.015, h * 0.59, w * 0.03, h * 0.04)
      }
    },
    {
      pxPerMeter: 180,
      maxW: 1024,
      maxH: 384,
      lit: true,
      name: 'Sakurabashi staffed station office interior',
      theme: 'jrWhite',
      texts: ['JR-WEST OSAKA'],
      role: 'storefront-interior',
    },
  )
}

function icocaChargeScreenMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'sakura-icoca-charge-ui',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#dff2fc'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0e69a8'
      c.fillRect(0, 0, w, h * 0.24)
      label(c, 'ICOCA チャージ', w * 0.5, h * 0.125, h * 0.13, '#ffffff', 800, 'center', w * 0.9)
      const amts = ['1,000円', '2,000円', '3,000円', '5,000円']
      for (const [i, amt] of amts.entries()) {
        const col = i % 2
        const row = Math.floor(i / 2)
        const bx = w * (0.08 + col * 0.45)
        const by = h * (0.32 + row * 0.27)
        c.fillStyle = '#1b84c8'
        c.fillRect(bx, by, w * 0.39, h * 0.21)
        label(c, amt, bx + w * 0.195, by + h * 0.105, h * 0.11, '#ffffff', 780, 'center', w * 0.35)
      }
      label(c, 'ICカードを置いてください', w * 0.5, h * 0.91, h * 0.085, '#18364e', 700, 'center', w * 0.9)
    },
    {
      pxPerMeter: 360,
      maxW: 256,
      maxH: 192,
      lit: true,
      name: 'ICOCA charge touchscreen UI',
      theme: 'jrWhite',
      texts: ['ICOCA'],
      role: 'facility-kiosk',
    },
  )
}

function burgundyAnchorBoardMaterial(worldW: number, worldH: number, arrowDir: 'left' | 'right') {
  return signMaterial(
    `eki-paid-burgundy-anchor-${arrowDir}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#6b202b'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#9a4350'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      // Top header: EKI MARCHÉ OSAKA + arrow
      label(c, 'EKI MARCHÉ', w * 0.44, h * 0.1, h * 0.072, '#ffffff', 780, 'center', w * 0.7)
      label(c, 'OSAKA', w * 0.44, h * 0.17, h * 0.048, '#f0d8c8', 620, 'center', w * 0.6)
      drawArrow(c, w * 0.84, h * 0.13, h * 0.08, arrowDir, '#ffffff')
      // 2x2 white anchor tenant cards: 7-Eleven Heart-in, BIO-RAL, エキドンキ, STARBUCKS
      const cards: [string, string, string, string][] = [
        ['7-ELEVEN', 'Heart-in', '#008161', '#df2329'],
        ['BIO-RAL', 'Natural Market', '#242925', '#5a8f49'],
        ['エキドンキ', 'EKI DONKI', '#162d52', '#d92828'],
        ['STARBUCKS', 'COFFEE', '#006241', '#006241'],
      ]
      const padX = w * 0.08
      const gap = w * 0.06
      const cw = (w - padX * 2 - gap) / 2
      const ch = h * 0.31
      for (const [i, [top, bot, c1, c2]] of cards.entries()) {
        const col = i % 2
        const row = Math.floor(i / 2)
        const x = padX + col * (cw + gap)
        const y = h * 0.26 + row * (ch + h * 0.05)
        c.fillStyle = '#ffffff'
        c.fillRect(x, y, cw, ch)
        c.fillStyle = c1
        c.fillRect(x + cw * 0.12, y + ch * 0.14, cw * 0.76, ch * 0.42)
        label(c, top, x + cw * 0.5, y + ch * 0.36, ch * 0.21, '#ffffff', 820, 'center', cw * 0.7)
        label(c, bot, x + cw * 0.5, y + ch * 0.76, ch * 0.15, c2, 700, 'center', cw * 0.86)
      }
    },
    {
      pxPerMeter: 260,
      maxW: 512,
      maxH: 640,
      lit: true,
      name: `Eki Marche paid approach anchor board ${arrowDir}`,
      theme: 'hankyu',
      arrows: [arrowDir],
      texts: ['EKI MARCHÉ', 'OSAKA', '7-ELEVEN', 'BIO-RAL', 'エキドンキ', 'STARBUCKS'],
      role: 'mall-directory',
    },
  )
}

function paidLedPromoMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-paid-overhead-led-2026',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#fcf8ee'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0e527a'
      c.fillRect(0, 0, w, h * 0.22)
      label(c, '改札出てすぐ！約50店舗が大集合！  EKI MARCHÉ OSAKA', w * 0.5, h * 0.11, h * 0.11, '#ffffff', 760, 'center', w * 0.94)
      const cols = [
        ['マルシェゾーン', 'BIO-RAL · Deli & Sweets', '#254938'],
        ['エキマルひろば', 'With Green · Cafe Plaza', '#6b202b'],
        ['キッチンマルシェ', 'Ramen · Sushi · Dining', '#7b4c28'],
      ]
      const cw = (w - 60) / 3
      for (const [i, [t, sub, col]] of cols.entries()) {
        const x = 20 + i * (cw + 10)
        c.fillStyle = col
        c.fillRect(x, h * 0.3, cw, h * 0.2)
        label(c, t, x + cw * 0.5, h * 0.4, h * 0.1, '#ffffff', 760, 'center', cw * 0.9)
        c.strokeStyle = col
        c.lineWidth = 3
        c.strokeRect(x, h * 0.54, cw, h * 0.36)
        label(c, sub, x + cw * 0.5, h * 0.72, h * 0.09, '#25282e', 640, 'center', cw * 0.9)
      }
    },
    {
      pxPerMeter: 220,
      maxW: 1024,
      maxH: 384,
      lit: true,
      name: 'Eki Marche paid approach overhead LED screen',
      theme: 'oscLight',
      texts: ['EKI MARCHÉ OSAKA', 'BIO-RAL', 'With Green'],
      role: 'digital-signage',
    },
  )
}

function sakuraIcocaWrapMaterial(worldW: number, worldH: number, colId: string) {
  return signMaterial(
    `sakura-icoca-wrap-${colId}`,
    worldW,
    worldH,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#c6ecfb')
      grad.addColorStop(0.55, '#64c0ea')
      grad.addColorStop(1, '#1e88c9')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      // White top header & crisp ICOCA card emblem
      label(c, 'チャージは、並ばずどこでも。', w * 0.5, h * 0.13, w * 0.072, '#13314a', 720, 'center', w * 0.88)
      c.fillStyle = '#0e5b9c'
      c.beginPath()
      c.roundRect(w * 0.18, h * 0.22, w * 0.64, h * 0.14, 14)
      c.fill()
      label(c, 'ICOCA', w * 0.5, h * 0.29, w * 0.14, '#ffffff', 860, 'center', w * 0.58)
      // Stylized vector IC card & blue water-drop mascot badge
      c.fillStyle = '#183f66'
      c.beginPath()
      c.arc(w * 0.5, h * 0.72, w * 0.24, 0, pi * 2)
      c.fill()
      c.fillStyle = '#25a7db'
      c.beginPath()
      c.arc(w * 0.5, h * 0.72, w * 0.2, 0, pi * 2)
      c.fill()
      label(c, 'IC', w * 0.5, h * 0.72, w * 0.18, '#ffffff', 900, 'center')
      label(c, 'JR-WEST ICOCA', w * 0.5, h * 0.92, w * 0.085, '#ffffff', 720, 'center', w * 0.85)
    },
    {
      pxPerMeter: 180,
      maxW: 384,
      maxH: 768,
      lit: true,
      name: `Sakurabashi paid column ICOCA wrap ${colId}`,
      theme: 'jrWhite',
      texts: ['ICOCA', 'JR-WEST ICOCA'],
      role: 'column-wrap',
    },
  )
}

function tenantSignMaterial(t: EkiTenant, worldW: number, worldH: number, style: 'kitchen' | 'deli' | 'standard') {
  return signMaterial(
    `eki-tenant-${t.code}-${style}-${Math.round(worldW * 10)}x${Math.round(worldH * 10)}`,
    worldW,
    worldH,
    (c, w, h) => {
      if (style === 'kitchen') {
        // Matte black suspended 3D illuminated lettering sign (Kitchen Marche aesthetic)
        c.fillStyle = '#1b1d21'
        c.fillRect(0, 0, w, h)
        c.fillStyle = t.accent
        c.fillRect(0, 0, w, Math.max(4, h * 0.08))
        c.fillRect(0, h - Math.max(4, h * 0.08), w, Math.max(4, h * 0.08))
        // Optional circular crest emblem for signature shops (R16, R24)
        if (t.code === 'R16' || t.code === 'R24') {
          const cx = w * 0.14
          const cy = h * 0.5
          const r = h * 0.34
          c.fillStyle = t.code === 'R24' ? '#1c4d8c' : '#e6782a'
          c.beginPath()
          c.arc(cx, cy, r, 0, pi * 2)
          c.fill()
          if (t.code === 'R24') {
            c.fillStyle = '#e03c28'
            c.beginPath()
            c.arc(cx, cy, r * 0.85, pi, pi * 2)
            c.fill()
          }
          label(c, t.code === 'R24' ? '琉' : '亭', cx, cy, r * 0.9, '#ffffff', 820, 'center')
          label(c, t.jp, w * 0.58, h * 0.42, h * 0.42, '#ffffff', 840, 'center', w * 0.72)
          label(c, t.en, w * 0.58, h * 0.78, h * 0.19, '#dfd8cc', 580, 'center', w * 0.72)
          return
        }
        label(c, t.jp, w * 0.5, h * 0.42, h * 0.42, '#ffffff', 840, 'center', w * 0.9)
        label(c, t.en, w * 0.5, h * 0.79, h * 0.2, '#d6d2c8', 580, 'center', w * 0.9)
        return
      }
      if (style === 'deli') {
        // Unified dark-green / burgundy EKI MARCHE upper fascia band + shop name
        const topH = Math.round(h * 0.28)
        c.fillStyle = t.code === 'F14' || t.code === 'F10' || t.code === 'F11' ? '#6b202b' : '#254938'
        c.fillRect(0, 0, w, topH)
        label(c, 'EKI MARCHÉ OSAKA', w * 0.5, topH * 0.52, topH * 0.56, '#f4e6cc', 700, 'center', w * 0.88)
        c.fillStyle = t.bg
        c.fillRect(0, topH, w, h - topH)
        const midY = topH + (h - topH) * 0.44
        label(c, t.jp, w * 0.5, midY, (h - topH) * 0.44, t.fg, 800, 'center', w * 0.9)
        label(c, t.en, w * 0.5, topH + (h - topH) * 0.82, (h - topH) * 0.21, t.fg, 580, 'center', w * 0.9)
        return
      }
      // Standard vibrant shop fascia (Donki, Starbucks, retail, service)
      c.fillStyle = t.bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = t.accent
      c.fillRect(0, 0, w, Math.max(5, h * 0.1))
      c.fillRect(0, h - Math.max(5, h * 0.1), w, Math.max(5, h * 0.1))
      label(c, t.jp, w * 0.5, h * 0.41, h * 0.39, t.fg, 840, 'center', w * 0.9)
      label(c, t.en, w * 0.5, h * 0.77, h * 0.21, t.fg, 620, 'center', w * 0.9)
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 384,
      lit: true,
      name: `Eki Marche ${t.code} ${t.en}`,
      theme: 'osc',
      texts: [t.jp, t.en],
      role: 'tenant-fascia',
    },
  )
}

function aedCabinetMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'eki-aed-cabinet-sign',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f6f6f4'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#cf2229'
      c.fillRect(0, 0, w, h * 0.34)
      label(c, 'AED', w * 0.5, h * 0.17, h * 0.22, '#ffffff', 900, 'center')
      // Heart & lightning icon
      c.fillStyle = '#cf2229'
      c.beginPath()
      c.arc(w * 0.42, h * 0.56, w * 0.14, 0, pi * 2)
      c.arc(w * 0.58, h * 0.56, w * 0.14, 0, pi * 2)
      c.moveTo(w * 0.28, h * 0.58)
      c.lineTo(w * 0.5, h * 0.78)
      c.lineTo(w * 0.72, h * 0.58)
      c.fill()
      label(c, '自動体外式除細動器', w * 0.5, h * 0.9, h * 0.085, '#1d2024', 700, 'center', w * 0.9)
    },
    {
      pxPerMeter: 320,
      maxW: 256,
      maxH: 384,
      lit: true,
      name: 'AED emergency cabinet sign',
      theme: 'alert',
      texts: ['AED'],
      role: 'safety-sign',
    },
  )
}

function curicoFrontMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'sakura-curico-vending-2026',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f2f4f6'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0e69a8'
      c.fillRect(0, 0, w, h * 0.14)
      label(c, 'curico', w * 0.5, h * 0.072, h * 0.085, '#ffffff', 820, 'center', w * 0.8)
      // Three rows of lit chilled drink cans/bottles
      const colors = ['#2288cc', '#e54236', '#4aa844', '#f2b824', '#30343a', '#7bc4e8']
      for (let row = 0; row < 3; row++) {
        const ry = h * (0.18 + row * 0.18)
        c.fillStyle = '#e4ebf0'
        c.fillRect(w * 0.08, ry, w * 0.84, h * 0.14)
        for (let col = 0; col < 6; col++) {
          const bx = w * (0.12 + col * 0.13)
          c.fillStyle = colors[(row * 3 + col) % colors.length]
          c.fillRect(bx, ry + h * 0.025, w * 0.085, h * 0.095)
        }
      }
      // ICOCA touch panel & dispensing tray
      c.fillStyle = '#22262e'
      c.fillRect(w * 0.12, h * 0.76, w * 0.76, h * 0.16)
      c.fillStyle = '#40b4e5'
      c.fillRect(w * 0.66, h * 0.78, w * 0.18, h * 0.07)
      label(c, 'IC', w * 0.75, h * 0.815, h * 0.045, '#ffffff', 800, 'center')
    },
    {
      pxPerMeter: 240,
      maxW: 384,
      maxH: 640,
      lit: true,
      name: 'JR West CURICO vending machine',
      theme: 'jrWhite',
      texts: ['curico', 'IC'],
      role: 'facility-kiosk',
    },
  )
}

function ekiMaruSweetsMaterial(worldW: number, worldH: number) {
  return signMaterial(
    'sakura-ekimaru-sweets-fascia',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f9efe6'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#b94452'
      c.fillRect(0, 0, w, h * 0.16)
      c.fillRect(0, h * 0.84, w, h * 0.16)
      label(c, 'エキマルスイーツ 大阪店', w * 0.5, h * 0.44, h * 0.34, '#5a282c', 820, 'center', w * 0.92)
      label(c, 'EKI MARU SWEETS OSAKA · LIMITED POP-UP PATISSERIE', w * 0.5, h * 0.72, h * 0.15, '#963b47', 660, 'center', w * 0.92)
    },
    {
      pxPerMeter: 220,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: 'Eki Maru Sweets Osaka Sakurabashi fascia',
      theme: 'oscLight',
      texts: ['エキマルスイーツ 大阪店', 'EKI MARU SWEETS OSAKA'],
      role: 'tenant-fascia',
    },
  )
}

// ----------------------------------------------------------------------------
// 1. Floors & Full Self-Contained Ceilings (Eki Marche + BIO-RAL + Sakurabashi)
// ----------------------------------------------------------------------------
function buildFloorsAndCeilings(b: Batch) {
  const beigeFloor = beigeTileFloorMaterial()
  const timberFloor = timberPlankFloorMaterial()
  const [westStair] = crostEntrances.find((entry) => entry.ref === 68)!.flights
  const lip = westStair.to

  // Warm beige large-tile floor patches across Eki Marche (top at y = 0.023,
  // 0.020 m above base slab 0.003; leaves gate IC decal apron x in [-51.0,-48.0],
  // z in [-3.5, 11.5] and BIO-RAL / 7-Eleven specialty zones strictly clean).
  const beigePatches: [number, number, number, number][] = [
    [-81.8, -48.3, -59.8, -30.6], // North section
    [-81.8, -53.3, -30.6, -15.4], // Mid-North west of G02 7-Eleven
    [-81.8, -48.3, -15.4, -3.5], // Hiroba & Info north strip
    [-81.8, -51.0, -3.5, 11.6], // Central Gate plaza west of IC decals
    [-81.8, -64.0, 11.6, 23.2], // Deli Street west of BIO-RAL
    [-81.8, -48.3, 23.2, lip.z],
    [-81.8, lip.x - westStair.w, lip.z, 45.8],
    [lip.x + westStair.w, -48.3, lip.z, 45.8],
  ]
  for (const [x0, x1, z0, z1] of beigePatches) {
    b.block((x0 + x1) / 2, 0.017, (z0 + z1) / 2, x1 - x0, 0.012, z1 - z0, 0xffffff, beigeFloor)
  }

  // BIO-RAL natural timber-plank floor (y top = 0.023, spanning both aisles cleanly)
  b.block(-57.2, 0.017, 17.4, 13.6, 0.012, 11.6, 0xffffff, timberFloor)

  // G02 7-Eleven glossy white tile floor (y top = 0.023)
  b.block(-50.8, 0.017, -23.0, 5.0, 0.012, 15.2, whiteTile)

  // Sakurabashi Paid Hall light-granite + charcoal-diamond floor (y top = 0.023,
  // world-meter UV tiling at 2.4 m per 4x4 tile repeat so 0.6 m tiles & 0.15 m dark accents
  // match real Sakurabashi scale, clear of gate IC decals & M2 stair footprint).
  for (const [x0, x1, z0, z1] of [
    [-121.8, -82.2, -59.9, sakuraWell.z0],
    [-121.8, sakuraWell.x0, sakuraWell.z0, sakuraWell.z1],
    [sakuraWell.x1, -82.2, sakuraWell.z0, sakuraWell.z1],
    [-121.8, -82.2, sakuraWell.z1, 33.6],
  ] as const) {
    const w = x1 - x0, d = z1 - z0
    b.block((x0 + x1) / 2, 0.017, (z0 + z1) / 2, w, 0.012, d, 0xffffff, sakuraGraniteFloorMaterial(w / 2.4, d / 2.4))
  }

  const oakCeil = oakCeilingMaterial()
  for (const { x0, x1, z0, z1 } of ekiHighBays.oak) {
    b.block((x0 + x1) / 2, 3.91, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, 0xffffff, oakCeil)
    for (let z = -58; z <= 44; z += 4) {
      if (z > z0 + 0.08 && z < z1 - 0.08) {
        b.block((x0 + x1) / 2, 3.82, z, x1 - x0, 0.1, 0.14, warmOak)
      }
      const lampZ = z + 1.8
      if (lampZ < z0 + 0.13 || lampZ > z1 - 0.13) continue
      for (const x of [-75.3, -66.3, -56, -52.2]) {
        if (x < x0 + 0.13 || x > x1 - 0.13) continue
        b.block(x, 3.855, lampZ, 0.24, 0.03, 0.24, 0x45403a, steel, 0, 0, 0, discGeo)
        b.block(x, 3.835, lampZ, 0.17, 0.02, 0.17, 0xfff3d8, glow, 0, 0, 0, discGeo)
      }
    }
  }

  const grid = whiteGridSoffitMaterial()
  for (const { x0, x1, z0, z1 } of ekiHighBays.sakura) {
    const w = x1 - x0, d = z1 - z0
    // Align the 600 mm grid across panel cuts without a new canvas for each piece.
    const panel = grid.clone()
    panel.map = grid.map!.clone()
    panel.map.repeat.set(w / 2.4, d / 2.4)
    panel.map.offset.set(x0 / 2.4, z0 / 2.4)
    b.block((x0 + x1) / 2, 3.93, (z0 + z1) / 2, w, 0.08, d, 0xffffff, panel)
    for (let x = -119.7; x < -82; x += 4.2) {
      if (x < x0 + 0.34 || x > x1 - 0.34) continue
      for (let z = -57.6; z < 36.5; z += 4.6) {
        if (z > z0 + 0.34 && z < z1 - 0.34) b.block(x, 3.88, z, 0.62, 0.025, 0.62, 0xfffaf0, glow)
      }
    }
  }

  buildCeilingReturns(b)
  buildBioralDucts(b)
}

function buildCeilingReturns(b: Batch) {
  // Fit each return on the high side of a shared edge. This also omits
  // the stair mouths, where the next panel is a slope rather than a wall.
  for (const bays of Object.values(ekiHighBays)) {
    const color = bays === ekiHighBays.sakura ? 0xeaeae6 : warmOak
    for (const p of bays) {
      for (const f of [...ekiLowDeck, sakuraWell]) {
        const bottom = f === sakuraWell ? 3.87 : ekiSoffitY
        const top = f === sakuraWell ? 5.68 : 3.92
        const y = (bottom + top) / 2
        const x0 = Math.max(p.x0, f.x0), x1 = Math.min(p.x1, f.x1)
        const z0 = Math.max(p.z0, f.z0), z1 = Math.min(p.z1, f.z1)
        if (z1 > z0 && (p.x0 === f.x1 || p.x1 === f.x0)) {
          const x = p.x0 === f.x1 ? p.x0 + 0.04 : p.x1 - 0.04
          b.block(x, y, (z0 + z1) / 2, 0.08, top - bottom, z1 - z0 + 0.024, color)
        }
        if (x1 > x0 && (p.z0 === f.z1 || p.z1 === f.z0)) {
          const z = p.z0 === f.z1 ? p.z0 + 0.04 : p.z1 - 0.04
          b.block((x0 + x1) / 2, y, z, x1 - x0 + 0.024, top - bottom, 0.08, color)
        }
      }
    }
  }
  // Follow the stair rake on the exposed cheeks too: a rectangular
  // return hangs in the sightline to the southwest sign below flight 29.
  const bottom = 2.4, rise = 1.5
  const profile = new T.Shape()
  profile.moveTo(-0.5, bottom)
  profile.lineTo(0.5, bottom + rise)
  profile.lineTo(0.5, 3.94)
  profile.lineTo(-0.5, 3.94)
  const cheek = new T.ExtrudeGeometry(profile, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04)
  for (const { x0, x1, z0, z1, direction } of ekiStairPockets) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    const run = x1 - x0
    const angle = direction * Math.atan2(rise, run)
    b.block(x, bottom + rise / 2 + 0.04, z, Math.hypot(run, rise), 0.08, z1 - z0, 0xededeb, solid, 0, 0, angle)
    for (const side of [z0 - 0.04, z1 + 0.04]) {
      b.block(x, 0, side, run, 1, 1, 0xeaeae6, solid, direction < 0 ? pi : 0, 0, 0, cheek)
    }
    b.block(x - direction * (run / 2 - 0.04), (bottom + ekiSoffitY) / 2, z, 0.08, ekiSoffitY - bottom, z1 - z0, 0xeaeae6)
  }
  // The gate is a low lintel, not a continuation of the mezzanine.
  b.block(-102, 3.37, 36.88, 39.8, 1.12, 0.12, 0xeaeae6)
}

function buildBioralDucts(b: Batch) {
  // The north runs sit below the crossing. Turn up *after* its edge,
  // keeping the risers out of the produce case and the two walking aisles.
  const [{ x0, x1, z0, z1 }] = ekiHighBays.bioral
  const turn = z0 + 0.22
  b.block((x0 + x1) / 2, 3.93, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, 0xf2f1ec)
  for (const x of [-63.6, -61.4, -56.6, -52.6]) {
    b.pipe(x, 2.65, 11.8, x, 2.65, turn, 0.15, 0xf5f5f2)
    b.pipe(x, 2.65, turn, x, 3.74, turn, 0.15, 0xf5f5f2)
    b.pipe(x, 3.74, turn, x, 3.74, 23.2, 0.15, 0xf5f5f2)
  }
  for (const z of [13.4, 17.6, 21.6]) {
    const y = z < turn ? 2.65 : 3.74
    b.pipe(-63.7, y, z, -50.6, y, z, 0.11, 0xededeb)
  }
  for (const x of [-62.4, -58.4, -55.0, -51.4]) {
    for (const [a, end, y] of [[11.9, turn, 2.52], [turn, 23.1, 3.58]]) {
      b.block(x, y, (a + end) / 2, 0.06, 0.04, end - a, 0xffffff, steel)
      for (let z = 12.6; z <= 22.4; z += 1.95) {
        if (z < a || z >= end) continue
        b.block(x, y - 0.08, z, 0.11, 0.15, 0.11, 0xf6f6f2, steel, 0, 0, 0, discGeo)
        b.block(x, y - 0.17, z, 0.08, 0.025, 0.08, 0xfff4d4, glow, 0, 0, 0, discGeo)
      }
    }
  }
  b.block(-57.7, 2.63, 11.4, 15.1, 0.22, 0.14, warmOak)
  b.block(x0, 2.63, (11.4 + z0) / 2, 0.14, 0.22, z0 - 11.4, warmOak)
  b.block(x0, 3.68, (z0 + z1) / 2, 0.14, 0.52, z1 - z0, warmOak)
}

// ----------------------------------------------------------------------------
// 2. Central Eki Maru Hiroba Plaza & R12 With Green
// ----------------------------------------------------------------------------
function buildHirobaAndWithGreen(b: Batch) {
  // Feature Column centered at (-61.9, -7.1) inside hirobaPlazaIsland x in [-64.2,-59.6], z in [-10.4,-3.8]
  const cx = -61.9
  const cz = -7.1
  const cw = 2.2
  const cd = 2.4
  const ch = 3.84
  b.block(cx, ch / 2, cz, cw, ch, cd, warmOak)
  // Matte-black steel corner frame posts & top/bottom trim rails
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.block(cx + sx * (cw / 2 + 0.01), ch / 2, cz + sz * (cd / 2 + 0.01), 0.08, ch, 0.08, matteBlack, steel)
    }
    b.block(cx + sx * (cw / 2 + 0.01), ch - 0.04, cz, 0.08, 0.08, cd + 0.08, matteBlack, steel)
    b.block(cx + sx * (cw / 2 + 0.01), 0.06, cz, 0.08, 0.12, cd + 0.08, matteBlack, steel)
  }
  for (const sz of [-1, 1]) {
    b.block(cx, ch - 0.04, cz + sz * (cd / 2 + 0.01), cw + 0.08, 0.08, 0.08, matteBlack, steel)
    b.block(cx, 0.06, cz + sz * (cd / 2 + 0.01), cw + 0.08, 0.12, 0.08, matteBlack, steel)
  }

  // Diagonal honey-oak & burgundy striped panels on all 4 faces (>= 0.02 m offset)
  const nsStripe = hirobaStripePanelMaterial(cw - 0.12, ch - 0.18)
  const ewStripe = hirobaStripePanelMaterial(cd - 0.12, ch - 0.18)
  const logoMat = hirobaEmblemMaterial(1.56, 0.62)
  const posterMat = umedaFaceMaterial(
    { jp: 'エキマルひろば', en: 'EKI MARU HIROBA · Cafe & Event Space', align: 'center' },
    0.72,
    0.96,
    'hankyu',
    'Hiroba column poster',
  )
  for (const sz of [-1, 1]) {
    const faceZ = cz + sz * (cd / 2 + 0.025)
    const rot = sz > 0 ? 0 : pi
    b.wall(cx, ch / 2, faceZ, cw - 0.12, ch - 0.18, rot, nsStripe)
    b.wall(cx, 3.22, faceZ + sz * 0.025, 1.56, 0.62, rot, logoMat)
    b.wall(cx, 2.08, faceZ + sz * 0.025, 0.72, 0.96, rot, posterMat)
    // Low oak backrest panel behind cafe tables
    b.block(cx, 0.88, faceZ + sz * 0.03, cw - 0.4, 0.56, 0.04, honeyOak)
  }
  for (const sx of [-1, 1]) {
    const faceX = cx + sx * (cw / 2 + 0.025)
    const rot = sx > 0 ? pi / 2 : -pi / 2
    b.wall(faceX, ch / 2, cz, cd - 0.12, ch - 0.18, rot, ewStripe)
    b.wall(faceX + sx * 0.025, 3.22, cz, 1.56, 0.62, rot, logoMat)
    b.wall(faceX + sx * 0.025, 2.08, cz, 0.72, 0.96, rot, posterMat)
    b.block(faceX + sx * 0.03, 0.88, cz, 0.04, 0.56, cd - 0.4, honeyOak)
  }

  // Dark-taupe square pedestal cafe tables + pale-oak bentwood chairs + monstera planters
  const tablePositions: [number, number][] = [
    [cx - 1.55, cz - 1.8],
    [cx + 0.0, cz - 2.3],
    [cx + 1.55, cz - 1.8],
    [cx - 1.55, cz + 1.8],
    [cx + 0.0, cz + 2.3],
    [cx + 1.55, cz + 1.8],
  ]
  for (const [tx, tz] of tablePositions) {
    // Dark taupe tabletop + black steel central pedestal + frosted divider
    b.block(tx, 0.74, tz, 0.66, 0.04, 0.66, 0x524c47)
    b.pipe(tx, 0.04, tz, tx, 0.72, tz, 0.04, matteBlack, steel)
    b.block(tx, 0.04, tz, 0.42, 0.04, 0.42, matteBlack, steel)
    b.block(tx, 0.98, tz, 0.6, 0.42, 0.015, 0xd8e8ee, clearGlass)
    // Two pale-oak bentwood chairs tucked closely inside collision footprint
    for (const s of [-1, 1]) {
      const chx = tx + (Math.abs(tx - cx) > 0.6 ? 0 : s * 0.56)
      const chz = tz + (Math.abs(tx - cx) > 0.6 ? s * 0.56 : 0)
      b.block(chx, 0.45, chz, 0.4, 0.04, 0.4, 0xe8d9be)
      b.block(chx, 0.72, chz + s * 0.17, 0.42, 0.14, 0.05, 0xd6ba8c)
      for (const lx of [-0.16, 0.16]) {
        for (const lz of [-0.16, 0.16]) {
          b.pipe(chx + lx, 0.02, chz + lz, chx + lx, 0.44, chz + lz, 0.018, 0xc9ab7c)
        }
      }
    }
  }
  // 4 lush potted Monstera / Ficus planters in dark charcoal pots at corners of plaza island
  for (const [px, pz] of [
    [cx - 1.85, cz - 0.2],
    [cx + 1.85, cz - 0.2],
    [cx - 1.15, cz - 2.6],
    [cx + 1.15, cz + 2.6],
  ]) {
    b.block(px, 0.22, pz, 1, 1, 1, 0x2f2d2b, solid, 0, 0, 0, potGeo)
    b.dot(px, 0.66, pz, 0.62, 0.48, 0.62, 0x3b7638)
    b.dot(px + 0.14, 0.88, pz - 0.1, 0.44, 0.36, 0.44, 0x4d8e44)
    b.dot(px - 0.12, 0.84, pz + 0.12, 0.42, 0.34, 0.42, 0x356932)
  }
  contact(b, cx, 0.024, cz, 4.7, 6.7)

  // --- R12 With Green / With CAFE (x in [-73.8, -68.4], z in [-13.6, -4.4]) ---
  const gx0 = -73.8
  const gx1 = -68.4
  const gz0 = -13.6
  const gz1 = -4.4
  const gcx = (gx0 + gx1) / 2
  const gcz = (gz0 + gz1) / 2
  // Back interior core + slatted warm-oak kitchen backdrop
  b.block(gx0 + 1.4, 1.92, gcz, 2.8, 3.84, gz1 - gz0, 0x3f3933)
  for (let z = gz0 + 0.35; z < gz1 - 0.2; z += 0.24) {
    b.block(gx0 + 2.84, 1.92, z, 0.06, 3.6, 0.12, warmOak)
  }
  // Charcoal textured corner piers framing the salad bar opening facing Eki Maru Hiroba (+X)
  for (const pz of [gz0 + 0.55, gz1 - 0.55]) {
    b.block(gx1 - 0.5, 1.92, pz, 1.0, 3.84, 1.1, 0x45403a)
  }
  // Iconic circular salad bowl medallion on the south-east corner pier facing Hiroba & Gate Plaza
  const saladMat = withGreenSaladMedallion(0.92, 0.92)
  b.block(gx1 + 0.01, 2.15, gz1 - 0.55, 0.06, 0.98, 0.98, matteBlack, steel)
  b.wall(gx1 + 0.062, 2.15, gz1 - 0.55, 0.92, 0.92, pi / 2, saladMat)
  b.wall(gx1 - 0.5, 2.15, gz1 + 0.062, 0.92, 0.92, 0, saladMat)

  // Suspended matte-black frame with glowing white tube script "With Green" sign
  const scriptMat = signMaterial(
    'eki-r12-withgreen-script',
    2.6,
    0.58,
    (c, w, h) => {
      c.fillStyle = '#252320'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#6db33f'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      c.font = `italic 700 ${Math.round(h * 0.58)}px Georgia, serif`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#ffffff'
      c.fillText('With Green', w * 0.5, h * 0.52)
    },
    {
      pxPerMeter: 260,
      maxW: 768,
      maxH: 256,
      lit: true,
      name: 'R12 With Green neon script sign',
      theme: 'osc',
      texts: ['With Green'],
      role: 'tenant-fascia',
    },
  )
  b.block(gx1 - 0.18, 2.86, gcz, 0.08, 0.64, 2.68, matteBlack, steel)
  b.wall(gx1 - 0.118, 2.86, gcz, 2.6, 0.58, pi / 2, scriptMat)
  b.wall(gx1 - 0.242, 2.86, gcz, 2.6, 0.58, -pi / 2, scriptMat)
  for (const dz of [-1.05, 1.05]) {
    b.block(gx1 - 0.18, 3.52, gcz + dz, 0.05, 0.72, 0.05, matteBlack, steel)
  }

  // Salad bar display counter + glass sneeze guard + colorful salad toppings
  b.block(gx1 - 0.65, 0.48, gcz, 1.15, 0.96, gz1 - gz0 - 2.3, 0xd8cfbe)
  b.block(gx1 - 0.65, 0.98, gcz, 1.24, 0.06, gz1 - gz0 - 2.2, 0xf2ece0)
  b.block(gx1 - 0.12, 1.26, gcz, 0.04, 0.52, gz1 - gz0 - 2.4, 0xb2d4de, clearGlass)
  const toppingColors = [0x4f9d3a, 0xe04632, 0xf0be38, 0x8b3a84, 0x7bc242, 0xf2e4c2]
  for (let k = 0; k < 10; k++) {
    const tz = gz0 + 1.55 + k * 0.66
    b.block(gx1 - 0.52, 1.06, tz, 0.36, 0.12, 0.46, silverMetal, steel)
    b.block(gx1 - 0.52, 1.13, tz, 0.3, 0.05, 0.38, toppingColors[k % toppingColors.length])
  }
  // West & North faces of R12 carry clean warm stone & With CAFE sign
  const westGreen = umedaFaceMaterial(
    { jp: 'With Green / With CAFE', en: 'Salad Bowls & Craft Cafe', align: 'center' },
    4.2,
    0.58,
    'osc',
    'R12 With Green west fascia',
  )
  b.wall(gx0 - 0.025, 3.22, gcz, 4.2, 0.58, -pi / 2, westGreen)
  b.wall(gcx, 3.22, gz0 - 0.025, 3.6, 0.58, pi, westGreen)
}

// ----------------------------------------------------------------------------
// 3. F17 BIO-RAL Dual-Aisle Walk-Through Natural Supermarket
// ----------------------------------------------------------------------------
function buildBioralSupermarket(b: Batch) {
  const bioralSign = bioralPlankSignMaterial(2.1, 1.18)
  const bioralBanner = bioralPlankSignMaterial(6.4, 0.66)
  const chillerMat = bioralChillerMaterial(10.6, 1.72)

  // Center Produce & Deli Feature Island (x in [-61.0, -59.2], z in [13.8, 21.0])
  const ix = -60.1
  // Recessed timber backdrop wall (z in [15.10, 17.30]) leaving z in [13.88, 15.10] open
  // for the 3-tier organic produce display stand straight out of 1f_ekimarche_bioral_produce_f17.jpg!
  b.block(ix, ekiLowFront / 2, 16.2, 1.54, ekiLowFront, 2.2, warmOak)
  b.block(ix, 2.02, 16.2, 1.6, 1.32, 2.24, 0x6f7476, steel)
  for (const sx of [-1, 1]) {
    b.wall(ix + sx * 0.825, 2.04, 16.2, 2.1, 1.18, sx > 0 ? pi / 2 : -pi / 2, bioralSign)
  }
  // North hero wood-plank "Natural Supermarket BIO-RAL" backdrop wall framed in brushed steel + vine greens
  const northProduceSign = bioralPlankSignMaterial(1.62, 0.96)
  b.block(ix, 2.18, 15.08, 1.68, 1.04, 0.08, 0x73777a, steel)
  b.wall(ix, 2.18, 15.018, 1.62, 0.96, pi, northProduceSign)
  for (const sx of [-0.78, 0.78]) {
    b.pipe(ix + sx, 1.45, 15.04, ix + sx, 2.72, 15.04, 0.025, 0x5c6064, steel)
    for (let k = 0; k < 4; k++) {
      b.dot(ix + sx, 1.72 + k * 0.26, 14.96, 0.16, 0.16, 0.16, k % 2 ? 0x4b8738 : 0x6ba648)
    }
  }
  // 3-tier stepped walnut organic produce stand in front of backdrop (z in [13.92, 15.04], completely unburied!)
  b.block(ix, 0.34, 14.48, 1.48, 0.68, 1.08, 0x6e4726)
  for (const dx of [-0.46, 0, 0.46]) {
    b.block(ix + dx, 0.34, 13.92, 0.42, 0.56, 0.04, 0x855630)
  }
  const tierPalette = [
    [0xf2c94c, 0x74b542, 0xe87b28, 0xf2ead6, 0xd83b2c], // tier 0 (bottom front)
    [0xe87b28, 0x60a33a, 0x86c450, 0xf08c28, 0x4f8e34], // tier 1 (mid)
    [0xf09234, 0xf5efe0, 0x8bc256, 0xf2cc38, 0x6da842], // tier 2 (top)
  ]
  for (let tier = 0; tier < 3; tier++) {
    const ty = 0.76 + tier * 0.31
    const tz = 14.12 + tier * 0.34
    b.block(ix, ty, tz, 1.48, 0.12, 0.36, darkOak)
    for (let k = -2; k <= 2; k++) {
      const col = tierPalette[tier][k + 2]
      b.dot(ix + k * 0.27, ty + 0.15, tz, 0.24, 0.2, 0.26, col)
      b.dot(ix + k * 0.27 + 0.06, ty + 0.18, tz - 0.06, 0.18, 0.15, 0.18, col)
    }
  }
  // Banded oak produce barrels at north & south-north corners filled with oranges & leafy greens
  for (const [bx, bz, isCitrus] of [
    [-60.68, 14.08, true],
    [-59.52, 14.08, false],
    [-60.68, 17.02, false],
    [-59.52, 17.02, true],
  ] as const) {
    b.block(bx, 0.38, bz, 1, 1, 1, 0x7a5130, solid, 0, 0, 0, barrelGeo)
    for (const dy of [0.22, 0.54]) b.block(bx, dy, bz, 0.65, 0.035, 0.65, 0x262524, steel, 0, 0, 0, discGeo)
    for (let k = 0; k < 5; k++) {
      const a = (k * pi * 2) / 5
      b.dot(bx + Math.cos(a) * 0.12, 0.78 + (k % 2) * 0.06, bz + Math.sin(a) * 0.12, 0.2, 0.16, 0.2, isCitrus ? 0xf08822 : 0x569c3c)
    }
  }

  // South half (z in [17.4, 21.0]): Matte-black refrigerated BIO-RAL deli & bento showcase
  b.block(ix, 0.52, 19.2, 1.64, 1.04, 3.4, matteBlack, steel)
  b.block(ix, 1.16, 19.2, 1.56, 0.28, 3.3, 0xb8d4dc, clearGlass)
  b.block(ix, 1.06, 19.2, 1.42, 0.04, 3.1, 0xe8ddc6)
  for (let k = 0; k < 7; k++) {
    const dz = 17.75 + k * 0.48
    b.block(ix - 0.34, 1.12, dz, 0.42, 0.12, 0.34, k % 2 ? 0xd9a85c : 0x6ea848)
    b.block(ix + 0.34, 1.12, dz, 0.42, 0.12, 0.34, k % 2 ? 0xe6d8be : 0xd65e3a)
  }
  const deliBadge = signMaterial(
    'eki-bioral-black-case',
    1.56,
    0.44,
    (c, w, h) => {
      c.fillStyle = '#181a1e'
      c.fillRect(0, 0, w, h)
      label(c, 'Natural Supermarket', w * 0.5, h * 0.26, h * 0.22, '#d8d5cc', 600, 'center', w * 0.88)
      label(c, 'BIO-RAL', w * 0.5, h * 0.68, h * 0.46, '#ffffff', 880, 'center', w * 0.84)
    },
    { pxPerMeter: 260, maxW: 512, maxH: 192, lit: true, name: 'BIO-RAL deli case badge', theme: 'jrDark', texts: ['Natural Supermarket', 'BIO-RAL'], role: 'tenant-fascia' },
  )
  b.wall(ix, 0.54, 20.922, 1.56, 0.44, 0, deliBadge)
  contact(b, ix, 0.025, 17.4, 2.1, 7.4)

  // West Chiller Wall (x in [-65.0, -63.8], z in [11.8, 23.0]) with realistic organic chiller shelves
  b.block(-64.4, ekiLowFront / 2, 17.4, 1.16, ekiLowFront, 11.2, matteBlack, steel)
  b.wall(-63.79, 1.12, 17.4, 10.6, 1.72, pi / 2, chillerMat)
  b.wall(-63.79, 2.36, 17.4, 6.4, 0.66, pi / 2, bioralBanner)
  // West face onto Deli Street: warm wood-plank wall + BIO-RAL signage
  b.block(-64.96, ekiLowFront / 2, 17.4, 0.08, ekiLowFront, 11.2, honeyOak)
  b.wall(-65.025, 2.36, 17.4, 6.4, 0.66, -pi / 2, bioralBanner)

  // East Chiller Wing (x in [-50.4, -48.72], z in [12.0, 23.2])
  b.block(-49.56, ekiLowFront / 2, 17.6, 1.62, ekiLowFront, 11.2, matteBlack, steel)
  b.wall(-50.395, 1.12, 17.6, 10.6, 1.72, -pi / 2, chillerMat)
  b.wall(-50.395, 2.36, 17.6, 6.4, 0.66, -pi / 2, bioralBanner)
}

// ----------------------------------------------------------------------------
// 4. G02 7-Eleven Heart-in + Gate Woven-Wood "?" Info Counter & Wall AED
// ----------------------------------------------------------------------------
function buildSevenElevenAndGateInfo(b: Batch) {
  // G02 7-Eleven Heart-in (x in [-53.2, -48.3], z in [-30.6, -15.4])
  // Suspended bright white & tri-color light fascia along wide open west front
  const fasciaW = 14.8
  const fasciaH = 0.84
  const fasciaMat = sevenElevenFasciaMaterial(fasciaW, fasciaH)
  b.block(-52.75, 3.22, -23.0, 0.24, fasciaH + 0.08, fasciaW + 0.2, whiteTile)
  b.wall(-52.895, 3.22, -23.0, fasciaW, fasciaH, -pi / 2, fasciaMat)
  // Bright white overhead ceiling grid inside G02
  b.block(-50.6, 3.62, -23.0, 4.4, 0.08, 15.0, whiteTile)
  for (let z = -29.0; z <= -17.0; z += 3.0) {
    b.block(-50.8, 3.55, z, 2.8, 0.03, 0.42, 0xffffff, glow)
  }
  // Back wall chilled drink & bento cases (x in [-49.3, -48.3], z in [-30.6, -15.4])
  b.block(-48.8, 1.4, -23.0, 0.96, 2.8, 15.2, 0xe8ecee)
  b.block(-49.26, 1.32, -23.0, 0.06, 2.02, 14.4, 0xf8fcff, glow)
  const bevCols = [0x1c78c8, 0x3ba84a, 0xe86c22, 0xdf2828, 0xf2c836, 0x454a52]
  for (let row = 0; row < 5; row++) {
    const sy = 0.48 + row * 0.38
    b.block(-49.28, sy, -23.0, 0.14, 0.03, 14.2, silverMetal, steel)
    for (let k = 0; k < 22; k++) {
      b.block(-49.26, sy + 0.12, -29.7 + k * 0.64, 0.1, 0.22, 0.44, bevCols[(row + k) % bevCols.length])
    }
  }
  // North return snack/magazine shelf (x in [-50.8, -49.3], z in [-30.6, -29.6])
  b.block(-50.05, 1.28, -30.1, 1.48, 2.56, 0.96, 0xe6e8e4)
  b.block(-50.05, 1.24, -29.6, 1.3, 1.72, 0.06, 0xfff8ea, glow)
  // South checkout counter + Seven Bank ATM + Currency Exchange (x in [-50.8, -49.3], z in [-17.6, -15.4])
  b.block(-50.05, 0.52, -16.5, 1.48, 1.04, 2.16, 0xf4f4f0)
  b.block(-50.05, 1.06, -16.5, 1.54, 0.06, 2.22, 0x008161)
  b.block(-50.45, 1.38, -15.8, 0.56, 0.62, 0.44, 0x262930, steel)
  const fxSign = umedaFaceMaterial(
    { jp: 'セブン銀行 ATM · 外貨両替', en: 'Seven Bank ATM · Currency Exchange', align: 'center' },
    2.1,
    0.42,
    'jrGreen',
    'G02 ATM and currency exchange',
  )
  b.block(-50.05, 2.32, -16.5, 0.14, 0.48, 2.16, 0x1c2520, steel)
  b.wall(-50.142, 2.32, -16.5, 2.1, 0.42, -pi / 2, fxSign)

  // --- Gate Woven-Wood Illuminated "?" Information Counter + Wall AED + ATM ---
  // Footprint: gateInfoCounter x in [-50.4, -48.72], z in [-10.2, -4.1], h = 2.60
  // South counter section (z in [-8.2, -4.1]): backlit woven-wood "?" counter
  b.block(-49.56, 0.5, -6.15, 1.64, 1.0, 4.06, walnut)
  b.block(-49.56, 1.03, -6.15, 1.72, 0.07, 4.16, 0x3b2a1e)
  const wovenMat = wovenWoodFrontMaterial(3.92, 0.86)
  b.wall(-50.405, 0.5, -6.15, 3.92, 0.86, -pi / 2, wovenMat)
  // Back warm oak wall & suspended "?" Information emblem
  b.block(-48.86, 1.9, -7.15, 0.22, 3.8, 6.06, warmOak)
  const infoHeader = signMaterial(
    'eki-gate-info-qmark',
    2.4,
    0.66,
    (c, w, h) => {
      c.fillStyle = '#36271d'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#d9b578'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(h * 0.52, h * 0.5, h * 0.34, 0, pi * 2)
      c.fill()
      label(c, '?', h * 0.52, h * 0.52, h * 0.54, '#36271d', 900, 'center')
      label(c, 'インフォメーション', w * 0.61, h * 0.38, h * 0.32, '#ffffff', 760, 'center', w * 0.68)
      label(c, 'Eki Marche Information', w * 0.61, h * 0.74, h * 0.2, '#e8d8be', 580, 'center', w * 0.68)
    },
    { pxPerMeter: 260, maxW: 768, maxH: 256, lit: true, name: 'Eki Marche Gate Info counter header', theme: 'osc', texts: ['インフォメーション', 'Eki Marche Information'], role: 'facility-sign' },
  )
  b.block(-49.75, 2.38, -6.15, 0.1, 0.72, 2.48, 0x261d17, steel)
  b.wall(-49.825, 2.38, -6.15, 2.4, 0.66, -pi / 2, infoHeader)
  // North recess (z in [-10.2, -8.2]): Wall-mounted red AED cabinet + glowing ATM kiosk
  b.block(-49.58, 1.3, -9.2, 1.56, 2.6, 1.96, 0xdfd6c6)
  // Wall AED cabinet facing west
  const aedMat = aedCabinetMaterial(0.56, 0.78)
  b.block(-50.34, 1.54, -8.65, 0.14, 0.84, 0.62, 0xcf2229, steel)
  b.wall(-50.435, 1.54, -8.65, 0.56, 0.78, -pi / 2, aedMat)
  // ATM machine facing west
  b.block(-50.25, 1.12, -9.6, 0.36, 1.88, 0.76, 0x2c3c4f, steel)
  b.block(-50.455, 1.42, -9.6, 0.02, 0.42, 0.52, 0xd8f2ff, glow)
}

// ----------------------------------------------------------------------------
// 5. NW Restrooms / Powder / Accessible / Nursing / Smoking / ATM / AED Block
// ----------------------------------------------------------------------------
function buildNwFacilities(b: Batch) {
  // nwFacilities: x in [-81.8, -76.8], z in [-56.0, -44.8], h = 3.85
  const cx = -79.3
  const cz = -50.4
  const w = 5.0
  const d = 11.2
  b.block(cx, 1.925, cz, w, 3.85, d, warmStone)
  // Warm vertical oak slatted restroom facade facing East (+X) onto West Avenue
  for (let z = -55.6; z <= -45.2; z += 0.28) {
    if (Math.abs(z + 50.6) < 0.85 || Math.abs(z + 47.4) < 0.85) continue
    b.block(-76.84, 1.92, z, 0.08, 3.6, 0.1, warmOak)
  }
  // Recessed Men (blue) & Women/Powder Room (red) entry baffles
  b.block(-77.05, 1.24, -50.6, 0.3, 2.48, 1.58, 0x23272e)
  b.block(-76.92, 1.24, -50.6, 0.04, 2.3, 1.22, 0x1e5c9a)
  b.block(-77.05, 1.24, -47.4, 0.3, 2.48, 1.58, 0x23272e)
  b.block(-76.92, 1.24, -47.4, 0.04, 2.3, 1.22, 0xb83645)

  // Crisp illuminated NW facility header fascia (Restrooms, Powder, Nursing, Smoking, ATM, AED)
  const headerMat = umedaFaceMaterial(
    {
      jp: 'お手洗い · パウダールーム · 授乳室 · 喫煙室',
      en: 'Restrooms · Powder Room · Nursing · Smoking',
      icons: ['restroom'],
      align: 'center',
    },
    7.4,
    0.58,
    'osc',
    'Eki Marche NW Restroom header',
  )
  b.block(-76.82, 3.28, -49.2, 0.12, 0.66, 7.56, charcoal, steel)
  b.wall(-76.735, 3.28, -49.2, 7.4, 0.58, pi / 2, headerMat)

  // North end (z in [-55.6, -53.2]): ATM + Red AED wall bay facing East & North
  const aedMat = aedCabinetMaterial(0.56, 0.78)
  b.block(-76.84, 1.52, -54.8, 0.14, 0.84, 0.62, 0xcf2229, steel)
  b.wall(-76.745, 1.52, -54.8, 0.56, 0.78, pi / 2, aedMat)
  b.block(-76.96, 1.12, -53.8, 0.34, 1.88, 0.76, 0x2c3c4f, steel)
  b.block(-76.765, 1.42, -53.8, 0.02, 0.42, 0.52, 0xd8f2ff, glow)
}

// ----------------------------------------------------------------------------
// 6. All Remaining Tenants: Kitchen Marche, Deli Street, G01 Donki, R01 Starbucks
// ----------------------------------------------------------------------------
function buildTenantUnit(b: Batch, t: EkiTenant) {
  // Custom-built anchors rendered by their dedicated builders above
  if (t.code === 'F17' || t.code === 'G02' || t.code === 'R12') return

  const w = t.x1 - t.x0
  const d = t.z1 - t.z0
  const cx = (t.x0 + t.x1) / 2
  const cz = (t.z0 + t.z1) / 2
  const core = ekiMarcheBlocks.find((p) => t.x0 >= p.x0 && t.x1 <= p.x1 && t.z0 >= p.z0 && t.z1 <= p.z1)
  if (!core) throw new Error(`Missing storefront footprint: ${t.code}`)
  const h = core.height - 0.01
  const nearM2 = core.height <= ekiLowFront
  const isKitchen = t.zone === 'kitchen' || t.zone === 'cafe'
  const isDeli = t.zone === 'deli'
  const isHaisai = t.code === 'R24'
  const isMaikon = t.code === 'F14'
  const isDonki = t.code === 'G01'
  const isStarbucks = t.code === 'R01'

  // Structural core inset cleanly by 0.04 m so exterior architectural trim never exceeds collision box
  const bodyColor = isHaisai
    ? 0xd6c6ad
    : isMaikon
      ? 0x6d785e
      : isDonki
        ? 0x1a3054
        : isStarbucks
          ? 0x2c241e
          : isKitchen
            ? 0xdfd3be
            : isDeli
              ? 0xe8dfd0
              : 0xe6e2d8
  b.block(cx, h / 2, cz, w - 0.08, h, d - 0.08, bodyColor)
  // Top cornice trim & warm indirect uplight strip
  b.block(cx, h - 0.14, cz, w - 0.02, 0.28, d - 0.02, isKitchen ? darkOak : isDeli ? forestGreen : charcoal)
  b.block(cx, 0.12, cz, w - 0.02, 0.24, d - 0.02, isMaikon ? 0x6b3a1e : charcoal)

  // Dress every active public-facing facade of the tenant
  for (const face of t.faces) {
    const isNS = face === 'N' || face === 'S'
    const span = isNS ? w : d
    const dir = face === 'E' || face === 'S' ? 1 : -1
    const rot = face === 'S' ? 0 : face === 'N' ? pi : face === 'E' ? pi / 2 : -pi / 2
    const edge = isNS ? (dir > 0 ? t.z1 : t.z0) : dir > 0 ? t.x1 : t.x0
    const signW = Math.min(span - 0.36, 5.4)
    const signH = nearM2 ? 0.56 : isKitchen ? 0.62 : isDeli ? 0.72 : 0.76
    const signY = nearM2 ? 2.38 : h - 0.66
    const matStyle = isKitchen ? 'kitchen' : isDeli ? 'deli' : 'standard'
    const signMat = tenantSignMaterial(t, signW, signH, matStyle)

    const placeWall = (offsetOut: number, yPos: number, wallW: number, wallH: number, mat: T.Material) => {
      if (isNS) b.wall(cx, yPos, edge + dir * offsetOut, wallW, wallH, rot, mat)
      else b.wall(edge + dir * offsetOut, yPos, cz, wallW, wallH, rot, mat)
    }
    const placeBlock = (
      alongOffset: number,
      offsetOut: number,
      yPos: number,
      bw: number,
      bh: number,
      bd: number,
      col: number,
      mat: T.Material = solid,
    ) => {
      if (isNS) b.block(cx + alongOffset, yPos, edge + dir * offsetOut, bw, bh, bd, col, mat)
      else b.block(edge + dir * offsetOut, yPos, cz + alongOffset, bd, bh, bw, col, mat)
    }

    // Main illuminated fascia sign (offset >= 0.022 m from backing!)
    placeBlock(0, -0.02, signY, signW + 0.1, signH + 0.08, 0.06, matteBlack, steel)
    placeWall(0.032, signY, signW, signH, signMat)

    const winW = Math.max(1.2, span - 0.28)
    const winH = nearM2 ? 1.84 : 2.36
    const winY = nearM2 ? 1.12 : 1.42

    // Zone-specific architectural storefront detailing (all non-blinding illustrated backdrops!)
    if (isHaisai) {
      // R24 Okinawa Shokudo Haisai: warm interior backdrop + white hollow breeze-block wall + Orion lanterns
      placeWall(-0.008, winY, winW, winH, kitchenInteriorMaterial(t, winW, winH))
      const blockCount = Math.max(4, Math.floor((span - 0.4) / 0.44))
      for (let i = 0; i < blockCount; i++) {
        const u = -span / 2 + 0.36 + (i * (span - 0.72)) / Math.max(1, blockCount - 1)
        for (let r = 0; r < 3; r++) {
          placeBlock(u, 0.03, 0.28 + r * 0.34, 0.36, 0.3, 0.1, 0xf2eee4)
          placeBlock(u, 0.055, 0.28 + r * 0.34, 0.16, 0.15, 0.08, 0x5c4f42)
        }
      }
      // Hanging colorful Orion lanterns in warm oak frame below fascia
      placeBlock(0, 0.02, 2.54, span - 0.6, 0.06, 0.14, warmOak)
      const lanterns = Math.min(8, Math.max(3, Math.floor((span - 0.8) / 0.56)))
      for (let k = 0; k < lanterns; k++) {
        const lu = -span / 2 + 0.65 + (k * (span - 1.3)) / Math.max(1, lanterns - 1)
        placeBlock(lu, 0.02, 2.3, 0.22, 0.32, 0.22, k % 2 ? 0xfff0d2 : 0xffa648, glow)
      }
    } else if (isKitchen) {
      // Kitchen Marche: illustrated warm semi-open dining interior behind framed wood-slat & glass divider
      placeWall(-0.006, winY, winW, winH, kitchenInteriorMaterial(t, winW, winH))
      // Framed oak wainscot, top & bottom horizontal rails, and vertical slats (zero loose sticks!)
      const topRailY = nearM2 ? 2.02 : 2.54
      const midRailY = nearM2 ? 1.56 : 1.88
      placeBlock(0, 0.02, 0.46, winW, 0.88, 0.08, honeyOak)
      placeBlock(0, 0.03, 0.92, winW + 0.04, 0.06, 0.12, darkOak)
      placeBlock(0, 0.03, midRailY, winW + 0.04, 0.06, 0.08, warmOak)
      placeBlock(0, 0.03, topRailY, winW + 0.04, 0.08, 0.1, darkOak)
      placeBlock(0, 0.02, (0.94 + midRailY) / 2, winW - 0.08, midRailY - 0.96, 0.03, 0xcfe2e8, clearGlass)
      const slats = Math.max(4, Math.floor((span - 0.4) / 0.52))
      const slatH = topRailY - midRailY
      for (let k = 0; k < slats; k++) {
        const su = -span / 2 + 0.26 + (k * (span - 0.52)) / Math.max(1, slats - 1)
        placeBlock(su, 0.025, midRailY + slatH / 2, 0.055, slatH, 0.06, warmOak)
      }
    } else if (isDeli) {
      // Deli & Sweets Street: richly illustrated backlit glass deli showcase & warm wood counter
      placeWall(0.015, winY, winW, winH, deliShowcaseMaterial(t, winW, winH))
      placeBlock(0, 0.03, 0.92, winW + 0.02, 0.06, 0.09, isMaikon ? 0x6b3a1e : darkOak)
      placeBlock(0, 0.03, nearM2 ? 1.98 : 2.54, winW + 0.02, 0.06, 0.08, forestGreen)
    } else if (isDonki) {
      // G01 Eki Donki: authentic packed station-mart storefront with yellow/red Don Quijote POP banners
      placeWall(0.015, winY, winW, winH, donkiStorefrontMaterial(winW, winH))
      placeBlock(0, 0.03, nearM2 ? 2.04 : 2.6, winW + 0.04, 0.07, 0.08, 0x162d52, steel)
    } else {
      // Illustrated retail / Starbucks / service shop windows (F07 Flying Tiger, R01 Starbucks, G03 coca, S02-S04)
      placeWall(0.015, winY, winW, winH, retailShowcaseMaterial(t, winW, winH))
      placeBlock(0, 0.03, nearM2 ? 2.04 : 2.6, winW + 0.04, 0.07, 0.08, isStarbucks ? 0x006241 : charcoal, steel)
    }
  }
}

// ----------------------------------------------------------------------------
// 7. Eki Marche Osaka Gate Paid-Side Approach Vestibule (x in [-47.2, -44.0])
// ----------------------------------------------------------------------------
function buildEkiGatePaidApproach(b: Batch) {
  // Glowing frosted-glass "エキ EKI MARCHÉ OSAKA" portal header on the EAST face (+X)
  // of the overhead LED departure bridge beam at X = -46.25 -> east face at -46.01,
  // leaving x in [-45.95, -44.0] completely clear east of the portal for unclipped corner LED screens!
  // Match the two-lane departure board and leave the southern return below M2.
  const portalW = 4.74
  const portalH = 0.74
  const portalMat = frostedEkiPortalMaterial(portalW, portalH)
  b.block(-46.08, 3.22, 4.0, 0.1, portalH + 0.08, portalW + 0.14, matteBlack, steel)
  b.wall(-46.005, 3.22, 4.0, portalW, portalH, pi / 2, portalMat)
  // Warm honey-oak vestibule soffit spanning cleanly between gate (x=-48) and portal beam (x=-46.05)
  for (const { x0, x1, z0, z1 } of ekiHighBays.portal) {
    b.block((x0 + x1) / 2, 3.84, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, honeyOak)
  }
  for (const lz of [-1.2, 1.4, 4.0, 6.6, 9.2]) {
    const low = lz >= ekiHighBays.portal[0].z1
    b.block(-47.02, low ? 2.73 : 3.78, lz, 0.18, 0.025, 0.18, 0xfff2d2, glow, 0, 0, 0, discGeo)
  }

  // Warm oak cheek walls on north (z in [-5.6, -3.1]) & south (z in [11.1, 13.6])
  const hoursMat = signMaterial(
    'eki-gate-hours-2026',
    1.12,
    0.52,
    (c, w, h) => {
      c.fillStyle = '#1b1d22'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#9a7a52'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)
      label(c, 'この改札のご利用時間', w * 0.5, h * 0.28, h * 0.2, '#e6dfd2', 640, 'center', w * 0.9)
      label(c, '6:30〜23:30', w * 0.5, h * 0.68, h * 0.36, '#ffffff', 820, 'center', w * 0.9)
    },
    { pxPerMeter: 300, maxW: 512, maxH: 256, lit: true, name: 'Eki Marche Gate hours plaque', theme: 'jrDark', texts: ['6:30〜23:30'], role: 'facility-sign' },
  )
  // Authentic bronze perforated service-gate accent & IC-only gate notice mounted cleanly
  // on the paid-vestibule cheek walls (strictly outside turnstile cabinet & lane envelopes).
  const bronzeGateMat = signMaterial(
    'eki-gate-bronze-perforated-panel',
    1.16,
    0.96,
    (c, w, h) => {
      c.fillStyle = '#5c4230'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#3b291c'
      c.lineWidth = 6
      c.strokeRect(4, 4, w - 8, h - 8)
      for (let y = 20; y < h - 14; y += 16) {
        for (let x = 20; x < w - 14; x += 16) {
          c.fillStyle = (x + y) % 32 === 0 ? '#8c694b' : '#4a3425'
          c.fillRect(x, y, 6, 6)
        }
      }
      c.fillStyle = '#231d19'
      c.fillRect(w * 0.14, 16, w * 0.72, 42)
      c.fillStyle = '#d92828'
      c.beginPath()
      c.arc(w * 0.24, 37, 13, 0, pi * 2)
      c.fill()
      c.fillStyle = '#ffffff'
      c.fillRect(w * 0.24 - 9, 34, 18, 6)
      label(c, 'DO NOT ENTER · STAFF ONLY', w * 0.56, 37, 18, '#ffd400', 760, 'center', w * 0.52)
    },
    { pxPerMeter: 220, maxW: 384, maxH: 320, lit: false, name: 'Eki Marche bronze perforated panel', theme: 'osc', texts: ['STAFF ONLY'], role: 'architectural-cladding' },
  )
  const icOnlyPlaque = signMaterial(
    'eki-gate-ic-only-plaque',
    0.58,
    0.88,
    (c, w, h) => {
      c.fillStyle = '#1b1d22'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0072bc'
      c.fillRect(8, 8, w - 16, h * 0.44)
      label(c, 'IC専用', w * 0.5, h * 0.24, h * 0.18, '#ffffff', 860, 'center', w * 0.84)
      label(c, 'IC Card Only', w * 0.5, h * 0.41, h * 0.085, '#dff2ff', 640, 'center', w * 0.84)
      label(c, 'エキマルシェ', w * 0.5, h * 0.64, h * 0.11, '#fff7e8', 720, 'center', w * 0.86)
      label(c, '大阪口', w * 0.5, h * 0.78, h * 0.13, '#ffd400', 780, 'center', w * 0.86)
      label(c, '6:30–23:30', w * 0.5, h * 0.91, h * 0.08, '#cfd5de', 600, 'center', w * 0.84)
    },
    { pxPerMeter: 280, maxW: 256, maxH: 384, lit: true, name: 'Eki Marche Gate IC-only plaque', theme: 'jrDark', texts: ['IC専用', 'IC Card Only'], role: 'facility-sign' },
  )
  for (const { x0, x1, z0, z1, height } of gatePaidCheeks) {
    const isNorth = z1 < 4
    const low = height <= ekiLowFront
    const cz = (z0 + z1) / 2
    const innerZ = isNorth ? z1 : z0
    const innerDir = isNorth ? 1 : -1
    const innerRot = isNorth ? 0 : pi
    b.block((x0 + x1) / 2, height / 2, cz, x1 - x0 - 0.04, height, z1 - z0 - 0.04, honeyOak)
    b.block((x0 + x1) / 2, 0.12, cz, x1 - x0, 0.24, z1 - z0, charcoal)
    // Hours plaque & bronze perforated wing panel facing into the turnstile vestibule
    b.wall(-44.95, 1.66, innerZ + innerDir * 0.025, 1.12, 0.52, innerRot, hoursMat)
    b.wall(-46.5, 0.68, innerZ + innerDir * 0.025, 1.16, 0.96, innerRot, bronzeGateMat)
    if (!isNorth) b.wall(-46.5, 1.84, innerZ + innerDir * 0.025, 0.58, 0.88, innerRot, icOnlyPlaque)
    // Unclipped overhead corner LED screen placed strictly EAST of the X=-46.01 portal beam
    const screenY = low ? 2.37 : 3.16
    const screenH = low ? 0.64 : 0.88
    const promoMat = paidLedPromoMaterial(1.84, screenH)
    b.block(-44.98, screenY, innerZ + innerDir * 0.04, 1.92, screenH + 0.08, 0.08, matteBlack, steel)
    b.wall(-44.98, screenY, innerZ + innerDir * 0.102, 1.84, screenH, innerRot, promoMat)
    // Burgundy anchor tenant sign (7-Eleven / BIO-RAL / エキドンキ / STARBUCKS) facing EAST (+X)
    const anchorMat = burgundyAnchorBoardMaterial(1.9, 2.32, isNorth ? 'left' : 'right')
    const anchorY = low ? 1.5 : 1.86
    b.block(-44.04, anchorY, cz, 0.08, 2.4, 1.98, 0x4a161e, steel)
    b.wall(-43.978, anchorY, cz, 1.9, 2.32, pi / 2, anchorMat)
  }
}

// ----------------------------------------------------------------------------
// 8. 1F Sakurabashi Gate Paid Hall (x in [-122, -82], z in [-60, 37])
// ----------------------------------------------------------------------------
function buildSakurabashiPaidHall(b: Batch) {
  const travMat = travertineWallMaterial()

  // --- Iconic West & East Columns with Sloped Frosted Glowing Light Wings & Sky-Blue ICOCA Wraps ---
  for (const col of sakuraPaidColumns) {
    const { x, z, w, d, h, wingDir, id } = col
    // Column core + dark plinth
    b.block(x, h / 2, z, w - 0.04, h, d - 0.04, 0x3ba8dc)
    b.block(x, 0.14, z, w + 0.04, 0.28, d + 0.04, charcoal, steel)
    // Sky-blue ICOCA wraps on all 4 vertical faces (offset >= 0.025 m)
    const wrapMat = sakuraIcocaWrapMaterial(w - 0.08, 2.52, id)
    for (const s of [-1, 1]) {
      b.wall(x + s * (w / 2 + 0.015), 1.56, z, d - 0.08, 2.52, s > 0 ? pi / 2 : -pi / 2, wrapMat)
      b.wall(x, 1.56, z + s * (d / 2 + 0.015), w - 0.08, 2.52, s > 0 ? 0 : pi, wrapMat)
    }
    // Iconic sloped frosted glowing light wings flaring outward from y=2.48 to y=3.76!
    const dirs = wingDir === 'both' ? [-1, 1] : wingDir === 'west' ? [-1] : [1]
    for (const s of dirs) {
      // Tilted glowing frosted panel + 3 brushed-aluminum ribs
      const wx = x + s * (w / 2 + 0.44)
      b.block(wx, 3.12, z, 0.94, 1.24, d + 0.16, 0xfffaf0, frostedGlass, 0, 0, -s * 0.48)
      for (const rz of [-d * 0.48, 0, d * 0.48]) {
        b.block(wx, 3.12, z + rz, 0.98, 1.28, 0.055, silverMetal, steel, 0, 0, -s * 0.48)
      }
      // Glowing light strip at upper soffit lip
      b.block(x + s * (w / 2 + 0.82), 3.74, z, 0.14, 0.06, d + 0.12, 0xffffff, glow)
    }
    contact(b, x, 0.025, z, w + 0.8, d + 0.8)
  }

  // --- West Dark-Framed Glass Staffed Station Office Window & Travertine Wall ---
  // sakuraWestOffice: x in [-121.8, -119.4], z in [22.0, 36.0], h = 3.85
  b.block(-120.6, 1.925, 29.0, 2.36, 3.85, 13.96, 0xffffff, travMat)
  b.block(-120.6, 0.14, 29.0, 2.4, 0.28, 14.0, charcoal, steel)
  // Dark-bronze perimeter frame around visible warm-lit illustrated JR station office interior!
  const officeInteriorMat = sakuraOfficeInteriorMaterial(6.88, 2.12)
  b.wall(-119.395, 1.78, 31.6, 6.88, 2.12, pi / 2, officeInteriorMat)
  b.block(-119.365, 1.78, 31.6, 0.02, 2.12, 6.88, 0x9dc2ce, clearGlass)
  // Perimeter dark-bronze frame rails (top lintel, bottom kickwall, service sill, vertical mullions)
  b.block(-119.36, 2.88, 31.6, 0.14, 0.12, 7.16, 0x262322, steel)
  b.block(-119.36, 0.42, 31.6, 0.14, 0.64, 7.16, 0x262322, steel)
  b.block(-119.32, 0.92, 31.6, 0.22, 0.08, 7.04, 0x2d2b2a, steel)
  for (let mz = 28.08; mz <= 35.14; mz += 1.76) {
    b.block(-119.35, 1.78, mz, 0.12, 2.32, 0.08, 0x232120, steel)
  }
  const officeSign = umedaFaceMaterial(
    { jp: '桜橋口 駅事務室 · 係員のいる改札', en: 'Sakurabashi Station Office · Staffed Gate', icons: ['info'], align: 'center' },
    5.8,
    0.54,
    'jrDark',
    'Sakurabashi staffed station office sign',
  )
  b.block(-119.4, 3.26, 31.6, 0.1, 0.62, 5.96, charcoal, steel)
  b.wall(-119.325, 3.26, 31.6, 5.8, 0.54, pi / 2, officeSign)

  // Wall-mounted AED cabinet + ICOCA Charge Machine on north end of office wall (z in [22.6, 26.8])
  const aedMat = aedCabinetMaterial(0.56, 0.78)
  b.block(-119.42, 1.54, 23.6, 0.14, 0.84, 0.62, 0xcf2229, steel)
  b.wall(-119.325, 1.54, 23.6, 0.56, 0.78, pi / 2, aedMat)
  // Sky-blue ICOCA Charge Machine with authentic interactive UI canvas screen
  b.block(-119.52, 1.04, 25.4, 0.42, 1.92, 1.12, 0x1c79c0, steel)
  b.wall(-119.288, 1.38, 25.4, 0.64, 0.48, pi / 2, icocaChargeScreenMaterial(0.64, 0.48))
  const chargeSign = umedaFaceMaterial(
    { jp: 'ICOCA チャージ機', en: 'ICOCA Card Charge', align: 'center' },
    1.56,
    0.38,
    'jrDark',
    'Sakurabashi ICOCA charge sign',
  )
  b.wall(-119.325, 2.28, 25.4, 1.56, 0.38, pi / 2, chargeSign)

  // NW Travertine Station Operations Enclosure (sakuraWestOpsWall: x in [-121.8, -118.4], z in [-56.0, 16.0])
  b.block(-120.1, 1.925, -20.0, 3.36, 3.85, 71.96, 0xffffff, travMat)
  b.block(-120.1, 0.14, -20.0, 3.4, 0.28, 72.0, charcoal, steel)
  b.block(-118.38, 3.56, -20.0, 0.06, 0.05, 71.2, 0xfff1d2, glow)
  // Rhythmic travertine pilasters & JR route/safety frames along the 72 m west wall
  for (let pz = -52; pz <= 12; pz += 8.0) {
    b.block(-118.42, 1.92, pz, 0.16, 3.84, 0.48, travertine)
  }

  // --- Verified 2026 Eki Maru Sweets Osaka inside Sakurabashi Paid Hall ---
  b.block(-84.1, ekiLowFront / 2, 10.0, 3.7, ekiLowFront, 11.96, 0xf7eee3)
  b.block(-84.5, 2.39, 10.0, 4.56, 0.7, 11.96, 0xb94452)
  const sweetsFascia = ekiMaruSweetsMaterial(9.6, 0.58)
  b.wall(-86.805, 2.39, 10.0, 9.6, 0.58, -pi / 2, sweetsFascia)
  // Warm walnut & cream patisserie showcase counter facing West (-X)
  b.block(-86.25, 0.48, 10.0, 1.06, 0.96, 11.2, creamPlaster)
  b.block(-86.25, 0.98, 10.0, 1.14, 0.06, 11.3, walnut)
  b.block(-86.58, 1.32, 10.0, 0.42, 0.62, 10.6, 0xd8ecf2, clearGlass)
  b.block(-86.44, 1.24, 10.0, 0.16, 0.04, 10.4, 0xfff4da, glow)
  // Colorful patisserie cakes, fruit tarts & roll cakes inside illuminated showcase
  const cakeCols = [0xf7d8e0, 0xf2c66d, 0x824632, 0xe85a62, 0xfff8ea, 0x94c468]
  for (let k = 0; k < 16; k++) {
    const cz = 5.0 + k * 0.66
    b.dot(-86.45, 1.12, cz, 0.24, 0.16, 0.24, cakeCols[k % cakeCols.length])
    b.dot(-86.2, 1.36, cz, 0.22, 0.14, 0.22, cakeCols[(k + 2) % cakeCols.length])
  }
  // Warm hanging pendant globes along Eki Maru Sweets counter
  for (let pz = 5.5; pz <= 14.5; pz += 2.25) {
    b.pipe(-86.45, 1.94, pz, -86.45, 2.04, pz, 0.016, walnut, steel)
    b.dot(-86.45, 1.86, pz, 0.22, 0.22, 0.22, 0xffe4a8, glow)
  }

  // East Paid-Hall Travertine Poster & JR Map Wall (sakuraEastWallArt: x in [-84.8, -82.2], z in [-24.0, -4.0])
  b.block(-83.5, 1.925, -14.0, 2.56, 3.85, 19.96, 0xffffff, travMat)
  b.block(-83.5, 0.14, -14.0, 2.6, 0.28, 20.0, charcoal, steel)
  for (const [idx, pz] of [-20.5, -14.0, -7.5].entries()) {
    const posterMat = umedaFaceMaterial(
      idx === 1
        ? { jp: 'JR大阪駅 桜橋口 構内案内', en: 'Sakurabashi Paid Concourse Guide', icons: ['info'], align: 'center' }
        : { jp: '大阪ステーションシティ 2026', en: 'Osaka Station City · Eki Marche Osaka', align: 'center' },
      3.6,
      1.68,
      idx === 1 ? 'jrDark' : 'osc',
      `Sakurabashi paid east guide ${idx}`,
    )
    b.block(-84.8, 1.72, pz, 0.08, 1.78, 3.72, charcoal, steel)
    b.wall(-84.865, 1.72, pz, 3.6, 1.68, -pi / 2, posterMat)
  }

  // --- CURICO Vending Machines + Recycling Bins (sakuraCuricoSouth & sakuraCuricoNorth) ---
  const curicoMat = curicoFrontMaterial(1.06, 1.84)
  for (const zCenter of [21.0, -35.6]) {
    b.block(-82.8, 1.02, zCenter, 1.16, 2.04, 4.76, 0xd8dce0)
    for (const dz of [-1.52, -0.34, 0.84]) {
      b.block(-82.92, 0.96, zCenter + dz, 0.84, 1.92, 1.12, 0xf2f4f6, steel)
      b.wall(-83.365, 0.96, zCenter + dz, 1.06, 1.84, -pi / 2, curicoMat)
    }
    // Recycling bin beside vending bank
    b.block(-82.98, 0.44, zCenter + 1.84, 0.56, 0.88, 0.56, 0x3b4048, steel)
    b.block(-83.27, 0.72, zCenter + 1.84, 0.04, 0.16, 0.24, 0x1c78c8)
  }

  // --- Double-Sided Oak Waiting Benches inside Sakurabashi Paid Hall ---
  for (const bench of sakuraPaidBenches) {
    const { x, z, w, d } = bench
    b.block(x, 0.44, z, w - 0.08, 0.08, d - 0.12, warmOak)
    b.block(x, 0.72, z, 0.1, 0.42, d - 0.24, darkOak)
    for (let dz = -d / 2 + 0.55; dz <= d / 2 - 0.5; dz += 1.15) {
      b.block(x, 0.22, z + dz, w - 0.22, 0.44, 0.08, charcoal, steel)
    }
    contact(b, x, 0.025, z, w + 0.5, d + 0.5)
  }

  // Overhead Sakurabashi Paid Hall wayfinding pointing to Eki Maru Sweets, Restrooms & M2 Platforms
  umedaHangingSign(b, {
    x: -91.5,
    y: 3.16,
    z: -2.0,
    w: 4.2,
    h: 0.62,
    rot: 0,
    theme: 'jrDark',
    front: {
      jp: 'エキマルスイーツ · 桜橋出口',
      en: 'Eki Maru Sweets · Sakurabashi Exit',
      arrow: 'up',
      floor: '1F',
    },
    back: {
      jp: 'お手洗い · のりこし精算機 · ロッカー',
      en: 'Restrooms · Fare Adjustment · Lockers',
      arrow: 'up',
      icons: ['restroom', 'locker'],
    },
    ceilingY: 3.92,
    name: 'Sakurabashi paid hall central wayfinding',
  })
}

// ----------------------------------------------------------------------------
// 9. Eki Marche Indoor Overhead Wayfinding Signs
// ----------------------------------------------------------------------------
function buildEkiWayfinding(b: Batch) {
  // North Entrance Welcome Portal facing North Concourse / LUCUA 1100
  umedaHangingSign(b, {
    x: -66.3,
    y: 3.24,
    z: -58.2,
    w: 5.2,
    h: 0.68,
    rot: pi,
    theme: 'osc',
    front: {
      jp: 'エキマルシェ大阪 · キッチンマルシェ',
      en: 'Eki Marche Osaka · Kitchen Marche & Market',
      arrow: 'up',
      floor: '1F',
    },
    back: {
      jp: 'ルクア イーレ · 中央北口・うめきた',
      en: 'LUCUA 1100 · Central North / Umekita',
      arrow: 'up',
    },
    ceilingY: 3.9,
    name: 'Eki Marche north entrance sign',
  })

  // Central Plaza directional sign pointing west to Kitchen Marche / Donki & east to Gate / BIO-RAL
  umedaHangingSign(b, {
    x: -66.3,
    y: 3.24,
    z: 3.8,
    w: 4.6,
    h: 0.62,
    rot: 0,
    theme: 'osc',
    front: {
      jp: 'BIO-RAL · エキドンキ · 桜橋口',
      en: 'BIO-RAL · Eki Donki · Sakurabashi Gate',
      arrow: 'up',
    },
    back: {
      jp: 'エキマルひろば · キッチンマルシェ · 7-Eleven',
      en: 'Eki Maru Hiroba · Kitchen Marche · 7-Eleven',
      arrow: 'up',
    },
    ceilingY: 3.9,
    name: 'Eki Marche central avenue sign',
  })

  // SW Sakurabashi Entrance Sign near R01 Starbucks & G01 Eki Donki
  umedaHangingSign(b, {
    x: -79.65,
    y: 2.42,
    z: 42.2,
    w: 4.6,
    h: 0.56,
    rot: 0,
    theme: 'osc',
    front: {
      jp: '桜橋口 · 四つ橋線 西梅田・KITTE大阪',
      en: 'Sakurabashi Gate · Nishi-Umeda / KITTE',
      arrow: 'left',
      badges: ['JR', 'Y11'],
    },
    back: {
      jp: 'エキマルシェ大阪 · エキドンキ · スターバックス',
      en: 'Eki Marche Osaka · Eki Donki · Starbucks',
      arrow: 'uturnLeft',
    },
    ceilingY: 3.9,
    name: 'Eki Marche southwest entrance sign',
  })
}

// ----------------------------------------------------------------------------
// Main Export: Mounted cleanly into scene (wired by p2-integrator in station.ts / district.ts)
// ----------------------------------------------------------------------------
export function ekiMarcheArt(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Eki Marche Osaka 1F & Sakurabashi Paid Hall'
  scene.add(g)

  const b = new Batch(g)
  buildFloorsAndCeilings(b)
  buildHirobaAndWithGreen(b)
  buildBioralSupermarket(b)
  buildSevenElevenAndGateInfo(b)
  buildNwFacilities(b)
  for (const tenant of ekiMarcheTenants) {
    buildTenantUnit(b, tenant)
  }
  buildEkiGatePaidApproach(b)
  buildSakurabashiPaidHall(b)
  buildEkiWayfinding(b)
  b.finish(96)

  return (p: Pos) => {
    g.visible = p.y >= -4.5 && p.y <= 9.5 && p.x > -175 && p.x < 25 && Math.abs(p.z) < 115
  }
}
