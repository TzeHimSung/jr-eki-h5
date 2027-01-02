import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, contact, glow, label, onResetArt, random, steel } from '../../../../core/art.ts'
import { releaseDrawingSurface } from '../../../../core/canvas.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { floorOverlay } from '../../station/floorOverlay.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import type { Pos } from '../../../../core/world.ts'
import { diningFurniture } from '../../station/diningFurniture.ts'
import { plaque, print, Shop, wood } from '../interiors/interiorArt.ts'
import { bioralInterior } from './ekiMarcheBioral.ts'
import { sakuraAmenities } from './ekiMarcheSakura.ts'
import { shopFloors } from './ekiMarcheShops.ts'
import { publicServiceArt } from './ekiMarcheServicesArt.ts'
import {
  drawArrow,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../../signage/index.ts'
import {
  type ekiEntrances,
  ekiHighBays,
  ekiLowDeck,
  ekiLowFront,
  ekiMarcheBlocks,
  ekiServices,
  ekiShopFits,
  ekiSoffitY,
  ekiStairPockets,
  gatePaidCheeks,
  hiroba, hirobaDining, hirobaPots, maisen,
  sakuraPaidBenches,
  sakuraPaidColumns,
  sakuraWell,
  type EkiTenant,
} from './ekiMarcheLayout.ts'

// EKI MARCHE, the paid side of its JR entrance and the neighbouring
// Sakurabashi hall share the same segmented mezzanine soffit.

const pi = Math.PI
const honeyOak = 0xb98d5c
const warmOak = 0x9b7146
const darkOak = 0x5c3f28
const walnut = 0x4a3324
const charcoal = 0x22252b
const matteBlack = 0x1b1d22
const travertine = 0xdcd1be
const whiteTile = 0xf1f2ef
const silverMetal = 0xc3c8cc
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const potGeo = new T.CylinderGeometry(0.28, 0.21, 0.42, 12)
const barrelGeo = new T.CylinderGeometry(0.32, 0.29, 0.72, 14)

const frostedGlass = new T.MeshStandardMaterial({
  color: 0xfff7e8,
  emissive: 0xffeacc,
  emissiveIntensity: 0.42,
  roughness: 0.35,
  metalness: 0.08,
  side: T.FrontSide,
})

// ----------------------------------------------------------------------------
// Shared Procedural Architectural Materials (World-Meter UV + PBR Relief)
// ----------------------------------------------------------------------------
type EkiSurfaceCache = {
  beigeFloor: T.MeshStandardMaterial
  timberFloor: T.MeshStandardMaterial
  sakuraFloor: T.MeshStandardMaterial
  whiteGrid: T.MeshStandardMaterial
  textures: T.Texture[]
}
let cachedEkiSurfaces: EkiSurfaceCache | null = null

function buildGridReliefTriplet(meters: number) {
  const size = 256
  const rng = random(20260721)
  let pixels: { diffuse: ImageData; normal: ImageData; arm: ImageData } | null | undefined
  const paintAll = (c: CanvasRenderingContext2D) => {
    const diffuse = c.createImageData?.(size, size)
    if (!diffuse?.data?.length) return null
    const normal = c.createImageData(size, size)
    const arm = c.createImageData(size, size)
    const rgb = diffuse.data
    const n = normal.data
    const packed = arm.data
    const height = new Float32Array(size * size)
    for (let y = 0; y < size; y++) {
      const v = (y + 0.5) / size
      const sy = Math.max(0, 1 - Math.abs(v * 4 - Math.round(v * 4)) / 0.032)
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size
        const sx = Math.max(0, 1 - Math.abs(u * 4 - Math.round(u * 4)) / 0.032)
        const seam = Math.max(sx, sy)
        const i = y * size + x
        const k = i * 4
        const grit = (rng() - 0.5) * 4.5
        const tone = 242 + grit - 36 * seam
        rgb[k] = Math.max(0, Math.min(255, tone))
        rgb[k + 1] = Math.max(0, Math.min(255, tone))
        rgb[k + 2] = Math.max(0, Math.min(255, tone - 3))
        height[i] = 0.15 * grit - 1.8 * seam
        const ao = 1 - 0.24 * seam
        const rough = 0.88 + 0.1 * seam
        packed[k] = Math.max(0, Math.min(255, 255 * ao))
        packed[k + 1] = Math.max(0, Math.min(255, 255 * rough))
        packed[k + 2] = 255
        rgb[k + 3] = packed[k + 3] = n[k + 3] = 255
      }
    }
    const slope = size / (2000 * meters)
    for (let y = 0; y < size; y++) {
      const row = y * size
      const above = ((y + size - 1) % size) * size
      const below = ((y + 1) % size) * size
      for (let x = 0; x < size; x++) {
        const k = (row + x) * 4
        const dx = (height[row + ((x + size - 1) % size)] - height[row + ((x + 1) % size)]) * slope
        const dy = (height[below + x] - height[above + x]) * slope
        const unit = 127.5 / Math.sqrt(dx * dx + dy * dy + 1)
        n[k] = 127.5 + unit * dx
        n[k + 1] = 127.5 + unit * dy
        n[k + 2] = 127.5 + unit
      }
    }
    return { diffuse, normal, arm }
  }
  const layer = (channel: 'diffuse' | 'normal' | 'arm') => {
    const tex = canvas(size, size, (c) => {
      if (pixels === undefined) pixels = paintAll(c)
      if (!pixels) return
      c.putImageData(pixels[channel], 0, 0)
    })
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    if (channel !== 'diffuse') tex.colorSpace = T.NoColorSpace
    return tex
  }
  const map = layer('diffuse')
  const normalMap = layer('normal')
  const arm = layer('arm')
  pixels = null
  return { map, normalMap, arm }
}

function ekiSurfaces(): EkiSurfaceCache {
  if (cachedEkiSurfaces) return cachedEkiSurfaces
  const rngBeige = random(20260714)
  const beigeFloor = applyInstancedWorldUv(
    floorOverlay('Eki Marche beige tile floor', 0.36, [1, 1], (c, joint) => {
      c.fillStyle = '#e4d8c4'
      c.fillRect(0, 0, 512, 512)
      for (let y = 0; y < 512; y += 128) {
        for (let x = 0; x < 512; x += 128) {
          const v = Math.floor((rngBeige() - 0.5) * 10)
          c.fillStyle = `rgb(${228 + v},${216 + v},${196 + v})`
          c.fillRect(x + 2, y + 2, 124, 124)
        }
      }
      c.fillStyle = '#bfb19b'
      for (let i = 0; i < 512; i += 128) {
        joint(0, i, 512, 2.5)
        joint(i, 0, 2.5, 512)
      }
    }),
    2.4,
    true,
  )

  const rngTimber = random(20260717)
  const timberFloor = applyInstancedWorldUv(
    floorOverlay('BIO-RAL timber plank floor', 0.44, [1, 1], (c, joint) => {
      c.fillStyle = '#a97e52'
      c.fillRect(0, 0, 512, 512)
      for (let row = 0; row < 16; row++) {
        const y = row * 32
        const shade = Math.floor((rngTimber() - 0.5) * 26)
        c.fillStyle = `rgb(${168 + shade},${124 + Math.floor(shade * 0.8)},${80 + Math.floor(shade * 0.6)})`
        c.fillRect(0, y + 1, 512, 30)
        c.fillStyle = '#735131'
        joint(0, y, 512, 2)
        const seam = ((row * 173) % 440) + 36
        joint(seam, y, 2, 32)
      }
    }),
    2.0,
    true,
  )

  const sakuraFloor = applyInstancedWorldUv(
    floorOverlay('Sakurabashi granite floor', 0.34, [1, 1], (c, joint) => {
      c.fillStyle = '#cacbc7'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#a4a6a2'
      for (let i = 0; i < 512; i += 128) {
        joint(0, i, 512, 2.5)
        joint(i, 0, 2.5, 512)
      }
      c.fillStyle = '#33363b'
      for (const [x, y] of [
        [128, 128],
        [384, 384],
      ]) {
        c.fillRect(x - 16, y - 16, 32, 32)
      }
    }),
    2.4,
    true,
  )

  const grid = buildGridReliefTriplet(2.4)
  const whiteGrid = applyInstancedWorldUv(
    new T.MeshStandardMaterial({
      name: 'Eki Marche 600mm white acoustic ceiling',
      map: grid.map,
      normalMap: grid.normalMap,
      roughnessMap: grid.arm,
      aoMap: grid.arm,
      metalnessMap: grid.arm,
      roughness: 0.48,
      metalness: 0.14,
      side: T.FrontSide,
    }),
    2.4,
    true,
  )

  const textures: T.Texture[] = [
    beigeFloor.map!, beigeFloor.normalMap!, beigeFloor.roughnessMap!,
    timberFloor.map!, timberFloor.normalMap!, timberFloor.roughnessMap!,
    sakuraFloor.map!, sakuraFloor.normalMap!, sakuraFloor.roughnessMap!,
    grid.map, grid.normalMap, grid.arm,
  ]
  cachedEkiSurfaces = { beigeFloor, timberFloor, sakuraFloor, whiteGrid, textures }
  return cachedEkiSurfaces
}

onResetArt(() => {
  if (!cachedEkiSurfaces) return
  for (const t of cachedEkiSurfaces.textures) {
    t.dispose()
    if (t instanceof T.CanvasTexture) releaseDrawingSurface(t.source.data)
  }
  for (const m of [
    cachedEkiSurfaces.beigeFloor,
    cachedEkiSurfaces.timberFloor,
    cachedEkiSurfaces.sakuraFloor,
    cachedEkiSurfaces.whiteGrid,
  ]) {
    m.map = m.normalMap = m.roughnessMap = m.aoMap = m.metalnessMap = null
    m.dispose()
  }
  cachedEkiSurfaces = null
})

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

function frostedEkiPortalMaterial(worldW: number, worldH: number, entry?: (typeof ekiEntrances)[number]) {
  const names = entry ? ['エキマルシェ大阪', 'EKI MARCHÉ OSAKA', '入口 ' + entry.n, entry.to] : ['EKI MARCHÉ', 'OSAKA']
  return signMaterial(
    entry ? 'eki-portal-' + entry.id : 'eki-gate-frosted-portal-2026',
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
      if (entry) {
        c.fillStyle = '#443932'
        c.fillRect(w * 0.77, 0, w * 0.23, h)
        c.strokeStyle = '#fffdf5'
        c.lineWidth = h * 0.028
        const r = Math.min(w * 0.072, h * 0.31)
        c.beginPath()
        c.arc(w * 0.107, h / 2, r, 0, 2 * pi)
        c.stroke()
        label(c, 'エ', w * 0.107, h / 2, r * 1.48, '#fffdf5', 850, 'center')
        label(c, names[0], w * 0.472, h * 0.22, h * 0.19, '#fffbed', 710, 'center', w * 0.54)
        label(c, names[1], w * 0.472, h * 0.51, h * 0.267, '#ffffff', 820, 'center', w * 0.55)
        label(c, names[3], w * 0.472, h * 0.807, h * 0.17, '#ffefcc', 580, 'center', w * 0.53)
        label(c, names[2], w * 0.885, h * 0.443, h * 0.35, '#fff7df', 770, 'center', w * 0.193)
        label(c, 'ENTRANCE', w * 0.885, h * 0.738, h * 0.145, '#ffd9a2', 650, 'center', w * 0.185)
        return
      }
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
      pxPerMeter: entry ? 320 : 200,
      maxW: 1280,
      maxH: entry ? 256 : 192,
      lit: true,
      name: entry ? 'Eki Marché entrance ' + entry.n : 'Eki Marche Osaka frosted glass gate portal',
      theme: 'oscLight',
      texts: names,
      role: 'mall-landmark',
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
        c.fillStyle = t.code === 'F14' || t.code === 'F10' ? '#6b202b' : '#254938'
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

// ----------------------------------------------------------------------------
// 1. Floors & Full Self-Contained Ceilings (Eki Marche + BIO-RAL + Sakurabashi)
// ----------------------------------------------------------------------------
function buildFloorsAndCeilings(b: Batch) {
  const { beigeFloor, timberFloor, sakuraFloor, whiteGrid } = ekiSurfaces()
  const { architecturalWood, honedMarble } = jrPbr()

  // Warm beige large-tile floor patches strictly inside Eki Marche's shopfront/door
  // boundary (west wall x=-79.62, R01/Door 4 z=36.79, F18/Door 3/R09 z=42.17, Door 2 z=29.34),
  // keeping the outside Sakurabashi granite concourse & yellow tactile path uninterrupted.
  const beigePatches: [number, number, number, number][] = [
    [-79.62, -48.3, -59.8, -30.6], // North section
    [-79.62, -53.3, -30.6, -15.4], // Mid-North west of G02 7-Eleven
    [-79.62, -48.3, -15.4, -3.5], // Hiroba & Info north strip
    [-79.62, -51.0, -3.5, 11.6], // Central Gate plaza west of IC decals
    [-79.62, -64.0, 11.6, 23.2], // Deli Street west of BIO-RAL
    [-79.62, -48.3, 23.2, 29.34], // South promenade up to Door 2
    [-79.62, -59.82, 29.34, 36.79], // SW aisle up to R01 Starbucks & Door 4
    [-71.8, -59.82, 36.79, 42.17], // South alcove between F18 & R09 up to Door 3
  ]
  for (const [x0, x1, z0, z1] of beigePatches) {
    b.block((x0 + x1) / 2, 0.017, (z0 + z1) / 2, x1 - x0, 0.012, z1 - z0, 0xffffff, beigeFloor)
  }
  // Brushed stainless transition strips cleanly capping the interior/concourse thresholds.
  for (const [x0, x1, z] of [
    [-79.62, -71.8, 36.82],
    [-71.8, -59.82, 42.2],
    [-59.82, -48.3, 29.37],
  ] as const) {
    b.block((x0 + x1) / 2, 0.012, z, x1 - x0, 0.014, 0.06, 0xa8aba8, steel)
  }

  // BIO-RAL natural timber-plank floor (y top = 0.023, spanning both aisles cleanly)
  b.block(-57.2, 0.017, 17.4, 13.6, 0.012, 11.6, 0xffffff, timberFloor)

  // G02 7-Eleven glossy white tile floor (y top = 0.023)
  b.block(-50.8, 0.017, -23.0, 5.0, 0.012, 15.2, 0xf8f8f5, honedMarble)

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
    b.block((x0 + x1) / 2, 0.017, (z0 + z1) / 2, w, 0.012, d, 0xffffff, sakuraFloor)
  }

  for (const { x0, x1, z0, z1 } of ekiHighBays.oak) {
    b.block((x0 + x1) / 2, 3.91, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, 0xf5e8d6, architecturalWood)
    for (let z = -58; z <= 40; z += 4) {
      if (z > z0 + 0.08 && z < z1 - 0.08) {
        b.block((x0 + x1) / 2, 3.82, z, x1 - x0, 0.1, 0.14, 0xdec6aa, architecturalWood)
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

  for (const { x0, x1, z0, z1 } of [...ekiHighBays.sakura, ...ekiHighBays.concourse]) {
    const w = x1 - x0, d = z1 - z0
    b.block((x0 + x1) / 2, 3.93, (z0 + z1) / 2, w, 0.08, d, 0xffffff, whiteGrid)
    for (let x = -119.7; x < -48.5; x += 4.2) {
      if (x < x0 + 0.34 || x > x1 - 0.34) continue
      for (let z = -57.6; z < 45.4; z += 4.6) {
        if (z > z0 + 0.34 && z < z1 - 0.34) {
          if (x < -82) {
            b.block(x, 3.88, z, 0.62, 0.025, 0.62, 0xfffaf0, glow)
          } else {
            b.block(x, 3.875, z, 0.22, 0.03, 0.22, 0x525558, steel, 0, 0, 0, discGeo)
            b.block(x, 3.855, z, 0.16, 0.02, 0.16, 0xfff6e2, glow, 0, 0, 0, discGeo)
          }
        }
      }
    }
  }

  buildCeilingReturns(b)
  buildBioralDucts(b)
}

function buildCeilingReturns(b: Batch) {
  const { paintedSteel, architecturalWood } = jrPbr()
  // Fit each return on the high side of a shared edge. Public concourse & Sakurabashi
  // returns use satin off-white architectural cladding with slim bronze trim, never raw brown boxes.
  for (const [key, bays] of Object.entries(ekiHighBays)) {
    const publicFace = key === 'sakura' || key === 'concourse'
    const color = publicFace ? 0xf6f4ee : 0xe4ceb2
    const mat = publicFace ? paintedSteel : architecturalWood
    for (const p of bays) {
      for (const f of [...ekiLowDeck, sakuraWell]) {
        const bottom = f === sakuraWell ? 3.87 : ekiSoffitY
        const top = f === sakuraWell ? 5.68 : 3.92
        const y = (bottom + top) / 2
        const x0 = Math.max(p.x0, f.x0), x1 = Math.min(p.x1, f.x1)
        const z0 = Math.max(p.z0, f.z0), z1 = Math.min(p.z1, f.z1)
        if (z1 > z0 && (p.x0 === f.x1 || p.x1 === f.x0)) {
          const side = p.x0 === f.x1 ? 1 : -1
          const x = p.x0 === f.x1 ? p.x0 + 0.04 : p.x1 - 0.04
          b.block(x, y, (z0 + z1) / 2, 0.08, top - bottom, z1 - z0 + 0.024, color, mat)
          if (publicFace && f !== sakuraWell) {
            b.block(x + side * 0.014, bottom + 0.032, (z0 + z1) / 2, 0.09, 0.064, z1 - z0 + 0.03, 0x4d463e, steel)
            b.block(x + side * 0.014, top - 0.032, (z0 + z1) / 2, 0.09, 0.056, z1 - z0 + 0.03, 0x575049, steel)
            b.block(x + side * 0.052, bottom + 0.082, (z0 + z1) / 2, 0.016, 0.024, z1 - z0 - 0.08, 0xffecc8, glow)
          }
        }
        if (x1 > x0 && (p.z0 === f.z1 || p.z1 === f.z0)) {
          const side = p.z0 === f.z1 ? 1 : -1
          const z = p.z0 === f.z1 ? p.z0 + 0.04 : p.z1 - 0.04
          b.block((x0 + x1) / 2, y, z, x1 - x0 + 0.024, top - bottom, 0.08, color, mat)
          if (publicFace && f !== sakuraWell) {
            b.block((x0 + x1) / 2, bottom + 0.032, z + side * 0.014, x1 - x0 + 0.03, 0.064, 0.09, 0x4d463e, steel)
            b.block((x0 + x1) / 2, top - 0.032, z + side * 0.014, x1 - x0 + 0.03, 0.056, 0.09, 0x575049, steel)
            b.block((x0 + x1) / 2, bottom + 0.082, z + side * 0.052, x1 - x0 - 0.08, 0.024, 0.016, 0xffecc8, glow)
          }
        }
      }
    }
  }
  // Follow the stair rake tightly around the 2.494 m stair underframe in clean satin
  // off-white cladding with crisp bronze edge strips so flight 29 reads as finished architecture.
  const bottom = 2.48, rise = 1.44
  const profile = new T.Shape()
  profile.moveTo(-0.5, bottom)
  profile.lineTo(0.5, bottom + rise)
  profile.lineTo(0.5, 3.94)
  profile.lineTo(-0.5, 3.94)
  const cheek = new T.ExtrudeGeometry(profile, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04)
  for (const { x0, x1, z0, z1, direction } of ekiStairPockets) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    const run = x1 - x0
    const span = Math.hypot(run, rise)
    const angle = direction * Math.atan2(rise, run)
    b.block(x, bottom + rise / 2 + 0.04, z, span, 0.08, z1 - z0, 0xf6f4ee, paintedSteel, 0, 0, angle)
    for (const side of [z0 - 0.04, z1 + 0.04]) {
      b.block(x, 0, side, run, 1, 1, 0xf6f4ee, paintedSteel, direction < 0 ? pi : 0, 0, 0, cheek)
      b.block(x, bottom + rise / 2 + 0.02, side, span + 0.03, 0.052, 0.098, 0x4d463e, steel, 0, 0, angle)
    }
    const heelX = x - direction * (run / 2 - 0.04)
    b.block(heelX, (bottom + ekiSoffitY) / 2, z, 0.08, ekiSoffitY - bottom, z1 - z0, 0xf6f4ee, paintedSteel)
    b.block(heelX - direction * 0.012, bottom + 0.025, z, 0.095, 0.05, z1 - z0 + 0.16, 0x4d463e, steel)
  }
  // The gate is a low lintel, not a continuation of the mezzanine.
  b.block(-102, 3.37, 36.88, 39.8, 1.12, 0.12, 0xf4f2ec, paintedSteel)
  // Break up G05's 10.16 m exposed south back wall (z=50.12, x∈[-71.74,-61.58]) along the
  // Sakurabashi South concourse with twin framed backlit Osaka Station City vitrines.
  for (const [idx, vx] of [-68.8, -64.4].entries()) {
    const title = idx === 0 ? 'エキマルシェ大阪' : '大阪ステーションシティ'
    const sub = idx === 0 ? 'EKI MARCHÉ OSAKA  ·  FOOD & CAFE' : 'OSAKA STATION CITY  ·  SAKURABASHI'
    b.block(vx, 1.82, 50.155, 2.38, 1.56, 0.04, 0x2f2b27, steel)
    b.block(vx, 2.62, 50.165, 2.34, 0.024, 0.026, 0xffe9c4, glow)
    b.wall(
      vx,
      1.82,
      50.18,
      2.26,
      1.44,
      0,
      signMaterial(
        `g05-south-vitrine-${idx}`,
        2.26,
        1.44,
        (c, w, h) => {
          c.fillStyle = idx === 0 ? '#1f3a40' : '#1b3146'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#d9b578'
          c.fillRect(w * 0.08, h * 0.14, w * 0.84, 4)
          c.fillRect(w * 0.08, h * 0.84, w * 0.84, 4)
          label(c, title, w / 2, h * 0.43, h * 0.19, '#fff9ec', 760, 'center', w * 0.86)
          label(c, sub, w / 2, h * 0.66, h * 0.095, '#e8cfa0', 580, 'center', w * 0.86)
        },
        { name: `G05 south concourse vitrine ${idx}`, theme: 'osc', lit: true, pxPerMeter: 300, texts: [title, sub] },
      ),
    )
  }
}

function buildBioralDucts(b: Batch) {
  // The north runs sit below the crossing. Turn up *after* its edge,
  // keeping the risers out of the produce case and the two walking aisles.
  const { paintedSteel, architecturalWood } = jrPbr()
  const [{ x0, x1, z0, z1 }] = ekiHighBays.bioral
  const turn = z0 + 0.22
  b.block((x0 + x1) / 2, 3.93, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, 0xf2f1ec, archPlasterMat())
  for (const x of [-63.6, -61.4, -56.6, -52.6]) {
    b.pipe(x, 2.65, 11.8, x, 2.65, turn, 0.15, 0xf5f5f2, paintedSteel)
    b.pipe(x, 2.65, turn, x, 3.74, turn, 0.15, 0xf5f5f2, paintedSteel)
    b.pipe(x, 3.74, turn, x, 3.74, 23.2, 0.15, 0xf5f5f2, paintedSteel)
  }
  for (const z of [13.4, 17.6, 21.6]) {
    const y = z < turn ? 2.65 : 3.74
    b.pipe(-63.7, y, z, -50.6, y, z, 0.11, 0xededeb, paintedSteel)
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
  b.block(-57.7, 2.63, 11.4, 15.1, 0.22, 0.14, 0xdec6aa, architecturalWood)
  b.block(x0, 2.63, (11.4 + z0) / 2, 0.14, 0.22, z0 - 11.4, 0xdec6aa, architecturalWood)
  b.block(x0, 3.68, (z0 + z1) / 2, 0.14, 0.52, z1 - z0, 0xdec6aa, architecturalWood)
}

// ----------------------------------------------------------------------------
// 2. Central Eki Maru Hiroba Plaza & R12 With Green
// ----------------------------------------------------------------------------
function buildHirobaAndWithGreen(b: Batch) {
  const { architecturalWood, flamedGranite } = jrPbr()
  const {x:cx,z:cz,w:cw,d:cd,h:ch} = hiroba
  b.block(cx, ch / 2, cz, cw, ch, cd, 0xe2ccb0, architecturalWood)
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
    b.block(cx, 0.88, faceZ + sz * 0.03, cw - 0.4, 0.56, 0.04, 0xf2e2cc, architecturalWood)
  }
  for (const sx of [-1, 1]) {
    const faceX = cx + sx * (cw / 2 + 0.025)
    const rot = sx > 0 ? pi / 2 : -pi / 2
    b.wall(faceX, ch / 2, cz, cd - 0.12, ch - 0.18, rot, ewStripe)
    b.wall(faceX + sx * 0.025, 3.22, cz, 1.56, 0.62, rot, logoMat)
    b.wall(faceX + sx * 0.025, 2.08, cz, 0.72, 0.96, rot, posterMat)
    b.block(faceX + sx * 0.03, 0.88, cz, 0.04, 0.56, cd - 0.4, 0xf2e2cc, architecturalWood)
  }

  for (const {x:px,z:pz} of hirobaPots) {
    b.block(px, 0.22, pz, 1, 1, 1, 0x56524e, flamedGranite, 0, 0, 0, potGeo)
    b.dot(px, 0.66, pz, 0.62, 0.48, 0.62, 0x3b7638)
    b.dot(px + 0.14, 0.88, pz - 0.1, 0.44, 0.36, 0.44, 0x4d8e44)
    b.dot(px - 0.12, 0.84, pz + 0.12, 0.42, 0.34, 0.42, 0x356932)
  }
  contact(b, cx, 0.024, cz, 4.7, 6.7)

  const green = ekiShopFits.find(f=>f.tenant.code==='R12')!.site
  const gx1=green.x, gcz=green.z, gz1=gcz+green.width/2
  const saladMat=withGreenSaladMedallion(.92,.92)
  b.wall(gx1+.028,2.02,gz1-.65,.92,.92,pi/2,saladMat)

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
  // The script is over the recessed serving counter, behind the window line.
  b.block(gx1-1.467,2.443,gcz+2.157,.08,.616,2.608,matteBlack,steel)
  b.wall(gx1-1.417,2.443,gcz+2.157,2.586,.593,pi/2,scriptMat)
  for (const dz of [-1.05,1.05])
    b.block(gx1-1.467,3.228,gcz+2.157+dz,.051,.977,.046,matteBlack,steel)
}

// ----------------------------------------------------------------------------
// 3. F17 BIO-RAL Dual-Aisle Walk-Through Natural Supermarket
// ----------------------------------------------------------------------------
function buildBioralSupermarket(b: Batch) {
  const { architecturalWood, honedMarble } = jrPbr()
  const bioralSign = bioralPlankSignMaterial(2.1, 1.18)
  const bioralBanner = bioralPlankSignMaterial(6.4, 0.66)

  // Center Produce & Deli Feature Island (x in [-61.0, -59.2], z in [13.8, 21.0])
  const island = ekiMarcheBlocks.find((r) => r.id === 'bioralCenterIsland')!
  const ix = (island.x0 + island.x1) / 2
  // Recessed timber backdrop wall (z in [15.10, 17.30]) leaving z in [13.88, 15.10] open
  // for the 3-tier organic produce display stand straight out of 1f_ekimarche_bioral_produce_f17.jpg!
  b.block(ix, ekiLowFront / 2, 16.2, 1.54, ekiLowFront, 2.2, 0xe2ccb0, architecturalWood)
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
  // The four barrels flank the steps in pairs, not the solid sign backing.
  const shelf = 0.95
  b.block(ix, 0.35, 14.52, shelf, 0.7, 1.16, 0xb08b6a, architecturalWood)
  for (const dx of [-0.31, 0, 0.31]) b.block(ix + dx, 0.35, 13.924, 0.295, 0.56, 0.032, 0xc49c78, architecturalWood)
  const tierPalette = [
    [0xf2c94c, 0x74b542, 0xe87b28, 0xf2ead6, 0xd83b2c], // tier 0 (bottom front)
    [0xe87b28, 0x60a33a, 0x86c450, 0xf08c28, 0x4f8e34], // tier 1 (mid)
    [0xf09234, 0xf5efe0, 0x8bc256, 0xf2cc38, 0x6da842], // tier 2 (top)
  ]
  for (let tier = 0; tier < 3; tier++) {
    const ty = 0.76 + tier * 0.31
    const tz = 14.12 + tier * 0.34
    const depth = 15.1 - tz + 0.18
    b.block(ix, ty, 15.1 - depth / 2, shelf, 0.12, depth, 0x9c7b60, architecturalWood)
    if (tier) b.block(ix, ty - 0.155, 15.1 - depth / 2, shelf - 0.016, 0.19, depth, 0xb08b6a, architecturalWood)
    for (let k = -2; k <= 2; k++) {
      const col = tierPalette[tier][k + 2]
      b.dot(ix + k * 0.18, ty + 0.143, tz, 0.171, 0.17, 0.203, col)
      b.dot(ix + k * 0.18 + 0.038, ty + 0.154, tz - 0.072, 0.132, 0.119, 0.135, col)
    }
  }
  for (const side of [-1, 1]) for (const row of [0, 1]) {
    const bx = ix + side * 0.685, bz = island.z0 + 0.29 + row * 0.45
    const isCitrus = (side > 0) === (row === 0)
    b.block(bx, 0.38, bz, 0.61, 1, 0.61, 0xba9474, architecturalWood, 0, 0, 0, barrelGeo)
    for (const dy of [0.22, 0.54]) b.block(bx, dy, bz, 0.398, 0.035, 0.398, 0x262524, steel, 0, 0, 0, discGeo)
    for (let k = 0; k < 5; k++) {
      const a = (k * pi * 2) / 5
      b.dot(bx + Math.cos(a) * 0.098, 0.79 + (k % 2) * 0.042, bz + Math.sin(a) * 0.098, 0.14, 0.13, 0.14, isCitrus ? 0xf08822 : 0x569c3c)
    }
  }

  // The chiller base meets the sign wall at z=17.3, inside the island footprint.
  b.block(ix, 0.52, 19.1, 1.64, 1.04, 3.6, matteBlack, steel)
  b.block(ix, 1.16, 19.2, 1.56, 0.28, 3.3, ARCH_GLASS_COLOR, archGlass())
  b.block(ix, 1.06, 19.2, 1.42, 0.04, 3.1, 0xf4ecd8, honedMarble)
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

  // F16 occupies the aisle side of the western case. The timber
  // signs remain above the glass doors of both chiller banks.
  b.block(-64.658,ekiLowFront/2,17.4,.678,ekiLowFront,11.2,matteBlack,steel)
  b.block(-64.19,2.374,17.4,.668,.731,11.172,matteBlack,steel)
  b.wall(-63.79,2.36,17.4,6.4,.66,pi/2,bioralBanner)
  b.block(-64.96,ekiLowFront/2,17.4,.08,ekiLowFront,11.2,0xf2e2cc,architecturalWood)
  b.block(-49.264,ekiLowFront/2,17.6,1.067,ekiLowFront,11.2,matteBlack,steel)
  b.block(-49.976,2.374,17.6,.751,.731,11.16,matteBlack,steel)
  b.wall(-50.395, 2.36, 17.6, 6.4, 0.66, -pi / 2, bioralBanner)
}

// ----------------------------------------------------------------------------
// 4. G02 7-Eleven Heart-in + Gate Woven-Wood "?" Info Counter & Wall AED
// ----------------------------------------------------------------------------
function buildSevenElevenAndGateInfo(b: Batch) {
  const { architecturalWood, paintedSteel } = jrPbr()
  const { walnut: walnutMat } = oscRetailPbr()
  const plaster = archPlasterMat()
  // G02 7-Eleven Heart-in (x in [-53.2, -48.3], z in [-30.6, -15.4])
  // Suspended bright white & tri-color light fascia along wide open west front
  const fasciaW = 14.8
  const fasciaH = 0.84
  const fasciaMat = sevenElevenFasciaMaterial(fasciaW, fasciaH)
  b.block(-52.75, 3.22, -23.0, 0.24, fasciaH + 0.08, fasciaW + 0.2, whiteTile, paintedSteel)
  b.wall(-52.895, 3.22, -23.0, fasciaW, fasciaH, -pi / 2, fasciaMat)
  // Bright white overhead ceiling grid inside G02
  b.block(-50.6, 3.62, -23.0, 4.4, 0.08, 15.0, whiteTile, plaster)
  for (let z = -29.0; z <= -17.0; z += 3.0) {
    b.block(-50.8, 3.55, z, 2.8, 0.03, 0.42, 0xffffff, glow)
  }
  // The open aisle and the live exchange display share this backing.
  b.block(-48.381,1.781,-23,.125,3.54,15.2,0xf2efe8,plaster)
  b.block(-48.52,1.325,-25.337,.342,2.59,8.423,0xd7d9d8,paintedSteel)
  const { x0, x1, z0, z1 } = ekiMarcheBlocks.find((r) => r.id === 'g02NorthReturn')!
  const end = -29.509 // End at the first cooler's jamb, not over its glazed door.
  b.block(x1 + 0.45, 1.28, (z0 + end) / 2, 0.9, 2.56, end - z0, 0xe5e1d9, plaster)
  b.block((x0 + x1) / 2, 1.28, (z0 + z1 - 0.018) / 2, x1 - x0, 2.56, z1 - z0 - 0.018, 0xe6e8e4, plaster)
  b.block((x0 + x1) / 2, 1.24, z1 - 0.011, 1.3, 1.72, 0.02, 0xfff8ea, glow)
  b.block(-50.535,.517,-16.5,.499,1.008,2.16,0xf4f4f0,paintedSteel)
  b.block(-50.523,1.035,-16.5,.555,.061,2.186,0x008161,paintedSteel)
  b.block(-50.45,1.234,-15.866,.276,.325,.44,0x262930,steel)
  const fxSign=umedaFaceMaterial(
    {jp:'セブン銀行 ATM · 外貨両替',en:'Seven Bank ATM · Currency Exchange',align:'center'},
    2.77,.413,'jrGreen','G02 ATM and currency exchange')
  b.block(-48.923,2.453,-19.31,.135,.461,2.795,0x1c2520,steel)
  b.wall(-48.999,2.453,-19.31,2.77,.413,-pi/2,fxSign)

  // --- Gate Woven-Wood Illuminated "?" Information Counter + Wall AED + ATM ---
  // Footprint: gateInfoCounter x in [-50.4, -48.72], z in [-10.2, -4.1], h = 2.60
  // South counter section (z in [-8.2, -4.1]): backlit woven-wood "?" counter
  b.block(-50.021, 0.5, -6.15, 0.701, 1.0, 4.06, 0xffffff, walnutMat)
  b.block(-50.021, 1.03, -6.15, 0.753, 0.07, 4.16, 0xd8c8ba, walnutMat)
  const wovenMat = wovenWoodFrontMaterial(3.92, 0.86)
  b.wall(-50.405, 0.5, -6.15, 3.92, 0.86, -pi / 2, wovenMat)
  // Back warm oak wall & suspended "?" Information emblem
  b.block(-48.86, 1.9, -7.15, 0.22, 3.8, 6.06, 0xe2ccb0, architecturalWood)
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
  b.block(-49.262,1.298,-9.2,.761,2.56,1.96,0xdfd6c6,plaster)
  b.block(-49.986,1.258,-8.644,.679,2.477,.818,0xdfd6c6,plaster)
  // Wall AED cabinet facing west
  const aedMat = aedCabinetMaterial(0.56, 0.78)
  b.block(-50.34, 1.54, -8.65, 0.14, 0.84, 0.62, 0xcf2229, steel)
  b.wall(-50.435, 1.54, -8.65, 0.56, 0.78, -pi / 2, aedMat)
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
  const { architecturalWood, paintedSteel } = jrPbr()
  for (const { x0, x1, z0, z1 } of ekiHighBays.portal) {
    b.block((x0 + x1) / 2, 3.84, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, 0xf2e2cc, architecturalWood)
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
    b.block((x0 + x1) / 2, height / 2, cz, x1 - x0 - 0.04, height, z1 - z0 - 0.04, 0xf2e2cc, architecturalWood)
    b.block((x0 + x1) / 2, 0.12, cz, x1 - x0, 0.24, z1 - z0, charcoal, paintedSteel)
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
  const { travertine: travMat } = oscRetailPbr()
  const { architecturalWood, paintedSteel } = jrPbr()

  // --- Iconic West & East Columns with Sloped Frosted Glowing Light Wings & Sky-Blue ICOCA Wraps ---
  for (const col of sakuraPaidColumns) {
    const { x, z, w, d, h, wingDir, id } = col
    // Column core + dark plinth
    b.block(x, h / 2, z, w - 0.04, h, d - 0.04, 0x3ba8dc, paintedSteel)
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

  // NW Travertine Station Operations Enclosure (sakuraWestOpsWall: x in [-121.8, -118.4], z in [-56.0, 16.0])
  b.block(-120.1, 1.925, -20.0, 3.36, 3.85, 71.96, 0xffffff, travMat)
  b.block(-120.1, 0.14, -20.0, 3.4, 0.28, 72.0, charcoal, steel)
  b.block(-118.38, 3.56, -20.0, 0.06, 0.05, 71.2, 0xfff1d2, glow)
  // Rhythmic travertine pilasters & JR route/safety frames along the 72 m west wall
  for (let pz = -52; pz <= 12; pz += 8.0) {
    b.block(-118.42, 1.92, pz, 0.16, 3.84, 0.48, 0xf8f3ea, travMat)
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

  // --- Double-Sided Oak Waiting Benches inside Sakurabashi Paid Hall ---
  for (const bench of sakuraPaidBenches) {
    const { x, z, w, d } = bench
    b.block(x, 0.44, z, w - 0.08, 0.08, d - 0.12, 0xe4ceb2, architecturalWood)
    b.block(x, 0.72, z, 0.1, 0.42, d - 0.24, 0x9c7d62, architecturalWood)
    for (let dz = -d / 2 + 0.55; dz <= d / 2 - 0.5; dz += 1.15) {
      b.block(x, 0.22, z + dz, w - 0.22, 0.44, 0.08, charcoal, steel)
    }
    contact(b, x, 0.025, z, w + 0.5, d + 0.5)
  }

  // Cross-hall guide above the double-sided seating.
  umedaHangingSign(b, {
    x: -91.5,
    y: 3.16,
    z: -2.0,
    w: 4.2,
    h: 0.62,
    rot: 0,
    theme: 'jrDark',
    front: {
      jp: '桜橋出口 ・ きっぷうりば',
      en: 'Sakurabashi Exit · Tickets',
      arrow: 'up',
      floor: '1F',
    },
    back: {
      jp: '中2階 ・ のりば ・ お手洗い',
      en: 'Mezzanine · Platforms · Restrooms',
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
    z: -51.722,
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
    x: -62.3,
    y: 2.444,
    z: 3.8,
    w: 4.6,
    h: 0.52,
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
    ceilingY: ekiSoffitY,
    name: 'Eki Marche central avenue sign',
  })

  // SW Sakurabashi Entrance Sign positioned cleanly clear of Flight 29 & loopArm
  umedaHangingSign(b, {
    x: -79.9,
    y: 2.9,
    z: 43.3,
    w: 4.0,
    h: 0.64,
    rot: 0,
    theme: 'osc',
    front: {
      jp: '桜橋口・西梅田・KITTE',
      en: 'Sakurabashi / Nishi-Umeda / KITTE',
      arrow: 'left',
      badges: ['JR', 'Y11'],
    },
    back: {
      jp: 'エキマルシェ大阪 · スターバックス',
      en: 'Eki Marche · Donki · Starbucks',
      arrow: 'uturnLeft',
    },
    ceilingY: 3.93,
    name: 'Eki Marche southwest entrance sign',
  })
}

function buildHirobaSeatsAndStand(scene: T.Group) {
  const b = new Shop(scene)
  const { paintedSteel } = jrPbr()
  const plaster = archPlasterMat()
  const glassMat = archGlass()
  diningFurniture(b, hirobaDining, { wood: 0xc8a57d, top: 0x635147, fabric: 0xe6d7b4 })
  for (const t of hirobaDining.tables) {
    const q = b.at(t)
    q.block(0, 1.019, 0, 0.586, 0.448, 0.014, ARCH_GLASS_COLOR, glassMat)
    for (const s of [-1, 1]) q.block(s * 0.213, 0.807, 0, 0.035, 0.064, 0.108, 0x989b97, steel)
  }
  const q = b.at(maisen),
    w = maisen.w
  q.block(0, 0.536, -0.359, w, 1.04, 0.683, 0x643525, wood)
  q.block(0, 1.063, -0.351, w + 0.045, 0.067, 0.706, 0xe8c799, wood)
  q.block(0, 0.5, -0.009, w - 0.04, 0.888, 0.032, 0x183243, paintedSteel)
  q.stamp(plaque('とんかつ まい泉', 'MAISEN  /  TOKYO', '#183243', '#fff5da'), 0, 0.511, 0.015, 2.13, 0.52)
  q.block(0, 1.269, -0.045, w - 0.156, 0.36, 0.024, ARCH_GLASS_COLOR, glassMat)
  q.block(0, 1.472, -0.325, w - 0.156, 0.026, 0.568, ARCH_GLASS_COLOR, glassMat)
  const carton = print(124, 62, (c, W, H) => {
    c.fillStyle = '#192838'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#cd8e47'
    c.fillRect(8, 0, 12, H)
    label(c, 'まい泉', 71, 32, 24, '#fff9df', 750, 'center', 86)
  })
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 0.311
    for (let j = 0; j < 2 + (i % 3 === 0 ? 1 : 0); j++) {
      const y = 1.142 + j * 0.088
      q.block(x, y, -0.285, 0.296, 0.082, 0.314, 0xebe1d1, plaster)
      q.stamp(carton, x, y, -0.124, 0.281, 0.078)
    }
  }
  for (const s of [-1, 1]) {
    q.block(s * (w / 2 - 0.051), 1.238, -0.59, 0.048, 2.334, 0.047, 0xb79063, steel)
    q.block(s * (w / 2 - 0.049), 0.496, -1.18, 0.081, 0.925, 1.053, 0x193141, paintedSteel)
  }
  q.block(0, 2.131, -0.59, w, 0.538, 0.08, 0x193141, paintedSteel)
  q.stamp(
    plaque('ヒレかつサンド ・ お弁当 ・ カレー', '12.07 - 12.15    MAISEN', '#193141', '#fff4d8'),
    0,
    2.131,
    -0.542,
    2.946,
    0.497,
  )
  q.block(0, 0.438, -1.636, w - 0.145, 0.828, 0.201, 0x825537, wood)
  return b.compile()
}

// ----------------------------------------------------------------------------
// The independent room layers share a single position/time update.
// ----------------------------------------------------------------------------
export function ekiMarcheArt(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Eki Marche Osaka 1F & Sakurabashi Paid Hall'
  scene.add(g)

  const b = new Batch(g)
  buildFloorsAndCeilings(b)
  buildHirobaAndWithGreen(b)
  const hirobaDetail = buildHirobaSeatsAndStand(g)
  buildBioralSupermarket(b)
  const bioralDetail = bioralInterior(g)
  buildSevenElevenAndGateInfo(b)
  const facilities = publicServiceArt(g, ekiServices, frostedEkiPortalMaterial)
  const stores = shopFloors(g, ekiShopFits, tenantSignMaterial)
  buildEkiGatePaidApproach(b)
  buildSakurabashiPaidHall(b)
  const sakuraDetail = sakuraAmenities(g)
  buildEkiWayfinding(b)
  b.finish(96)

  return (p: Pos, time = 0) => {
    g.visible = p.y >= -4.5 && p.y <= 9.5 && p.x > -175 && p.x < 25 && Math.abs(p.z) < 115
    if (g.visible) {
      facilities(p, time)
      stores(p, time)
    }
    sakuraDetail.visible = Math.hypot(p.x + 102, p.z + 10) < 75
    hirobaDetail.visible = Math.hypot(p.x - hiroba.x, p.z - hiroba.z) < 35
    bioralDetail.visible = Math.hypot(p.x + 57, p.z - 17.5) < 37
  }
}
