import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glass,
  glow,
  label,
  railing,
  random,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../core/art.ts'
import { greeneryKit } from '../districts/umekita/parkFlora.ts'
import { trackAt, tracks } from '../rail/rail.ts'
import {
  JR_LINES,
  drawLineBadge,
  signMaterial,
  umedaCantileverSign,
  umedaHangingSign,
  type JrLineCode,
} from '../signage/index.ts'
import {
  TOKI_Y,
  TURF_TOP_Y,
  cafeBarriers,
  cafeOlivePlanters,
  cafeTables,
  lampPlanters,
  nomuraBenches,
  northPortalPosts,
  northShopfrontEntries,
  sculptSeats,
  southDirectoryStand,
  southEscalatorWell,
  turfZones,
  usageABoards,
  westPosterBoxes,
} from './tokiPlazaLayout.ts'

const pi = Math.PI
const tau = pi * 2
const quad = new T.PlaneGeometry()
const discGeo = new T.CylinderGeometry(1, 1, 1, 28)
const roundTopGeo = new T.CylinderGeometry(0.5, 0.5, 1, 22)
const timberLegGeo = new T.CylinderGeometry(0.46, 0.5, 1, 12)

// Vibrant textured artificial turf (#2f6b29) matching the 2026 Nomura renovation
// (5f_toki_no_hiroba_nomura_2026_01..06 & 5f_toki_bardelsole_night_terrace_2026.png).
function turfMaterial() {
  const rng = random(202605)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#2f6b29'
    c.fillRect(0, 0, 512, 512)
    // Subtle lawn roll seams / alternating brushed pile bands
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(66, 132, 52, 0.14)' : 'rgba(24, 58, 22, 0.14)'
      c.fillRect(i * 128, 0, 128, 512)
    }
    for (let i = 0; i < 36000; i++) {
      const x = rng() * 512
      const y = rng() * 512
      const pick = rng()
      c.fillStyle =
        pick < 0.34
          ? 'rgba(30, 74, 26, 0.55)'
          : pick < 0.72
            ? 'rgba(64, 134, 50, 0.45)'
            : 'rgba(116, 168, 74, 0.32)'
      c.fillRect(x, y, 1 + rng() * 2.2, 2 + rng() * 4.5)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    name: 'Toki 2026 artificial turf',
    map,
    roughness: 0.92,
    metalness: 0.02,
    emissive: 0x11250f,
    emissiveIntensity: 0.85,
  })
}

// Speckled grey circular rubber mat under the sculptural seats (nomura_2026_01).
function rubberMatMaterial() {
  const rng = random(202607)
  const map = canvas(256, 256, (c) => {
    c.fillStyle = '#797f85'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = rng() > 0.5 ? 'rgba(235,238,240,0.34)' : 'rgba(42,46,52,0.38)'
      c.fillRect(rng() * 256, rng() * 256, 1.5, 1.5)
    }
  })
  return new T.MeshStandardMaterial({
    name: 'Toki sculptural seat mat',
    map,
    roughness: 0.86,
    metalness: 0.04,
  })
}

// Watertight red hemisphere dome with stepped front seating recess (nomura_2026_01).
function redDomeGeometry() {
  const rings = 22
  const segs = 48
  const radius = 0.92
  const domeH = 0.64
  const pos: number[] = []
  const ix: number[] = []
  const surfaceY = (x: number, z: number) => {
    const r2 = Math.min(1, (x * x + z * z) / (radius * radius))
    const domeY = domeH * Math.sqrt(Math.max(0, 1 - r2))
    // Carve stepped flat seating recess on the +Z facing side
    if (Math.abs(x) <= 0.45 && z >= -0.18 && z <= 0.88) {
      const stepY = z > 0.34 ? 0.21 : 0.41
      return Math.min(domeY, stepY)
    }
    return domeY
  }
  // Center apex vertex
  pos.push(0, surfaceY(0, 0), 0)
  for (let r = 1; r <= rings; r++) {
    const rad = (r / rings) * radius
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * tau
      const x = Math.sin(a) * rad
      const z = Math.cos(a) * rad
      pos.push(x, r === rings ? 0 : surfaceY(x, z), z)
    }
  }
  // Fan around center
  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs
    ix.push(0, 1 + s, 1 + next)
  }
  // Concentric quad rings
  for (let r = 1; r < rings; r++) {
    const row0 = 1 + (r - 1) * segs
    const row1 = 1 + r * segs
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs
      ix.push(row0 + s, row1 + s, row1 + next)
      ix.push(row0 + s, row1 + next, row0 + next)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return geo
}

// Yellow glossy tunnel/arch seat (5f_toki_plaza_osc_01.jpg).
function yellowArchGeometry() {
  const shape = new T.Shape()
  const outerR = 0.88
  const innerR = 0.45
  shape.moveTo(-outerR, 0)
  shape.lineTo(-outerR, 0.2)
  shape.absarc(0, 0.2, outerR, pi, 0, true)
  shape.lineTo(outerR, 0)
  shape.lineTo(innerR, 0)
  shape.lineTo(innerR, 0.16)
  shape.absarc(0, 0.16, innerR, 0, pi, false)
  shape.lineTo(-innerR, 0)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 1.12,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 24,
  })
  geo.translate(0, 0, -0.56)
  return geo
}

// Light-blue organic curved wave lounge seat (5f_toki_plaza_osc_01.jpg).
function blueWaveGeometry() {
  const shape = new T.Shape()
  shape.moveTo(-0.84, 0)
  shape.bezierCurveTo(-0.88, 0.36, -0.62, 0.62, -0.22, 0.6)
  shape.bezierCurveTo(0.06, 0.58, 0.28, 0.44, 0.54, 0.48)
  shape.bezierCurveTo(0.76, 0.51, 0.88, 0.32, 0.84, 0)
  shape.lineTo(0.46, 0)
  shape.bezierCurveTo(0.44, 0.2, 0.22, 0.26, 0.02, 0.24)
  shape.bezierCurveTo(-0.22, 0.22, -0.44, 0.22, -0.48, 0)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.86,
    bevelEnabled: true,
    bevelThickness: 0.075,
    bevelSize: 0.065,
    bevelSegments: 4,
    curveSegments: 22,
  })
  geo.translate(0, 0, -0.43)
  return geo
}

function buildTurfZones(b: Batch) {
  const turfMat = turfMaterial()
  const curbColor = 0x31353c
  const curbW = 0.085
  const turfH = 0.022
  const turfCenterY = TURF_TOP_Y - turfH / 2 // 18.017 -> bottom 18.006, top 18.028 (clears 18.0175 stone grid!)

  for (const z of turfZones) {
    const cx = (z.x0 + z.x1) / 2
    const cz = (z.z0 + z.z1) / 2
    const w = z.x1 - z.x0
    const d = z.z1 - z.z0
    // Per-zone textured turf box with UV repeat scaled to physical metres so grass grain stays crisp
    const geo = new T.BoxGeometry(w, turfH, d)
    const uv = geo.getAttribute('uv')
    const pos = geo.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + w * 0.5) * 0.42, (pos.getZ(i) + d * 0.5) * 0.42)
    }
    b.block(cx, turfCenterY, cz, 1, 1, 1, 0xffffff, turfMat, 0, 0, 0, geo)
    // Slim dark basalt stone perimeter curb framing each rectangular turf bed
    const curbY = TOKI_Y + 0.0185
    const curbH = 0.031
    b.block(cx, curbY, z.z0 - curbW / 2, w + curbW * 2, curbH, curbW, curbColor, solid)
    b.block(cx, curbY, z.z1 + curbW / 2, w + curbW * 2, curbH, curbW, curbColor, solid)
    b.block(z.x0 - curbW / 2, curbY, cz, curbW, curbH, d, curbColor, solid)
    b.block(z.x1 + curbW / 2, curbY, cz, curbW, curbH, d, curbColor, solid)
  }
}

function buildSculpturalSeats(b: Batch) {
  const matMat = rubberMatMaterial()
  const glossy = new T.MeshStandardMaterial({
    name: 'Toki sculptural glossy FRP',
    roughness: 0.19,
    metalness: 0.12,
  })
  const domeGeo = redDomeGeometry()
  const archGeo = yellowArchGeometry()
  const waveGeo = blueWaveGeometry()

  for (const s of sculptSeats) {
    // Circular grey rubber mat proud of turf (top at 18.046)
    b.block(s.x, TURF_TOP_Y + 0.009, s.z, s.matR, 0.018, s.matR, 0xffffff, matMat, 0, 0, 0, discGeo)
    const seatBaseY = TURF_TOP_Y + 0.015
    if (s.kind === 'redDome') {
      b.block(s.x, seatBaseY, s.z, 1, 1, 1, 0xd82127, glossy, s.yaw, 0, 0, domeGeo)
    } else if (s.kind === 'yellowArch') {
      b.block(s.x, seatBaseY, s.z, 1, 1, 1, 0xecd236, glossy, s.yaw, 0, 0, archGeo)
      // Cozy interior yellow bench sill inside the arch tunnel
      b.block(s.x, seatBaseY + 0.19, s.z, 0.88, 0.075, 0.98, 0xe2c52b, glossy, s.yaw)
    } else {
      b.block(s.x, seatBaseY, s.z, 1, 1, 1, 0x45a7d4, glossy, s.yaw, 0, 0, waveGeo)
    }
  }
}

function buildNomuraBenches(b: Batch) {
  const plankA = 0xc99156
  const plankB = 0xbe864c
  const timberLeg = 0x8b5a32
  const darkBracket = 0x3b3532

  for (const bench of nomuraBenches) {
    const baseY = bench.onTurf ? TURF_TOP_Y - 0.004 : TOKI_Y
    const legH = 0.36
    const legOffset = bench.w * 0.31
    const sin = Math.sin(bench.yaw)
    const cos = Math.cos(bench.yaw)
    // Two chunky solid-timber legs grounded squarely on turf/stone
    for (const side of [-1, 1]) {
      const lx = bench.x + cos * side * legOffset
      const lz = bench.z - sin * side * legOffset
      b.block(lx, baseY + legH / 2, lz, 0.25, legH, 0.25, timberLeg, solid, bench.yaw, 0, 0, timberLegGeo)
      b.block(lx, baseY + 0.015, lz, 0.27, 0.03, 0.27, darkBracket, steel, bench.yaw, 0, 0, timberLegGeo)
    }
    // Under-seat longitudinal stretcher rail
    b.block(bench.x, baseY + legH - 0.035, bench.z, bench.w - 0.24, 0.055, 0.14, darkBracket, steel, bench.yaw)
    // Dual thick natural cedar/oak seat planks with crisp center reveal
    const topY = baseY + legH + 0.034
    const plankD = bench.d * 0.46
    for (const side of [-1, 1]) {
      const off = side * (plankD * 0.5 + 0.012)
      const px = bench.x + sin * off
      const pz = bench.z + cos * off
      b.block(px, topY, pz, bench.w, 0.068, plankD, side < 0 ? plankA : plankB, solid, bench.yaw)
    }
    contact(b, bench.x, baseY + 0.012, bench.z, bench.w + 0.35, bench.d + 0.35)
  }
}

function buildLampPlanters(b: Batch, flora: ReturnType<typeof greeneryKit>) {
  const rng = random(202618)
  const slats = [0xa86737, 0xbc7844, 0x9b5d31, 0xb2703d]
  const slatCount = 24

  for (const p of lampPlanters) {
    const h = 0.76
    // Dark charcoal steel inner planter core seated squarely at y = 18.0
    b.block(p.x, TOKI_Y + h / 2, p.z, p.r - 0.035, h, p.r - 0.035, 0x2c2927, solid, 0, 0, 0, discGeo)
    // Recessed dark base kick ring
    b.block(p.x, TOKI_Y + 0.025, p.z, p.r + 0.01, 0.05, p.r + 0.01, 0x2b2522, steel, 0, 0, 0, discGeo)
    // 24 vertical warm cedar slats around the cylindrical drum (nomura_2026_02/06)
    for (let i = 0; i < slatCount; i++) {
      const a = (i / slatCount) * tau
      b.block(
        p.x + Math.sin(a) * p.r,
        TOKI_Y + 0.05 + (h - 0.08) / 2,
        p.z + Math.cos(a) * p.r,
        0.066,
        h - 0.08,
        0.038,
        slats[i % slats.length],
        solid,
        a,
      )
    }
    // Top bronze coping rim, dark soil bed & subtle warm uplight ring
    b.block(p.x, TOKI_Y + h + 0.018, p.z, p.r + 0.028, 0.036, p.r + 0.028, 0x4b382c, steel, 0, 0, 0, discGeo)
    b.block(p.x, TOKI_Y + h - 0.01, p.z, p.r - 0.02, 0.03, p.r - 0.02, 0x2d241c, solid, 0, 0, 0, discGeo)
    b.block(p.x, TOKI_Y + h + 0.015, p.z, p.r - 0.06, 0.018, p.r - 0.06, 0xffe4aa, glow, 0, 0, 0, discGeo)
    // Lush evergreen foliage sprays clustered around the lamp post
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * tau + rng() * 0.4
      const dist = 0.2 + rng() * 0.15
      const sc = 0.46 + rng() * 0.16
      b.block(
        p.x + Math.sin(a) * dist,
        TOKI_Y + h - 0.02,
        p.z + Math.cos(a) * dist,
        sc,
        sc * 0.68,
        sc,
        k % 2 === 0 ? 0x4f7840 : 0x6c9652,
        flora.mat,
        rng() * tau,
        0,
        0,
        flora.shrubbery,
      )
    }
  }
}

function buildUsageABoards(b: Batch) {
  const boardW = 0.58
  const boardH = 0.88
  const mat = signMaterial(
    'toki-usage-aboard-2026',
    boardW,
    boardH,
    (c, w, h) => {
      c.fillStyle = '#1f6f31'
      c.fillRect(0, 0, w, h)
      // Header
      label(c, '広場のご利用について', w * 0.5, h * 0.08, h * 0.056, '#ffffff', 800, 'center', w * 0.9)
      label(c, 'Plaza Usage Guidelines', w * 0.5, h * 0.135, h * 0.03, '#d6f2d8', 600, 'center', w * 0.9)
      // Crisp white central rules card
      const padX = w * 0.065
      const cardY = h * 0.175
      const cardW = w - padX * 2
      const cardH = h * 0.61
      c.fillStyle = '#f8faf6'
      c.fillRect(padX, cardY, cardW, cardH)
      label(c, '広場での禁止・お願い事項', w * 0.5, cardY + cardH * 0.08, h * 0.031, '#1d4d27', 700, 'center', cardW * 0.9)
      // 2x3 prohibition / courtesy pictograms
      const rules = [
        ['禁煙', 'No Smoking'],
        ['スケボー禁止', 'No Skateboards'],
        ['ペット同伴不可', 'No Pets'],
        ['ゴミ持ち帰り', 'Take Trash Home'],
        ['ボール遊び禁止', 'No Ball Games'],
        ['飲食マナー', 'Keep Clean'],
      ]
      for (let i = 0; i < 6; i++) {
        const col = i % 2
        const row = Math.floor(i / 2)
        const cx = padX + cardW * (col === 0 ? 0.26 : 0.74)
        const cy = cardY + cardH * (0.28 + row * 0.27)
        const r = Math.min(cardW, cardH) * 0.085
        c.beginPath()
        c.arc(cx, cy, r, 0, tau)
        c.strokeStyle = i === 3 || i === 5 ? '#1f6f31' : '#d22c28'
        c.lineWidth = Math.max(3, r * 0.22)
        c.stroke()
        if (i !== 3 && i !== 5) {
          c.beginPath()
          c.moveTo(cx - r * 0.68, cy - r * 0.68)
          c.lineTo(cx + r * 0.68, cy + r * 0.68)
          c.stroke()
        }
        label(c, rules[i][0], cx, cy + r * 1.48, h * 0.025, '#1f2622', 700, 'center', cardW * 0.44)
        label(c, rules[i][1], cx, cy + r * 2.02, h * 0.018, '#525b55', 500, 'center', cardW * 0.44)
      }
      // Green footer
      label(c, '皆さまが快適に過ごせるようご協力ください', w * 0.5, h * 0.85, h * 0.024, '#eaf7ec', 600, 'center', w * 0.88)
      c.fillStyle = '#ffffff'
      c.fillRect(padX, h * 0.905, cardW, h * 0.065)
      label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.938, h * 0.028, '#1e2422', 700, 'center', cardW * 0.88)
    },
    {
      pxPerMeter: 540,
      maxW: 512,
      maxH: 768,
      lit: false,
      name: 'Toki 2026 turf usage A-board',
      theme: 'jrGreen',
      texts: ['広場のご利用について', 'Plaza Usage Guidelines', 'OSAKA STATION CITY'],
      role: 'info-board',
    },
  )

  const frameColor = 0x1e2024
  const tilt = 0.17 // ~10 degrees lean toward A-frame peak
  for (const a of usageABoards) {
    const baseY = TURF_TOP_Y - 0.004
    const sin = Math.sin(a.yaw)
    const cos = Math.cos(a.yaw)
    // Weighted ballast blocks at floor level (matching nomura_2026_01)
    b.block(a.x, baseY + 0.04, a.z, 0.48, 0.08, 0.34, 0x26292e, steel, a.yaw)
    // Top hinge cap bar
    b.block(a.x, baseY + 1.15, a.z, boardW + 0.08, 0.04, 0.055, frameColor, steel, a.yaw)
    // Four angled tubular black legs + front/back framed graphic panels (separate FrontSide faces!)
    for (const faceDir of [-1, 1]) {
      const fYaw = faceDir > 0 ? a.yaw : a.yaw + pi
      const fSin = Math.sin(fYaw)
      const fCos = Math.cos(fYaw)
      const panelOff = 0.115
      const panelY = baseY + 0.65
      // Backing frame plate
      b.block(
        a.x + fSin * panelOff,
        panelY,
        a.z + fCos * panelOff,
        boardW + 0.05,
        boardH + 0.05,
        0.028,
        frameColor,
        steel,
        fYaw,
        -tilt,
      )
      // Graphic FrontSide face (proud by 0.008 m along tilted normal)
      const nDist = panelOff + 0.022
      b.block(
        a.x + fSin * nDist,
        panelY + 0.004,
        a.z + fCos * nDist,
        boardW,
        boardH,
        1,
        0xffffff,
        mat,
        fYaw,
        -tilt,
        0,
        quad,
      )
      // Side legs of the A-frame
      for (const side of [-1, 1]) {
        const lx = side * (boardW * 0.5 + 0.02)
        const bx = a.x + cos * lx + fSin * 0.21
        const bz = a.z - sin * lx + fCos * 0.21
        const tx = a.x + cos * lx + fSin * 0.015
        const tz = a.z - sin * lx + fCos * 0.015
        b.pipe(bx, baseY, bz, tx, baseY + 1.15, tz, 0.032, frameColor, steel, true)
      }
    }
  }
}

function buildBarDelSoleExtension(b: Batch, flora: ReturnType<typeof greeneryKit>) {
  const rng = random(202612)
  const espresso = 0x3b261b
  const darkWood = 0x5c3923
  const creamLeather = 0xe8d9be
  const burgundy = 0x6f1824
  const bronze = 0x3f332a

  // 1. 2026 Night Kiosk Fascia & Burgundy "Del Sole" Awning (5f_toki_bardelsole_night_terrace_2026.png)
  // Proud of existing kiosk box (x = 11.64 west, z = -19.01 south) with zero z-fighting.
  const fasciaMat = signMaterial(
    'toki-delsole-yellow-fascia-2026',
    4.92,
    0.64,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#fff248')
      g.addColorStop(0.5, '#ffe51c')
      g.addColorStop(1, '#f5c718')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#996c12'
      c.lineWidth = Math.max(4, h * 0.04)
      c.strokeRect(4, 4, w - 8, h - 8)
      // Crisp Italian tricolor accent on right
      const fx = w * 0.81
      const fy = h * 0.24
      const fw = w * 0.032
      const fh = h * 0.52
      c.fillStyle = '#0f8c4c'
      c.fillRect(fx, fy, fw, fh)
      c.fillStyle = '#ffffff'
      c.fillRect(fx + fw, fy, fw, fh)
      c.fillStyle = '#d41d26'
      c.fillRect(fx + fw * 2, fy, fw, fh)
      // Small golden sun emblem on left
      c.fillStyle = '#7d4416'
      c.beginPath()
      c.arc(w * 0.11, h * 0.5, h * 0.16, 0, tau)
      c.fill()
      c.fillStyle = '#ffe51c'
      c.beginPath()
      c.arc(w * 0.11, h * 0.5, h * 0.08, 0, tau)
      c.fill()
      label(c, 'DEL SOLE', w * 0.46, h * 0.53, h * 0.62, '#3d2110', 800, 'center', w * 0.58)
    },
    {
      pxPerMeter: 220,
      lit: true,
      name: 'Bar del Sole 2026 yellow glowing fascia',
      theme: 'osc',
      texts: ['DEL SOLE'],
      role: 'fascia',
    },
  )

  const valanceMat = signMaterial(
    'toki-delsole-burgundy-valance-2026',
    4.94,
    0.26,
    (c, w, h) => {
      c.fillStyle = '#6f1824'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d4a657'
      c.fillRect(0, h - Math.max(3, h * 0.08), w, Math.max(3, h * 0.08))
      for (const u of [0.25, 0.75]) {
        label(c, 'DEL SOLE', w * u, h * 0.5, h * 0.56, '#f4d38c', 700, 'center', w * 0.36)
      }
      // Subtle sun glyph in middle
      c.beginPath()
      c.arc(w * 0.5, h * 0.48, h * 0.24, 0, tau)
      c.strokeStyle = '#f4d38c'
      c.lineWidth = Math.max(2, h * 0.05)
      c.stroke()
    },
    {
      pxPerMeter: 220,
      lit: false,
      name: 'Bar del Sole 2026 burgundy awning valance',
      theme: 'hankyu',
      texts: ['DEL SOLE'],
      role: 'fascia',
    },
  )

  // Glowing yellow fascia overlays on west face (z = -26.47 & -21.53) and south face (z = -18.92)
  b.block(11.58, 21.46, -24.0, 0.06, 0.72, 9.96, bronze, steel)
  for (const s of [-1, 1]) {
    b.wall(11.545, 21.46, -24.0 + s * 2.47, 4.92, 0.64, -pi / 2, fasciaMat)
  }
  b.block(14.13, 21.46, -18.95, 4.98, 0.72, 0.06, bronze, steel)
  b.wall(14.13, 21.46, -18.915, 4.92, 0.64, 0, fasciaMat)

  // Burgundy sloped awning + valance along west face (projecting 0.76 m west)
  b.block(11.24, 20.9, -24.0, 0.82, 0.055, 9.94, burgundy, solid, 0, 0, 0.42)
  b.block(10.87, 20.62, -24.0, 0.036, 0.26, 9.94, burgundy, solid)
  for (const s of [-1, 1]) {
    b.wall(10.848, 20.62, -24.0 + s * 2.47, 4.94, 0.26, -pi / 2, valanceMat)
  }
  // Burgundy sloped awning + valance along south face (projecting 0.76 m south over terrace)
  b.block(14.13, 20.9, -18.6, 4.98, 0.055, 0.82, burgundy, solid, 0, 0.42, 0)
  b.block(14.13, 20.62, -18.23, 4.98, 0.26, 0.036, burgundy, solid)
  b.wall(14.13, 20.62, -18.208, 4.94, 0.26, 0, valanceMat)

  // Outdoor wall-mounted winter display screen on south storefront (5f_toki_bardelsole_night_terrace_2026.png)
  const screenMat = signMaterial(
    'toki-delsole-south-screen-2026',
    1.16,
    0.66,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h)
      g.addColorStop(0, '#eef4fb')
      g.addColorStop(1, '#dce8f6')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#8b1e2c'
      c.fillRect(0, 0, w, h * 0.22)
      label(c, 'CAFFÈ DEL SOLE  ·  WINTER TERRACE', w * 0.5, h * 0.12, h * 0.12, '#fff5d6', 700, 'center', w * 0.92)
      label(c, 'HOT WINE  /  ESPRESSO  /  DOLCE', w * 0.5, h * 0.52, h * 0.14, '#362318', 750, 'center', w * 0.9)
      label(c, '17:00 – 22:00   TOKI-NO-HIROBA 5F', w * 0.5, h * 0.78, h * 0.1, '#5c4b42', 600, 'center', w * 0.9)
    },
    {
      pxPerMeter: 360,
      lit: true,
      name: 'Bar del Sole winter terrace screen',
      theme: 'oscLight',
      texts: ['CAFFÈ DEL SOLE', 'WINTER TERRACE'],
      role: 'menu-screen',
    },
  )
  b.block(13.68, 20.08, -19.16, 1.24, 0.74, 0.06, 0x24262b, steel)
  b.wall(13.68, 20.08, -19.124, 1.16, 0.66, 0, screenMat)

  // 2. 17 Outdoor Terrace Tables & Chairs on Artificial Turf (base seated at TURF_TOP_Y - 0.004)
  const baseY = TURF_TOP_Y - 0.004
  for (const [idx, t] of cafeTables.entries()) {
    if (t.winterDraped) {
      // Cozy Dec 2026 draped square kotatsu-style terrace table + warm festive table lantern
      b.block(t.x, baseY + 0.36, t.z, 0.86, 0.72, 0.86, 0x452d20, solid)
      b.block(t.x, baseY + 0.745, t.z, 0.94, 0.055, 0.94, darkWood, solid)
      // Festive glowing miniature holiday table lamp (5f_toki_bardelsole_night_terrace_2026.png)
      b.block(t.x, baseY + 0.81, t.z, 0.08, 0.075, 0.08, idx % 2 === 0 ? 0xc9252d : 0x8f6438, solid, 0, 0, 0, roundTopGeo)
      b.dot(t.x, baseY + 0.89, t.z, 0.11, 0.13, 0.11, 0xffe29c, glow)
      // Flanking upholstered espresso & cream striped café armchairs (tucked cleanly within table collision depth)
      for (const s of [-1, 1]) {
        const cz = t.z + s * 0.58
        b.block(t.x, baseY + 0.22, cz, 0.46, 0.44, 0.44, espresso, solid)
        b.block(t.x, baseY + 0.46, cz, 0.44, 0.06, 0.42, creamLeather, solid)
        b.block(t.x, baseY + 0.68, cz + s * 0.19, 0.46, 0.42, 0.06, espresso, solid)
        b.block(t.x, baseY + 0.86, cz + s * 0.19, 0.48, 0.09, 0.08, creamLeather, solid)
        for (const bar of [-0.14, 0, 0.14]) {
          b.block(t.x + bar, baseY + 0.66, cz + s * 0.205, 0.045, 0.32, 0.04, creamLeather, solid)
        }
      }
    } else {
      // Classic dark-wood round Italian terrace bistro table + 2 chairs
      b.block(t.x, baseY + 0.74, t.z, 0.84, 0.052, 0.84, darkWood, solid, 0, 0, 0, roundTopGeo)
      b.pipe(t.x, baseY, t.z, t.x, baseY + 0.73, t.z, 0.085, bronze, steel)
      b.block(t.x, baseY + 0.025, t.z, 0.48, 0.05, 0.48, bronze, steel, 0, 0, 0, roundTopGeo)
      // Small warm candle-lantern on every other round table
      if (idx % 2 === 0) {
        b.block(t.x, baseY + 0.82, t.z, 0.09, 0.11, 0.09, 0xffe2a2, glow, 0, 0, 0, roundTopGeo)
      }
      for (const s of [-1, 1]) {
        const cz = t.z + s * 0.56
        b.block(t.x, baseY + 0.45, cz, 0.45, 0.055, 0.42, espresso, solid)
        b.block(t.x, baseY + 0.485, cz, 0.41, 0.032, 0.38, creamLeather, solid)
        b.block(t.x, baseY + 0.76, cz + s * 0.19, 0.45, 0.26, 0.045, espresso, solid)
        for (const dx of [-0.19, 0.19]) {
          for (const dz of [-0.18, 0.18]) {
            const top = s === Math.sign(dz) ? baseY + 0.88 : baseY + 0.45
            b.pipe(t.x + dx, baseY, cz + dz, t.x + dx, top, cz + dz, 0.032, bronze, steel)
          }
        }
      }
    }
  }

  // 3. Uplighted Olive Trees in Vertical Cedar-Slat Planters Framing the Terrace
  const slatColors = [0x9c5f34, 0xaf6f3e, 0x8a512b]
  for (const [idx, p] of cafeOlivePlanters.entries()) {
    const ph = 0.68
    b.block(p.x, baseY + ph / 2, p.z, p.w - 0.04, ph, p.d - 0.04, 0x2d241e, solid)
    // Vertical cedar slats on all 4 faces
    for (let k = -2; k <= 2; k++) {
      const off = k * 0.11
      for (const s of [-1, 1]) {
        b.block(p.x + off, baseY + ph / 2, p.z + s * (p.d * 0.5 - 0.015), 0.082, ph - 0.04, 0.032, slatColors[(k + idx + 6) % 3], solid)
        b.block(p.x + s * (p.w * 0.5 - 0.015), baseY + ph / 2, p.z + off, 0.032, ph - 0.04, 0.082, slatColors[(k + idx + 7) % 3], solid)
      }
    }
    b.block(p.x, baseY + ph + 0.018, p.z, p.w + 0.04, 0.036, p.d + 0.04, bronze, steel)
    b.block(p.x, baseY + ph + 0.02, p.z, p.w - 0.14, 0.018, p.d - 0.14, 0xffdf9a, glow)
    // Silvery-green olive tree crown + warm winter uplight glow (trimmed height clears lamp lanterns & banners)
    const scale = 0.24 + rng() * 0.03
    const yaw = rng() * tau
    b.block(p.x, baseY + ph, p.z, scale * 0.48, scale * 0.72, scale * 0.48, 0x9bb27c, flora.mat, yaw, 0, 0, flora.trees[0])
    b.block(p.x, baseY + ph, p.z, scale * 0.48, scale * 0.72, scale * 0.48, 0xffefbe, flora.lightMat, yaw, 0, 0, flora.lights[0])
  }

  // 4. Low Dark-Bronze Terrace Perimeter Barrier Rails & Posts
  for (const rail of cafeBarriers) {
    const alongZ = rail.d > rail.w
    const len = alongZ ? rail.d : rail.w
    const posts = Math.max(2, Math.round(len / 1.8) + 1)
    for (let i = 0; i < posts; i++) {
      const t = i / (posts - 1) - 0.5
      const px = alongZ ? rail.x : rail.x + t * len
      const pz = alongZ ? rail.z + t * len : rail.z
      b.block(px, baseY + 0.45, pz, 0.055, 0.9, 0.055, bronze, steel)
      b.block(px, baseY + 0.018, pz, 0.12, 0.036, 0.12, bronze, steel)
    }
    for (const h of [0.22, 0.86]) {
      b.block(rail.x, baseY + h, rail.z, alongZ ? 0.045 : len, 0.042, alongZ ? len : 0.045, bronze, steel)
    }
    // Subtle dark smoked-glass infill panels inside barrier
    b.block(rail.x, baseY + 0.54, rail.z, alongZ ? 0.022 : len - 0.06, 0.6, alongZ ? len - 0.06 : 0.022, 0x4b534f, glass)
  }

  // 5. Café Terrace Entrance Menu A-Stand (x = 12.42, z = -3.42, seated on stone apron)
  const menuW = 0.48
  const menuH = 0.76
  const cafeMenuMat = signMaterial(
    'toki-delsole-terrace-menu-2026',
    menuW,
    menuH,
    (c, w, h) => {
      c.fillStyle = '#241b16'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#d9b266'
      c.lineWidth = Math.max(4, w * 0.02)
      c.strokeRect(10, 10, w - 20, h - 20)
      label(c, 'CAFFÈ DEL SOLE', w * 0.5, h * 0.13, h * 0.085, '#ffe078', 800, 'center', w * 0.84)
      label(c, 'OUTDOOR TERRACE', w * 0.5, h * 0.22, h * 0.048, '#e8d7b8', 600, 'center', w * 0.84)
      c.fillStyle = '#d9b266'
      c.fillRect(w * 0.14, h * 0.28, w * 0.72, 3)
      const items = [
        ['Espresso', 'エスプレッソ'],
        ['Caffè Latte', 'カフェラテ'],
        ['Hot Wine', 'ホットワイン'],
        ['Tiramisu', 'ティラミス'],
      ]
      for (let i = 0; i < items.length; i++) {
        const y = h * (0.39 + i * 0.135)
        label(c, items[i][0], w * 0.14, y, h * 0.056, '#fff7e4', 650, 'left', w * 0.72)
        label(c, items[i][1], w * 0.86, y + h * 0.05, h * 0.038, '#d4c3a4', 500, 'right', w * 0.72)
      }
    },
    {
      pxPerMeter: 560,
      maxW: 512,
      maxH: 768,
      lit: false,
      name: 'Bar del Sole terrace menu stand',
      theme: 'daimaru',
      texts: ['CAFFÈ DEL SOLE', 'OUTDOOR TERRACE'],
      role: 'menu-board',
    },
  )
  const mx = 12.42
  const mz = -3.42
  const mYaw = -0.18
  const mCos = Math.cos(mYaw)
  const mSin = Math.sin(mYaw)
  b.block(mx, TOKI_Y + 1.0, mz, menuW + 0.06, 0.036, 0.05, espresso, solid, mYaw)
  for (const s of [-1, 1]) {
    const yaw = s > 0 ? mYaw : mYaw + pi
    const sx = Math.sin(yaw)
    const sz = Math.cos(yaw)
    b.block(mx + sx * 0.09, TOKI_Y + 0.58, mz + sz * 0.09, menuW + 0.05, menuH + 0.05, 0.026, espresso, solid, yaw, -0.16)
    b.block(mx + sx * 0.112, TOKI_Y + 0.584, mz + sz * 0.112, menuW, menuH, 1, 0xffffff, cafeMenuMat, yaw, -0.16, 0, quad)
    for (const side of [-1, 1]) {
      const lx = side * (menuW * 0.5 + 0.018)
      const bx = mx + mCos * lx + sx * 0.18
      const bz = mz - mSin * lx + sz * 0.18
      const tx = mx + mCos * lx + sx * 0.015
      const tz = mz - mSin * lx + sz * 0.015
      b.pipe(bx, TOKI_Y, bz, tx, TOKI_Y + 1.0, tz, 0.028, espresso, solid, true)
    }
  }
}

function buildSouthPromenadeDetails(b: Batch) {
  // 1. Glass guardrails protecting the 3 exposed sides of the west 3F->5F escalator well
  railing(b, southEscalatorWell.x0, TOKI_Y, southEscalatorWell.z0, southEscalatorWell.x0, southEscalatorWell.z1)
  railing(b, southEscalatorWell.x1, TOKI_Y, southEscalatorWell.z0, southEscalatorWell.x1, southEscalatorWell.z1)
  railing(b, southEscalatorWell.x0, TOKI_Y, southEscalatorWell.z1, southEscalatorWell.x1, southEscalatorWell.z1)

  // 2. Overhead "↓ 3F 連絡橋口" hanging sign right above the south-west escalator mouth
  //    (suspended cleanly from the flat y = 24.17 south canopy soffit, zero floating!).
  umedaHangingSign(b, {
    x: -6.0,
    y: 21.35,
    z: 41.2,
    w: 3.6,
    h: 0.68,
    rot: pi,
    theme: 'osc',
    ceilingY: 24.17,
    front: {
      jp: 'JR大阪駅 連絡橋口',
      en: 'JR Osaka Sta. Bridge Gate',
      floor: '3F',
      arrow: 'down',
      badges: ['JR'],
    },
    back: {
      jp: '時空の広場・金時計・銀時計',
      en: 'Toki-no-Hiroba Plaza · Clocks',
      floor: '5F',
      arrow: 'up',
    },
    name: 'Toki 5F south escalator to 3F Bridge Gate',
  })

  // 3. West Railing Illuminated Poster Lightboxes (nomura_2026_05)
  const boxW = 2.66
  const boxH = 1.64
  for (const [idx, box] of westPosterBoxes.entries()) {
    const mat = signMaterial(
      `toki-west-poster-2026-${idx}`,
      boxW,
      boxH,
      (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h)
        g.addColorStop(0, box.palette[0])
        g.addColorStop(0.55, box.palette[1])
        g.addColorStop(1, box.palette[0])
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        // Architectural bokeh / winter light accents
        const r = random(202640 + idx * 17)
        for (let i = 0; i < 42; i++) {
          c.fillStyle = i % 3 === 0 ? 'rgba(255,244,210,0.22)' : 'rgba(220,196,255,0.16)'
          c.beginPath()
          c.arc(r() * w, r() * h, 6 + r() * 26, 0, tau)
          c.fill()
        }
        c.strokeStyle = box.palette[2]
        c.lineWidth = Math.max(4, h * 0.015)
        c.strokeRect(16, 16, w - 32, h - 32)
        label(c, box.titleJp, w * 0.5, h * 0.36, h * 0.16, '#fffdf7', 800, 'center', w * 0.88)
        label(c, box.titleEn, w * 0.5, h * 0.6, h * 0.12, box.palette[2], 700, 'center', w * 0.88)
        label(c, box.sub, w * 0.5, h * 0.8, h * 0.072, '#e8e4ee', 550, 'center', w * 0.88)
      },
      {
        pxPerMeter: 240,
        lit: true,
        name: `Toki west railing poster ${idx + 1}`,
        theme: 'osc',
        texts: [box.titleJp, box.titleEn],
        role: 'poster-lightbox',
      },
    )
    const x = -18.08
    // Grounded dark-steel cabinet base + illuminated front face looking east (+X) into the walkway
    b.block(x, TOKI_Y + 0.24, box.z, 0.24, 0.48, boxW + 0.12, 0x262930, steel)
    b.block(x, TOKI_Y + 0.48 + boxH / 2, box.z, 0.2, boxH + 0.1, boxW + 0.12, 0x2e323a, steel)
    b.wall(x + 0.106, TOKI_Y + 0.48 + boxH / 2, box.z, boxW, boxH, pi / 2, mat)
    b.block(x + 0.09, TOKI_Y + 0.48 + boxH + 0.06, box.z, 0.22, 0.04, boxW + 0.12, 0x9aa2aa, steel)
  }

  // 4. South Daimaru 6F Entrance Directory Totem (nomura_2026_03 right side)
  const ds = southDirectoryStand
  const dirW = 0.66
  const dirH = 1.32
  const dirMat = signMaterial(
    'toki-south-daimaru-dir-2026',
    dirW,
    dirH,
    (c, w, h) => {
      c.fillStyle = '#252326'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#58d8e0'
      c.fillRect(0, 0, w, h * 0.05)
      label(c, 'SOUTH GATE BLDG.', w * 0.5, h * 0.12, h * 0.052, '#f5efe4', 700, 'center', w * 0.9)
      label(c, '大丸梅田店 6F 連絡口', w * 0.5, h * 0.21, h * 0.06, '#a0ffff', 800, 'center', w * 0.9)
      label(c, 'Daimaru Umeda 6F', w * 0.5, h * 0.275, h * 0.036, '#d2dde0', 550, 'center', w * 0.9)
      const rows = [
        ['16F', 'LUCUA SOUTH Dining'],
        ['15F', '太陽の広場  Sun Plaza'],
        ['13F', 'Nintendo / Pokémon'],
        ['10F–15F', 'LUCUA SOUTH'],
        ['6F', '大丸梅田店  Daimaru'],
        ['3F', 'JR大阪駅 連絡橋口'],
      ]
      for (let i = 0; i < rows.length; i++) {
        const y = h * (0.37 + i * 0.095)
        c.fillStyle = i === 3 ? '#c45824' : i === 4 ? '#238c96' : '#3a3840'
        c.fillRect(w * 0.08, y - h * 0.032, w * 0.24, h * 0.062)
        label(c, rows[i][0], w * 0.2, y, h * 0.034, '#ffffff', 750, 'center', w * 0.22)
        label(c, rows[i][1], w * 0.36, y, h * 0.034, '#f3efe6', 600, 'left', w * 0.56)
      }
    },
    {
      pxPerMeter: 420,
      maxW: 512,
      maxH: 1024,
      lit: true,
      name: 'South 5F Daimaru 6F directory stand',
      theme: 'daimaru',
      texts: ['大丸梅田店 6F 連絡口', 'Daimaru Umeda 6F', 'LUCUA SOUTH'],
      role: 'directory',
    },
  )
  b.block(ds.x, TOKI_Y + 0.14, ds.z, ds.w + 0.08, 0.28, ds.d + 0.08, 0x2c2a2e, steel)
  b.block(ds.x, TOKI_Y + ds.h / 2, ds.z, ds.w, ds.h, ds.d * 0.55, 0x252429, steel)
  b.wall(ds.x, TOKI_Y + 0.28 + dirH / 2 + 0.14, ds.z - ds.d * 0.28 - 0.01, dirW, dirH, pi, dirMat)
  b.wall(ds.x, TOKI_Y + 0.28 + dirH / 2 + 0.14, ds.z + ds.d * 0.28 + 0.01, dirW, dirH, 0, dirMat)
}

function buildNorthOvalAndOverlook(b: Batch) {
  // 1. Iconic North Portal Arch Sign: "とき 時空の広場 / Toki-no-hiroba Plaza"
  //    matching 5f_toki_entry_north_facades_2026_01.webp (grounded at x = +-4.45, z = -41.2).
  const portalW = 5.4
  const portalH = 0.84
  const portalY = 21.35
  const portalZ = -41.2

  const portalNorthFace = signMaterial(
    'toki-portal-north-2026',
    portalW,
    portalH,
    (c, w, h) => {
      c.fillStyle = '#f5f3ee'
      c.fillRect(0, 0, w, h)
      // Top & bottom crisp black architectural border bands (5f_toki_entry_north_facades_2026_01.webp)
      c.fillStyle = '#181a1f'
      c.fillRect(0, 0, w, h * 0.1)
      c.fillRect(0, h * 0.9, w, h * 0.1)
      // Ruby furigana "と き" cleanly above "時空"
      label(c, 'と   き', w * 0.44, h * 0.22, h * 0.11, '#1a1c20', 600, 'center')
      label(c, '時空の広場', w * 0.5, h * 0.49, h * 0.36, '#14161a', 800, 'center', w * 0.8)
      label(c, 'Toki-no-hiroba Plaza', w * 0.5, h * 0.77, h * 0.18, '#23262b', 600, 'center', w * 0.8)
    },
    {
      pxPerMeter: 240,
      lit: true,
      name: 'Toki-no-Hiroba north portal sign front',
      theme: 'oscLight',
      texts: ['時空の広場', 'Toki-no-hiroba Plaza'],
      role: 'portal-fascia',
    },
  )

  const portalSouthFace = signMaterial(
    'toki-portal-south-2026',
    portalW,
    portalH,
    (c, w, h) => {
      c.fillStyle = '#252427'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d6b87c'
      c.fillRect(0, 0, w, h * 0.08)
      label(c, '← LUCUA 1100 5F    ·    7F–11F シネマ・風の広場 ↑    ·    LUCUA 5F →', w * 0.5, h * 0.44, h * 0.24, '#f7f4ec', 750, 'center', w * 0.94)
      label(c, 'LUCUA 1100 5F (West)   |   North Gate 7F–11F Escalator   |   LUCUA 5F & Elevators (East)', w * 0.5, h * 0.76, h * 0.145, '#d1cbc0', 550, 'center', w * 0.94)
    },
    {
      pxPerMeter: 240,
      lit: true,
      name: 'Toki-no-Hiroba north portal sign back',
      theme: 'osc',
      texts: ['LUCUA 1100 5F', 'LUCUA 5F'],
      role: 'portal-fascia',
    },
  )

  for (const [px, pz] of northPortalPosts) {
    b.pipe(px, TOKI_Y, pz, px, portalY + 0.42, pz, 0.17, 0xbec4c8, steel)
    b.block(px, TOKI_Y + 0.08, pz, 0.3, 0.16, 0.3, 0x454b52, steel)
  }
  // Full-span structural transom beam tying both columns cleanly (x = +-5.05 -> 10.28 m span)
  b.block(0, portalY + 0.45, portalZ, 10.28, 0.12, 0.18, 0x30343b, steel)
  b.block(0, portalY, portalZ, portalW + 0.12, portalH + 0.08, 0.16, 0x1b1d22, steel)
  b.wall(0, portalY, portalZ - 0.086, portalW, portalH, pi, portalNorthFace)
  b.wall(0, portalY, portalZ + 0.086, portalW, portalH, 0, portalSouthFace)

  // 2. Navy Striped Circular "5F" Escalator Badges (5f_toki_north_5f_7f_escalator_2026_04.webp)
  const badgeSize = 0.46
  const badge5f = signMaterial(
    'toki-navy-5f-badge-2026',
    badgeSize,
    badgeSize,
    (c, w, h) => {
      const r = w * 0.46
      c.clearRect(0, 0, w, h)
      c.save()
      c.beginPath()
      c.arc(w / 2, h / 2, r, 0, tau)
      c.clip()
      c.fillStyle = '#1d4d88'
      c.fillRect(0, 0, w, h)
      // Horizontal lighter-blue architectural louver stripes
      c.fillStyle = 'rgba(130, 186, 240, 0.25)'
      for (let y = 0; y < h; y += Math.max(6, Math.round(h / 18))) {
        c.fillRect(0, y, w, Math.max(2, Math.round(h / 42)))
      }
      c.restore()
      c.beginPath()
      c.arc(w / 2, h / 2, r, 0, tau)
      c.strokeStyle = '#ffffff'
      c.lineWidth = Math.max(4, w * 0.03)
      c.stroke()
      label(c, '5F', w * 0.5, h * 0.52, h * 0.48, '#ffffff', 800, 'center')
    },
    {
      pxPerMeter: 540,
      maxW: 256,
      maxH: 256,
      lit: true,
      name: 'Toki 5F navy escalator floor badge',
      theme: 'osc',
      texts: ['5F'],
      role: 'floor-badge',
    },
  )

  const badgeMounts: readonly [x: number, z: number, yaw: number][] = [
    // Flanking 5F->7F north escalator bottom newels (x = -13.57 +- 1.85, z = -57.85)
    [-15.42, -57.82, 0],
    [-11.72, -57.82, 0],
    // Flanking north 3F->5F escalator landing newels
    [-4.06, -41.52, 0],
    [4.06, -41.52, 0],
    // Flanking south-west 3F->5F escalator landing newels
    [-9.46, 41.65, pi],
    [-2.54, 41.65, pi],
  ]
  for (const [bx, bz, yaw] of badgeMounts) {
    const sx = Math.sin(yaw)
    const sz = Math.cos(yaw)
    b.block(bx, TOKI_Y + 0.62, bz, badgeSize + 0.04, badgeSize + 0.04, 0.04, 0x263242, steel, yaw)
    b.wall(bx + sx * 0.026, TOKI_Y + 0.62, bz + sz * 0.026, badgeSize, badgeSize, yaw, badge5f)
    b.wall(bx - sx * 0.026, TOKI_Y + 0.62, bz - sz * 0.026, badgeSize, badgeSize, yaw + pi, badge5f)
  }

  // 3. Illuminated Glass Shopfront Entries: LUCUA 1100 5F (West) & LUCUA 5F (East)
  for (const [sideKey, cfg] of Object.entries(northShopfrontEntries)) {
    const west = sideKey === 'west'
    const dir = west ? 1 : -1 // inward normal toward plaza center
    const yaw = west ? pi / 2 : -pi / 2
    const fasciaW = cfg.w - 0.36
    const fasciaH = 0.72
    const entryMat = signMaterial(
      `toki-north-entry-${sideKey}-5f`,
      fasciaW,
      fasciaH,
      (c, w, h) => {
        c.fillStyle = '#18191d'
        c.fillRect(0, 0, w, h)
        c.fillStyle = west ? '#d8b47c' : '#e68aa2'
        c.fillRect(0, 0, w, Math.max(4, h * 0.07))
        // Floor circle on left
        const cr = h * 0.3
        const cx = w * 0.1
        const cy = h * 0.53
        c.beginPath()
        c.arc(cx, cy, cr, 0, tau)
        c.fillStyle = '#1d4d88'
        c.fill()
        c.strokeStyle = '#ffffff'
        c.lineWidth = Math.max(3, h * 0.025)
        c.stroke()
        label(c, cfg.floor, cx, cy + h * 0.01, h * 0.32, '#ffffff', 800, 'center')
        label(c, cfg.brand, w * 0.48, h * 0.45, h * 0.42, '#ffffff', 800, 'center', w * 0.6)
        label(
          c,
          west ? 'ルクア イーレ  5F 入口' : 'ルクア  5F 入口',
          w * 0.48,
          h * 0.8,
          h * 0.2,
          '#d8d4cc',
          600,
          'center',
          w * 0.6,
        )
        label(c, 'ENTRANCE', w * 0.89, h * 0.53, h * 0.2, '#e2d8c5', 650, 'center', w * 0.18)
      },
      {
        pxPerMeter: 220,
        lit: true,
        name: `${cfg.brand} 5F north apron entry fascia`,
        theme: 'lucua',
        texts: [cfg.brand, cfg.floor, 'ENTRANCE'],
        role: 'fascia',
      },
    )

    // Warm interior boutique cove glow backing flush against the building glass
    b.block(cfg.x - dir * 0.06, TOKI_Y + 1.55, cfg.z, 0.06, 3.05, cfg.w - 0.5, 0xffe4b2, glow)
    // Dark architectural portal frame + overhead fascia lintel + transom
    b.block(cfg.x + dir * 0.04, TOKI_Y + 3.44, cfg.z, 0.28, 0.82, cfg.w, 0x202126, steel)
    b.wall(cfg.x + dir * 0.19, TOKI_Y + 3.44, cfg.z, fasciaW, fasciaH, yaw, entryMat)
    // Flanking portal pilasters & warm LED vertical door jambs
    for (const s of [-1, 1]) {
      const pz = cfg.z + s * (cfg.w * 0.5 - 0.16)
      b.block(cfg.x + dir * 0.04, TOKI_Y + 1.92, pz, 0.28, 3.84, 0.32, 0x24252a, steel)
      b.block(cfg.x + dir * 0.17, TOKI_Y + 1.55, pz - s * 0.17, 0.04, 2.96, 0.035, 0xffecc4, glow)
    }
    // Sliding automatic glass entrance doors + stainless push bars + horizontal transom rail
    b.block(cfg.x + dir * 0.06, TOKI_Y + 2.94, cfg.z, 0.16, 0.12, cfg.w - 0.64, 0x9fa6ac, steel)
    b.block(cfg.x + dir * 0.05, TOKI_Y + 1.46, cfg.z, 0.05, 2.86, cfg.w - 0.68, 0x9bc2ca, glass)
    for (const dz of [-2.4, -0.8, 0.8, 2.4]) {
      b.block(cfg.x + dir * 0.08, TOKI_Y + 1.46, cfg.z + dz, 0.07, 2.86, 0.065, 0x42464d, steel)
    }
    for (const dz of [-0.42, 0.42]) {
      b.block(cfg.x + dir * 0.11, TOKI_Y + 1.04, cfg.z + dz, 0.04, 0.055, 0.68, 0xcad0d4, steel)
    }
    // Warm recessed ceiling downlight strip & dark welcome threshold mat
    b.block(cfg.x + dir * 0.14, TOKI_Y + 2.98, cfg.z, 0.06, 0.04, cfg.w - 0.72, 0xfff0ce, glow)
    b.block(cfg.x + dir * 0.42, TOKI_Y + 0.009, cfg.z, 0.72, 0.012, 3.4, 0x2b2c31, solid)
  }

  // Cantilevered directional sign off the east atrium pier west face (x = 18.82, z = -63.17)
  // projecting west into the east apron (sign center x = 17.43, bracket anchored at x = 18.82).
  umedaCantileverSign(b, {
    x: 17.43,
    y: 21.1,
    z: -63.17,
    w: 2.3,
    h: 0.56,
    rot: 0,
    mountSide: 1,
    armLength: 0.22,
    theme: 'osc',
    front: {
      jp: '中央エレベーター',
      en: 'Atrium Lift · B2–10F',
      floor: '5F',
      arrow: 'up',
      icons: ['elevator'],
    },
    back: {
      jp: '時空の広場・金時計',
      en: 'Toki-no-Hiroba · Gold Clock',
      floor: '5F',
      arrow: 'up',
    },
    name: 'Toki 5F east apron lift cantilever',
  })

  // 4. Illuminated Track-Diagram Plaques Along East & West Overlook Balustrades (tracks 1-11)
  type PlaqueGroup = {
    readonly trackNums: readonly number[]
    readonly badgeNum: string
    readonly line: JrLineCode
    readonly lineJp: string
    readonly lineEn: string
    readonly destJp: string
    readonly destEn: string
  }
  const groups: readonly PlaqueGroup[] = [
    { trackNums: [1, 2], badgeNum: '1・2', line: 'O', lineJp: '大阪環状線', lineEn: 'Osaka Loop Line', destJp: '西九条・天王寺・京橋方面', destEn: 'Nishikujo · Tennoji · Kyobashi' },
    { trackNums: [3, 4], badgeNum: '3・4', line: 'G', lineJp: 'JR宝塚線・神戸線', lineEn: 'JR Takarazuka / Kobe Line', destJp: '宝塚・三宮・姫路方面', destEn: 'Takarazuka · Sannomiya · Himeji' },
    { trackNums: [5, 6], badgeNum: '5・6', line: 'A', lineJp: 'JR神戸線', lineEn: 'JR Kobe Line', destJp: '尼崎・三宮・姫路方面', destEn: 'Amagasaki · Sannomiya · Himeji' },
    { trackNums: [7, 8], badgeNum: '7・8', line: 'A', lineJp: 'JR京都線', lineEn: 'JR Kyoto Line', destJp: '新大阪・高槻・京都方面', destEn: 'Shin-Osaka · Takatsuki · Kyoto' },
    { trackNums: [9, 10], badgeNum: '9・10', line: 'A', lineJp: 'JR京都線（新快速・特急）', lineEn: 'JR Kyoto Line · Special Rapid', destJp: '新大阪・京都・草津方面', destEn: 'Shin-Osaka · Kyoto · Kusatsu' },
    { trackNums: [11], badgeNum: '11', line: 'A', lineJp: '北陸方面 特急', lineEn: 'Thunderbird Limited Express', destJp: '京都・敦賀方面', destEn: 'Kyoto · Tsuruga' },
  ]

  const plaqueW = 1.06
  const plaqueH = 0.42
  const pitch = -0.62 // ~35.5 deg tilt skyward for comfortable reading while looking down at trains

  for (const grp of groups) {
    const spec = JR_LINES[grp.line]
    const plaqueMat = signMaterial(
      `toki-overlook-tracks-${grp.trackNums.join('-')}`,
      plaqueW,
      plaqueH,
      (c, w, h) => {
        c.fillStyle = '#1b1f26'
        c.fillRect(0, 0, w, h)
        // Official JR line color top bar
        c.fillStyle = spec.band
        c.fillRect(0, 0, w, h * 0.14)
        // Line code badge + platform track number
        drawLineBadge(c, w * 0.11, h * 0.56, h * 0.48, grp.line)
        label(c, grp.badgeNum, w * 0.25, h * 0.46, h * 0.34, '#ffffff', 800, 'center', w * 0.16)
        label(c, '番のりば', w * 0.25, h * 0.78, h * 0.14, '#c8cfd8', 600, 'center', w * 0.16)
        // Divider
        c.fillStyle = '#48505e'
        c.fillRect(w * 0.35, h * 0.24, 2, h * 0.62)
        // Line & destinations
        label(c, grp.lineJp, w * 0.39, h * 0.37, h * 0.22, '#faf8f2', 750, 'left', w * 0.58)
        label(c, grp.destJp, w * 0.39, h * 0.61, h * 0.15, '#e2d7be', 600, 'left', w * 0.58)
        label(c, `${grp.lineEn} · ${grp.destEn}`, w * 0.39, h * 0.82, h * 0.115, '#b8c1ce', 500, 'left', w * 0.58)
      },
      {
        pxPerMeter: 480,
        maxW: 512,
        maxH: 256,
        lit: true,
        name: `Toki 5F overlook track plaque ${grp.badgeNum}`,
        theme: 'jrDark',
        texts: [grp.badgeNum, grp.lineJp, grp.lineEn],
        role: 'track-plaque',
      },
    )

    for (const side of [-1, 1]) {
      const rx = side * 18.22
      const yaw = side > 0 ? -pi / 2 : pi / 2
      // Sample exact elevated track z directly beneath x = +-18.22 from rail.ts
      const zs = grp.trackNums
        .map((n) => tracks.find((t) => t.number === n))
        .filter((t): t is NonNullable<typeof t> => !!t)
        .map((t) => trackAt(t, rx).z)
      if (zs.length === 0) continue
      const pz = Math.max(-39.5, Math.min(39.5, zs.reduce((a, c) => a + c, 0) / zs.length))
      const py = TOKI_Y + 0.94
      // Slim stainless bracket anchored into the glass railing stanchion at x = +-18.43
      b.pipe(side * 18.42, TOKI_Y + 0.86, pz, rx, py - 0.04, pz, 0.036, steelGray, steel)
      // Tilted illuminated plaque housing + FrontSide graphic face (proud along tilted normal!)
      b.block(rx, py, pz, plaqueW + 0.06, plaqueH + 0.05, 0.048, 0x262a33, steel, yaw, pitch)
      const nHoriz = Math.cos(-pitch) * 0.029
      const nVert = Math.sin(-pitch) * 0.029
      b.block(rx - side * nHoriz, py + nVert, pz, plaqueW, plaqueH, 1, 0xffffff, plaqueMat, yaw, pitch, 0, quad)
      // Subtle warm underside glow line illuminating the overlook railing
      b.block(rx, py - 0.04, pz, 0.03, 0.018, plaqueW * 0.86, warm, glow)
    }
  }
}

export function tokiPlaza2026(parent: T.Object3D) {
  const group = new T.Group()
  group.name = 'Toki-no-Hiroba 2026 Nomura Renovation'
  parent.add(group)

  const b = new Batch(group)
  const flora = greeneryKit(group)
  buildTurfZones(b)
  buildSculpturalSeats(b)
  buildNomuraBenches(b)
  buildLampPlanters(b, flora)
  buildUsageABoards(b)
  buildBarDelSoleExtension(b, flora)
  buildSouthPromenadeDetails(b)
  buildNorthOvalAndOverlook(b)
  b.finish(125)
  return group
}
