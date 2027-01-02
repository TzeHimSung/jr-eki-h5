import * as T from 'three'
import { Batch, canvas, contact, glow, label, moduleCanvas, onResetArt, random, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { westGateRings } from './jrOptics.ts'
import type { Pos } from '../../../core/world.ts'
import { westGateArcadeArt } from './westGateArcadeArt.ts'
import {
  JR,
  drawArrow,
  drawJrMonogram,
  signMaterial,
  umedaFaceMaterial,
} from '../signage/index.ts'
import {
  drawCheckeredCarpet,
  drawMarbleTealPier,
  drawPillarSheetFrame,
  westGreyStoneMaterial,
  westMarbleMaterial,
} from './westGateDetail.ts'
import {
  fountainBoySpec,
  shuttleBusTotem,
  umestTenants,
  viaductCrosswalkSouth,
  viaductEastGuardrailSpans,
  viaductEastPiers,
  viaductMedianPiers,
  viaductRoadBounds,
  westExtGatePiers,
  westPillarSheets,
  westPlazaKioskSpec,
} from './westGateLayout.ts'

const pi = Math.PI
const charcoal = 0x22252b
const darkSteel = 0x353a42
const silver = 0xb9bfc5
const hinoki = 0xd6b07c
const terracotta = 0x9b5346
const terracottaLight = 0xb56d60
const brickDark = 0x2c2625

let cachedBasaltSphere: T.MeshStandardMaterial | null = null
let cachedTerracottaTile: T.MeshStandardMaterial | null = null

onResetArt(() => {
  // disposeScene owns the attached materials. Drop per-visit references;
  // the shared basalt surface is repainted by restoreModuleCanvases.
  cachedBasaltSphere = null
  cachedTerracottaTile = null
})

const basaltMap = moduleCanvas(512, 256, (c) => {
  const rng = random(20240731)
  c.fillStyle = '#252629'
  c.fillRect(0, 0, 512, 256)
  const grain = ['rgba(66,68,72,0.22)', 'rgba(18,19,21,0.28)', 'rgba(92,88,82,0.14)']
  for (let i = 0; i < 6400; i++) {
    const sz = 1.5 + rng() * 5.5
    c.fillStyle = grain[i % 3]
    c.fillRect(rng() * 512, rng() * 256, sz, sz * 0.85)
  }
})
basaltMap.wrapS = basaltMap.wrapT = T.RepeatWrapping

function basaltSphereMaterial(): T.MeshStandardMaterial {
  if (cachedBasaltSphere) return cachedBasaltSphere
  cachedBasaltSphere = new T.MeshStandardMaterial({
    name: 'THE FOUNTAIN BOY matte black sphere',
    map: basaltMap,
    roughness: 0.86,
    metalness: 0.08,
  })
  return cachedBasaltSphere
}

function terracottaTileMaterial(): T.MeshStandardMaterial {
  if (cachedTerracottaTile) return cachedTerracottaTile
  const rng = random(2025201)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#7b433b'
    c.fillRect(0, 0, 512, 512)
    const cols = 4
    const rows = 4
    const cw = 512 / cols
    const ch = 512 / rows
    const palette = ['#884a40', '#7e4238', '#925448', '#743b33', '#8c4f44']
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        c.fillStyle = palette[(r * 3 + col * 2 + Math.floor(rng() * 2)) % palette.length]
        c.fillRect(col * cw + 2, r * ch + 2, cw - 4, ch - 4)
        for (let k = 0; k < 40; k++) {
          c.fillStyle = k % 2 ? 'rgba(255,215,195,0.08)' : 'rgba(26,12,10,0.12)'
          c.fillRect(col * cw + 4 + rng() * (cw - 8), r * ch + 4 + rng() * (ch - 8), 3, 3)
        }
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const base = jrPbr().honedMarble
  cachedTerracottaTile = new T.MeshStandardMaterial({
    name: 'UMEST terracotta arcade floor',
    map,
    normalMap: base.normalMap,
    roughnessMap: base.roughnessMap,
    aoMap: base.aoMap,
    metalnessMap: base.metalnessMap,
    roughness: 0.44,
    metalness: 0.05,
    side: T.FrontSide,
  })
  return cachedTerracottaTile
}

// ── 1. Hirohiko Araki "THE FOUNTAIN BOY" (2024-07-31 West Gate Landmark) ──
// Original vibrant stained-glass canvas artwork inspired by Araki's colorful
// 42-color water-circulation motif in a matte-black sphere +
// inlaid brushed-stainless circular floor plaque.
function fountainBoyStainedGlassMaterial() {
  const d = fountainBoySpec.discDiameter
  const pane = signMaterial('inogate-fountain-glass', d, d, (c) => {
    const rng = random(20240731)
    const cx = 512
    const cy = 512
    const R = 492
    c.fillStyle = '#0c1016'
    c.fillRect(0, 0, 1024, 1024)

    c.save()
    c.beginPath()
    c.arc(cx, cy, R, 0, pi * 2)
    c.clip()

    // Base stained-glass cerulean & cobalt water-cascade vertical leaded panes
    const waterCols = ['#1b6fe8', '#1586f0', '#2498f7', '#115fd4', '#2aa8ff', '#1e78ec']
    for (let i = 0; i < 24; i++) {
      const x = (i * 1024) / 24
      c.fillStyle = waterCols[i % waterCols.length]
      c.fillRect(x, 0, 1024 / 24 + 1, 1024)
      c.strokeStyle = '#0d1522'
      c.lineWidth = 3.5
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, 1024)
      c.stroke()
    }

    // Upper crimson-vermilion & fiery amber celestial stained-glass arch
    const upperGrad = c.createRadialGradient(cx, cy - 320, 40, cx, cy - 260, 440)
    upperGrad.addColorStop(0, '#ff4824')
    upperGrad.addColorStop(0.55, '#e8292b')
    upperGrad.addColorStop(1, '#c81c36')
    c.fillStyle = upperGrad
    c.beginPath()
    c.moveTo(0, 310)
    c.quadraticCurveTo(220, 195, 512, 235)
    c.quadraticCurveTo(804, 195, 1024, 310)
    c.lineTo(1024, 0)
    c.lineTo(0, 0)
    c.closePath()
    c.fill()
    c.strokeStyle = '#12161e'
    c.lineWidth = 6
    c.stroke()

    // Radiant golden sun (top-right) & rose-pearl crescent moon (top-left)
    c.fillStyle = '#ffd93d'
    c.beginPath()
    c.arc(cx + 150, 148, 34, 0, pi * 2)
    c.fill()
    c.strokeStyle = '#161a20'
    c.lineWidth = 4
    c.stroke()
    c.fillStyle = '#f8a8c6'
    c.beginPath()
    c.arc(cx - 148, 148, 30, 0, pi * 2)
    c.fill()
    c.stroke()

    // Emerald-turquoise winged crest at zenith + flanking colorful medallion masks
    const crests: [number, number, number, string, string][] = [
      [cx, 185, 58, '#28d89e', '#ffe047'],
      [cx - 155, 255, 50, '#2a3868', '#8ce8ff'],
      [cx + 155, 255, 50, '#f478b8', '#fff4a8'],
      [cx - 295, 385, 48, '#f082c8', '#ffe678'],
      [cx + 295, 385, 48, '#54c8ff', '#ff7aa8'],
    ]
    for (const [mx, my, mr, col1, col2] of crests) {
      c.fillStyle = col1
      c.beginPath()
      c.arc(mx, my, mr, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#10141c'
      c.lineWidth = 5
      c.stroke()
      c.fillStyle = col2
      c.beginPath()
      c.moveTo(mx, my - mr * 0.65)
      c.lineTo(mx + mr * 0.48, my + mr * 0.15)
      c.lineTo(mx, my + mr * 0.62)
      c.lineTo(mx - mr * 0.48, my + mr * 0.15)
      c.closePath()
      c.fill()
      c.stroke()
    }

    // Golden baroque fountain-scroll ribbons sweeping across mid-field
    for (const s of [-1, 1]) {
      c.fillStyle = '#ffd028'
      c.beginPath()
      c.moveTo(cx + s * 105, 480)
      c.bezierCurveTo(cx + s * 220, 420, cx + s * 355, 410, cx + s * 395, 300)
      c.bezierCurveTo(cx + s * 425, 445, cx + s * 315, 540, cx + s * 140, 560)
      c.closePath()
      c.fill()
      c.strokeStyle = '#12151c'
      c.lineWidth = 5
      c.stroke()
    }

    // Sparkling vertical white/cyan water droplets cascading through background
    for (let i = 0; i < 110; i++) {
      const dx = 110 + rng() * 804
      const dy = 270 + rng() * 680
      const dr = 4 + rng() * 9
      c.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#b2f2ff' : '#ffe888'
      c.beginPath()
      c.arc(dx, dy, dr, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#122034'
      c.lineWidth = 2
      c.stroke()
    }

    // Stylized poised central Fountain Boy figure rendered in pale-ivory/silver antique glass facets
    c.strokeStyle = '#141922'
    c.lineWidth = 5.5
    // Raised arms framing water spheres
    c.fillStyle = '#e7edf2'
    c.beginPath()
    c.moveTo(cx - 88, 610)
    c.lineTo(cx - 255, 760)
    c.lineTo(cx - 335, 620)
    c.lineTo(cx - 275, 565)
    c.lineTo(cx - 175, 650)
    c.lineTo(cx - 95, 560)
    c.closePath()
    c.fill()
    c.stroke()

    c.beginPath()
    c.moveTo(cx + 88, 595)
    c.lineTo(cx + 305, 540)
    c.lineTo(cx + 325, 445)
    c.lineTo(cx + 258, 430)
    c.lineTo(cx + 235, 495)
    c.lineTo(cx + 80, 540)
    c.closePath()
    c.fill()
    c.stroke()

    // Torso tunic (faceted pale silver-blue & white glass)
    c.fillStyle = '#dbe6ef'
    c.beginPath()
    c.moveTo(cx - 96, 590)
    c.lineTo(cx + 96, 575)
    c.lineTo(cx + 122, 875)
    c.lineTo(cx - 92, 920)
    c.closePath()
    c.fill()
    c.stroke()
    // Diagonal graphic glass-seam shading across tunic
    c.fillStyle = '#b4c9dc'
    c.beginPath()
    c.moveTo(cx - 85, 650)
    c.lineTo(cx + 102, 745)
    c.lineTo(cx + 115, 860)
    c.lineTo(cx - 90, 910)
    c.closePath()
    c.fill()
    c.stroke()

    // Golden sun-emblem belt medallion
    c.fillStyle = '#ffd52e'
    c.beginPath()
    c.arc(cx - 18, 862, 34, 0, pi * 2)
    c.fill()
    c.stroke()

    // Neck & expressive poised head + sculpted silver-blue curled hair waves
    c.fillStyle = '#f2f5f7'
    c.beginPath()
    c.ellipse(cx - 14, 520, 68, 88, -0.08, 0, pi * 2)
    c.fill()
    c.stroke()
    // Stylized sculpted hair curls in luminous pearl-cyan glass
    const curls: [number, number, number][] = [
      [cx - 72, 468, 34],
      [cx - 48, 424, 38],
      [cx + 6, 412, 40],
      [cx + 52, 445, 35],
      [cx - 86, 514, 28],
    ]
    for (const [hx, hy, hr] of curls) {
      c.fillStyle = '#cfe4f2'
      c.beginPath()
      c.arc(hx, hy, hr, 0, pi * 2)
      c.fill()
      c.stroke()
    }
    // Eyes & brow accents (stylized stained-glass lead lines)
    c.fillStyle = '#2596c4'
    c.beginPath()
    c.ellipse(cx - 38, 520, 14, 9, -0.1, 0, pi * 2)
    c.ellipse(cx + 14, 514, 14, 9, -0.1, 0, pi * 2)
    c.fill()
    c.stroke()

    // Jewel-faceted antique stained-glass outer ring border (42-color shimmer)
    const jewelColors = ['#ff3b30', '#ff9500', '#ffd60a', '#30d158', '#32ade6', '#5e5ce6', '#ff375f']
    const segs = 48
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * pi * 2
      const a1 = ((i + 1) / segs) * pi * 2
      c.fillStyle = jewelColors[i % jewelColors.length]
      c.beginPath()
      c.arc(cx, cy, R, a0, a1)
      c.arc(cx, cy, R - 34, a1, a0, true)
      c.closePath()
      c.fill()
      c.strokeStyle = '#12151c'
      c.lineWidth = 4
      c.stroke()
    }

    // Authentic bold matte-black structural cross-and-ring ironwork mullions
    // (1f_west_gate_fountain_boy_front_plaque_2024.webp)
    c.strokeStyle = '#111318'
    c.lineWidth = 24
    c.beginPath()
    c.arc(cx, cy, 186, 0, pi * 2)
    c.stroke()
    for (const a of [pi * 0.25, pi * 0.75, pi * 1.25, pi * 1.75]) {
      c.beginPath()
      c.moveTo(cx + Math.cos(a) * 186, cy + Math.sin(a) * 186)
      c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R)
      c.stroke()
    }
    // Outer shadow bevel
    c.lineWidth = 22
    c.beginPath()
    c.arc(cx, cy, R - 4, 0, pi * 2)
    c.stroke()
    c.restore()
  }, {
    name: 'THE FOUNTAIN BOY stained glass',
    pxPerMeter: 1024 / d, maxH: 1024, role: 'landmark-glass',
  })
  pane.color.setRGB(1.22, 1.22, 1.24)
  return pane
}

export function drawFountainBoyLandmark(parent: T.Group) {
  const { x, z, sphereRadius: R, discDiameter: D, yaw, plaqueOffset, plaqueSize } = fountainBoySpec
  const g = new T.Group()
  g.name = 'West Gate glass'
  g.position.set(x, 0, z)
  g.rotation.y = yaw
  parent.add(g)

  const b = new Batch(g)
  const basalt = basaltSphereMaterial()
  const glassMat = fountainBoyStainedGlassMaterial()

  // Truncated matte-black architectural sphere housing:
  // theta0 = asin((D/2) / R) gives an exact Ø1.98 m circular front aperture!
  const theta0 = Math.asin((D * 0.5) / R)
  const frontZ = R * Math.cos(theta0)
  const sphereGeo = new T.SphereGeometry(R, 44, 28, 0, pi * 2, theta0, pi - theta0)
  sphereGeo.rotateX(pi / 2)
  const sphereMesh = new T.Mesh(sphereGeo, basalt)
  sphereMesh.position.set(0, R, 0)
  sphereMesh.name = 'THE FOUNTAIN BOY matte-black sphere'
  g.add(sphereMesh)

  // Recessed dark granite cradle base anchoring the sphere to the plaza
  const baseGeo = new T.CylinderGeometry(0.76, 0.86, 0.16, 40)
  b.block(0, 0.08, -0.06, 1, 1, 1, 0x1a1c20, steel, 0, 0, 0, baseGeo)

  // Matte-black solid backing disc + chamfered steel bezel ring around the Ø1.98 m aperture
  const backDiscGeo = new T.CircleGeometry(D * 0.5 + 0.01, 64)
  b.block(0, R, frontZ - 0.018, 1, 1, 1, 0x121418, steel, 0, 0, 0, backDiscGeo)

  const bezelGeo = new T.TorusGeometry(D * 0.5 + 0.015, 0.052, 14, 64)
  b.block(0, R, frontZ + 0.008, 1, 1, 1, 0x1b1d22, steel, 0, 0, 0, bezelGeo)

  // Ø1.98 m LED-backlit stained-glass circular disc (cleanly 0.036 m proud of backing)
  const glassDiscGeo = new T.CircleGeometry(D * 0.5, 64)
  const glassMesh = new T.Mesh(glassDiscGeo, glassMat)
  glassMesh.position.set(0, R, frontZ + 0.018)
  glassMesh.name = 'THE FOUNTAIN BOY Ø1.98m stained glass'
  g.add(glassMesh)

  contact(b, 0, 0.011, 0, 2.9, 2.9)
  b.finish(110)

  // Inlaid circular brushed-stainless floor plaque directly fronting THE FOUNTAIN BOY
  // (1f_west_gate_fountain_boy_front_plaque_2024.webp) — flush walkable at y=0.016!
  const plaqueMat = signMaterial(
    'west-gate-fountain-boy-floor-plaque',
    plaqueSize,
    plaqueSize,
    (c, w, h) => {
      // Pale honed granite square frame tile with dark hairline perimeter grout
      c.fillStyle = '#dddad2'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#3c3e44'
      c.lineWidth = Math.max(6, w * 0.016)
      c.strokeRect(3, 3, w - 6, h - 6)

      // Inlaid circular brushed-stainless steel medallion
      const cx = w * 0.5
      const cy = h * 0.5
      const r = w * 0.375
      const grad = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r)
      grad.addColorStop(0, '#cfd3d6')
      grad.addColorStop(0.5, '#e7eaec')
      grad.addColorStop(1, '#bfc4c8')
      c.fillStyle = grad
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#8b9096'
      c.lineWidth = 3
      c.stroke()

      label(c, 'THE', cx, h * 0.3, w * 0.044, '#1d2026', 650, 'center')
      label(c, 'FOUNTAIN BOY', cx, h * 0.365, w * 0.056, '#14171c', 780, 'center', w * 0.66)
      c.fillStyle = '#2d3138'
      c.fillRect(cx - w * 0.14, h * 0.42, w * 0.28, 2)
      label(c, '噴水小僧', cx, h * 0.48, w * 0.046, '#23262d', 680, 'center')
      label(c, '2024', cx, h * 0.56, w * 0.036, '#393e46', 580, 'center')
      label(c, '荒木 飛呂彦', cx, h * 0.645, w * 0.052, '#181b20', 740, 'center')
      label(c, 'ARAKI Hirohiko', cx, h * 0.705, w * 0.034, '#393e46', 560, 'center')
    },
    {
      pxPerMeter: 360,
      maxW: 512,
      maxH: 512,
      lit: false,
      name: 'THE FOUNTAIN BOY inlaid stainless floor plaque',
      theme: 'oscLight',
      texts: ['THE FOUNTAIN BOY', '噴水小僧', '荒木 飛呂彦', 'ARAKI Hirohiko'],
      role: 'landmark-plaque',
    },
  )
  // The top of the inscription points back to the centre (local -Z).
  const plaque = new T.Mesh(new T.PlaneGeometry(plaqueSize, plaqueSize), plaqueMat)
  plaque.name = 'THE FOUNTAIN BOY floor plaque'
  plaque.position.set(0, 0.016, plaqueOffset)
  plaque.rotation.x = -pi / 2
  g.add(plaque)
}

// ── 2. West Gate Exterior Plaza: White Header, Concentric Ceiling Rings, Faceted Frieze & 4 Unpaid Sheets ──
function drawWestGateExteriorPlaza(b: Batch) {
  // Checkered terrazzo floor carpet directly outside West Gate turnstiles
  drawCheckeredCarpet(b, -210.2, -203.0, -13.0, 3.0)
  drawCheckeredCarpet(b, -209.6, -206.0, -47.4, -21.0)
  drawCheckeredCarpet(b, -209.6, -206.0, 14.2, 40.6)

  // Two white marble + teal glass-mosaic exterior gate-flanking piers
  for (const p of westExtGatePiers) {
    drawMarbleTealPier(b, (p.x0 + p.x1) * 0.5, (p.z0 + p.z1) * 0.5, p.x1 - p.x0, p.z1 - p.z0, p.h)
  }

  // Freestanding dark-steel digital information totem beside north gate pier (1f_west_gate_exterior_plaza_clean.jpg)
  {
    const { x0, x1, z0, z1 } = westPlazaKioskSpec
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    b.block(cx, 0.14, cz, 0.82, 0.24, 0.96, charcoal, steel)
    b.block(cx, 0.95, cz, 0.16, 1.48, 0.56, darkSteel, steel)
    b.block(cx, 1.38, cz, 0.12, 1.38, 0.82, charcoal, steel)
    const screenMat = signMaterial(
      'west-gate-plaza-info-kiosk',
      0.74,
      1.26,
      (c, w, h) => {
        c.fillStyle = '#f2f6fa'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#0e5ea8'
        c.fillRect(0, 0, w, h * 0.14)
        label(c, 'JR大阪駅 西口ご案内', w * 0.5, h * 0.075, w * 0.095, '#ffffff', 760, 'center', w * 0.9)
        c.fillStyle = '#dceaf5'
        c.fillRect(w * 0.08, h * 0.2, w * 0.84, h * 0.34)
        label(c, '1F 西口  ·  UMEST', w * 0.5, h * 0.32, w * 0.095, '#12385c', 760, 'center')
        label(c, 'イノゲート大阪 / KITTE大阪', w * 0.5, h * 0.44, w * 0.072, '#1f4e75', 620, 'center')
        label(c, 'バリアフリー・のりば案内', w * 0.5, h * 0.66, w * 0.076, '#1f2329', 700, 'center')
        label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.88, w * 0.068, '#4a5562', 640, 'center')
      },
      { pxPerMeter: 300, maxW: 384, maxH: 640, lit: true, name: 'West Gate plaza digital kiosk', theme: 'jrWhite', texts: ['JR大阪駅 西口ご案内'], role: 'kiosk' },
    )
    b.wall(cx - 0.085, 1.38, cz, 0.74, 1.26, -pi / 2, screenMat)
    b.wall(cx + 0.085, 1.38, cz, 0.74, 1.26, pi / 2, screenMat)
    contact(b, cx, 0.011, cz, 1.2, 1.3)
  }

  // Radiant pure-white illuminated "JR 大阪駅 西口 Osaka Station West Gate" exterior header
  // (matches 1f_west_gate_exterior_plaza_clean.jpg)
  const hx = -203.2
  const hy = 3.38
  const hz = -5.0
  const hw = 16.0
  const hh = 0.78
  b.block(hx, hy, hz, 0.24, hh + 0.06, hw + 0.14, 0xd8dce0, steel)
  const westGateHeroMat = signMaterial(
    'west-gate-exterior-white-hero-header',
    hw,
    hh,
    (c, w, h) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c8cdd2'
      c.fillRect(0, 0, w, 5)
      c.fillRect(0, h - 5, w, 5)
      drawJrMonogram(c, w * 0.065, h * 0.5, h * 0.011, '#0072bc')
      label(c, '大阪駅 西口', w * 0.16, h * 0.52, h * 0.56, '#181b20', 800, 'left', w * 0.34)
      label(c, 'Osaka Station West Gate', w * 0.45, h * 0.54, h * 0.42, '#2b3038', 580, 'left', w * 0.48)
    },
    {
      pxPerMeter: 150,
      maxW: 2048,
      maxH: 128,
      lit: true,
      name: 'West Gate exterior white hero header',
      theme: 'jrWhite',
      texts: ['大阪駅 西口', 'Osaka Station West Gate'],
      role: 'jr-gate-hero',
    },
  )
  const westGateBackMat = umedaFaceMaterial(
    { jp: 'イノゲート大阪 · JPタワー大阪 / KITTE大阪', en: 'Inogate Osaka · JP Tower / KITTE Osaka', align: 'center' },
    hw - 2.0,
    hh - 0.1,
    'jrDark',
    'West Gate exterior header rear',
  )
  b.wall(hx - 0.145, hy, hz, hw, hh, -pi / 2, westGateHeroMat)
  b.wall(hx + 0.145, hy, hz, hw - 2.0, hh - 0.1, pi / 2, westGateBackMat)

  // Iconic 3 concentric glowing white circular ceiling light rings outside West Gate
  // (matches 1f_west_gate_exterior_plaza_clean.jpg, cleanly tucked below y=4.05 soffit)
  const ringLight = new T.MeshBasicMaterial({
    name: 'West Gate ring light', color: new T.Color(1.58, 1.55, 1.5), toneMapped: false,
  })
  const { x, z, radii, tube } = westGateRings
  for (const radius of radii) {
    const ringGeo = new T.TorusGeometry(radius, tube, 8, 64)
    ringGeo.rotateX(pi / 2)
    b.block(x, 3.92, z, 1, 1, 1, 0xffffff, ringLight, 0, 0, 0, ringGeo)
  }
  for (const [dx, dz] of [
    [-0.3, -0.3],
    [0.3, -0.3],
    [-0.3, 0.3],
    [0.3, 0.3],
  ]) {
    b.dot(x + dx, 3.93, z + dz, 0.15, 0.03, 0.15, 0xfffdf2, ringLight, true)
  }

  // Sculptural white diamond-faceted coffered ceiling frieze along UMEST 101-103 & N-S passage
  // (matches 1f_umest_102, 1f_umest_103, 1f_west_gate_ns_passage_artpillars_2024.webp)
  const facetGeo = new T.ConeGeometry(0.68, 0.34, 4)
  facetGeo.rotateX(pi)
  const plaster = archPlasterMat()
  for (const fx of [-205.95, -218.25]) {
    b.block(fx, 3.88, -34.2, 0.92, 0.12, 28.4, 0xebeae5, plaster)
    b.block(fx, 3.62, -34.2, 0.08, 0.04, 28.2, 0xfff3d6, glow)
    for (let z = -47.6; z <= -20.6; z += 1.02) {
      b.block(fx, 3.74, z, 1, 1, 1, 0xf2f1ec, plaster, pi / 4, 0, 0, facetGeo)
    }
  }

  // 4 Unpaid Official Pillar Sheet Frames (西口柵外 4面, H2.785 x W1.012 m)
  for (const sheet of westPillarSheets) {
    if (sheet.zone === 'unpaid') drawPillarSheetFrame(b, sheet)
  }
}

// ── 3. Relocated Eki Marche Osaka UMEST West Gate North Wing (101-103) ──
function drawUmestNorthWing(b: Batch) {
  const marble = westMarbleMaterial()
  const plaster = archPlasterMat()
  const painted = jrPbr().paintedSteel
  const woodMat = jrPbr().architecturalWood
  const glassMat = archGlass()
  const northTenants = umestTenants.filter(t=>t.wing==='north' && t.code!=='101')
  const end=northTenants[0].z1, start=northTenants[1].z0
  b.block(-202.45,1.96,(end+start)/2,2.2,3.92,end-start,0x262425,painted)
  b.block(-203.5, 3.68, -34.2, 4.22, 0.48, 27.16, 0x2c2e34, steel)
  // Flanking & intermediate white marble + teal glass-mosaic piers (aligned flush to x=-205.6)
  for (const pz of [-20.95, -29.1, -38.3, -47.45]) {
    const pd = pz === -38.3 ? 2.1 : 0.74
    drawMarbleTealPier(b, -205.12, pz, 0.94, pd, 3.92, { tealFaces: ['W'] })
  }

  // UMEST North Wing illuminated directory sign on the wider pier between 102 and 103 (z=-38.3)
  const umestDirMat = signMaterial(
    'umest-north-wing-directory',
    1.52,
    2.2,
    (c, w, h) => {
      c.fillStyle = '#251e28'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e8b648'
      c.fillRect(0, 0, w, 10)
      c.fillRect(0, h - 10, w, 10)
      label(c, 'EKIMARCHÉ', w * 0.5, h * 0.13, w * 0.145, '#f7d06b', 820, 'center', w * 0.88)
      label(c, 'OSAKA UMEST', w * 0.5, h * 0.22, w * 0.125, '#ffffff', 760, 'center', w * 0.88)
      label(c, 'エキマルシェ大阪 ウメスト', w * 0.5, h * 0.29, w * 0.072, '#e8c4d8', 600, 'center', w * 0.88)
      c.fillStyle = '#6c5674'
      c.fillRect(w * 0.1, h * 0.35, w * 0.8, 3)
      const list = [
        ['101', 'クリスピー・クリーム・ドーナツ', 'Krispy Kreme Doughnuts'],
        ['102', 'ビアードパパの作りたて工房', "beard papa's"],
        ['103', '赤福・五十鈴茶屋', 'AKAFUKU'],
      ] as const
      for (const [i, [code, jp, en]] of list.entries()) {
        const y = h * (0.46 + i * 0.17)
        c.fillStyle = '#f2b830'
        c.fillRect(w * 0.08, y - h * 0.036, w * 0.19, h * 0.068)
        label(c, code, w * 0.175, y, w * 0.088, '#1a181c', 820, 'center')
        label(c, jp, w * 0.31, y - h * 0.014, w * 0.076, '#ffffff', 720, 'left', w * 0.62)
        label(c, en, w * 0.31, y + h * 0.034, w * 0.056, '#d6cddb', 560, 'left', w * 0.62)
      }
    },
    {
      pxPerMeter: 260,
      maxW: 512,
      maxH: 768,
      lit: true,
      name: 'UMEST 101-103 directory board',
      theme: 'osc',
      texts: ['EKIMARCHE OSAKA UMEST', 'Krispy Kreme Doughnuts', 'AKAFUKU'],
      role: 'directory',
    },
  )
  b.block(-205.59, 1.9, -38.3, 0.04, 2.28, 1.6, charcoal, steel)
  b.wall(-205.635, 1.9, -38.3, 1.52, 2.2, -pi / 2, umestDirMat)

  for (const t of northTenants) {
    const cz = (t.z0 + t.z1) * 0.5
    const span = t.z1 - t.z0 - 0.72
    const fullSpan = t.z1 - t.z0 - 0.16
    const frontX = t.x0 + 0.42 // Recessed 0.42 m inside pier face for authentic alcove depth!
    const backX = t.x0 + 1.92 // Cleanly 0.06 m proud of x=-203.55 rear wall enclosure

    // Recessed warm lit interior ceiling & tenant-authentic rear wall (zero pitch-black voids!)
    b.block((frontX + backX) * 0.5, 3.32, cz, backX - frontX, 0.1, fullSpan, 0xfff4da, glow)
    const backWallCol = t.code === '102' ? 0x443e3a : 0xe5cca0
    b.block(backX, 1.66, cz, 0.12, 3.32, fullSpan, backWallCol, plaster)

    if (t.code === '102') {
      // 102 beard papa's (matches 1f_umest_102_beardpapas_west_gate_2026.webp!)
      // Signature bright yellow side jamb walls sealing cleanly to the flanking marble piers + glowing poster boxes
      for (const s of [-1, 1]) {
        const jz = cz + s * (fullSpan * 0.5 - 0.18)
        b.block(frontX + 0.55, 1.66, jz, 1.42, 3.32, 0.34, 0xf2c300, painted)
        b.block(frontX + 0.06, 2.02, jz - s * 0.19, 0.52, 0.92, 0.04, 0xfff5c8, glow)
      }
      // Warm backlit pastry kitchen backsplash & golden choux oven/rack trays behind counter
      const bpKitchenMat = signMaterial(
        'umest-102-beard-papas-backwall',
        span - 0.6,
        1.68,
        (c, w, h) => {
          // Warm taupe-cream tiled kitchen upper & stainless lower backsplash
          c.fillStyle = '#47403b'
          c.fillRect(0, 0, w, h * 0.34)
          c.fillStyle = '#dfd5c3'
          c.fillRect(0, h * 0.34, w, h * 0.66)
          // Warm glowing pastry oven windows & golden baking rack trays
          for (let i = 0; i < 4; i++) {
            const ox = w * (0.06 + i * 0.235)
            const ow = w * 0.195
            c.fillStyle = '#6c665f'
            c.fillRect(ox, h * 0.22, ow, h * 0.68)
            c.fillStyle = '#d49d4c'
            c.fillRect(ox + 10, h * 0.28, ow - 20, h * 0.52)
            c.fillStyle = '#f8dea2'
            c.fillRect(ox + 16, h * 0.32, ow - 32, h * 0.12)
            for (let r = 0; r < 3; r++) {
              const ry = h * (0.48 + r * 0.11)
              c.fillStyle = '#8b5a28'
              c.fillRect(ox + 14, ry, ow - 28, 6)
              for (let k = 0; k < 4; k++) {
                c.fillStyle = '#e6ad54'
                c.beginPath()
                c.ellipse(ox + 28 + k * ((ow - 56) / 3), ry - 6, 10, 6, 0, 0, pi * 2)
                c.fill()
              }
            }
          }
          // Warm under-shelf yellow accent strip
          c.fillStyle = '#f2c300'
          c.fillRect(0, h * 0.32, w, 6)
        },
        {
          pxPerMeter: 170,
          maxW: 1024,
          maxH: 384,
          lit: true,
          name: 'UMEST 102 beard papas warm kitchen wall',
          theme: 'osc',
          texts: [],
          role: 'interior-back',
        },
      )
      b.wall(backX - 0.085, 1.56, cz, span - 0.6, 1.68, -pi / 2, bpKitchenMat)

      // Crisp white pastry counter + promotional graphic front apron + glowing choux cream puffs display
      b.block(frontX + 0.42, 0.48, cz, 0.88, 0.96, span - 0.72, 0xf8f6ee, plaster)
      const bpCounterApron = signMaterial(
        'umest-102-beard-papas-apron',
        span - 1.0,
        0.58,
        (c, w, h) => {
          c.fillStyle = '#f6f3e8'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#f2c300'
          c.fillRect(0, 0, w, h * 0.18)
          for (let i = 0; i < 4; i++) {
            const px = w * (0.04 + i * 0.24)
            const pw = w * 0.2
            c.fillStyle = i % 2 === 0 ? '#1b4a7a' : '#d6971c'
            c.fillRect(px, h * 0.26, pw, h * 0.62)
            label(
              c,
              ['パイシュー', 'クッキーシュー', 'プリンシュー', '限定セット'][i],
              px + pw * 0.5,
              h * 0.58,
              h * 0.24,
              '#ffffff',
              760,
              'center',
              pw * 0.88,
            )
          }
        },
        { pxPerMeter: 180, maxW: 1024, maxH: 160, lit: true, name: 'UMEST 102 beard papas counter apron', theme: 'jrWhite', texts: ['パイシュー', 'クッキーシュー'], role: 'storefront' },
      )
      b.wall(frontX - 0.042, 0.56, cz, span - 1.0, 0.58, -pi / 2, bpCounterApron)
      b.block(frontX + 0.22, 1.34, cz, 0.52, 0.68, span - 1.0, ARCH_GLASS_COLOR, glassMat)
      for (let k = -3; k <= 3; k++) {
        b.dot(frontX + 0.28, 1.14, cz + k * 0.66, 0.24, 0.14, 0.24, 0xd99b43, plaster)
        b.dot(frontX + 0.28, 1.32, cz + k * 0.66, 0.22, 0.12, 0.22, 0xe8b760, plaster)
      }
      // Illuminated charcoal header + bright cyan-yellow menu board behind counter
      const bpHeader = signMaterial(
        'umest-102-beard-papas-header',
        span - 0.1,
        0.54,
        (c, w, h) => {
          c.fillStyle = '#1b1c20'
          c.fillRect(0, 0, w, h)
          label(c, 'ビアードパパの作りたて工房', w * 0.5, h * 0.44, h * 0.48, '#ffffff', 840, 'center', w * 0.92)
          label(c, "102  beard papa's fresh'n natural cream puffs", w * 0.5, h * 0.82, h * 0.2, '#f5cc26', 620, 'center', w * 0.9)
        },
        { pxPerMeter: 220, maxW: 1280, maxH: 192, lit: true, name: 'UMEST 102 beard papas header', theme: 'jrDark', texts: ['ビアードパパの作りたて工房', "beard papa's"], role: 'storefront' },
      )
      b.wall(frontX - 0.04, 3.08, cz, span - 0.1, 0.54, -pi / 2, bpHeader)

      const bpMenu = signMaterial(
        'umest-102-beard-papas-menu',
        span - 1.1,
        0.74,
        (c, w, h) => {
          c.fillStyle = '#9fe2ff'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = '#1d4d82'
          c.lineWidth = 8
          c.strokeRect(4, 4, w - 8, h - 8)
          label(c, 'プリンシュー  ·  パイシュークリーム  ·  クッキーシュー', w * 0.5, h * 0.48, h * 0.34, '#162436', 820, 'center', w * 0.92)
          label(c, 'FRESHLY BAKED CHOUX CREAM', w * 0.5, h * 0.82, h * 0.2, '#224870', 640, 'center', w * 0.88)
        },
        { pxPerMeter: 200, maxW: 1024, maxH: 192, lit: true, name: 'UMEST 102 beard papas menu', theme: 'jrWhite', texts: ['プリンシュー', 'FRESHLY BAKED CHOUX CREAM'], role: 'menu' },
      )
      b.wall(frontX + 0.58, 2.34, cz, span - 1.1, 0.74, -pi / 2, bpMenu)
    } else {
      // North wing 103: the lit case and curtain are recessed behind the timber uprights.
      for (const s of [-1, 1]) {
        b.block(frontX + 0.3, 1.66, cz + s * (span * 0.5 - 0.14), 0.9, 3.32, 0.24, 0xf4d8b2, woodMat)
      }
      // Cedar roof eave with warm recessed under-eave LED glow
      b.block(frontX + 0.22, 3.04, cz, 0.72, 0.24, span - 0.2, 0xe6be8c, woodMat)
      b.block(frontX + 0.08, 3.18, cz, 0.48, 0.04, span - 0.3, 0xffeec4, glow)
      // Glowing rear shoji screen grid (障子)
      b.block(backX - 0.08, 1.88, cz, 0.04, 1.56, span - 2.2, 0xe3cfaa, glow)
      for (let m = -5; m <= 5; m++) {
        b.block(backX - 0.119, 1.88, cz + m * 0.42, 0.03, 1.58, 0.028, 0x9c724d, woodMat)
      }
      for (const hy of [1.4, 1.72, 2.04, 2.36]) {
        b.block(backX - 0.129, hy, cz, 0.03, 0.026, span - 2.2, 0xa87e58, woodMat)
      }
      // Timber counter with warm backlit lattice showcase + iconic red/pink Akafuku boxes
      b.block(frontX + 0.4, 0.51, cz, 0.86, 0.98, span - 0.8, 0xdeb684, woodMat)
      b.block(frontX - 0.052, 0.51, cz, 0.04, 0.72, span - 1.23, 0xe3ac67, glow)
      for (let g = -38; g <= 38; g++)
        b.block(frontX - 0.099, 0.52, cz + g * 0.075, 0.055, 0.81, 0.044, 0xa8744e, woodMat)
      for (const h of [0.115, 0.92])
        b.block(frontX - 0.075, h, cz, 0.17, 0.062, span - 0.8, 0xaa7c56, woodMat)
      b.block(frontX - 0.16, 0.19, cz, 0.042, 0.032, span - 1.0, 0xfdd17b, glow)
      b.block(frontX + 0.27, 1.026, cz, 0.9, 0.062, span - 0.78, 0x7c5038, woodMat)
      b.block(frontX - 0.13, 1.207, cz, 0.011, 0.295, span - 1.18, ARCH_GLASS_COLOR, glassMat)
      b.block(frontX + 0.22, 1.362, cz, 0.712, 0.016, span - 1.17, ARCH_GLASS_COLOR, glassMat)
      for (const u of [-2.94, -1.47, 0, 1.47, 2.94])
        b.block(frontX - 0.106, 1.213, cz + u, 0.036, 0.304, 0.025, 0xd2b07d, steel)
      for (let k = -5; k <= 5; k++) {
        const v = cz + k * 0.52
        b.block(frontX + 0.24, 1.087, v, 0.323, 0.055, 0.36, 0x7c5038, woodMat)
        b.block(frontX + 0.24, 1.147, v, 0.3, 0.068, 0.35, k % 3 === 0 ? 0xa33438 : 0xf3c9c2, plaster)
        b.block(frontX + 0.24, 1.149, v + 0.039, 0.31, 0.074, 0.106, 0xfff4e0, plaster)
        b.block(frontX + 0.081, 1.148, v + 0.039, 0.012, 0.043, 0.04, 0x9e3032, plaster)
        b.block(frontX - 0.034, 1.101, v, 0.013, 0.084, 0.16, 0xffedd1, plaster, 0, 0, -0.24)
      }
      // Crisp white hanging noren curtain (暖簾) with sumi-ink "赤福" calligraphy
      const norenMat = signMaterial(
        'umest-103-akafuku-noren',
        span - 0.5,
        0.58,
        (c, w, h) => {
          for (let i = 0; i < w; i++) {
            const fold = Math.pow(Math.abs(Math.cos((i / w) * 8 * pi)), 26)
            const lum = Math.round(248 - 35 * fold - 6 * Math.sin(i * 0.054))
            c.fillStyle = 'rgb(' + lum + ',' + (lum - 3) + ',' + (lum - 10) + ')'
            c.fillRect(i, 0, 1, h)
          }
          for (let i = 1; i < 8; i++) {
            c.fillStyle = '#65432f'
            c.fillRect((w * i) / 8 - 2, h * 0.16, 4, h * 0.84)
          }
          c.fillStyle = '#211910'
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.font = 'bold ' + Math.round(h * 0.8) + 'px "Yu Mincho", "Noto Serif JP", serif'
          c.fillText('赤', w * 7 / 16, h * 0.56)
          c.fillText('福', w * 9 / 16, h * 0.56)
          label(c, '伊勢名物', w * 5 / 16, h * 0.35, h * 0.18, '#5c4230', 650, 'center')
          c.fillStyle = '#a8322c'
          c.fillRect(w * 0.61, h * 0.55, h * 0.125, h * 0.22)
        },
        { pxPerMeter: 240, maxW: 1280, maxH: 192, lit: true, name: 'UMEST 103 Akafuku noren', theme: 'oscLight', texts: ['赤福', '五十鈴茶屋'], role: 'storefront' },
      )
      b.wall(frontX - 0.04, 2.66, cz, span - 0.5, 0.58, -pi / 2, norenMat)
      for (let n = 0; n < 8; n++) {
        const v = cz + (n - 3.5) * (span - 0.5) / 8
        b.block(frontX - 0.002, 2.644, v, 0.047, 0.562 + (n % 3) * 0.029, (span - 0.5) / 8 - 0.018, 0xf5ede0, plaster)
      }
    }
    contact(b, frontX, 0.011, cz, 1.4, span)
  }

  // Top marble cornice capping UMEST 101-103 cleanly under ceiling
  b.block(-205.55, 3.74, -34.2, 0.12, 0.32, 27.2, 0xffffff, marble)
}

// ── 4. Relocated Eki Marche Osaka UMEST East Under-Viaduct Wing (201-205) ──
// Strictly unpaid/outside gate along the x=-171.84 west sidewalk of Yotsubashi-suji
// (1f_umest_202_205_under_viaduct_2025.webp) leaving the full 2.6+ m sidewalk open!
function drawUmestEastUnderViaductArcade(b: Batch) {
  const terraTile = terracottaTileMaterial()
  const eastTenants = umestTenants.filter(t=>t.wing==='east')

  // Warm terracotta/brick-red tiled promenade floor strip along x in [-171.82,-169.05], z in [-41.0,41.0]
  const tileGeo = new T.PlaneGeometry(1, 1)
  for (let z = -39.5; z <= 39.5; z += 3.0) {
    b.block(-170.44, 0.01, z, 2.74, 3.0, 1, 0xffffff, terraTile, 0, -pi / 2, 0, tileGeo)
  }
  const plaster = archPlasterMat()
  const graniteMat = jrPbr().flamedGranite
  // Yellow tactile guidance strip down the center of the terracotta UMEST sidewalk (x=-170.35),
  // terminating flush at the (-170.35, 42.9) crosswalk junction pad (z = 42.60).
  b.block(-170.35, 0.019, (-41.25 + 42.6) * 0.5, 0.34, 0.018, 42.6 - -41.25, 0xffffff, jrPbr().tactilePbr)

  // Only the blank service gap remains opaque between HUB and Kukuru.
  const pub = eastTenants.find(t=>t.code==='203')!
  const tako = eastTenants.find(t=>t.code==='204')!
  b.block(-171.871,1.958,(pub.z0+tako.z1)/2,.114,3.912,pub.z0-tako.z1,0x524846,graniteMat)
  // Upper sloped concrete haunch frieze along arcade top (1f_umest_202_205_under_viaduct_2025.webp)
  b.block(-171.62, 3.68, 0.4, 0.44, 0.52, 81.2, terracottaLight, plaster)
  b.block(-171.56, 3.38, 0.4, 0.06, 0.04, 80.8, 0xffd2b8, glow)

  // Neon pier in the services gap, behind the tactile line.
  {
    const nz = (pub.z0+tako.z1)/2
    b.block(-171.72, 1.96, nz, 0.22, 3.92, 2.4, 0x524846, graniteMat)
    b.block(-171.6, 1.96, nz, 0.06, 2.28, 1.24, 0x131622, steel)
    const neonMat = signMaterial(
      'umest-east-neon-pier-sign',
      1.12,
      2.14,
      (c, w, h) => {
        c.fillStyle = '#0e1222'
        c.fillRect(0, 0, w, h)
        // Outer glowing royal-blue neon border (1f_umest_202_205_under_viaduct_2025.webp!)
        c.strokeStyle = '#3366ff'
        c.lineWidth = 14
        c.strokeRect(14, 14, w - 28, h - 28)
        // Radiant yellow globe emblem in upper half
        const gx = w * 0.5
        const gy = h * 0.31
        const gr = w * 0.28
        c.strokeStyle = '#fff038'
        c.lineWidth = 10
        c.beginPath()
        c.arc(gx, gy, gr, 0, pi * 2)
        c.stroke()
        c.beginPath()
        c.ellipse(gx, gy, gr * 0.52, gr, 0, 0, pi * 2)
        c.stroke()
        c.beginPath()
        c.moveTo(gx - gr, gy)
        c.lineTo(gx + gr, gy)
        c.moveTo(gx, gy - gr)
        c.lineTo(gx, gy + gr)
        c.stroke()
        // Iconic hot-magenta EKIMARCHÉ UMEST neon wordmark
        label(c, 'EKIMARCHÉ', w * 0.5, h * 0.62, w * 0.145, '#ff48d8', 860, 'center', w * 0.82)
        label(c, 'UMEST', w * 0.5, h * 0.72, w * 0.195, '#ff68e4', 900, 'center', w * 0.82)
        c.fillStyle = '#ff3838'
        c.fillRect(w * 0.18, h * 0.81, w * 0.64, 8)
        label(c, '201–205  WEST ARCADE', w * 0.5, h * 0.89, w * 0.072, '#ffd878', 700, 'center', w * 0.82)
      },
      {
        pxPerMeter: 260,
        maxW: 384,
        maxH: 768,
        lit: true,
        name: 'EKIMARCHE UMEST neon pier sign',
        theme: 'osc',
        texts: ['EKIMARCHE', 'UMEST', 'WEST ARCADE'],
        role: 'landmark-neon',
      },
    )
    b.wall(-171.545, 1.96, nz, 1.12, 2.14, pi / 2, neonMat)
  }

  for(const t of eastTenants) {
    const pz=t.z1+(t.code==='201'?-.236:.084)
    b.block(t.x1-.174,1.88,pz,.282,3.76,.461,terracotta,plaster)
    b.block(t.x1-.164,.089,pz,.288,.174,.478,charcoal,steel)
    b.block(t.x1-.028,1.358,pz,.035,.037,.454,0xff48b1,glow)
    const id = signMaterial('umest-bay-'+t.code,.412,.494,(c,w,h)=>{
      c.fillStyle='#984d3f'
      c.fillRect(0,0,w,h)
      label(c,'55-J',w/2,h*.22,h*.182,'#fff2dc',690,'center')
      label(c,t.code.slice(-2),w/2,h*.625,h*.527,'#201e1e',800,'center')
    },{theme:'osc',texts:[t.code.slice(-2)],role:'bay-label'})
    b.wall(t.x1-.023,1.725,pz,.412,.494,pi/2,id)
  }
  for (const t of eastTenants) {
    const cz = (t.z0 + t.z1) * 0.5
    const span = t.z1 - t.z0 - 0.76
    const faceX=t.x1+.034

    // Illuminated upper shop fascia (clean unsquished typography, zero text overlap)
    const fasciaH = 0.64
    const fasciaMat = signMaterial(
      `umest-east-fascia-${t.code}`,
      span,
      fasciaH,
      (c, w, h) => {
        c.fillStyle = t.bg
        c.fillRect(0, 0, w, h)
        if (t.code === '201') {
          // Slim authentic 7-ELEVEN Heart-in triple color stripes with generous white air around typography
          c.fillStyle = '#f37021'
          c.fillRect(0, 0, w, h * 0.1)
          c.fillStyle = '#008060'
          c.fillRect(0, h * 0.1, w, h * 0.09)
          c.fillStyle = '#ee2526'
          c.fillRect(0, h * 0.91, w, h * 0.09)
          label(c, '7-ELEVEN Heart-in  ·  セブン‐イレブン ハートイン', w * 0.5, h * 0.44, h * 0.27, '#006e48', 840, 'center', w * 0.9)
          label(c, '201  JR大阪駅西店（改札外） · ATM', w * 0.5, h * 0.76, h * 0.15, '#2b3238', 660, 'center', w * 0.9)
        } else {
          // Architectural dark-framed band with crisp balanced typography (no horizontal squishing)
          c.fillStyle = t.accent
          c.fillRect(0, 0, w, 6)
          c.fillRect(0, h - 6, w, 6)
          // Left code badge + clean wide-spaced main title & subtitle
          const repeats = span > 11.5 ? 2 : 1
          for (let r = 0; r < repeats; r++) {
            const rx = repeats === 1 ? w * 0.5 : w * (0.26 + r * 0.48)
            const rw = repeats === 1 ? w * 0.88 : w * 0.42
            label(c, `${t.jp}`, rx, h * 0.39, h * 0.481, t.fg, 820, 'center', rw)
            label(c, `${t.en}`, rx, h * 0.824, h * 0.19, t.accent, 640, 'center', rw)
          }
        }
      },
      {
        pxPerMeter: 200,
        maxW: 1536,
        maxH: 192,
        lit: true,
        name: `UMEST ${t.code} ${t.en} fascia`,
        theme: t.code === '201' ? 'jrWhite' : 'osc',
        texts: [t.jp, t.en],
        role: 'storefront',
      },
    )
    b.block(t.x1-.084,2.96,cz,.19,fasciaH+.064,span+.063,charcoal,steel)
    b.block(t.x1-.113,2.597,cz,.238,.027,span-.068,0xfff2ce,glow)
    b.wall(faceX, 2.96, cz, span, fasciaH, pi / 2, fasciaMat)
  }
}

// ── 5. West-Sakurabashi Under-Viaduct Zone (Girders, Bridge Piers, Crosswalk & Portals) ──
function drawWestSakurabashiViaductZone(b: Batch) {
  const greyStone = westGreyStoneMaterial()

  // 1. Heavy dark-slate steel railway viaduct girders spanning East-West overhead (y=3.68..3.94)
  //    across Yotsubashi-suji and both under-viaduct approaches (x in [-171.8, -122.4])
  for (let gz = -56.0; gz <= 44.0; gz += 5.0) {
    // Primary I-beam web & lower flange (keeps >= 3.58 m clear headroom for buses/pedestrians!)
    b.block(-147.1, 3.84, gz, 49.4, 0.24, 0.28, 0x2c3138, steel)
    b.block(-147.1, 3.7, gz, 49.4, 0.05, 0.44, 0x3b414a, steel)
    // Industrial under-viaduct linear LED fixture tucked between alternate girders
    if (Math.round(gz) % 10 === 0) {
      b.block(-158.1, 3.66, gz + 2.5, 22.0, 0.045, 0.14, 0xeef6ff, glow)
      b.block(-134.5, 3.66, gz + 2.5, 18.0, 0.045, 0.14, 0xfff5e0, glow)
    }
  }
  // Longitudinal steel stringers tying viaduct girders over the road kerbs & center median
  for (const sx of [-169.0, -158.1, -146.1, -134.0]) {
    b.block(sx, 3.82, -6.0, 0.32, 0.28, 102.0, 0x282d34, steel)
  }

  // Crisp vertical matte-aluminum valance panels along South (z=45.45) & refined North (z=-59.0)
  // viaduct portals (matches 1f_west_to_sakurabashi_viaduct_crosswalk_2026.webp aluminum facade plates).
  for (let px = -168.0; px <= -147.5; px += 1.65) {
    b.block(px, 3.74, 45.45, 1.48, 0.56, 0.14, 0xd4d7d9, steel)
  }
  // Refined z = -59.0 viaduct north aluminum edge fascia: continuous dark-steel backing transom
  // curb-to-curb [-169.1, -146.0] + aligned brushed-aluminum modular cassettes + top/bottom coping.
  {
    const { paintedSteel } = jrPbr()
    const nx0 = -169.1, nx1 = -146.0
    const nw = nx1 - nx0, ncx = (nx0 + nx1) * 0.5
    b.block(ncx, 3.83, -59.0, nw, 0.44, 0.24, 0x2e333a, paintedSteel)
    b.block(ncx, 4.06, -59.06, nw + 0.04, 0.052, 0.28, 0x8c9298, steel)
    b.block(ncx, 3.51, -59.06, nw + 0.04, 0.048, 0.26, 0x8c9298, steel)
    const panels = 14
    const pStep = (nw - 0.24) / panels
    for (let i = 0; i < panels; i++) {
      const px = nx0 + 0.12 + (i + 0.5) * pStep
      b.block(px, 3.785, -59.13, pStep - 0.06, 0.52, 0.08, 0xd6d9db, paintedSteel)
    }
  }

  // Clean steel/aluminum transition fascia beams where the 4.05 m West concourse meets the taller
  // 5.2 m canopies at INOGATE (z = -60) and KITTE (z = 46..50.7) so no raw height step is exposed.
  {
    const { paintedSteel } = jrPbr()
    // INOGATE z = -60 open height-step spans (x in [-232.0, -225.03] & [-211.45, -181.27], y = 3.98..5.34 m)
    for (const [x0, x1] of [
      [-232.0, -225.03],
      [-211.45, -181.27],
    ] as const) {
      const sw = x1 - x0, scx = (x0 + x1) * 0.5
      b.block(scx, 4.66, -60.0, sw, 1.36, 0.24, 0x32363c, paintedSteel)
      b.block(scx, 4.01, -60.0, sw + 0.02, 0.056, 0.28, 0xadb3b8, steel)
      b.block(scx, 4.66, -60.0, sw + 0.01, 0.028, 0.26, 0x22252a, steel)
      b.block(scx, 5.31, -60.0, sw + 0.02, 0.056, 0.28, 0xadb3b8, steel)
      b.block(scx, 3.975, -60.0, sw - 0.16, 0.018, 0.06, 0xffeccf, glow)
    }
    // KITTE z = 46..50.7 transition spandrels on west (x = -232.0) and east (x = -180.0) edges (y = 4.00..5.26 m)
    for (const sx of [-232.02, -179.98]) {
      b.block(sx, 4.63, 48.35, 0.24, 1.26, 4.74, 0x34383e, paintedSteel)
      b.block(sx, 4.02, 48.35, 0.28, 0.052, 4.78, 0xadb3b8, steel)
      b.block(sx, 4.64, 48.35, 0.26, 0.026, 4.76, 0x23262b, steel)
      b.block(sx, 5.24, 48.35, 0.28, 0.052, 4.78, 0xadb3b8, steel)
    }
    // North roof-step closure beam tucked cleanly behind KITTE's 5.20 m canopy edge (z = 48.26, y = 4.02..5.14 m)
    // plus crisp soffit threshold molding at z = 46.0 marking West Gate -> KITTE vestibule.
    b.block(-206.0, 4.58, 48.28, 51.8, 1.12, 0.18, 0x34383e, paintedSteel)
    b.block(-206.0, 4.04, 48.28, 51.84, 0.048, 0.22, 0xadb3b8, steel)
    b.block(-206.0, 4.03, 46.0, 52.0, 0.14, 0.18, 0x363b42, paintedSteel)
    b.block(-206.0, 3.955, 46.0, 52.0, 0.028, 0.2, 0xb2b7bc, steel)
  }

  // 2. Architectural Concrete Viaduct Bridge-Pier Array with Protective Plinths (12 piers)
  for (const p of [...viaductMedianPiers, ...viaductEastPiers]) {
    b.block(p.x, p.h * 0.5, p.z, p.w - 0.08, p.h, p.d - 0.08, 0xcacbc8, greyStone)
    // Chamfered dark-granite protective collision plinth at base
    b.block(p.x, 0.34, p.z, p.w, 0.68, p.d, 0x383c42, steel)
    b.block(p.x, 0.72, p.z, p.w + 0.02, 0.06, p.d + 0.02, 0xe8b824, jrPbr().paintedSteel)
    // Concrete pier capital meeting steel girders
    b.block(p.x, p.h - 0.14, p.z, p.w + 0.16, 0.28, p.d + 0.16, 0x9fa3a6, greyStone)
    contact(b, p.x, 0.011, p.z, p.w + 0.8, p.d + 0.8)
  }

  // 3. Protective Stainless Safety Bollards & Charcoal Guardrails along East Kerb (skipping crosswalk & bus bay)
  for (const [z0, z1] of viaductEastGuardrailSpans) {
    const len = z1 - z0
    const cz = (z0 + z1) * 0.5
    const gx = viaductRoadBounds.eastKerbX
    b.block(gx, 0.88, cz, 0.08, 0.08, len, darkSteel, steel)
    b.block(gx, 0.52, cz, 0.06, 0.05, len, silver, steel)
    const posts = Math.max(2, Math.round(len / 2.2))
    for (let k = 0; k <= posts; k++) {
      const pz = z0 + (len * k) / posts
      b.block(gx, 0.46, pz, 0.09, 0.92, 0.09, darkSteel, steel)
    }
  }

  // Slim visual safety bollards along the west kerb lip (x=-168.96, strictly outside walkable sidewalk!)
  for (let bz = -48.0; bz <= 38.0; bz += 3.2) {
    b.pipe(-168.96, 0, bz, -168.96, 0.82, bz, 0.055, silver, steel)
    b.pipe(-168.96, 0.68, bz, -168.96, 0.76, bz, 0.058, 0xf2c81b, glow)
  }

  // 4. Tactile Crosswalk Curb Aprons & Illuminated Pedestrian Signals
  //    (Native white zebra crosswalk stripes across Yotsubashi-suji are rendered by city/roadside.ts at y=0.017)
  const cw = viaductCrosswalkSouth
  const cwZ = (cw.z0 + cw.z1) * 0.5
  const cwD = cw.z1 - cw.z0
  // Tactile crosswalk curb aprons on west & east sidewalk entries
  b.block(-169.35, 0.019, cwZ, 0.52, 0.018, cwD, 0xffffff, jrPbr().tactilePbr)
  b.block(-146.75, 0.019, cwZ, 0.52, 0.018, cwD, 0xffffff, jrPbr().tactilePbr)

  // Green-walk illuminated pedestrian signal heads mounted cleanly north of the 4.6 m portals (zero clash!)
  // (1f_west_to_sakurabashi_viaduct_crosswalk_2026.webp top-right green walk man!)
  const greenWalkMat = signMaterial(
    'viaduct-pedestrian-signal-green',
    0.34,
    0.34,
    (c, w, h) => {
      c.fillStyle = '#0d1814'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#2cf28e'
      c.beginPath()
      c.arc(w * 0.5, h * 0.24, w * 0.11, 0, pi * 2)
      c.fill()
      c.strokeStyle = '#2cf28e'
      c.lineWidth = Math.max(8, w * 0.09)
      c.beginPath()
      c.moveTo(w * 0.5, h * 0.35)
      c.lineTo(w * 0.48, h * 0.62)
      c.lineTo(w * 0.34, h * 0.86)
      c.moveTo(w * 0.48, h * 0.62)
      c.lineTo(w * 0.66, h * 0.86)
      c.moveTo(w * 0.32, h * 0.52)
      c.lineTo(w * 0.5, h * 0.42)
      c.lineTo(w * 0.68, h * 0.54)
      c.stroke()
    },
    { pxPerMeter: 360, maxW: 128, maxH: 128, lit: true, name: 'Crosswalk pedestrian signal green', theme: 'jrDark', texts: [], role: 'signal' },
  )
  for (const [sx, rot] of [
    [-169.25, pi / 2],
    [-146.25, -pi / 2],
  ] as const) {
    b.block(sx, 3.44, 39.95, 0.16, 0.4, 0.4, charcoal, steel)
    b.wall(sx + (rot > 0 ? 0.105 : -0.105), 3.44, 39.95, 0.34, 0.34, rot, greenWalkMat)
  }

  // 5. Iconic Blue "JR 大阪駅 OSAKA STATION CITY" + White "JR 大阪駅 西口" Illuminated Portal Headers
  //    (exact composition of 1f_west_to_sakurabashi_viaduct_crosswalk_2026.webp, pw=4.6 clear of signal!)
  {
    const px = -169.4
    const pz = 42.9
    const pw = 4.6
    // Upper dark architectural portal box: Cyan-blue JR + 大阪駅/OSAKA STATION + OSAKA STATION CITY
    const upperMat = signMaterial(
      'viaduct-west-portal-osc-blue',
      pw,
      0.66,
      (c, w, h) => {
        c.fillStyle = '#14171c'
        c.fillRect(0, 0, w, h)
        drawJrMonogram(c, w * 0.24, h * 0.34, h * 0.0085, '#00a8ec')
        label(c, '大阪駅', w * 0.36, h * 0.26, h * 0.38, '#ffffff', 840, 'left', w * 0.44)
        label(c, 'OSAKA STATION', w * 0.365, h * 0.52, h * 0.18, '#e4e8ee', 680, 'left', w * 0.44)
        // Glowing white OSC circle emblem + OSAKA STATION CITY subtitle
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.arc(w * 0.22, h * 0.78, h * 0.13, 0, pi * 2)
        c.fill()
        c.strokeStyle = '#0088d8'
        c.lineWidth = 4
        c.stroke()
        label(c, 'OSAKA STATION CITY', w * 0.285, h * 0.78, h * 0.24, '#ffffff', 780, 'left', w * 0.62)
      },
      {
        pxPerMeter: 200,
        maxW: 1280,
        maxH: 192,
        lit: true,
        name: 'Viaduct West portal JR OSAKA STATION CITY header',
        theme: 'jrDark',
        texts: ['大阪駅', 'OSAKA STATION', 'OSAKA STATION CITY'],
        role: 'jr-portal-hero',
      },
    )
    // Lower white-and-blue portal lintel: Blue JR square + white "大阪駅 西口 Osaka Station West Gate"
    const lowerMat = signMaterial(
      'viaduct-west-portal-westgate-white',
      pw - 0.3,
      0.48,
      (c, w, h) => {
        c.fillStyle = '#ffffff'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#005eb8'
        c.fillRect(0, 0, w * 0.17, h)
        drawJrMonogram(c, w * 0.085, h * 0.5, h * 0.009, '#ffffff')
        c.strokeStyle = '#005eb8'
        c.lineWidth = 8
        c.strokeRect(4, 4, w - 8, h - 8)
        label(c, '大阪駅 西口', w * 0.23, h * 0.4, h * 0.42, '#181b20', 800, 'left', w * 0.72)
        label(c, 'Osaka Station West Gate', w * 0.23, h * 0.78, h * 0.25, '#343a44', 600, 'left', w * 0.72)
      },
      {
        pxPerMeter: 220,
        maxW: 1280,
        maxH: 128,
        lit: true,
        name: 'Viaduct West portal Osaka Station West Gate header',
        theme: 'jrWhite',
        texts: ['大阪駅 西口', 'Osaka Station West Gate'],
        role: 'jr-portal-sub',
      },
    )
    const backToSakuraMat = signMaterial(
      'viaduct-west-portal-back-sakurabashi',
      pw,
      0.66,
      (c, w, h) => {
        c.fillStyle = JR.darkBg
        c.fillRect(0, 0, w, h)
        c.fillStyle = JR.exitBg
        c.fillRect(0, 0, w, 8)
        drawArrow(c, w * 0.08, h * 0.52, h * 0.56, 'up', '#ffd400')
        label(c, '桜橋口 · エキマルシェ大阪', w * 0.16, h * 0.4, h * 0.38, '#ffffff', 780, 'left', w * 0.78)
        label(c, 'Sakurabashi Gate · Eki Marche Osaka (Crosswalk)', w * 0.16, h * 0.78, h * 0.21, '#cfd5de', 580, 'left', w * 0.78)
      },
      {
        pxPerMeter: 200,
        maxW: 1280,
        maxH: 192,
        lit: true,
        name: 'Viaduct West portal back to Sakurabashi',
        theme: 'jrDark',
        arrows: ['up'],
        texts: ['桜橋口', 'Sakurabashi Gate', 'Eki Marche Osaka'],
        role: 'jr-portal-back',
      },
    )
    b.block(px, 3.5, pz, 0.24, 0.72, pw + 0.12, charcoal, steel)
    b.block(px, 2.88, pz, 0.2, 0.52, pw - 0.2, charcoal, steel)
    b.wall(px + 0.145, 3.5, pz, pw, 0.66, pi / 2, upperMat)
    b.wall(px + 0.125, 2.88, pz, pw - 0.3, 0.48, pi / 2, lowerMat)
    b.wall(px - 0.145, 3.5, pz, pw, 0.66, -pi / 2, backToSakuraMat)
    const exitB = umedaFaceMaterial(
      {jp:'出口',en:'EXIT',exitCode:'B',align:'center'},
      pw-.3,.48,'jrExit','Exit B at UMEST 201')
    b.wall(px-.125,2.88,pz,pw-.3,.48,-pi/2,exitB)
  }

  // Matching East-side Crosswalk Portal Header at x=-146.1, z=42.9
  {
    const ex = -146.1
    const ez = 42.9
    const ew = 4.6
    const eh = 0.64
    b.block(ex, 3.36, ez, 0.22, eh + 0.08, ew + 0.12, charcoal, steel)
    const toWestMat = signMaterial(
      'viaduct-east-portal-to-west',
      ew,
      eh,
      (c, w, h) => {
        c.fillStyle = JR.darkBg
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#0072bc'
        c.fillRect(0, 0, w, 8)
        drawArrow(c, w * 0.08, h * 0.52, h * 0.54, 'up', '#ffffff')
        label(c, 'JR大阪駅 西口 · UMEST · KITTE大阪', w * 0.16, h * 0.4, h * 0.35, '#ffffff', 780, 'left', w * 0.78)
        label(c, 'JR West Gate · Eki Marche UMEST · INOGATE / KITTE', w * 0.16, h * 0.78, h * 0.2, '#cfd5de', 580, 'left', w * 0.78)
      },
      { pxPerMeter: 200, maxW: 1280, maxH: 192, lit: true, name: 'Viaduct East portal to West Gate', theme: 'jrDark', arrows: ['up'], texts: ['JR大阪駅 西口', 'UMEST', 'KITTE大阪'], role: 'jr-portal' },
    )
    const toSakuraMat = signMaterial(
      'viaduct-east-portal-to-sakura',
      ew,
      eh,
      (c, w, h) => {
        c.fillStyle = JR.darkBg
        c.fillRect(0, 0, w, h)
        c.fillStyle = JR.exitBg
        c.fillRect(0, 0, w, 8)
        drawArrow(c, w * 0.08, h * 0.52, h * 0.54, 'up', '#ffd400')
        label(c, '桜橋口 · エキマルシェ大阪 · 中央口', w * 0.16, h * 0.4, h * 0.35, '#ffffff', 780, 'left', w * 0.78)
        label(c, 'Sakurabashi Gate · Eki Marche Osaka · Central Gate', w * 0.16, h * 0.78, h * 0.2, '#cfd5de', 580, 'left', w * 0.78)
      },
      { pxPerMeter: 200, maxW: 1280, maxH: 192, lit: true, name: 'Viaduct East portal to Sakurabashi', theme: 'jrDark', arrows: ['up'], texts: ['桜橋口', 'Sakurabashi Gate'], role: 'jr-portal' },
    )
    b.wall(ex + 0.135, 3.36, ez, ew, eh, pi / 2, toWestMat)
    b.wall(ex - 0.135, 3.36, ez, ew, eh, -pi / 2, toSakuraMat)
  }

  // 6. East-side Shuttle Bus Stop Shelter Totem (シャトルバス乗場, premises p.5)
  {
    const { x, z, w, d, h } = shuttleBusTotem
    b.block(x, h * 0.5, z, w - 0.08, h, d - 0.08, 0x1a3454, steel)
    b.block(x, h - 0.12, z, w + 0.16, 0.22, d + 0.16, charcoal, steel)
    const busMat = umedaFaceMaterial(
      { jp: 'シャトルバス乗場', en: 'Shuttle Bus Stop · Yotsubashi-suji', badges: ['BUS'], align: 'center' },
      d - 0.24,
      0.86,
      'bus',
      'West viaduct shuttle bus stop sign',
    )
    b.wall(x + w * 0.5 - 0.015, 2.02, z, d - 0.24, 0.86, pi / 2, busMat)
    b.wall(x - w * 0.5 + 0.015, 2.02, z, d - 0.24, 0.86, -pi / 2, busMat)
    contact(b, x, 0.011, z, w + 0.8, d + 0.8)
  }

  // 7. Crisp Pedestrian Path Delineation & Tactile Links Connecting West Gate <-> Sakurabashi
  //    Flush charcoal paving borders & yellow tactile path along south passage z = 42.9,
  //    cleanly segmented around the (-144.2, 42.9) T-junction, (-132.0, 42.9) Sakurabashi spine,
  //    and (-170.35, 42.9) UMEST sidewalk with zero vertical overlap or protruding blocks.
  const tactileMat = jrPbr().tactilePbr
  const borderMat = jrPbr().flamedGranite
  const tactileJunctionPad = (jx: number, jz: number) => {
    b.block(jx, 0.019, jz, 0.6, 0.018, 0.6, 0xffffff, tactileMat)
    for (let si = -2; si <= 2; si++) {
      for (let sj = -2; sj <= 2; sj++) {
        b.block(jx + si * 0.1, 0.032, jz + sj * 0.1, 0.032, 0.008, 0.032, 0xffffff, tactileMat)
      }
    }
  }
  const hBorder = (x0: number, x1: number, bz: number) => {
    if (x1 - x0 > 0.08) b.block((x0 + x1) * 0.5, 0.008, bz, x1 - x0, 0.008, 0.24, 0x646870, borderMat)
  }
  const hTactile = (x0: number, x1: number, tz: number) => {
    if (x1 - x0 > 0.08) b.block((x0 + x1) * 0.5, 0.019, tz, x1 - x0, 0.018, 0.34, 0xffffff, tactileMat)
  }
  // West side (x in [-199.9, -169.61]): break borders cleanly at UMEST sidewalk spine x = -170.35
  hBorder(-199.5, -170.58, 42.9 - 1.75)
  hBorder(-199.5, -170.58, 42.9 + 1.75)
  hTactile(-199.9, -170.65, 42.9)
  tactileJunctionPad(-170.35, 42.9)
  hTactile(-170.05, -169.61, 42.9)
  // East side (x in [-146.49, -123.0]): break north border at x = -144.2 & -132.0, south border at -132.0
  hBorder(-146.0, -144.45, 42.9 - 1.75)
  hBorder(-143.95, -132.24, 42.9 - 1.75)
  hBorder(-131.76, -123.0, 42.9 - 1.75)
  hBorder(-146.0, -132.24, 42.9 + 1.75)
  hBorder(-131.76, -123.0, 42.9 + 1.75)
  // Flush T-junction warning pad at (-144.2, 42.9) joining east crosswalk apron (-146.49),
  // north-south sidewalk strip (z in [-52.5, 42.60]), and Sakurabashi entry cleanly without overlap
  tactileJunctionPad(-144.2, 42.9)
  hTactile(-146.49, -144.5, 42.9)
  hTactile(-143.9, -132.2, 42.9)
  hTactile(-131.8, -123.0, 42.9)
  b.block(-144.2, 0.019, (-52.5 + 42.6) * 0.5, 0.34, 0.018, 42.6 - -52.5, 0xffffff, tactileMat)
}

export function umestWestArt(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'JR West Gate UMEST & Viaduct Zone'
  scene.add(g)

  const b = new Batch(g)
  // West Gate exterior plaza architecture, white hero header, concentric rings, faceted ceiling & 4 unpaid pillar sheets
  drawWestGateExteriorPlaza(b)
  // Relocated UMEST North Wing (101-103)
  drawUmestNorthWing(b)
  const arcade = westGateArcadeArt(g)
  // Relocated UMEST East Under-Viaduct Terracotta Arcade (201-205, strictly unpaid/outside gate)
  drawUmestEastUnderViaductArcade(b)
  // West-Sakurabashi under-viaduct dark steel girders, bridge piers, crosswalk & illuminated portals
  drawWestSakurabashiViaductZone(b)
  b.finish(105)

  return (p: Pos, time = 0) => {
    g.visible = p.y >= -6.0 && p.y < 8.5 && p.x > -265 && p.x < -95 && Math.abs(p.z + 5) < 130
    if (g.visible) arcade(p,time)
  }
}
