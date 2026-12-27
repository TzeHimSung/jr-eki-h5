import * as T from 'three'
import { Batch, canvas, contact, glass, glow, label, onResetArt, random, solid, steel, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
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
  type UmestTenantSpec,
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
  for (const m of [cachedBasaltSphere, cachedTerracottaTile]) {
    if (!m) continue
    m.map?.dispose()
    m.dispose()
  }
  cachedBasaltSphere = null
  cachedTerracottaTile = null
})

function basaltSphereMaterial(): T.MeshStandardMaterial {
  if (cachedBasaltSphere) return cachedBasaltSphere
  const rng = random(20240731)
  const map = canvas(512, 256, (c) => {
    c.fillStyle = '#252629'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 6400; i++) {
      const sz = 1.5 + rng() * 5.5
      c.fillStyle =
        i % 3 === 0
          ? 'rgba(66,68,72,0.22)'
          : i % 3 === 1
            ? 'rgba(18,19,21,0.28)'
            : 'rgba(92,88,82,0.14)'
      c.fillRect(rng() * 512, rng() * 256, sz, sz * 0.85)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  cachedBasaltSphere = new T.MeshStandardMaterial({
    name: 'THE FOUNTAIN BOY matte black sphere',
    map,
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
  cachedTerracottaTile = new T.MeshStandardMaterial({
    name: 'UMEST terracotta arcade floor',
    map,
    roughness: 0.42,
    metalness: 0.06,
  })
  return cachedTerracottaTile
}

// ── 1. Hirohiko Araki "THE FOUNTAIN BOY" (2024-07-31 West Gate Landmark) ──
// Original vibrant stained-glass canvas artwork inspired by Araki's colorful
// 42-color water-circulation motif inside a Ø1.98 m matte-black sphere +
// inlaid brushed-stainless circular floor plaque.
function fountainBoyStainedGlassMaterial() {
  const rng = random(20240731)
  const map = canvas(1024, 1024, (c) => {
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
  })
  return new T.MeshBasicMaterial({
    name: 'THE FOUNTAIN BOY stained glass',
    map,
    color: new T.Color(1.22, 1.22, 1.24),
    toneMapped: false,
    side: T.FrontSide,
  })
}

function drawFountainBoyLandmark(parent: T.Group) {
  const { x, z, sphereRadius: R, discDiameter: D, yaw, plaqueX, plaqueZ, plaqueSize } = fountainBoySpec
  const g = new T.Group()
  g.name = 'Hirohiko Araki THE FOUNTAIN BOY'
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
  const pb = new Batch(parent)
  const plaqueGeo = new T.PlaneGeometry(1, 1)
  // Rotate so text reads upright when a visitor stands east of the plaque looking West at the sphere!
  pb.block(plaqueX, 0.016, plaqueZ, plaqueSize, plaqueSize, 1, 0xffffff, plaqueMat, pi / 2, -pi / 2, 0, plaqueGeo)
  pb.finish(90)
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
  for (const radius of [1.35, 2.75, 4.15]) {
    const ringGeo = new T.TorusGeometry(radius, 0.048, 8, 64)
    ringGeo.rotateX(pi / 2)
    b.block(-208.5, 3.92, -5.0, 1, 1, 1, 0xfffef8, glow, 0, 0, 0, ringGeo)
  }
  for (const [dx, dz] of [
    [-0.3, -0.3],
    [0.3, -0.3],
    [-0.3, 0.3],
    [0.3, 0.3],
  ]) {
    b.dot(-208.5 + dx, 3.93, -5.0 + dz, 0.15, 0.03, 0.15, 0xfffdf2, glow, true)
  }

  // Sculptural white diamond-faceted coffered ceiling frieze along UMEST 101-103 & N-S passage
  // (matches 1f_umest_102, 1f_umest_103, 1f_west_gate_ns_passage_artpillars_2024.webp)
  const facetGeo = new T.ConeGeometry(0.68, 0.34, 4)
  facetGeo.rotateX(pi)
  for (const fx of [-205.95, -218.25]) {
    b.block(fx, 3.88, -34.2, 0.92, 0.12, 28.4, 0xebeae5)
    b.block(fx, 3.62, -34.2, 0.08, 0.04, 28.2, 0xfff3d6, glow)
    for (let z = -47.6; z <= -20.6; z += 1.02) {
      b.block(fx, 3.74, z, 1, 1, 1, 0xf2f1ec, undefined, pi / 4, 0, 0, facetGeo)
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
  const northTenants = umestTenants.filter((t) => t.wing === 'north')

  // Continuous rear enclosure & marble+teal structural framing piers dividing 101, 102, and 103
  b.block(-202.45, 1.96, -34.2, 2.2, 3.92, 27.16, 0x262425)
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
    const backWallCol = t.code === '101' ? 0xf2ede2 : t.code === '102' ? 0x443e3a : 0xe5cca0
    b.block(backX, 1.66, cz, 0.12, 3.32, fullSpan, backWallCol)

    if (t.code === '101') {
      // 101 Krispy Kreme Doughnuts: bright cream tile interior + heritage backlit menu + green counter + glass showcase
      for (const s of [-1, 1]) {
        b.block(frontX + 0.65, 1.66, cz + s * (fullSpan * 0.5 - 0.14), 1.62, 3.32, 0.24, 0xf0eadc)
      }
      // Backlit heritage Krispy Kreme menu & warm cream donut-box display shelving on rear wall
      const kkBackMat = signMaterial(
        'umest-101-krispy-kreme-backwall',
        span - 0.4,
        1.78,
        (c, w, h) => {
          // Glossy warm cream subway-tile wall grid
          c.fillStyle = '#f2ede2'
          c.fillRect(0, 0, w, h)
          c.strokeStyle = 'rgba(182,174,158,0.45)'
          c.lineWidth = 2
          const rows = 14
          const rh = h / rows
          for (let r = 0; r <= rows; r++) {
            const y = r * rh
            c.beginPath()
            c.moveTo(0, y)
            c.lineTo(w, y)
            c.stroke()
            const off = (r % 2) * 32
            for (let x = off; x < w; x += 64) {
              c.beginPath()
              c.moveTo(x, y)
              c.lineTo(x, y + rh)
              c.stroke()
            }
          }
          // Left & right warm wood display shelves stocked with signature polka-dot green/white dozen boxes
          for (const bx0 of [w * 0.04, w * 0.74]) {
            const bw = w * 0.22
            for (let s = 0; s < 3; s++) {
              const sy = h * (0.28 + s * 0.25)
              c.fillStyle = '#b48b5a'
              c.fillRect(bx0, sy + h * 0.14, bw, 8)
              for (let k = 0; k < 3; k++) {
                const kx = bx0 + 8 + k * (bw / 3)
                c.fillStyle = k % 2 === 0 ? '#ffffff' : '#006a38'
                c.fillRect(kx, sy + 4, bw / 3 - 14, h * 0.12)
                c.fillStyle = k % 2 === 0 ? '#006a38' : '#cf202f'
                c.fillRect(kx, sy + 4, bw / 3 - 14, 6)
              }
            }
          }
          // Center illuminated dark-green heritage menu board
          const mx = w * 0.29
          const mw = w * 0.42
          c.fillStyle = '#0e4d2d'
          c.fillRect(mx, h * 0.12, mw, h * 0.68)
          c.strokeStyle = '#d9cdb4'
          c.lineWidth = 6
          c.strokeRect(mx + 3, h * 0.12 + 3, mw - 6, h * 0.68 - 6)
          c.fillStyle = '#cf202f'
          c.fillRect(mx + 14, h * 0.18, mw - 28, h * 0.13)
          label(c, 'ORIGINAL GLAZED  ·  FRESH HOT', w * 0.5, h * 0.245, h * 0.068, '#ffffff', 800, 'center', mw * 0.88)
          label(c, 'オリジナル・グレーズド  /  ダズンボックス', w * 0.5, h * 0.43, h * 0.068, '#fff7df', 740, 'center', mw * 0.88)
          label(c, 'チョコ カスタード  ·  ストロベリー  ·  ハウスブレンド', w * 0.5, h * 0.58, h * 0.056, '#dcebd8', 620, 'center', mw * 0.88)
          label(c, 'TAKE OUT  ·  ESPRESSO & DRINKS', w * 0.5, h * 0.72, h * 0.048, '#f0d68a', 640, 'center', mw * 0.84)
        },
        {
          pxPerMeter: 180,
          maxW: 1024,
          maxH: 384,
          lit: true,
          name: 'UMEST 101 Krispy Kreme rear menu wall',
          theme: 'jrWhite',
          texts: ['ORIGINAL GLAZED', 'オリジナル・グレーズド'],
          role: 'menu',
        },
      )
      b.wall(backX - 0.085, 2.02, cz, span - 0.4, 1.78, -pi / 2, kkBackMat)

      b.block(frontX + 0.38, 0.48, cz, 0.86, 0.96, span - 0.2, 0x0b5e36)
      b.block(frontX + 0.38, 0.99, cz, 0.92, 0.06, span - 0.16, 0xf7f2e6)
      b.block(frontX + 0.18, 1.38, cz, 0.54, 0.72, span - 0.5, 0xbcd8dc, glass)
      // Stacked donut showcase trays inside glass display
      for (let k = -4; k <= 4; k++) {
        const dz = cz + k * 0.58
        b.block(frontX + 0.24, 1.12, dz, 0.36, 0.04, 0.44, 0xefe7d6)
        b.block(frontX + 0.24, 1.36, dz, 0.36, 0.04, 0.44, 0xefe7d6)
        const col = k % 3 === 0 ? 0xd98a4a : k % 3 === 1 ? 0x5c3424 : 0xe4748a
        b.dot(frontX + 0.24, 1.2, dz, 0.18, 0.08, 0.18, col)
        b.dot(frontX + 0.24, 1.44, dz, 0.18, 0.08, 0.18, 0xe8b572)
      }
      const kkFascia = signMaterial(
        'umest-101-krispy-kreme-fascia',
        span + 0.18,
        0.64,
        (c, w, h) => {
          c.fillStyle = '#006a38'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#cf202f'
          c.fillRect(0, h - 10, w, 10)
          label(c, 'Krispy Kreme DOUGHNUTS', w * 0.5, h * 0.36, h * 0.36, '#ffffff', 820, 'center', w * 0.9)
          label(c, '101  クリスピー・クリーム・ドーナツ', w * 0.5, h * 0.75, h * 0.24, '#f8edd0', 680, 'center', w * 0.9)
        },
        { pxPerMeter: 220, maxW: 1280, maxH: 192, lit: true, name: 'UMEST 101 Krispy Kreme fascia', theme: 'jrGreen', texts: ['Krispy Kreme DOUGHNUTS', 'クリスピー・クリーム・ドーナツ'], role: 'storefront' },
      )
      b.wall(frontX - 0.04, 3.06, cz, span + 0.18, 0.64, -pi / 2, kkFascia)
    } else if (t.code === '102') {
      // 102 beard papa's (matches 1f_umest_102_beardpapas_west_gate_2026.webp!)
      // Signature bright yellow side jamb walls sealing cleanly to the flanking marble piers + glowing poster boxes
      for (const s of [-1, 1]) {
        const jz = cz + s * (fullSpan * 0.5 - 0.18)
        b.block(frontX + 0.55, 1.66, jz, 1.42, 3.32, 0.34, 0xf2c300)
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
      b.block(frontX + 0.42, 0.48, cz, 0.88, 0.96, span - 0.72, 0xf8f6ee)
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
      b.block(frontX + 0.22, 1.34, cz, 0.52, 0.68, span - 1.0, 0xd8eaec, glass)
      for (let k = -3; k <= 3; k++) {
        b.dot(frontX + 0.28, 1.14, cz + k * 0.66, 0.24, 0.14, 0.24, 0xd99b43)
        b.dot(frontX + 0.28, 1.32, cz + k * 0.66, 0.22, 0.12, 0.22, 0xe8b760)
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
        b.block(frontX + 0.3, 1.66, cz + s * (span * 0.5 - 0.14), 0.9, 3.32, 0.24, hinoki)
      }
      // Cedar roof eave with warm recessed under-eave LED glow
      b.block(frontX + 0.22, 3.04, cz, 0.72, 0.24, span - 0.2, 0xc89a64)
      b.block(frontX + 0.08, 3.18, cz, 0.48, 0.04, span - 0.3, 0xffeec4, glow)
      // Glowing rear shoji screen grid (障子)
      b.block(backX - 0.08, 1.88, cz, 0.04, 1.56, span - 2.2, 0xe3cfaa, glow)
      for (let m = -5; m <= 5; m++) {
        b.block(backX - 0.119, 1.88, cz + m * 0.42, 0.03, 1.58, 0.028, 0x65432b)
      }
      for (const hy of [1.4, 1.72, 2.04, 2.36]) {
        b.block(backX - 0.129, hy, cz, 0.03, 0.026, span - 2.2, 0x724e32)
      }
      // Timber counter with warm backlit lattice showcase + iconic red/pink Akafuku boxes
      b.block(frontX + 0.4, 0.51, cz, 0.86, 0.98, span - 0.8, 0xbf905e)
      b.block(frontX - 0.052, 0.51, cz, 0.04, 0.72, span - 1.23, 0xe3ac67, glow)
      for (let g = -38; g <= 38; g++)
        b.block(frontX - 0.099, 0.52, cz + g * 0.075, 0.055, 0.81, 0.044, 0x805033)
      for (const h of [0.115, 0.92])
        b.block(frontX - 0.075, h, cz, 0.17, 0.062, span - 0.8, 0x825738)
      b.block(frontX - 0.16, 0.19, cz, 0.042, 0.032, span - 1.0, 0xfdd17b, glow)
      b.block(frontX + 0.27, 1.026, cz, 0.9, 0.062, span - 0.78, 0x523121)
      b.block(frontX - 0.13, 1.207, cz, 0.011, 0.295, span - 1.18, 0xc1dcdf, glass)
      b.block(frontX + 0.22, 1.362, cz, 0.712, 0.016, span - 1.17, 0xdededa, glass)
      for (const u of [-2.94, -1.47, 0, 1.47, 2.94])
        b.block(frontX - 0.106, 1.213, cz + u, 0.036, 0.304, 0.025, 0xd2b07d, steel)
      for (let k = -5; k <= 5; k++) {
        const v = cz + k * 0.52
        b.block(frontX + 0.24, 1.087, v, 0.323, 0.055, 0.36, 0x4e2a20)
        b.block(frontX + 0.24, 1.147, v, 0.3, 0.068, 0.35, k % 3 === 0 ? 0xa33438 : 0xf3c9c2)
        b.block(frontX + 0.24, 1.149, v + 0.039, 0.31, 0.074, 0.106, 0xfff4e0)
        b.block(frontX + 0.081, 1.148, v + 0.039, 0.012, 0.043, 0.04, 0x9e3032)
        b.block(frontX - 0.034, 1.101, v, 0.013, 0.084, 0.16, 0xffedd1, solid, 0, 0, -0.24)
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
        b.block(frontX - 0.002, 2.644, v, 0.047, 0.562 + (n % 3) * 0.029, (span - 0.5) / 8 - 0.018, 0xf5ede0)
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
  const eastTenants = umestTenants.filter((t) => t.wing === 'east')

  // Warm terracotta/brick-red tiled promenade floor strip along x in [-171.82,-169.05], z in [-41.0,41.0]
  const tileGeo = new T.PlaneGeometry(1, 1)
  for (let z = -39.5; z <= 39.5; z += 3.0) {
    b.block(-170.44, 0.01, z, 2.74, 3.0, 1, 0xffffff, terraTile, 0, -pi / 2, 0, tileGeo)
  }
  // Yellow tactile guidance strip down the center of the terracotta UMEST sidewalk (x=-170.35)
  b.block(-170.35, 0.019, 0.5, 0.34, 0.018, 83.5, 0xe2ac29)

  // Continuous dark-brick & terracotta arcade backing along x=-171.83 (outside x=-172 fareWall)
  b.block(-171.81, 1.96, 0.4, 0.06, 3.92, 81.2, brickDark)
  // Upper sloped concrete haunch frieze along arcade top (1f_umest_202_205_under_viaduct_2025.webp)
  b.block(-171.62, 3.68, 0.4, 0.44, 0.52, 81.2, terracottaLight)
  b.block(-171.56, 3.38, 0.4, 0.06, 0.04, 80.8, 0xffd2b8, glow)

  // Signature dark-brick EKIMARCHÉ UMEST neon pier lightbox at z=10.4 (between 202 and 203!)
  {
    const nz = 10.4
    b.block(-171.72, 1.96, nz, 0.22, 3.92, 2.4, brickDark)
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

  // Chamfered terracotta arcade piers with glowing magenta LED accent bars between shops
  const pierZs = [40.4, 24.7, 13.9, 6.9, -8.9, -16.1, -28.1, -39.9]
  for (const [idx, pz] of pierZs.entries()) {
    b.block(-171.7, 1.94, pz, 0.26, 3.88, 0.66, terracotta)
    b.block(-171.7, 0.08, pz, 0.28, 0.16, 0.7, charcoal, steel)
    // Signature horizontal magenta LED accent bar (1f_umest_202_205_under_viaduct_2025.webp!)
    b.block(-171.56, 1.56, pz, 0.03, 0.045, 0.46, 0xff42b8, glow)
    if (idx < 5) {
      const bayMat = signMaterial(
        `umest-bay-num-${idx + 1}`,
        0.48,
        0.52,
        (c, w, h) => {
          c.fillStyle = '#9b5346'
          c.fillRect(0, 0, w, h)
          label(c, 'UMEST', w * 0.5, h * 0.24, h * 0.19, '#1e1918', 720, 'center')
          label(c, `0${idx + 1}`, w * 0.5, h * 0.66, h * 0.52, '#1a1615', 860, 'center')
        },
        { pxPerMeter: 260, maxW: 192, maxH: 256, lit: false, name: `UMEST bay 0${idx + 1}`, theme: 'osc', texts: [`0${idx + 1}`], role: 'bay-label' },
      )
      b.wall(-171.545, 2.18, pz, 0.48, 0.52, pi / 2, bayMat)
    }
  }

  // Shared helper: realistic glazed 7-Eleven Heart-in interior (beverage chillers + natural-toned shelves + glass sheen)
  const paintSevenElevenInterior = (c: Parameters<typeof label>[0], w: number, h: number, bays: number) => {
    // Muted warm-neutral evening convenience-store interior (avoid harsh white slabs)
    const bg = c.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#cfd4cf')
    bg.addColorStop(0.22, '#dce0da')
    bg.addColorStop(0.84, '#c4c7c0')
    bg.addColorStop(1, '#393d40')
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)

    // Recessed interior ceiling fascia & subtle LED light strips
    c.fillStyle = '#e8eae2'
    c.fillRect(0, 0, w, h * 0.14)
    c.fillStyle = '#f8f9f0'
    for (let i = 0; i < bays; i++) {
      c.fillRect((w * (i + 0.14)) / bays, h * 0.03, (w * 0.72) / bays, h * 0.024)
    }
    label(c, 'OPEN 24H  ·  SEVEN CAFÉ  ·  BANK ATM', w * 0.5, h * 0.102, h * 0.048, '#175e3f', 740, 'center', w * 0.86)

    // Shelving & glass-door chiller bays strictly aligned with exterior mullions
    const drinkPalette = ['#4b7a5e', '#2f5c8a', '#b68c4c', '#d5d2c4', '#7a4b3a', '#5f8b76', '#9a4e42', '#3c4c58']
    const snackPalette = ['#c48852', '#d2b47c', '#7a8a68', '#b05d4e', '#4c6882', '#d8cfbe', '#8e6246', '#9d988a']
    for (let bIdx = 0; bIdx < bays; bIdx++) {
      const bx0 = (w * bIdx) / bays + 10
      const bw = w / bays - 20
      const isChiller = bIdx < Math.ceil(bays * 0.4)
      // Back cabinet recess
      c.fillStyle = isChiller ? '#b7cdd6' : '#cfc9bc'
      c.fillRect(bx0, h * 0.17, bw, h * 0.67)
      // Subtle top interior canopy shadow
      c.fillStyle = isChiller ? 'rgba(38,78,96,0.22)' : 'rgba(56,44,32,0.18)'
      c.fillRect(bx0, h * 0.17, bw, h * 0.05)

      // 5 realistic fine-scale product shelves with individual bottles/packages
      const rows = 5
      for (let r = 0; r < rows; r++) {
        const sy = h * (0.23 + r * 0.122)
        const sh = h * 0.088
        // Soft shelf back-shadow
        c.fillStyle = 'rgba(28,32,36,0.14)'
        c.fillRect(bx0 + 3, sy, bw - 6, sh * 0.35)
        // Individual fine-grained items across shelf width
        const items = isChiller ? 10 : 7
        const step = (bw - 12) / items
        for (let k = 0; k < items; k++) {
          const ix = bx0 + 6 + k * step
          const iw = Math.max(3, step - 3)
          const pal = isChiller ? drinkPalette : snackPalette
          const ih = sh * (0.64 + ((bIdx * 5 + r * 3 + k) % 3) * 0.11)
          c.fillStyle = pal[(bIdx * 7 + r * 5 + k * 3) % pal.length]
          c.fillRect(ix, sy + sh - ih, iw, ih)
          // Bottle cap / package label detail
          c.fillStyle = 'rgba(255,252,244,0.42)'
          c.fillRect(ix + 1, sy + sh - ih * 0.62, Math.max(1, iw - 2), ih * 0.22)
        }
        // Metallic shelf ledge & price rail
        c.fillStyle = '#7c8288'
        c.fillRect(bx0 + 2, sy + sh, bw - 4, 4)
        c.fillStyle = '#ece9df'
        c.fillRect(bx0 + 4, sy + sh + 1, bw - 8, 2)
      }
      // Subtle chiller glass door frame on beverage bays
      if (isChiller) {
        c.strokeStyle = 'rgba(62,72,80,0.45)'
        c.lineWidth = 3
        c.strokeRect(bx0 + 2, h * 0.17, bw - 4, h * 0.67)
        c.beginPath()
        c.moveTo(bx0 + bw * 0.5, h * 0.17)
        c.lineTo(bx0 + bw * 0.5, h * 0.84)
        c.stroke()
      }
    }

    // Lower store baseboard & stainless kickplate
    c.fillStyle = '#33373c'
    c.fillRect(0, h * 0.85, w, h * 0.15)
    c.fillStyle = '#7e848b'
    c.fillRect(0, h * 0.85, w, 5)

    // Subtle glazed storefront glass reflection sheen & diagonal specular bands
    c.fillStyle = 'rgba(26,38,44,0.14)'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < bays; i++) {
      const gx = (w * (i + 0.12)) / bays
      c.fillStyle = 'rgba(255,255,255,0.085)'
      c.beginPath()
      c.moveTo(gx, 0)
      c.lineTo(gx + w * 0.045, 0)
      c.lineTo(gx - w * 0.015, h)
      c.lineTo(gx - w * 0.06, h)
      c.closePath()
      c.fill()
    }
  }

  // Bespoke illuminated storefront facades for 201, 202, 203, 204, 205
  for (const t of eastTenants) {
    const cz = (t.z0 + t.z1) * 0.5
    const span = t.z1 - t.z0 - 0.76
    const faceX = -171.575
    // Always ODD bay count so exterior mullions frame real window bays and NEVER slice center signage!
    const bays = span > 11.5 ? 5 : 3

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
          label(c, '201  JR大阪駅西店（改札外） · ATM · SEVEN CAFÉ', w * 0.5, h * 0.76, h * 0.15, '#2b3238', 660, 'center', w * 0.9)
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
            label(c, `${t.code}   ${t.jp}`, rx, h * 0.39, h * 0.36, t.fg, 820, 'center', rw)
            label(c, `${t.en}   |   ${t.subJp}`, rx, h * 0.77, h * 0.19, t.accent, 640, 'center', rw)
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
    b.block(-171.68, 2.96, cz, 0.16, fasciaH + 0.06, span + 0.06, charcoal, steel)
    b.wall(faceX, 2.96, cz, span, fasciaH, pi / 2, fasciaMat)

    // Realistic backlit glazed storefront interior per tenant (aligned strictly with bay mullions!)
    const winH = 2.34
    const winMat = signMaterial(
      `umest-east-window-${t.code}`,
      span - 0.16,
      winH,
      (c, w, h) => {
        if (t.code === '201') {
          paintSevenElevenInterior(c, w, h, bays)
        } else if (t.code === '202') {
          // 202 串かつ 松葉: Authentic Osaka standing kushikatsu bar (cedar slats, noren curtains, ribbed lanterns, wood menu fuda)
          const bg = c.createLinearGradient(0, 0, 0, h)
          bg.addColorStop(0, '#2a1c15')
          bg.addColorStop(0.28, '#5b3924')
          bg.addColorStop(0.68, '#7c4e2d')
          bg.addColorStop(1, '#261a14')
          c.fillStyle = bg
          c.fillRect(0, 0, w, h)

          for (let bIdx = 0; bIdx < bays; bIdx++) {
            const bx0 = (w * bIdx) / bays + 12
            const bw = w / bays - 24
            const bcx = bx0 + bw * 0.5
            // Warm backlit interior wall + horizontal cedar planking
            c.fillStyle = '#6f482b'
            c.fillRect(bx0, h * 0.16, bw, h * 0.52)
            for (let y = h * 0.18; y < h * 0.66; y += 14) {
              c.fillStyle = 'rgba(34,18,10,0.22)'
              c.fillRect(bx0, y, bw, 2)
            }
            // Stainless kitchen exhaust hood & glowing amber counter strip
            c.fillStyle = '#6b7076'
            c.fillRect(bx0 + 6, h * 0.24, bw - 12, h * 0.11)
            c.fillStyle = '#f2cc84'
            c.fillRect(bx0 + 10, h * 0.35, bw - 20, h * 0.03)
            // Hanging wooden menu fuda slats (牛串 / 紅しょうが / どて焼)
            const fuda = ['牛串', '若鶏', '紅生姜', 'どて焼', 'キス', '海老']
            for (let f = 0; f < 5; f++) {
              const fx = bx0 + 14 + f * ((bw - 28) / 5)
              const fw = Math.max(8, (bw - 42) / 5)
              c.fillStyle = '#e7cfa0'
              c.fillRect(fx, h * 0.41, fw, h * 0.2)
              c.strokeStyle = '#6b4522'
              c.lineWidth = 1.5
              c.strokeRect(fx, h * 0.41, fw, h * 0.2)
              label(c, fuda[(bIdx + f) % fuda.length], fx + fw * 0.5, h * 0.51, Math.min(fw * 0.62, h * 0.055), '#2b1810', 740, 'center', fw * 0.88)
            }
            // Small authentic ribbed chōchin paper lantern on bay sides (NOT giant blank circles!)
            for (const lx of [bx0 + bw * 0.12, bx0 + bw * 0.88]) {
              const lrW = Math.min(12, bw * 0.055)
              const lrH = h * 0.095
              const ly = h * 0.29
              c.fillStyle = '#e43d2a'
              c.beginPath()
              c.ellipse(lx, ly, lrW, lrH, 0, 0, pi * 2)
              c.fill()
              c.fillStyle = '#ffdf9e'
              c.beginPath()
              c.ellipse(lx, ly, lrW * 0.62, lrH * 0.72, 0, 0, pi * 2)
              c.fill()
              c.fillStyle = '#1b1614'
              c.fillRect(lx - lrW * 0.55, ly - lrH - 3, lrW * 1.1, 4)
              c.fillRect(lx - lrW * 0.55, ly + lrH - 1, lrW * 1.1, 4)
            }
            // Crisp Japanese hanging noren valence across top of each bay
            const flaps = 4
            const flapW = (bw - 8) / flaps
            for (let fl = 0; fl < flaps; fl++) {
              const fx = bx0 + 4 + fl * flapW
              c.fillStyle = bIdx === 1 ? '#f5ecd8' : '#2a3448'
              c.fillRect(fx + 2, h * 0.03, flapW - 4, h * 0.17)
              c.fillStyle = bIdx === 1 ? '#8c2218' : '#e6be72'
              c.fillRect(fx + 2, h * 0.175, flapW - 4, 4)
            }
            if (bIdx === 1) {
              label(c, '大阪名物  串かつ 松葉', bcx, h * 0.11, h * 0.072, '#241510', 840, 'center', bw * 0.86)
            } else {
              label(c, bIdx === 0 ? '立呑み  串かつ' : '二度づけ禁止', bcx, h * 0.11, h * 0.062, '#fff4dc', 760, 'center', bw * 0.86)
            }
            // Standing bar counter & dark cedar vertical slat wainscoting
            c.fillStyle = '#d4a66a'
            c.fillRect(bx0, h * 0.67, bw, h * 0.045)
            c.fillStyle = '#332017'
            c.fillRect(bx0, h * 0.715, bw, h * 0.285)
            for (let sx = bx0 + 8; sx < bx0 + bw - 4; sx += 12) {
              c.fillStyle = '#4a3022'
              c.fillRect(sx, h * 0.725, 5, h * 0.265)
            }
          }
          // Subtle warm glass reflection overlay
          c.fillStyle = 'rgba(20,14,12,0.12)'
          c.fillRect(0, 0, w, h)
        } else if (t.code === '203') {
          // 203 BRITISH PUB HUB: Classic racing-green timber, leaded diamond panes & warm mahogany bar shelves
          c.fillStyle = '#152e21'
          c.fillRect(0, 0, w, h)
          for (let bIdx = 0; bIdx < bays; bIdx++) {
            const bx0 = (w * bIdx) / bays + 10
            const bw = w / bays - 20
            const bcx = bx0 + bw * 0.5
            // Warm glowing amber pub interior behind window
            const glowGrad = c.createLinearGradient(0, h * 0.1, 0, h * 0.7)
            glowGrad.addColorStop(0, '#2a1e14')
            glowGrad.addColorStop(0.45, '#593d20')
            glowGrad.addColorStop(1, '#362314')
            c.fillStyle = glowGrad
            c.fillRect(bx0 + 6, h * 0.1, bw - 12, h * 0.58)
            // Backlit bar shelves & dark bottle silhouettes
            for (let r = 0; r < 3; r++) {
              const sy = h * (0.24 + r * 0.13)
              c.fillStyle = '#e5b864'
              c.fillRect(bx0 + 12, sy + 14, bw - 24, 3)
              for (let k = 0; k < 7; k++) {
                const kx = bx0 + 16 + k * ((bw - 32) / 7)
                c.fillStyle = k % 2 === 0 ? '#2b4a2e' : '#6c2e1c'
                c.fillRect(kx, sy - 2, Math.max(4, (bw - 48) / 7), 16)
              }
            }
            // Subtle British leaded window grid & brass border
            c.strokeStyle = 'rgba(204,166,88,0.42)'
            c.lineWidth = 2
            c.strokeRect(bx0 + 6, h * 0.1, bw - 12, h * 0.58)
            c.beginPath()
            c.moveTo(bx0 + 6, h * 0.39)
            c.lineTo(bx0 + bw - 6, h * 0.39)
            c.moveTo(bcx, h * 0.1)
            c.lineTo(bcx, h * 0.68)
            c.stroke()
            if (bIdx === 2) {
              c.fillStyle = 'rgba(18,46,32,0.88)'
              c.fillRect(bx0 + bw * 0.12, h * 0.24, bw * 0.76, h * 0.28)
              c.strokeStyle = '#c89e48'
              c.lineWidth = 3
              c.strokeRect(bx0 + bw * 0.12, h * 0.24, bw * 0.76, h * 0.28)
              label(c, 'BRITISH PUB HUB', bcx, h * 0.34, h * 0.068, '#f7e6b8', 820, 'center', bw * 0.68)
              label(c, 'CRAFT BEER · ALE · PUB FOOD', bcx, h * 0.45, h * 0.044, '#d8be84', 640, 'center', bw * 0.68)
            }
            // Classic racing-green wooden wainscot panels below window
            c.fillStyle = '#12291d'
            c.fillRect(bx0, h * 0.69, bw, h * 0.31)
            c.strokeStyle = '#c89e48'
            c.lineWidth = 2
            c.strokeRect(bx0 + 8, h * 0.73, bw - 16, h * 0.21)
          }
        } else if (t.code === '204') {
          // 204 たこ家道頓堀くくる: Lively Osaka crimson/cedar takoyaki griddle counter + festival noren
          const bg = c.createLinearGradient(0, 0, 0, h)
          bg.addColorStop(0, '#441514')
          bg.addColorStop(0.35, '#8a3424')
          bg.addColorStop(0.7, '#b55c32')
          bg.addColorStop(1, '#2d1914')
          c.fillStyle = bg
          c.fillRect(0, 0, w, h)
          for (let bIdx = 0; bIdx < bays; bIdx++) {
            const bx0 = (w * bIdx) / bays + 12
            const bw = w / bays - 24
            const bcx = bx0 + bw * 0.5
            // Warm open kitchen glowing interior & copper takoyaki griddle counter
            c.fillStyle = '#c9884c'
            c.fillRect(bx0, h * 0.2, bw, h * 0.48)
            c.fillStyle = '#ffe5b0'
            c.fillRect(bx0 + 8, h * 0.22, bw - 16, h * 0.06)
            // Crimson & white festive hanging noren valence across top of each bay
            const flaps = 4
            const flapW = (bw - 8) / flaps
            for (let fl = 0; fl < flaps; fl++) {
              const fx = bx0 + 4 + fl * flapW
              c.fillStyle = fl % 2 === 0 ? '#a81c1c' : '#941818'
              c.fillRect(fx + 2, h * 0.03, flapW - 4, h * 0.17)
              c.fillStyle = '#f2c85b'
              c.fillRect(fx + 2, h * 0.175, flapW - 4, 4)
            }
            if (bIdx === 1) {
              label(c, '道頓堀 くくる', bcx, h * 0.11, h * 0.074, '#fff8e6', 840, 'center', bw * 0.86)
              // Central backlit specialty menu board
              c.fillStyle = '#251512'
              c.fillRect(bx0 + bw * 0.12, h * 0.31, bw * 0.76, h * 0.28)
              c.strokeStyle = '#f0c050'
              c.lineWidth = 3
              c.strokeRect(bx0 + bw * 0.12, h * 0.31, bw * 0.76, h * 0.28)
              label(c, '大たこ入り たこ焼', bcx, h * 0.41, h * 0.072, '#fff5dc', 820, 'center', bw * 0.68)
              label(c, '名物 明石焼 · テイクアウト', bcx, h * 0.52, h * 0.048, '#f2c85b', 660, 'center', bw * 0.68)
            } else {
              label(c, bIdx === 0 ? '名物 たこ焼' : 'ふんわり 明石焼', bcx, h * 0.11, h * 0.064, '#fff5dc', 780, 'center', bw * 0.86)
              // Glowing griddle dome & kitchen shelf lines
              c.fillStyle = '#4f281c'
              c.fillRect(bx0 + 16, h * 0.42, bw - 32, h * 0.18)
              c.fillStyle = '#e89c4a'
              c.fillRect(bx0 + 22, h * 0.46, bw - 44, h * 0.07)
            }
            // Cedar timber lower counter
            c.fillStyle = '#c48f58'
            c.fillRect(bx0, h * 0.68, bw, h * 0.045)
            c.fillStyle = '#5c3822'
            c.fillRect(bx0, h * 0.725, bw, h * 0.275)
            for (let sx = bx0 + 8; sx < bx0 + bw - 4; sx += 14) {
              c.fillStyle = '#75482c'
              c.fillRect(sx, h * 0.735, 6, h * 0.255)
            }
          }
          c.fillStyle = 'rgba(22,12,10,0.10)'
          c.fillRect(0, 0, w, h)
        } else {
          // 205 焼肉さつま: Refined Osaka charred-cedar lattice (焼杉格子) + warm amber yakiniku booths
          c.fillStyle = '#201815'
          c.fillRect(0, 0, w, h)
          for (let bIdx = 0; bIdx < bays; bIdx++) {
            const bx0 = (w * bIdx) / bays + 12
            const bw = w / bays - 24
            const bcx = bx0 + bw * 0.5
            // Warm glowing dining booth interior
            const boothGrad = c.createLinearGradient(0, h * 0.08, 0, h * 0.76)
            boothGrad.addColorStop(0, '#362118')
            boothGrad.addColorStop(0.5, '#8a522a')
            boothGrad.addColorStop(1, '#3a2216')
            c.fillStyle = boothGrad
            c.fillRect(bx0, h * 0.08, bw, h * 0.66)

            // Copper smoke exhaust ducts dropping down to glowing wooden tables
            for (const tx of [bx0 + bw * 0.28, bx0 + bw * 0.72]) {
              c.fillStyle = '#2b2422'
              c.fillRect(tx - 6, h * 0.08, 12, h * 0.28)
              c.fillStyle = '#b47444'
              c.fillRect(tx - 16, h * 0.34, 32, h * 0.055)
              c.fillStyle = '#ffd58a'
              c.fillRect(tx - 24, h * 0.56, 48, h * 0.04)
            }
            if (bIdx === 1) {
              // Unobstructed center bay: crimson noren valence + crisp brushwork backlit plaque
              c.fillStyle = '#9c221c'
              c.fillRect(bx0 + 6, h * 0.04, bw - 12, h * 0.14)
              label(c, '大阪焼肉・ホルモン', bcx, h * 0.11, h * 0.058, '#fff2d8', 760, 'center', bw * 0.84)
              c.fillStyle = 'rgba(28,18,15,0.88)'
              c.fillRect(bx0 + bw * 0.12, h * 0.3, bw * 0.76, h * 0.28)
              c.strokeStyle = '#cf3e2e'
              c.lineWidth = 3
              c.strokeRect(bx0 + bw * 0.12, h * 0.3, bw * 0.76, h * 0.28)
              label(c, '焼肉さつま', bcx, h * 0.41, h * 0.088, '#fff6e4', 860, 'center', bw * 0.68)
              label(c, 'YAKINIKU SATSUMA', bcx, h * 0.52, h * 0.046, '#e6b872', 640, 'center', bw * 0.68)
            } else {
              // Flanking bays: refined charred-cedar vertical timber louver screen (格子) over warm glow
              for (let lx = bx0 + 10; lx < bx0 + bw - 8; lx += 16) {
                c.fillStyle = '#261b17'
                c.fillRect(lx, h * 0.08, 6, h * 0.66)
              }
              c.fillStyle = '#261b17'
              c.fillRect(bx0, h * 0.28, bw, 5)
              c.fillRect(bx0, h * 0.52, bw, 5)
            }
            // Dark granite lower wainscot wall
            c.fillStyle = '#1b1615'
            c.fillRect(bx0, h * 0.74, bw, h * 0.26)
            c.fillStyle = '#7c4c30'
            c.fillRect(bx0, h * 0.74, bw, 4)
          }
        }
      },
      {
        pxPerMeter: 150,
        maxW: 1024,
        maxH: 384,
        lit: true,
        name: `UMEST ${t.code} window showcase`,
        theme: 'osc',
        texts: [t.jp],
        role: 'window-display',
      },
    )
    b.block(-171.72, 1.4, cz, 0.14, winH + 0.12, span, charcoal, steel)
    b.wall(-171.615, 1.4, cz, span - 0.16, winH, pi / 2, winMat)
    // Slim dark architectural storefront mullions aligned strictly to bay boundaries (never bisecting center bay!)
    for (let k = 0; k <= bays; k++) {
      const mz = cz - span * 0.5 + (span * k) / bays
      b.block(-171.6, 1.4, mz, 0.06, winH + 0.06, 0.065, charcoal, steel)
    }
    // 7-Eleven iconic glowing color stripe bar mounted cleanly ABOVE the fascia trim (1f_umest_202_205_under_viaduct_2025.webp)
    if (t.code === '201') {
      b.block(-171.56, 3.41, cz, 0.04, 0.036, span, 0xf37021, glow)
      b.block(-171.56, 3.37, cz, 0.04, 0.036, span, 0x008f5a, glow)
      b.block(-171.56, 3.33, cz, 0.04, 0.036, span, 0xee2526, glow)

      // Secondary South corner face of 201 (flush outside z=40.8 fareWall, facing South into crosswalk passage!)
      const sw = 5.4
      const sx = -175.0
      const southFasciaMat = signMaterial(
        'umest-east-fascia-201-south',
        sw,
        0.64,
        (c, w, h) => {
          c.fillStyle = '#f6f7f4'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#f37021'
          c.fillRect(0, 0, w, h * 0.1)
          c.fillStyle = '#008060'
          c.fillRect(0, h * 0.1, w, h * 0.09)
          c.fillStyle = '#ee2526'
          c.fillRect(0, h * 0.91, w, h * 0.09)
          label(c, '7-ELEVEN Heart-in', w * 0.5, h * 0.44, h * 0.3, '#006e48', 840, 'center', w * 0.9)
          label(c, '201  JR大阪駅西店（改札外） · ATM · CAFÉ', w * 0.5, h * 0.76, h * 0.16, '#2b3238', 660, 'center', w * 0.9)
        },
        {
          pxPerMeter: 220,
          maxW: 1280,
          maxH: 192,
          lit: true,
          name: 'UMEST 201 7-ELEVEN south corner fascia',
          theme: 'jrWhite',
          texts: ['7-ELEVEN Heart-in', 'JR大阪駅西店'],
          role: 'storefront',
        },
      )
      const southWinMat = signMaterial(
        'umest-east-window-201-south',
        sw - 0.2,
        2.34,
        (c, w, h) => paintSevenElevenInterior(c, w, h, 3),
        {
          pxPerMeter: 160,
          maxW: 1024,
          maxH: 512,
          lit: true,
          name: 'UMEST 201 7-ELEVEN south corner window',
          theme: 'jrWhite',
          texts: ['SEVEN CAFE', 'ATM'],
          role: 'window-display',
        },
      )
      b.block(sx, 1.97, 40.98, sw + 0.12, 3.9, 0.14, charcoal, steel)
      b.wall(sx, 2.96, 41.08, sw, 0.64, 0, southFasciaMat)
      b.wall(sx, 1.4, 41.075, sw - 0.2, 2.34, 0, southWinMat)
    }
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

  // Crisp vertical matte-aluminum valance panels along South (z=45.4) & North (z=-59.0) viaduct portals
  // (matches 1f_west_to_sakurabashi_viaduct_crosswalk_2026.webp top-left aluminum facade plates!)
  for (const vz of [45.45, -59.0]) {
    for (let px = -168.0; px <= -147.5; px += 1.65) {
      b.block(px, 3.74, vz, 1.48, 0.56, 0.14, 0xd4d7d9, steel)
    }
  }

  // 2. Architectural Concrete Viaduct Bridge-Pier Array with Protective Plinths (12 piers)
  for (const p of [...viaductMedianPiers, ...viaductEastPiers]) {
    b.block(p.x, p.h * 0.5, p.z, p.w - 0.08, p.h, p.d - 0.08, 0xcacbc8, greyStone)
    // Chamfered dark-granite protective collision plinth at base
    b.block(p.x, 0.34, p.z, p.w, 0.68, p.d, 0x383c42, steel)
    b.block(p.x, 0.72, p.z, p.w + 0.02, 0.06, p.d + 0.02, 0xe8b824, solid)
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
  b.block(-169.35, 0.019, cwZ, 0.52, 0.018, cwD, 0xe2ac29)
  b.block(-146.75, 0.019, cwZ, 0.52, 0.018, cwD, 0xe2ac29)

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
  //    Flush charcoal paving borders & yellow tactile path along south passage z=42.9
  for (const dz of [-1.75, 1.75]) {
    b.block(-185.0, 0.008, 42.9 + dz, 29.0, 0.008, 0.24, 0x33373e)
    b.block(-134.5, 0.008, 42.9 + dz, 23.0, 0.008, 0.24, 0x33373e)
  }
  b.block(-185.2, 0.019, 42.9, 29.4, 0.018, 0.34, 0xe2ac29)
  b.block(-134.5, 0.019, 42.9, 23.0, 0.018, 0.34, 0xe2ac29)
  b.block(-144.2, 0.019, -5.0, 0.34, 0.018, 95.0, 0xe2ac29)
}

export function umestWestArt(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'JR West Gate UMEST & Viaduct Zone'
  scene.add(g)

  // Hero Hirohiko Araki "THE FOUNTAIN BOY" sphere + Ø1.98 m stained glass + floor plaque
  drawFountainBoyLandmark(g)

  const b = new Batch(g)
  // West Gate exterior plaza architecture, white hero header, concentric rings, faceted ceiling & 4 unpaid pillar sheets
  drawWestGateExteriorPlaza(b)
  // Relocated UMEST North Wing (101-103)
  drawUmestNorthWing(b)
  // Relocated UMEST East Under-Viaduct Terracotta Arcade (201-205, strictly unpaid/outside gate)
  drawUmestEastUnderViaductArcade(b)
  // West-Sakurabashi under-viaduct dark steel girders, bridge piers, crosswalk & illuminated portals
  drawWestSakurabashiViaductZone(b)
  b.finish(105)

  return (p: Pos) => {
    g.visible = p.y >= -6.0 && p.y < 8.5 && p.x > -265 && p.x < -95 && Math.abs(p.z + 5) < 130
  }
}
