import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, solid, steel, steelGray, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { bridgeLifts } from '../lifts/bridgeLiftLayout.ts'
import { jrDisplays } from '../signage/jrMediaLayout.ts'
import { ribbedMetal } from './atriumLining.ts'
import {
  bridgeBenches,
  bridgeFareBooths,
  bridgePaidColumns,
  bridgeSouthUnderKiosk,
  bridgeVendingBanks,
  southGateDirectoryPillar,
} from './concourseFacilityLayout.ts'
import {
  JR,
  JR_LINES,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawOperatorBadge,
  drawPictogram,
  jrSplitBoard,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
  type JrLineCode,
} from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const creamStone = 0xe7e2d6
const darkFrame = 0x24272d
const charcoal = 0x1a1d22
const silver = 0xc5cbce
const bronze = 0x3b3532
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.64,
  metalness: 0.06,
  emissive: 0x3b362f,
  emissiveIntensity: 0.24,
})

const clearGlass = new T.MeshStandardMaterial({
  color: 0x9ac0ce,
  transparent: true,
  opacity: 0.14,
  depthWrite: false,
  metalness: 0.42,
  roughness: 0.14,
})

function slattedSoffitMaterial() {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#f2f1ec'
    c.fillRect(0, 0, 512, 512)
    // Fine parallel white aluminum acoustic slats with crisp subtle shadow grooves
    for (let x = 0; x < 512; x += 16) {
      c.fillStyle = '#c9ccd0'
      c.fillRect(x, 0, 2, 512)
      c.fillStyle = '#ffffff'
      c.fillRect(x + 2, 0, 2, 512)
    }
    for (let y = 0; y < 512; y += 128) {
      c.fillStyle = '#b7babf'
      c.fillRect(0, y, 512, 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.42,
    metalness: 0.22,
    emissive: 0x383a3e,
    emissiveIntensity: 0.26,
  })
}

function marbleMaterial() {
  const rng = random(3042)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#ece9e1'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 42; i++) {
      c.strokeStyle = i % 3 === 0 ? '#cbc5b866' : '#dcd7cc55'
      c.lineWidth = 1 + rng() * 3.5
      c.beginPath()
      const y0 = rng() * 512
      c.moveTo(0, y0)
      c.bezierCurveTo(160, y0 + (rng() - 0.5) * 90, 340, y0 + (rng() - 0.5) * 90, 512, y0 + (rng() - 0.5) * 60)
      c.stroke()
    }
    for (let y = 0; y < 512; y += 128) {
      c.fillStyle = '#aba69c'
      c.fillRect(0, y, 512, 2)
    }
    for (let x = 0; x < 512; x += 256) {
      c.fillStyle = '#aba69c'
      c.fillRect(x, 0, 2, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: 0.36, metalness: 0.08, emissive: 0x34322d, emissiveIntensity: 0.22 })
}

function speckledGraniteMaterial() {
  const rng = random(7585)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#7c7b78'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 42000; i++) {
      const k = i % 4
      c.fillStyle = k === 0 ? '#2b2c2e77' : k === 1 ? '#d8d6cf66' : k === 2 ? '#50525566' : '#a8a6a066'
      c.fillRect(rng() * 512, rng() * 512, 1 + rng() * 2.6, 1 + rng() * 2.2)
    }
    for (let y = 0; y < 512; y += 128) {
      c.fillStyle = '#38393c'
      c.fillRect(0, y, 512, 2.5)
    }
    for (let x = 0; x < 512; x += 256) {
      c.fillStyle = '#38393c'
      c.fillRect(x, 0, 2.5, 512)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.54, metalness: 0.08, emissive: 0x262626, emissiveIntensity: 0.2 })
}

// ── 1. 3F Bridge Gate Paid Concourse Ceiling (x∈[6.15, 34.35], z∈[-59.0, 46.2]) ──
function paidCeiling(b: Batch) {
  const soffitMat = slattedSoffitMaterial()
  const yCenter = 17.14
  const thickness = 0.1 // spans y ∈ [17.09, 17.19], cleanly below 5F slats (17.34) & southEntrance (17.22)
  const liftPads = bridgeLifts.map((l) => ({
    x0: l.x - l.shaft.depth / 2 - 0.08,
    x1: l.x + l.shaft.depth / 2 + 0.08,
    z0: l.z - l.shaft.width / 2 - 0.08,
    z1: l.z + l.shaft.width / 2 + 0.08,
  }))

  // Subtract lift apertures and ovalSoffit (x∈[11.0, 19.0], z∈[-59.0, -41.4] at y=16.847)
  // so every ceiling bay meets Bridge Lift collars & Atrium soffit with zero z-fighting.
  const xStops = [6.15, 11.0, 11.48, 14.68, 19.0, 22.8, 26.6, 30.5, 34.35]
  const zStep = 3.5

  for (let zi = 0; zi < 30; zi++) {
    const z0 = -59.0 + zi * zStep
    const z1 = Math.min(46.2, z0 + zStep)
    const cz = (z0 + z1) / 2
    const dz = z1 - z0
    if (dz < 0.2) continue

    for (let xi = 0; xi < xStops.length - 1; xi++) {
      const x0 = xStops[xi]
      const x1 = xStops[xi + 1]
      const cx = (x0 + x1) / 2
      const dx = x1 - x0

      // Leave ovalSoffit (y=16.847) unobstructed across x∈[11.0, 19.0], z∈[-59.0, -41.4]
      if (x0 >= 10.95 && x1 <= 19.05 && z1 <= -41.3) continue

      // Split cleanly around any bridgeLift shaft aperture intersecting this strip
      let segs: [number, number][] = [[z0, z1]]
      for (const pad of liftPads) {
        if (x1 <= pad.x0 || x0 >= pad.x1) continue
        const next: [number, number][] = []
        for (const [a, c] of segs) {
          if (c <= pad.z0 || a >= pad.z1) {
            next.push([a, c])
          } else {
            if (pad.z0 > a + 0.06) next.push([a, pad.z0])
            if (pad.z1 < c - 0.06) next.push([pad.z1, c])
          }
        }
        segs = next
      }

      for (const [a, c] of segs) {
        const len = c - a
        const midZ = (a + c) / 2
        b.block(cx, yCenter, midZ, dx - 0.03, thickness, len - 0.03, 0xf2f1ec, soffitMat)
        // Slim charcoal linear reveal strip separating longitudinal bays
        b.block(x0 + 0.015, yCenter - 0.04, midZ, 0.04, 0.05, len, 0x45494f, steel)
        // Recessed continuous linear LED troughs running cleanly along the concourse
        const isLightLane = xi === 0 || xi === 4 || xi === 6 || (xi === 2 && len > 2.2)
        if (isLightLane && len > 1.2) {
          b.block(cx, yCenter - 0.056, midZ, 0.26, 0.032, len - 0.28, 0x3b4047, steel)
          b.block(cx, yCenter - 0.074, midZ, 0.16, 0.018, len - 0.36, 0xfff8ea, glow)
        }
      }
    }
  }

  // Clean vertical transition bulkhead between ovalSoffit (y=16.847) and the bright east ceiling (y=17.14)
  b.block(19.0, 17.0, -50.2, 0.14, 0.34, 17.6, 0xe4e1d8, stoneMat)
  b.block(15.0, 17.0, -41.4, 8.0, 0.34, 0.14, 0xe4e1d8, stoneMat)

  // Exterior standing-seam zinc roof cap above x∈[18.5, 34.4] so 5F Toki-no-Hiroba east overlook sees a finished roof
  b.block(26.45, 17.32, -6.4, 15.9, 0.16, 105.3, 0x9aa2a8, steel)
  for (let z = -58; z <= 46; z += 4) {
    b.block(26.45, 17.41, z, 15.8, 0.055, 0.08, 0x767e85, steel)
  }
  // Crisp white aluminum perimeter eave fascia along x=34.35, z=-59.0, z=46.2
  b.block(34.35, 17.18, -6.4, 0.22, 0.44, 105.4, 0xe7e5de, steel)
  b.block(20.25, 17.18, -59.0, 28.4, 0.44, 0.22, 0xe7e5de, steel)
  b.block(20.25, 17.18, 46.2, 28.4, 0.44, 0.22, 0xe7e5de, steel)
}

// ── 2. 3F Paid Structural Columns (Cream Stone Upper + Charcoal Platform Bands) ──
function paidColumns(b: Batch) {
  for (const col of bridgePaidColumns) {
    const { x, z, w, d, h } = col
    const line = JR_LINES[col.lineCode]
    // Brushed charcoal kickplate plinth (y=12.00..12.18)
    b.block(x, 12.09, z, w + 0.04, 0.18, d + 0.04, darkFrame, steel)
    // Charcoal architectural lower-mid wrap (y=12.18..14.62)
    b.block(x, 13.4, z, w, 2.44, d, charcoal, steel)
    // Cream stone upper cladding rising flush into the y=17.14 slatted ceiling
    b.block(x, 15.88, z, w, h - 2.62, d, creamStone, stoneMat)
    // Subtle dark panel reveal seams on the stone upper
    for (const sy of [14.64, 15.48, 16.32, 17.06]) {
      b.block(x, sy, z, w + 0.025, 0.024, d + 0.025, 0x5c5c59, steel)
    }

    const panelW = w - 0.1
    const panelH = 2.08
    const panelMat = signMaterial(
      `bridge-col-${col.id}`,
      panelW,
      panelH,
      (c, cw, ch) => {
        c.fillStyle = JR.darkBg
        c.fillRect(0, 0, cw, ch)
        // Top colored line bar + giant bold platform number (matching 3f_bridge_gate_inside_facegate_2026.jpg)
        c.fillStyle = line.bg
        c.fillRect(0, 0, cw, ch * 0.045)
        label(c, col.tracks, cw * 0.5, ch * 0.19, ch * 0.19, '#ffffff', 850, 'center', cw * 0.88)
        label(c, '番のりば / Tracks', cw * 0.5, ch * 0.31, ch * 0.055, '#cfd5de', 600, 'center', cw * 0.86)
        c.fillStyle = '#3b414c'
        c.fillRect(cw * 0.08, ch * 0.36, cw * 0.84, 3)

        drawLineBadge(c, cw * 0.5, ch * 0.455, cw * 0.3, col.lineCode)
        label(c, col.lineJp, cw * 0.5, ch * 0.59, ch * 0.072, '#ffffff', 760, 'center', cw * 0.88)
        label(c, col.destJp, cw * 0.5, ch * 0.675, ch * 0.06, '#e2e6ed', 620, 'center', cw * 0.88)
        label(c, col.destEn, cw * 0.5, ch * 0.745, ch * 0.044, '#bcc3ce', 540, 'center', cw * 0.88)

        if (col.restroomHint) {
          c.fillStyle = '#252b34'
          c.fillRect(cw * 0.08, ch * 0.82, cw * 0.84, ch * 0.13)
          drawPictogram(c, cw * 0.24, ch * 0.885, ch * 0.09, 'restroom', '#ffffff', '#252b34')
          label(c, 'お手洗い →', cw * 0.62, ch * 0.885, ch * 0.052, '#fff8e2', 700, 'center', cw * 0.54)
        } else {
          c.fillStyle = JR.exitBg
          c.fillRect(cw * 0.08, ch * 0.83, cw * 0.84, ch * 0.115)
          label(c, '← 連絡橋出口', cw * 0.5, ch * 0.888, ch * 0.052, JR.exitInk, 760, 'center', cw * 0.78)
        }
      },
      { pxPerMeter: 360, lit: true, name: `3F column ${col.tracks}`, theme: 'jrDark', role: 'column-guide' },
    )

    // Mount on all 4 vertical faces offset 0.025 m proud (zero z-fighting, FrontSide only)
    const ox = w / 2 + 0.025
    const oz = d / 2 + 0.025
    b.wall(x - ox, 13.42, z, panelW, panelH, -pi / 2, panelMat)
    b.wall(x + ox, 13.42, z, panelW, panelH, pi / 2, panelMat)
    b.wall(x, 13.42, z + oz, panelW, panelH, 0, panelMat)
    b.wall(x, 13.42, z - oz, panelW, panelH, pi, panelMat)
  }

  // Clad the existing x=6 steel perimeter posts clear of the Bridge Gate with slim cream stone covers
  for (const z of [-32, -24, -16, 16, 24, 32, 40]) {
    b.block(6, 14.56, z, 0.36, 5.12, 0.44, creamStone, stoneMat)
    b.block(6, 12.14, z, 0.39, 0.28, 0.47, darkFrame, steel)
  }
}

// ── 3. Sky-Blue ICOCA Fare-Adjustment Booth & North-West ICOCA Charge / AED Bay ──
function paidIcocaAndAed(b: Batch) {
  const icocaBannerMat = signMaterial(
    'bridge-icoca-sky-top',
    5.4,
    0.72,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, cw, ch)
      g.addColorStop(0, '#72c9eb')
      g.addColorStop(0.55, '#a8e0f6')
      g.addColorStop(1, '#68bee3')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#0c4f8a'
      c.fillRect(0, ch - 8, cw, 8)
      label(c, 'チャージは、改札を出る前に。', cw * 0.38, ch * 0.48, ch * 0.36, '#0c3b6b', 780, 'center', cw * 0.66)
      // Crisp ICOCA wordmark pill on the right
      c.fillStyle = '#0072bc'
      c.beginPath()
      c.roundRect(cw * 0.74, ch * 0.16, cw * 0.22, ch * 0.66, 14)
      c.fill()
      label(c, 'ICOCA', cw * 0.85, ch * 0.5, ch * 0.42, '#ffffff', 880, 'center', cw * 0.19)
    },
    { pxPerMeter: 260, lit: true, name: '3F ICOCA charge sky banner', theme: 'jrWhite', role: 'fascia' },
  )

  const fareHeaderMat = signMaterial(
    'bridge-icoca-fare-header',
    2.64,
    0.46,
    (c, cw, ch) => {
      c.fillStyle = '#183e75'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#ffd400'
      c.fillRect(0, 0, cw, 10)
      label(c, 'のりこし精算機', cw * 0.5, ch * 0.4, ch * 0.42, '#ffffff', 820, 'center', cw * 0.9)
      label(c, 'Fare Adjustment · IC Charge', cw * 0.5, ch * 0.78, ch * 0.23, '#d7ebff', 600, 'center', cw * 0.9)
    },
    { pxPerMeter: 320, lit: true, name: '3F Fare Adjustment header', theme: 'jrDark', role: 'fascia' },
  )

  const mascotPanelMat = signMaterial(
    'bridge-icoca-mascot-dado',
    2.64,
    0.52,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch)
      g.addColorStop(0, '#c8ecfa')
      g.addColorStop(1, '#8bd3f0')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      // Stylized friendly blue platypus-like ICOCA mascot silhouette
      c.fillStyle = '#1f7ec4'
      c.beginPath()
      c.ellipse(cw * 0.5, ch * 0.68, ch * 0.34, ch * 0.38, 0, 0, pi * 2)
      c.fill()
      c.fillStyle = '#f5b82e'
      c.beginPath()
      c.ellipse(cw * 0.5, ch * 0.62, ch * 0.16, ch * 0.08, 0, 0, pi * 2)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(cw * 0.47, ch * 0.5, ch * 0.04, 0, pi * 2)
      c.arc(cw * 0.53, ch * 0.5, ch * 0.04, 0, pi * 2)
      c.fill()
      label(c, 'ICカード チャージ可', cw * 0.19, ch * 0.52, ch * 0.24, '#0f3d6b', 720, 'center', cw * 0.32)
      label(c, 'IC Card Charge', cw * 0.81, ch * 0.52, ch * 0.22, '#0f3d6b', 640, 'center', cw * 0.32)
    },
    { pxPerMeter: 280, lit: true, name: '3F ICOCA dado graphic', theme: 'jrWhite', role: 'graphic' },
  )

  const aedFaceMat = signMaterial(
    'bridge-paid-aed-cabinet',
    0.54,
    0.72,
    (c, cw, ch) => {
      c.fillStyle = '#f8f8f5'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d32722'
      c.fillRect(0, 0, cw, ch * 0.28)
      label(c, 'AED', cw * 0.5, ch * 0.15, ch * 0.19, '#ffffff', 900, 'center')
      // Green emergency heart icon with lightning bolt
      c.fillStyle = '#0e8d4d'
      c.beginPath()
      c.arc(cw * 0.39, ch * 0.5, cw * 0.16, 0, pi * 2)
      c.arc(cw * 0.61, ch * 0.5, cw * 0.16, 0, pi * 2)
      c.moveTo(cw * 0.24, ch * 0.54)
      c.lineTo(cw * 0.5, ch * 0.74)
      c.lineTo(cw * 0.76, ch * 0.54)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.moveTo(cw * 0.53, ch * 0.43)
      c.lineTo(cw * 0.43, ch * 0.56)
      c.lineTo(cw * 0.5, ch * 0.56)
      c.lineTo(cw * 0.47, ch * 0.68)
      c.lineTo(cw * 0.58, ch * 0.54)
      c.lineTo(cw * 0.51, ch * 0.54)
      c.closePath()
      c.fill()
      label(c, '自動体外式除細動器', cw * 0.5, ch * 0.85, ch * 0.068, '#1a1e24', 760, 'center', cw * 0.9)
      label(c, 'EMERGENCY AED', cw * 0.5, ch * 0.93, ch * 0.055, '#c5221f', 700, 'center', cw * 0.9)
    },
    { pxPerMeter: 420, lit: true, name: '3F Paid AED cabinet', theme: 'alert', role: 'facility' },
  )

  for (const booth of bridgeFareBooths) {
    const { x, y, z, w, d, h, kind } = booth
    const frontX = x + w / 2 // faces East (+X) into the paid concourse
    // Sky-blue ICOCA surround enclosure
    b.block(x, y + h / 2, z, w - 0.06, h, d, 0x8cd4f0, stoneMat)
    b.block(x, y + 0.1, z, w, 0.2, d + 0.02, 0x2c343d, steel)
    b.block(x, y + h + 0.04, z, w + 0.04, 0.08, d + 0.04, 0x28384a, steel)
    // Upper continuous sky-blue ICOCA banner across the full booth face
    b.wall(frontX + 0.015, y + h - 0.38, z, d - 0.16, 0.68, pi / 2, icocaBannerMat)

    // Recessed fare-adjustment machine niche (strictly non-coplanar stepped X planes)
    const machineCount = 2
    const nicheCenterZ = kind === 'icocaChargeAed' ? z - 0.58 : z
    b.block(frontX - 0.13, y + 1.18, nicheCenterZ, 0.22, 1.98, 2.74, 0x1e2c3e, steel)
    b.wall(frontX + 0.025, y + 2.02, nicheCenterZ, 2.64, 0.46, pi / 2, fareHeaderMat)
    b.wall(frontX + 0.025, y + 0.32, nicheCenterZ, 2.64, 0.48, pi / 2, mascotPanelMat)

    for (let i = 0; i < machineCount; i++) {
      const mz = nicheCenterZ + (i - 0.5) * 1.18
      b.block(frontX - 0.13, y + 1.16, mz, 0.26, 1.16, 0.98, 0x1c3d6e, steel)
      b.block(frontX - 0.11, y + 1.68, mz, 0.28, 0.16, 1.0, 0xf2c822, solid)
      b.block(frontX + 0.025, y + 1.32, mz, 0.02, 0.42, 0.58, 0xd4f1ff, glow)
      b.block(frontX + 0.05, y + 0.96, mz, 0.08, 0.1, 0.68, silver, steel)
      b.block(frontX + 0.025, y + 1.12, mz + 0.32, 0.02, 0.12, 0.14, 0x45c8ff, glow)
    }

    if (kind === 'icocaChargeAed') {
      // Dedicated red-and-white AED cabinet on the south flank (closest to the Bridge Gate!)
      const aedZ = z + 1.56
      b.block(frontX + 0.02, y + 1.38, aedZ, 0.24, 0.84, 0.64, 0xd8322b, steel)
      b.wall(frontX + 0.15, y + 1.38, aedZ, 0.54, 0.72, pi / 2, aedFaceMat)
      b.block(frontX + 0.06, y + 1.88, aedZ, 0.12, 0.12, 0.12, 0xff5a50, glow)
    } else {
      // Flanking ICOCA poster / station-fare chart panels on south-west booth wings
      for (const s of sides) {
        const pz = z + s * 2.02
        b.block(frontX - 0.01, y + 1.36, pz, 0.06, 1.48, 0.96, 0x1c3f6e, steel)
        b.block(frontX + 0.025, y + 1.36, pz, 0.02, 1.36, 0.84, 0xe8f6ff, glow)
      }
    }
  }
}

// ── 4. CURICO Vending Machines & Paid / Public Benches ──
function curicoAndBenches(b: Batch) {
  const curicoFace = signMaterial(
    'jr-curico-vending-face',
    0.96,
    1.76,
    (c, cw, ch) => {
      c.fillStyle = '#f4f6f8'
      c.fillRect(0, 0, cw, ch)
      // Iconic JR West Daily Service Net blue CURICO top bar
      c.fillStyle = '#0c5da8'
      c.fillRect(0, 0, cw, ch * 0.14)
      label(c, 'CURICO', cw * 0.5, ch * 0.075, ch * 0.078, '#ffffff', 860, 'center')
      // Lit multi-row beverage showcase window
      c.fillStyle = '#dff1fb'
      c.fillRect(cw * 0.07, ch * 0.17, cw * 0.86, ch * 0.44)
      const colors = ['#2b8c4e', '#e34234', '#f2a81d', '#1c72b8', '#6a4632', '#90c8e8', '#c63b64']
      for (let r = 0; r < 3; r++) {
        const sy = ch * (0.28 + r * 0.13)
        c.fillStyle = '#b4c2cc'
        c.fillRect(cw * 0.08, sy, cw * 0.84, 4)
        for (let col = 0; col < 7; col++) {
          c.fillStyle = colors[(r * 3 + col) % colors.length]
          c.fillRect(cw * (0.1 + col * 0.115), sy - ch * 0.085, cw * 0.08, ch * 0.08)
        }
      }
      // Selection buttons & ICOCA touch reader
      c.fillStyle = '#25313e'
      c.fillRect(cw * 0.08, ch * 0.64, cw * 0.52, ch * 0.14)
      c.fillStyle = '#48c5f0'
      c.fillRect(cw * 0.64, ch * 0.64, cw * 0.28, ch * 0.14)
      label(c, 'ICOCA', cw * 0.78, ch * 0.71, ch * 0.044, '#0c2742', 800, 'center')
      // Pickup flap at bottom
      c.fillStyle = '#2d333b'
      c.fillRect(cw * 0.12, ch * 0.82, cw * 0.76, ch * 0.12)
    },
    { pxPerMeter: 320, lit: true, name: 'JR West CURICO vending', theme: 'jrWhite', role: 'vending' },
  )

  for (const bank of bridgeVendingBanks) {
    const yaw = bank.face === 'east' ? pi / 2 : bank.face === 'west' ? -pi / 2 : 0
    const isEW = bank.face === 'east' || bank.face === 'west'
    const span = isEW ? bank.d : bank.w
    const depth = isEW ? bank.w : bank.d
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    const machineW = (span - 0.24) / bank.count

    // Backing surround frame
    b.block(bank.x, bank.y + bank.h / 2, bank.z, bank.w, bank.h, bank.d, bank.kind === 'marbleBay' ? 0xd9d5cb : 0x2f3b47, steel)
    for (let i = 0; i < bank.count; i++) {
      const offset = -span / 2 + 0.12 + (i + 0.5) * machineW
      const mx = bank.x + offset * cos
      const mz = bank.z - offset * sin
      const fx = mx + sin * (depth / 2 + 0.018)
      const fz = mz + cos * (depth / 2 + 0.018)
      b.wall(fx, bank.y + bank.h * 0.5, fz, Math.min(0.96, machineW - 0.08), bank.h - 0.14, yaw, curicoFace)
    }
  }

  // Waiting benches (paid wood-slat benches + unpaid North-South Bridge west white benches)
  for (const bench of bridgeBenches) {
    const seatColor = bench.style === 'white' ? 0xf0eee8 : 0x9d734c
    const backColor = bench.style === 'white' ? 0xe5e3dc : 0x8c6340
    if (bench.face === 'double') {
      // Double-sided concourse waiting bench along x=13.1
      b.block(bench.x, bench.y + 0.43, bench.z, bench.w - 0.08, 0.075, bench.d - 0.1, seatColor)
      b.block(bench.x, bench.y + 0.72, bench.z, 0.1, 0.46, bench.d - 0.12, backColor)
      for (const dz of [-bench.d * 0.36, 0, bench.d * 0.36]) {
        b.block(bench.x, bench.y + 0.21, bench.z + dz, bench.w - 0.22, 0.42, 0.08, darkFrame, steel)
        b.block(bench.x, bench.y + 0.56, bench.z + dz, bench.w - 0.1, 0.045, 0.055, silver, steel)
      }
      continue
    }
    const signX = bench.face === 'east' ? 1 : -1
    b.block(bench.x, bench.y + 0.43, bench.z, bench.w - 0.1, 0.075, bench.d - 0.1, seatColor)
    b.block(bench.x - signX * (bench.w / 2 - 0.11), bench.y + 0.71, bench.z, 0.075, 0.38, bench.d - 0.1, backColor)
    for (const dz of [-bench.d * 0.38, 0, bench.d * 0.38]) {
      b.block(bench.x, bench.y + 0.21, bench.z + dz, bench.w - 0.18, 0.42, 0.075, darkFrame, steel)
    }
    for (const s of sides) {
      b.block(bench.x, bench.y + 0.56, bench.z + s * (bench.d / 2 - 0.08), bench.w - 0.14, 0.045, 0.055, silver, steel)
    }
  }
}

// ── 5. East-Edge (x=34.0) Full-Height Glass Platform-Overlook Frames & Track Plaques ──
function eastPlatformOverlook(b: Batch) {
  const xGlass = 34.08
  // Clear all 6 escalator throats, DELI CAFE Express (z∈[-32.55,-21.55]) & iicot (z∈[25.15,33.35])
  const spans: readonly [number, number][] = [
    [-58.9, -54.82],
    [-51.28, -37.21],
    [-33.67, -32.55],
    [-21.55, -18.19],
    [-14.65, 0.69],
    [4.23, 18.2],
    [21.74, 25.15],
    [33.35, 37.84],
    [41.38, 46.0],
  ]

  for (const [z0, z1] of spans) {
    const len = z1 - z0
    if (len < 0.3) continue
    const cz = (z0 + z1) / 2
    b.block(xGlass, 14.58, cz, 0.04, 5.02, len - 0.04, 0x9ac0ce, clearGlass)
    for (const hy of [13.18, 15.66, 17.04]) {
      b.block(xGlass, hy, cz, 0.09, 0.075, len, silver, steel)
    }
    const bays = Math.max(1, Math.round(len / 2.35))
    for (let i = 0; i <= bays; i++) {
      const mz = z0 + (len * i) / bays
      b.block(xGlass, 14.58, mz, 0.09, 5.06, 0.072, silver, steel)
    }
  }

  // Illuminated JR West overhead track plaques above all 6 escalator throats (facing West into concourse)
  const mouths: readonly [z: number, num: string, code: JrLineCode, jp: string, en: string][] = [
    [-53.05, '11', 'A', '特急サンダーバード', 'Platform 11 · Thunderbird'],
    [-35.44, '9・10', 'A', 'JR京都線（新大阪・京都）', 'Platforms 9 & 10 · JR Kyoto Line'],
    [-16.42, '7・8', 'A', 'JR京都線（高槻・京都）', 'Platforms 7 & 8 · JR Kyoto Line'],
    [2.46, '5・6', 'A', 'JR神戸線（三ノ宮・姫路）', 'Platforms 5 & 6 · JR Kobe Line'],
    [19.97, '3・4', 'G', 'JR宝塚線（宝塚・篠山口）', 'Platforms 3 & 4 · JR Takarazuka Line'],
    [39.61, '1・2', 'O', '大阪環状線（京橋・天王寺）', 'Platforms 1 & 2 · Osaka Loop Line'],
  ]
  for (const [z, num, code, jp, en] of mouths) {
    const line = JR_LINES[code]
    const w = 3.6
    const h = 0.64
    const mat = signMaterial(
      `east-overlook-track-${num}`,
      w,
      h,
      (c, cw, ch) => {
        c.fillStyle = JR.darkBg
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = line.bg
        c.fillRect(0, 0, cw * 0.24, ch)
        label(c, num, cw * 0.12, ch * 0.52, ch * (num.length > 2 ? 0.48 : 0.6), line.fg, 860, 'center', cw * 0.21)
        drawLineBadge(c, cw * 0.31, ch * 0.5, ch * 0.56, code)
        label(c, jp, cw * 0.38, ch * 0.36, ch * 0.35, '#ffffff', 760, 'left', cw * 0.58)
        label(c, en, cw * 0.38, ch * 0.74, ch * 0.22, '#cfd5de', 560, 'left', cw * 0.58)
      },
      { pxPerMeter: 320, lit: true, name: `3F East track plaque ${num}`, theme: 'jrDark', role: 'track-plaque' },
    )
    b.block(33.94, 15.9, z, 0.12, h + 0.08, w + 0.08, darkFrame, steel)
    b.wall(33.86, 15.9, z, w, h, -pi / 2, mat)
    for (const s of sides) {
      b.block(33.94, 16.66, z + s * 1.45, 0.045, 0.88, 0.045, 0x4a4f57, steel)
    }
  }

  // Compact windowsill railway overlook guide plaques along the open central viewing bays
  const overlookMat = signMaterial(
    'east-overlook-1-11-guide',
    1.52,
    0.34,
    (c, cw, ch) => {
      c.fillStyle = '#1b2026'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#0072bc'
      c.fillRect(0, 0, cw, 6)
      label(c, '1–11番線 ホーム展望 · 京都・新大阪方面', cw * 0.5, ch * 0.38, ch * 0.28, '#ffffff', 740, 'center', cw * 0.92)
      label(c, 'Platforms 1–11 Overlook · Toward Shin-Osaka & Kyoto', cw * 0.5, ch * 0.76, ch * 0.2, '#cfd6df', 540, 'center', cw * 0.92)
    },
    { pxPerMeter: 360, lit: true, name: '3F East 1-11 overlook plaque', theme: 'jrDark', role: 'plaque' },
  )
  for (const z of [-6.8, 11.2]) {
    b.block(33.98, 13.26, z, 0.05, 0.38, 1.58, darkFrame, steel)
    b.wall(33.94, 13.26, z, 1.52, 0.34, -pi / 2, overlookMat)
  }
}

// ── 6. 3F North-South Bridge Hanging Signs (Dual FrontSide, ZERO DoubleSide!) ──
function nsBridgeHangingSigns(b: Batch) {
  // 1) North junction spacious 2-tier hanging sign directly above OSC 3F Info Counter
  // (3f_ns_bridge_north_sign_osc_info_09.webp; w=7.4 m so every bilingual label has generous breathing room).
  const northW = 7.4
  const northH = 1.06
  const northFront = signMaterial(
    'ns-bridge-north-jct-nb',
    northW,
    northH,
    (c, cw, ch) => {
      const splitY = ch * 0.54
      // Top-left yellow: Umekita Park
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, cw * 0.24, splitY)
      drawArrow(c, cw * 0.036, splitY * 0.5, splitY * 0.58, 'left', JR.exitInk)
      label(c, 'うめきた公園方面', cw * 0.072, splitY * 0.37, splitY * 0.34, JR.exitInk, 820, 'left', cw * 0.16)
      label(c, 'For Umekita Park', cw * 0.072, splitY * 0.74, splitY * 0.22, '#24272d', 600, 'left', cw * 0.16)
      // Top center-left white: LUCUA / LUCUA 1100 + Restrooms
      c.fillStyle = '#f5f6f8'
      c.fillRect(cw * 0.24, 0, cw * 0.3, splitY)
      c.fillStyle = '#181b20'
      c.fillRect(cw * 0.24 - 2, 0, 4, splitY)
      drawArrow(c, cw * 0.274, splitY * 0.5, splitY * 0.58, 'up', JR.exitInk)
      label(c, 'ルクア · ルクア イーレ', cw * 0.308, splitY * 0.37, splitY * 0.34, '#14171c', 800, 'left', cw * 0.18)
      label(c, 'LUCUA · LUCUA 1100', cw * 0.308, splitY * 0.74, splitY * 0.22, '#343a44', 580, 'left', cw * 0.18)
      drawPictogram(c, cw * 0.512, splitY * 0.5, splitY * 0.58, 'restroom', '#14171c', '#f5f6f8')
      // Top center-right yellow: North Central Exit (2F)
      c.fillStyle = JR.exitBg
      c.fillRect(cw * 0.54, 0, cw * 0.27, splitY)
      c.fillStyle = '#181b20'
      c.fillRect(cw * 0.54 - 2, 0, 4, splitY)
      drawArrow(c, cw * 0.574, splitY * 0.5, splitY * 0.58, 'up', JR.exitInk)
      label(c, '中央北口 (2F)', cw * 0.608, splitY * 0.37, splitY * 0.36, JR.exitInk, 820, 'left', cw * 0.19)
      label(c, 'North Central Exit', cw * 0.608, splitY * 0.74, splitY * 0.22, '#24272d', 600, 'left', cw * 0.19)
      // Top far-right white: Information & Lockers
      c.fillStyle = '#f5f6f8'
      c.fillRect(cw * 0.81, 0, cw * 0.19, splitY)
      c.fillStyle = '#181b20'
      c.fillRect(cw * 0.81 - 2, 0, 4, splitY)
      drawPictogram(c, cw * 0.848, splitY * 0.5, splitY * 0.56, 'info', '#14171c', '#f5f6f8')
      label(c, '案内所', cw * 0.88, splitY * 0.37, splitY * 0.34, '#14171c', 800, 'left', cw * 0.085)
      label(c, 'Info', cw * 0.88, splitY * 0.74, splitY * 0.22, '#343a44', 600, 'left', cw * 0.085)
      drawArrow(c, cw * 0.972, splitY * 0.5, splitY * 0.52, 'upRight', JR.exitInk)

      // Bottom dark transit row: Umekita Gate, Osaka Higashi Line, Midosuji Line, Hankyu, Toki-no-Hiroba
      c.fillStyle = JR.darkBg
      c.fillRect(0, splitY, cw, ch - splitY)
      const rowH = ch - splitY
      const rowY = splitY + rowH * 0.5
      drawArrow(c, cw * 0.036, rowY, rowH * 0.62, 'up', '#ffffff')
      drawOperatorBadge(c, cw * 0.082, rowY, rowH * 0.58, 'JR')
      drawOperatorBadge(c, cw * 0.122, rowY, rowH * 0.58, 'F')
      label(c, 'うめきた地下口 (B1) · おおさか東線', cw * 0.155, rowY - rowH * 0.16, rowH * 0.34, '#ffffff', 760, 'left', cw * 0.34)
      label(c, 'Umekita Underground Gate · Osaka Higashi Line', cw * 0.155, rowY + rowH * 0.23, rowH * 0.22, '#cfd6df', 540, 'left', cw * 0.34)
      c.fillStyle = '#4a505c'
      c.fillRect(cw * 0.51, splitY + rowH * 0.14, 3, rowH * 0.72)
      drawOperatorBadge(c, cw * 0.548, rowY, rowH * 0.58, 'M16')
      drawOperatorBadge(c, cw * 0.588, rowY, rowH * 0.58, 'HK')
      label(c, '御堂筋線 · 阪急電車 · 時空の広場 (5F)', cw * 0.622, rowY - rowH * 0.16, rowH * 0.34, '#ffffff', 760, 'left', cw * 0.36)
      label(c, 'Midosuji Line · Hankyu · Toki-no-Hiroba Plaza', cw * 0.622, rowY + rowH * 0.23, rowH * 0.22, '#cfd6df', 540, 'left', cw * 0.36)
    },
    { pxPerMeter: 210, maxW: 1536, lit: true, name: '3F Bridge north junction northbound', theme: 'jrDark', role: 'umeda-wayfinding' },
  )
  const northBack = jrSplitBoard(
    'ns-bridge-north-jct-sb',
    northW,
    northH,
    [
      { tone: 'dark', weight: 1.4, arrow: 'up', badges: ['JR'], jp: 'JR大阪駅 連絡橋口', en: 'JR Osaka Sta. (Bridge Gate)' },
      { tone: 'transfer', weight: 1.5, arrow: 'up', jp: 'サウスゲートビル・大丸梅田', en: 'South Gate Bldg. · Daimaru Umeda' },
      { tone: 'exit', weight: 1.1, arrow: 'up', floor: '1F', jp: '中央南口方面', en: 'For South Central Exit' },
    ],
    '3F Bridge north junction southbound',
  )
  // Placed at z=-64.2 (under ovalSoffit y=16.847 across full width, cleanly 0.17 m above oscInfoDesk cap)
  placeDualHanging(b, -6.2, 15.36, -64.2, northW, northH, 16.84, northFront, northBack)

  // 2) North corridor directional sign (z = -26.0, x = -4.2)
  umedaHangingSign(b, {
    x: -4.2,
    y: 15.22,
    z: -26.0,
    w: 5.0,
    h: 0.84,
    rot: pi,
    ceilingY: 17.2,
    theme: 'jrDark',
    front: {
      jp: 'JR線のりば（連絡橋口） · サウスゲートビル',
      en: 'JR Lines (Bridge Gate) · South Gate Bldg.',
      arrow: 'upRight',
      arrowSide: 'right',
      badges: ['JR'],
    },
    back: {
      jp: 'ルクア・ルクア イーレ · 時空の広場 · うめきた公園',
      en: 'LUCUA · LUCUA 1100 · Toki-no-Hiroba · Umekita Park',
      arrow: 'up',
      theme: 'osc',
    },
    name: '3F Bridge north mid sign',
  })

  // 3) Bridge Gate North Banner (3f_ns_bridge_north_gate_sign_07.webp)
  umedaHangingSign(b, {
    x: 2.8,
    y: 15.18,
    z: -9.5,
    w: 4.2,
    h: 0.72,
    rot: pi,
    ceilingY: 17.2,
    theme: 'jrDark',
    front: {
      jp: 'JR線のりば（連絡橋口）',
      en: 'JR Lines (Bridge Gate)',
      arrow: 'right',
      arrowSide: 'right',
      icons: ['train'],
    },
    back: {
      jp: 'JR大阪駅 連絡橋口',
      en: 'JR Osaka Sta. (Bridge Gate)',
      arrow: 'left',
      arrowSide: 'left',
      icons: ['train'],
    },
    name: '3F Bridge Gate north banner',
  })

  // 4) Bridge Gate South Banner (3f_ns_bridge_gate_sign_south_01.webp)
  umedaHangingSign(b, {
    x: 2.8,
    y: 15.18,
    z: 11.5,
    w: 4.2,
    h: 0.72,
    rot: 0,
    ceilingY: 17.2,
    theme: 'jrDark',
    front: {
      jp: 'JR大阪駅 連絡橋口',
      en: 'JR Osaka Sta. (Bridge Gate)',
      arrow: 'left',
      arrowSide: 'left',
      icons: ['train'],
    },
    back: {
      jp: 'サウスゲートビル・大丸梅田店',
      en: 'South Gate Bldg. · Daimaru Umeda',
      arrow: 'up',
      theme: 'oscLight',
    },
    name: '3F Bridge Gate south banner',
  })

  // 5) Mid-South Corridor Sign (z = 26.0, x = -4.2)
  umedaHangingSign(b, {
    x: -4.2,
    y: 15.22,
    z: 26.0,
    w: 5.2,
    h: 0.84,
    rot: pi,
    ceilingY: 17.2,
    theme: 'oscLight',
    front: {
      jp: 'サウスゲートビル · 大丸梅田 · ホテルグランヴィア大阪',
      en: 'South Gate Bldg. · Daimaru · Hotel Granvia Osaka',
      arrow: 'up',
    },
    back: {
      jp: 'JR連絡橋口 · 時空の広場 · ルクア・ルクア イーレ',
      en: 'JR Bridge Gate · Toki-no-Hiroba · LUCUA / 1100',
      arrow: 'up',
      badges: ['JR'],
      theme: 'jrDark',
    },
    name: '3F Bridge south mid sign',
  })

  // 6) Iconic South End 2-Tier Main Directional Sign (3f_ns_bridge_south_lightbox_wall_03.webp)
  // Shifted east to x=+1.0, z=57.2, w=6.2 (x∈[-2.1, +4.1]) so it clears the 3F->5F south escalator (x=-2.46).
  const southMainW = 6.2
  const southMainH = 0.96
  const southMainSB = signMaterial(
    'ns-bridge-south-main-sb',
    southMainW,
    southMainH,
    (c, cw, ch) => {
      const splitY = ch * 0.56
      // Top-left yellow: Central South Exit (1F)
      c.fillStyle = JR.exitBg
      c.fillRect(0, 0, cw * 0.44, splitY)
      drawArrow(c, cw * 0.048, splitY * 0.5, splitY * 0.64, 'up', JR.exitInk)
      label(c, '中央南口 (1F)', cw * 0.095, splitY * 0.38, splitY * 0.42, JR.exitInk, 820, 'left', cw * 0.33)
      label(c, 'South Central Exit', cw * 0.095, splitY * 0.76, splitY * 0.24, '#24272d', 600, 'left', cw * 0.33)
      // Top-right white: South Gate Bldg / Daimaru / Hotel Granvia / JP Tower Osaka
      c.fillStyle = '#f5f6f8'
      c.fillRect(cw * 0.44, 0, cw * 0.56, splitY)
      drawArrow(c, cw * 0.485, splitY * 0.5, splitY * 0.64, 'up', JR.exitInk)
      label(c, '大丸梅田店 · ホテルグランヴィア大阪', cw * 0.53, splitY * 0.35, splitY * 0.32, '#14171c', 780, 'left', cw * 0.45)
      label(c, 'Daimaru Umeda · Hotel Granvia · JP TOWER OSAKA', cw * 0.53, splitY * 0.74, splitY * 0.22, '#343a44', 560, 'left', cw * 0.45)
      // Bottom dark transit transfer row
      c.fillStyle = JR.darkBg
      c.fillRect(0, splitY, cw, ch - splitY)
      const rowY = splitY + (ch - splitY) * 0.5
      const rowH = ch - splitY
      drawArrow(c, cw * 0.04, rowY, rowH * 0.66, 'up', '#ffffff')
      const items: [string, string, 'HS' | 'Y11' | 'T20' | 'H44' | 'BUS'][] = [
        ['阪神電車', 'Hanshin', 'HS'],
        ['四つ橋線', 'Yotsubashi', 'Y11'],
        ['谷町線', 'Tanimachi', 'T20'],
        ['JR北新地駅', 'Kitashinchi', 'H44'],
        ['大阪駅前バス', 'Bus Terminal', 'BUS'],
      ]
      for (let i = 0; i < items.length; i++) {
        const ix = cw * (0.09 + i * 0.182)
        drawOperatorBadge(c, ix + rowH * 0.3, rowY, rowH * 0.58, items[i][2])
        label(c, items[i][0], ix + rowH * 0.68, rowY - rowH * 0.16, rowH * 0.32, '#ffffff', 720, 'left', cw * 0.13)
        label(c, items[i][1], ix + rowH * 0.68, rowY + rowH * 0.22, rowH * 0.21, '#cfd6df', 540, 'left', cw * 0.13)
      }
    },
    { pxPerMeter: 240, maxW: 1536, lit: true, name: '3F South end main southbound sign', theme: 'jrDark', role: 'umeda-wayfinding' },
  )
  const southMainNB = jrSplitBoard(
    'ns-bridge-south-main-nb',
    southMainW,
    southMainH,
    [
      { tone: 'exit', weight: 1.2, arrow: 'up', jp: 'うめきた公園・中央北口', en: 'Umekita Park · North Central Exit' },
      { tone: 'transfer', weight: 1.35, arrow: 'up', jp: 'ノースゲートビル・ルクア・時空の広場', en: 'North Gate · LUCUA · Toki-no-Hiroba' },
      { tone: 'dark', weight: 1.15, arrow: 'upRight', arrowSide: 'right', badges: ['JR'], jp: 'JR大阪駅 連絡橋口', en: 'JR Osaka Sta. (Bridge Gate)' },
    ],
    '3F South end main northbound sign',
  )
  placeDualHanging(b, 1.0, 15.22, 57.2, southMainW, southMainH, 17.12, southMainNB, southMainSB)
}

function placeDualHanging(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  ceilingY: number,
  southFacingMat: T.MeshBasicMaterial,
  northFacingMat: T.MeshBasicMaterial,
) {
  const depth = 0.14
  b.block(x, y, z, w + 0.1, h + 0.08, depth, darkFrame, steel)
  b.wall(x, y, z + depth / 2 + 0.015, w, h, 0, southFacingMat)
  b.wall(x, y, z - depth / 2 - 0.015, w, h, pi, northFacingMat)
  const rodH = Math.max(0.2, ceilingY - (y + h / 2 + 0.04))
  for (const s of sides) {
    b.block(x + s * (w * 0.36), y + h / 2 + 0.04 + rodH / 2, z, 0.05, rodH, 0.05, 0x4d525a, steel)
  }
}

// ── 7. North-South Bridge Architecture: Under-Escalator Kiosk, Marble Wall, Fire Hydrants & West Windows ──
function nsBridgeDetails(b: Batch) {
  // Full-height west curtain-wall mullions along x=-12.02 (z∈[-49.2, 41.0]) matching real photos
  b.block(-12.02, 14.58, -4.1, 0.04, 5.04, 90.2, 0x9ac0ce, clearGlass)
  for (const hy of [13.2, 15.55, 17.08]) {
    b.block(-12.02, hy, -4.1, 0.09, 0.075, 90.2, silver, steel)
  }
  for (let z = -49.0; z <= 41.0; z += 2.5) {
    b.block(-12.02, 14.58, z, 0.09, 5.08, 0.072, silver, steel)
  }

  // South under-escalator white enclosure + embedded touchscreen kiosk + dual LCDs + recycling unit
  const uk = bridgeSouthUnderKiosk
  const faceX = uk.x + uk.w / 2 // -2.90, facing East (+X) into the bridge walkway
  b.block(uk.x, uk.y + uk.h / 2, uk.z, uk.w - 0.06, uk.h, uk.d, 0xefede7, stoneMat)
  b.block(uk.x, uk.y + 0.1, uk.z, uk.w, 0.2, uk.d + 0.04, darkFrame, steel)
  // Smooth protruding curved white canopy fascia above the kiosk bay (3f_ns_bridge_south_corridor_02.webp)
  b.block(uk.x + 0.12, uk.y + uk.h - 0.18, uk.z, uk.w + 0.18, 0.36, uk.d + 0.12, 0xf6f5f0, stoneMat)
  b.block(faceX + 0.12, uk.y + uk.h - 0.38, uk.z, 0.06, 0.036, uk.d - 0.16, 0xfff2d6, glow)

  // Dual stacked wall-mounted info LCD screens (z = 43.1)
  const dualLcdMat = signMaterial(
    'bridge-south-under-lcd',
    0.78,
    0.46,
    (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, cw, ch)
      g.addColorStop(0, '#143b6b')
      g.addColorStop(1, '#2260a8')
      c.fillStyle = g
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#ffd400'
      c.fillRect(0, 0, cw, 10)
      label(c, 'OSAKA STATION CITY', cw * 0.5, ch * 0.34, ch * 0.2, '#ffffff', 780, 'center', cw * 0.9)
      label(c, 'サウスゲート・大丸梅田 3F', cw * 0.5, ch * 0.68, ch * 0.22, '#ffe9a3', 700, 'center', cw * 0.9)
    },
    { pxPerMeter: 360, lit: true, name: '3F South under-escalator LCD', theme: 'osc', role: 'info-screen' },
  )
  for (const ly of [13.26, 13.86]) {
    b.block(faceX + 0.015, ly, 43.1, 0.06, 0.52, 0.84, 0x1a1e24, steel)
    b.wall(faceX + 0.052, ly, 43.1, 0.78, 0.46, pi / 2, dualLcdMat)
  }

  // Embedded interactive touchscreen information kiosk (z = 44.5)
  const touchMat = signMaterial(
    'bridge-south-touch-kiosk',
    0.84,
    1.16,
    (c, cw, ch) => {
      c.fillStyle = '#1b222c'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#ffd400'
      c.fillRect(0, 0, cw, ch * 0.14)
      label(c, '駅構内・周辺ガイド', cw * 0.5, ch * 0.075, ch * 0.068, '#14161a', 800, 'center', cw * 0.9)
      c.fillStyle = '#eaf5fc'
      c.fillRect(cw * 0.08, ch * 0.18, cw * 0.84, ch * 0.52)
      c.fillStyle = '#2476c4'
      c.fillRect(cw * 0.14, ch * 0.24, cw * 0.72, ch * 0.14)
      label(c, 'TOUCH MAP · 3F', cw * 0.5, ch * 0.31, ch * 0.065, '#ffffff', 760, 'center')
      c.fillStyle = '#f2b82e'
      c.fillRect(cw * 0.14, ch * 0.44, cw * 0.34, ch * 0.2)
      c.fillStyle = '#3ea87b'
      c.fillRect(cw * 0.52, ch * 0.44, cw * 0.34, ch * 0.2)
      label(c, '日本語 / EN / 中文 / 한국어', cw * 0.5, ch * 0.84, ch * 0.055, '#dce5ef', 600, 'center', cw * 0.9)
    },
    { pxPerMeter: 360, lit: true, name: '3F South touchscreen kiosk', theme: 'osc', role: 'kiosk' },
  )
  b.block(faceX + 0.04, 13.28, 44.5, 0.14, 1.32, 0.98, silver, steel)
  b.wall(faceX + 0.118, 13.28, 44.5, 0.84, 1.16, pi / 2, touchMat)

  // Recessed 3-slot stainless recycling & umbrella station (z = 45.85)
  b.block(faceX + 0.02, 12.68, 45.85, 0.18, 1.08, 1.18, 0x5c6268, steel)
  for (const [idx, col] of [0xd9483b, 0x2c82c9, 0x3b9b5e].entries()) {
    const rz = 45.48 + idx * 0.37
    b.block(faceX + 0.12, 13.02, rz, 0.02, 0.16, 0.28, col, solid)
    b.block(faceX + 0.12, 12.76, rz, 0.02, 0.18, 0.24, 0x181c20, steel)
  }

  // East veined-marble poster & vending wall along North-South Bridge south corridor (z∈[16.2, 44.6], x=5.72)
  const marble = marbleMaterial()
  // Stop marble cleanly around the recessed vending bay (z∈[38.3, 42.1])
  for (const [z0, z1] of [
    [16.2, 38.3],
    [42.1, 45.2],
  ]) {
    b.block(5.68, 13.68, (z0 + z1) / 2, 0.18, 3.36, z1 - z0, 0xedeae2, marble)
    b.block(5.66, 12.1, (z0 + z1) / 2, 0.22, 0.2, z1 - z0, darkFrame, steel)
    b.block(5.64, 15.32, (z0 + z1) / 2, 0.24, 0.09, z1 - z0, darkFrame, steel)
    b.block(5.58, 15.24, (z0 + z1) / 2, 0.04, 0.036, z1 - z0 - 0.2, 0xfff0d4, glow)
  }
  // Marble lintel above the recessed vending bay
  b.block(5.62, 14.74, 40.2, 0.3, 1.24, 3.84, 0xedeae2, marble)

  // 3 backlit B0 marble-framed posters along the east south wall
  const posterSpecs = [
    ['OSAKA STATION CITY', '冬の時空の広場 2026', 'Twilight Fantasy 5F', '#1e2846', '#f2c96b'],
    ['SOUTH GATE BLDG.', '大丸梅田店・ルクアサウス', 'Daimaru · LUCUA SOUTH', '#40263a', '#ffad66'],
    ['NORTH GATE BLDG.', 'ルクア・ルクア イーレ', 'LUCUA & LUCUA 1100 3F', '#1d3840', '#96e6dc'],
  ] as const
  for (let i = 0; i < posterSpecs.length; i++) {
    const [top, mid, bot, bg, accent] = posterSpecs[i]
    const pz = 21.0 + i * 3.4
    const pMat = signMaterial(
      `bridge-east-marble-poster-${i}`,
      1.12,
      1.56,
      (c, cw, ch) => {
        const g = c.createLinearGradient(0, 0, 0, ch)
        g.addColorStop(0, bg)
        g.addColorStop(1, '#14171d')
        c.fillStyle = g
        c.fillRect(0, 0, cw, ch)
        c.strokeStyle = accent
        c.lineWidth = 6
        c.strokeRect(14, 14, cw - 28, ch - 28)
        label(c, top, cw * 0.5, ch * 0.24, ch * 0.072, accent, 780, 'center', cw * 0.84)
        label(c, mid, cw * 0.5, ch * 0.5, ch * 0.088, '#ffffff', 800, 'center', cw * 0.84)
        label(c, bot, cw * 0.5, ch * 0.72, ch * 0.056, '#d9e0ea', 560, 'center', cw * 0.84)
        c.fillStyle = accent
        c.fillRect(cw * 0.2, ch * 0.84, cw * 0.6, 5)
      },
      { pxPerMeter: 300, lit: true, name: `3F East marble poster ${i + 1}`, theme: 'osc', role: 'poster' },
    )
    b.block(5.56, 13.68, pz, 0.06, 1.66, 1.22, darkFrame, steel)
    b.wall(5.52, 13.68, pz, 1.12, 1.56, -pi / 2, pMat)
  }

  // Column Fire-Hydrant Cabinets (消火栓 / 消火器) & 3F Area Map Lightbox (周辺案内図 3F)
  const hydrantMat = signMaterial(
    'bridge-fire-hydrant-cabinet',
    0.96,
    1.28,
    (c, cw, ch) => {
      c.fillStyle = '#dcdad4'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#9b9891'
      c.lineWidth = 5
      c.strokeRect(4, 4, cw - 8, ch - 8)
      c.fillStyle = '#9b9891'
      c.fillRect(cw * 0.58, 4, 3, ch - 8)
      // Red alarm beacon circle
      c.fillStyle = '#d92822'
      c.beginPath()
      c.arc(cw * 0.29, ch * 0.18, cw * 0.075, 0, pi * 2)
      c.fill()
      // Red 消火栓 (left) and 消火器 (right) horizontal plates
      c.fillStyle = '#cc221d'
      c.fillRect(cw * 0.06, ch * 0.38, cw * 0.46, ch * 0.14)
      label(c, '消火栓', cw * 0.29, ch * 0.455, ch * 0.088, '#ffffff', 800, 'center')
      c.fillRect(cw * 0.64, ch * 0.38, cw * 0.3, ch * 0.14)
      label(c, '消火器', cw * 0.79, ch * 0.455, ch * 0.074, '#ffffff', 800, 'center')
      // Door handle latches
      c.fillStyle = '#5c6066'
      c.fillRect(cw * 0.46, ch * 0.66, cw * 0.06, ch * 0.12)
      c.fillRect(cw * 0.64, ch * 0.66, cw * 0.06, ch * 0.12)
    },
    { pxPerMeter: 320, lit: false, name: '3F Fire hydrant cabinet', theme: 'oscLight', role: 'facility' },
  )

  const areaMapMat = signMaterial(
    'bridge-3f-area-map',
    1.18,
    1.54,
    (c, cw, ch) => {
      c.fillStyle = '#f8f8f5'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#1b1f26'
      c.fillRect(0, 0, cw, ch * 0.13)
      label(c, '周辺案内図', cw * 0.08, ch * 0.055, ch * 0.056, '#ffffff', 780, 'left')
      label(c, 'Area Map', cw * 0.08, ch * 0.105, ch * 0.032, '#cfd5de', 560, 'left')
      label(c, '3F', cw * 0.9, ch * 0.072, ch * 0.074, '#ffd400', 840, 'right')
      // Simplified architectural block diagram of 3F Osaka Station City
      c.fillStyle = '#d5e4ef'
      c.fillRect(cw * 0.08, ch * 0.17, cw * 0.84, ch * 0.66)
      c.fillStyle = '#b42c5c'
      c.fillRect(cw * 0.12, ch * 0.21, cw * 0.32, ch * 0.16)
      c.fillRect(cw * 0.56, ch * 0.21, cw * 0.32, ch * 0.16)
      label(c, 'LUCUA 1100', cw * 0.28, ch * 0.29, ch * 0.032, '#ffffff', 720, 'center')
      label(c, 'LUCUA', cw * 0.72, ch * 0.29, ch * 0.034, '#ffffff', 720, 'center')
      c.fillStyle = '#384654'
      c.fillRect(cw * 0.45, ch * 0.38, cw * 0.22, ch * 0.26)
      label(c, 'JR連絡橋口', cw * 0.56, ch * 0.51, ch * 0.03, '#ffd400', 740, 'center')
      c.fillStyle = '#0e6f84'
      c.fillRect(cw * 0.18, ch * 0.68, cw * 0.64, ch * 0.12)
      label(c, 'SOUTH GATE / DAIMARU', cw * 0.5, ch * 0.74, ch * 0.034, '#ffffff', 740, 'center')
      label(c, 'OSAKA STATION CITY 3F', cw * 0.5, ch * 0.91, ch * 0.038, '#24272d', 700, 'center')
    },
    { pxPerMeter: 320, lit: true, name: '3F Bridge Area Map lightbox', theme: 'oscLight', role: 'map' },
  )

  // Mount fire hydrant cabinets + 3F Area Map cleanly proud of existing 3F J-AD Vision pillars (x=1.136, size=1.64)
  // West face of pillar is at x = 1.136 - 0.82 = 0.316 -> mount at x = 0.27 (-pi/2)
  const bridgePillars = jrDisplays.Bridge
  if (bridgePillars.length >= 2) {
    const [px0, pz0] = bridgePillars[0] // (1.136, -33.64)
    const [px1, pz1] = bridgePillars[1] // (1.136, -17.12)
    b.block(px0 - 0.84, 12.92, pz0, 0.05, 1.32, 1.02, 0x9b9891, steel)
    b.wall(px0 - 0.87, 12.92, pz0, 0.96, 1.28, -pi / 2, hydrantMat)
    b.block(px1 - 0.84, 13.48, pz1, 0.06, 1.62, 1.26, darkFrame, steel)
    b.wall(px1 - 0.88, 13.48, pz1, 1.18, 1.54, -pi / 2, areaMapMat)
  }
  // Fire hydrant cabinet on the south under-escalator south return wall (facing +Z, 3f_ns_bridge_south_5f_escalator_11.webp)
  b.block(-4.2, 12.92, uk.z + uk.d / 2 + 0.03, 1.02, 1.32, 0.05, 0x9b9891, steel)
  b.wall(-4.2, 12.92, uk.z + uk.d / 2 + 0.06, 0.96, 1.28, 0, hydrantMat)
}

// ── 8. West Office Tower 14-27F & LUCUA 1100 3F Black-Framed Cove-Lit Glass Portals ──
function northWest3fPortals(b: Batch) {
  // Hollow architectural perimeter frames mounted proud at x = -26.04 so atrium.ts's lit
  // 'North Gate retail' shop windows behind x=-26.24 shine cleanly through the clear glass.
  // A) LUCUA 1100 3F Black-Framed Cove-Lit Entry (z ∈ [-69.30, -64.60], 3f_north_lucua1100_entry_14.webp)
  const lx = -26.04
  const lz = -66.95
  const lw = 4.7
  const lh = 4.52 // y = 12.0 .. 16.52
  // Hollow matte-black perimeter jambs + top lintel (leaves y=12.0..16.20 transparent)
  b.block(lx, 16.36, lz, 0.16, 0.32, lw, 0x16171a, steel)
  for (const s of sides) {
    b.block(lx, 14.26, lz + s * (lw / 2 - 0.1), 0.16, lh, 0.2, 0x16171a, steel)
  }
  // Warm continuous perimeter LED cove strip (┌─┐) framing the double-height black portal
  b.block(lx + 0.065, 16.46, lz, 0.04, 0.075, lw + 0.16, 0xffdfaa, glow)
  for (const s of sides) {
    b.block(lx + 0.065, 14.26, lz + s * (lw / 2 + 0.04), 0.04, lh, 0.075, 0xffdfaa, glow)
  }
  // Open walk-through automatic double-door portal (z ∈ [-68.20, -65.70], y ∈ [12.0, 14.58])
  // flanked by glazed side-lights (keeping z=-65.0, y=14.2 unobstructed) and upper transom glass.
  for (const [z0, z1] of [
    [-69.1, -68.2],
    [-65.7, -64.8],
  ]) {
    b.block(lx + 0.02, 13.29, (z0 + z1) / 2, 0.025, 2.58, z1 - z0, 0x7ea4b4, clearGlass)
  }
  b.block(lx + 0.02, 15.67, lz, 0.025, 1.06, lw - 0.42, 0x7ea4b4, clearGlass)
  for (const mz of [-68.2, -65.7]) {
    b.block(lx + 0.04, 14.1, mz, 0.06, 4.2, 0.075, 0x16171a, steel)
  }
  b.block(lx + 0.04, 15.67, -66.95, 0.06, 1.06, 0.075, 0x16171a, steel)
  b.block(lx + 0.02, 12.008, lz, 0.24, 0.014, 2.5, 0x3b3f45, steel)
  b.block(lx + 0.04, 14.86, lz, 0.08, 0.56, lw - 0.22, 0x16171a, steel)
  const lucua1100Sign = signMaterial(
    'lucua-1100-3f-portal-sign',
    2.6,
    0.54,
    (c, cw, ch) => {
      c.fillStyle = '#151619'
      c.fillRect(0, 0, cw, ch)
      label(c, 'LUCUA', cw * 0.5, ch * 0.36, ch * 0.46, '#e658b6', 800, 'center', cw * 0.86)
      label(c, '1100', cw * 0.5, ch * 0.78, ch * 0.34, '#f8e6f4', 760, 'center', cw * 0.7)
    },
    { pxPerMeter: 360, lit: true, name: 'LUCUA 1100 3F portal sign', theme: 'lucua', role: 'fascia' },
  )
  b.wall(lx + 0.095, 14.86, lz, 2.6, 0.54, pi / 2, lucua1100Sign)

  // Iconic backlit frosted-glass corner column with spider-glass pins between LUCUA 1100 & Office Tower (z=-64.30)
  const cx = -26.02
  const cz = -64.3
  b.block(cx, 14.26, cz, 0.44, 4.52, 0.46, 0xf5ecd4, glow)
  b.block(cx + 0.04, 14.26, cz, 0.42, 4.54, 0.5, 0xdfe4d8, clearGlass)
  for (const py of [12.75, 13.85, 14.95, 16.05]) {
    b.block(cx, py, cz, 0.48, 0.028, 0.52, 0x7e7b74, steel)
    for (const s of sides) {
      b.dot(cx + 0.25, py, cz + s * 0.16, 0.06, 0.06, 0.06, silver, steel)
    }
  }

  // B) Office Tower 14-27F Double-Height Dark-Framed Hollow Glass Entrance (z ∈ [-63.95, -59.25])
  const oz = -61.6
  const ow = 4.7
  b.block(lx, 16.36, oz, 0.16, 0.32, ow, bronze, steel)
  for (const s of sides) {
    b.block(lx, 14.26, oz + s * (ow / 2 - 0.1), 0.16, lh, 0.2, bronze, steel)
  }
  b.block(lx + 0.02, 14.1, oz, 0.025, 4.2, ow - 0.42, 0x6f8b99, clearGlass)
  for (const mz of [-62.75, -61.6, -60.45]) {
    b.block(lx + 0.04, 14.1, mz, 0.07, 4.2, 0.08, 0x262426, steel)
  }
  const officeSign = signMaterial(
    'office-tower-3f-portal-sign',
    4.1,
    0.62,
    (c, cw, ch) => {
      c.fillStyle = '#222022'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c8ad7a'
      c.fillRect(0, 0, cw, 6)
      c.fillRect(0, ch - 6, cw, 6)
      label(c, 'オフィスタワー入口 (14F–27F)', cw * 0.5, ch * 0.38, ch * 0.34, '#fffaf0', 760, 'center', cw * 0.92)
      label(c, 'NORTH GATE BLDG. OFFICE TOWER · 14F–27F', cw * 0.5, ch * 0.76, ch * 0.21, '#dfd6c5', 560, 'center', cw * 0.92)
    },
    { pxPerMeter: 300, lit: true, name: 'Office Tower 14-27F 3F entrance', theme: 'osc', role: 'fascia' },
  )
  b.block(lx + 0.04, 14.88, oz, 0.09, 0.7, 4.24, 0x222022, steel)
  b.wall(lx + 0.095, 14.88, oz, 4.1, 0.62, pi / 2, officeSign)

  // South walkway Office Tower dark-framed recessed doorway along West Sky Corridor corner (3f_north_officetower_doorway_walkway_13.webp)
  const sx = -29.2
  const sz = -57.54
  b.block(sx, 14.3, sz, 4.8, 4.6, 0.14, 0x2d2928, steel)
  b.block(sx, 13.42, sz + 0.04, 2.8, 2.74, 0.04, 0xebdfc6, glow)
  b.block(sx, 13.42, sz + 0.06, 2.84, 2.76, 0.025, 0x6f8b99, clearGlass)
  b.block(sx, 13.42, sz + 0.08, 0.06, 2.78, 0.05, 0x222022, steel)
  b.wall(sx, 15.18, sz + 0.09, 3.8, 0.56, 0, officeSign)
}

// ── 9. 3F South Gate Illuminated Glass Grid Wall (2026) & Granvia/Daimaru 3F Transition ──
function southGateIlluminatedGridWall(b: Batch) {
  // Replaces the flat 0x44454b south wall face (z=74.0) with the iconic 2026 backlit
  // alternating dark / frosted purple-magenta-white square glass matrix (3f_ns_bridge_south_lightbox_wall_03.webp).
  const wallZ = 73.86
  const xMin = -18.0
  const xMax = 18.0
  const yMin = 11.4
  const yMax = 17.78

  // Deep charcoal-plum architectural backing panel flush proud of z=74.0
  b.block(0, (yMin + yMax) / 2, wallZ + 0.08, xMax - xMin + 0.4, yMax - yMin + 0.2, 0.08, 0x1e1b26, steel)

  // Warm Daimaru 3F glass retail window peeking on the lower east side (+X = left when facing south)
  b.block(12.2, 12.85, wallZ + 0.02, 10.6, 2.82, 0.06, 0xf2dfc0, glow)
  b.block(12.2, 12.85, wallZ - 0.02, 10.6, 2.84, 0.03, 0x9ec0ce, clearGlass)
  for (let mx = 7.0; mx <= 17.5; mx += 2.1) {
    b.block(mx, 12.85, wallZ - 0.04, 0.09, 2.86, 0.08, silver, steel)
  }

  // Alternating dark-recess & frosted purple-magenta-white glowing square glass cells (0.68 m grid)
  const pitch = 0.68
  const cols = Math.floor((xMax - xMin) / pitch)
  const rows = Math.floor((yMax - yMin) / pitch)
  const litTones = [0xe8d9fa, 0xd8a8f4, 0xc37ce6, 0xf0e8fc, 0xaa62d6]

  for (let r = 0; r < rows; r++) {
    const cy = yMin + (r + 0.5) * pitch
    for (let c = 0; c < cols; c++) {
      const cx = xMin + (c + 0.5) * pitch
      // Keep the lower east Daimaru retail window clear
      if (cx > 6.8 && cy < 14.32) continue
      const isLit = (r + c) % 2 === 1
      if (isLit) {
        // Upper rows lean brighter white-lavender; middle/lower rows glow rich purple-magenta
        const tone = r >= rows - 3 ? (c % 3 === 0 ? 0xf2ebff : 0xe4d4f8) : litTones[(r * 3 + c) % litTones.length]
        b.block(cx, cy, wallZ, pitch - 0.12, pitch - 0.12, 0.04, tone, glow)
      } else {
        b.block(cx, cy, wallZ + 0.02, pitch - 0.12, pitch - 0.12, 0.04, 0x1b1923, steel)
      }
    }
  }

  // Crisp silver-white aluminum square grid lattice proud of the glass cells
  for (let r = 0; r <= rows; r++) {
    const ry = yMin + r * pitch
    const isLow = ry < 14.32
    const xEnd = isLow ? 6.8 : xMax
    const w = xEnd - xMin
    b.block((xMin + xEnd) / 2, ry, wallZ - 0.04, w, 0.075, 0.06, 0xd8dce0, steel)
  }
  for (let c = 0; c <= cols; c++) {
    const rx = xMin + c * pitch
    const yStart = rx > 6.8 ? 14.32 : yMin
    const h = yMax - yStart
    b.block(rx, (yStart + yMax) / 2, wallZ - 0.04, 0.075, h, 0.06, 0xd8dce0, steel)
  }

  // 2026 Illuminated Tenant Signboard Matrix mounted proud at z = 73.68, facing North (-Z, rot = pi)
  // Handedness check when facing South (+Z): viewer's LEFT is +X (East), viewer's RIGHT is -X (West).
  const signZ = 73.68
  const colEastX = 2.72
  const colWestX = -2.72
  const boxW = 4.92

  // Row 0: [gold S emblem] SOUTH GATE BLDG.
  const row0Mat = signMaterial(
    'sg-grid-row0-title',
    10.4,
    0.98,
    (c, cw, ch) => {
      c.fillStyle = '#1b1824'
      c.fillRect(0, 0, cw, ch)
      // Gold stylized double-petal S emblem on the left
      c.fillStyle = '#f5d24a'
      c.beginPath()
      c.arc(cw * 0.085, ch * 0.44, ch * 0.24, pi * 0.3, pi * 1.55)
      c.fill()
      c.fillStyle = '#ffe67a'
      c.beginPath()
      c.arc(cw * 0.115, ch * 0.56, ch * 0.24, -pi * 0.7, pi * 0.55)
      c.fill()
      label(c, 'SOUTH GATE BLDG.', cw * 0.54, ch * 0.52, ch * 0.62, '#ffffff', 820, 'center', cw * 0.8)
    },
    { pxPerMeter: 140, maxW: 1536, lit: true, name: 'South Gate Bldg grid header', theme: 'osc', role: 'fascia' },
  )
  b.block(0, 16.32, signZ + 0.04, 10.52, 1.06, 0.07, 0x221f2b, steel)
  b.wall(0, 16.32, signZ - 0.01, 10.4, 0.98, pi, row0Mat)

  // Row 1 Left (+X): DAIMARU (cyan) | Row 1 Right (-X): ホテルグランヴィア大阪 (white)
  const daimaruMat = signMaterial(
    'sg-grid-row1-daimaru',
    boxW,
    0.82,
    (c, cw, ch) => {
      c.fillStyle = '#1b1d26'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#38e4ec'
      c.lineWidth = 7
      c.beginPath()
      c.arc(cw * 0.13, ch * 0.5, ch * 0.3, 0, pi * 2)
      c.stroke()
      label(c, 'D', cw * 0.13, ch * 0.52, ch * 0.42, '#78f5fa', 800, 'center')
      label(c, 'DAIMARU', cw * 0.57, ch * 0.52, ch * 0.58, '#4beaf2', 760, 'center', cw * 0.72)
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid DAIMARU', theme: 'daimaru', role: 'fascia' },
  )
  const granviaMat = signMaterial(
    'sg-grid-row1-granvia',
    boxW,
    0.82,
    (c, cw, ch) => {
      c.fillStyle = '#1b1d26'
      c.fillRect(0, 0, cw, ch)
      label(c, 'ホテルグランヴィア大阪', cw * 0.5, ch * 0.52, ch * 0.44, '#ffffff', 780, 'center', cw * 0.9)
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid Granvia', theme: 'osc', role: 'fascia' },
  )
  placeGridSign(b, colEastX, 15.18, signZ, boxW, 0.82, daimaruMat)
  placeGridSign(b, colWestX, 15.18, signZ, boxW, 0.82, granviaMat)

  // Row 2 Left (+X): LUCUA SOUTH (2026 warm orange!) | Row 2 Right (-X): 総合クリニック (white)
  const lucuaSouthMat = signMaterial(
    'sg-grid-row2-lucuasouth',
    boxW,
    0.78,
    (c, cw, ch) => {
      c.fillStyle = '#1e1924'
      c.fillRect(0, 0, cw, ch)
      label(c, 'LUCUA SOUTH', cw * 0.5, ch * 0.52, ch * 0.54, '#ffa14a', 820, 'center', cw * 0.9)
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid LUCUA SOUTH', theme: 'lucua', role: 'fascia' },
  )
  const clinicMat = signMaterial(
    'sg-grid-row2-clinic',
    boxW,
    0.78,
    (c, cw, ch) => {
      c.fillStyle = '#1b1d26'
      c.fillRect(0, 0, cw, ch)
      label(c, '総合クリニック', cw * 0.5, ch * 0.52, ch * 0.5, '#ffffff', 760, 'center', cw * 0.86)
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid Clinic', theme: 'osc', role: 'fascia' },
  )
  placeGridSign(b, colEastX, 14.22, signZ, boxW, 0.78, lucuaSouthMat)
  placeGridSign(b, colWestX, 14.22, signZ, boxW, 0.78, clinicMat)

  // Row 3 Left (+X): Daimaru white peacock/crest emblem | Row 3 Right (-X): Pokémon Center OSAKA (white pill)
  const crestMat = signMaterial(
    'sg-grid-row3-crest',
    boxW,
    0.76,
    (c, cw, ch) => {
      c.fillStyle = '#1c1a26'
      c.fillRect(0, 0, cw, ch)
      // Stylized luminous white fan/peacock crest matching 3f_ns_bridge_south_lightbox_wall_03.webp
      c.fillStyle = '#ffffff'
      for (let i = -3; i <= 3; i++) {
        c.save()
        c.translate(cw * 0.5, ch * 0.74)
        c.rotate(i * 0.24)
        c.beginPath()
        c.ellipse(0, -ch * 0.28, cw * 0.032, ch * 0.24, 0, 0, pi * 2)
        c.fill()
        c.restore()
      }
      c.beginPath()
      c.arc(cw * 0.5, ch * 0.72, ch * 0.14, 0, pi * 2)
      c.fill()
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid Daimaru crest', theme: 'daimaru', role: 'fascia' },
  )
  const pokemonMat = signMaterial(
    'sg-grid-row3-pokemon',
    boxW,
    0.76,
    (c, cw, ch) => {
      c.fillStyle = '#1c1a26'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#fbfcff'
      c.beginPath()
      c.roundRect(cw * 0.05, ch * 0.14, cw * 0.9, ch * 0.72, ch * 0.36)
      c.fill()
      label(c, 'Pokémon Center OSAKA', cw * 0.5, ch * 0.52, ch * 0.34, '#1a2f62', 820, 'center', cw * 0.82)
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid Pokemon Center', theme: 'oscLight', role: 'fascia' },
  )
  placeGridSign(b, colEastX, 13.26, signZ, boxW, 0.76, crestMat)
  placeGridSign(b, colWestX, 13.26, signZ, boxW, 0.76, pokemonMat)

  // Row 4 Left (+X): CAPCOM STORE & CAFE (white/cyan) | Row 4 Right (-X): Nintendo OSAKA (red-orange rectangle)
  const capcomMat = signMaterial(
    'sg-grid-row4-capcom',
    boxW,
    0.9,
    (c, cw, ch) => {
      c.fillStyle = '#f8fbff'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#0e69b5'
      c.fillRect(0, ch - 8, cw, 8)
      label(c, 'CAPCOM', cw * 0.5, ch * 0.42, ch * 0.46, '#0d5ca8', 900, 'center', cw * 0.86)
      label(c, 'STORE & CAFE OSAKA', cw * 0.5, ch * 0.78, ch * 0.2, '#2d76b8', 720, 'center', cw * 0.86)
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid Capcom Store', theme: 'oscLight', role: 'fascia' },
  )
  const nintendoMat = signMaterial(
    'sg-grid-row4-nintendo',
    boxW,
    0.9,
    (c, cw, ch) => {
      c.fillStyle = '#e63a24'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 7
      c.beginPath()
      c.roundRect(cw * 0.14, ch * 0.14, cw * 0.72, ch * 0.46, ch * 0.23)
      c.stroke()
      label(c, 'Nintendo', cw * 0.5, ch * 0.38, ch * 0.34, '#ffffff', 840, 'center', cw * 0.62)
      label(c, 'OSAKA', cw * 0.5, ch * 0.78, ch * 0.26, '#fff4ee', 800, 'center', cw * 0.5)
    },
    { pxPerMeter: 240, lit: true, name: 'South Gate grid Nintendo OSAKA', theme: 'alert', role: 'fascia' },
  )
  placeGridSign(b, colEastX, 12.24, signZ, boxW, 0.9, capcomMat)
  placeGridSign(b, colWestX, 12.24, signZ, boxW, 0.9, nintendoMat)
}

function placeGridSign(b: Batch, x: number, y: number, z: number, w: number, h: number, mat: T.MeshBasicMaterial) {
  b.block(x, y, z + 0.04, w + 0.1, h + 0.08, 0.07, 0x221f2b, steel)
  b.wall(x, y, z - 0.01, w, h, pi, mat)
}

// ── 10. Escalator Floor-Distinction Badges (Navy 3F JR改札階 vs Yellow 3F サウスゲートビル) ──
function floorDistinctionBadges(b: Batch) {
  function circleBadge(key: string, bg: string, stripe: string, fg: string, sub: string, name: string) {
    return signMaterial(
      key,
      0.5,
      0.5,
      (c, cw, ch) => {
        c.clearRect(0, 0, cw, ch)
        c.save()
        c.beginPath()
        c.arc(cw / 2, ch / 2, cw * 0.47, 0, pi * 2)
        c.clip()
        c.fillStyle = bg
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = stripe
        for (let y = 0; y < ch; y += 16) c.fillRect(0, y, cw, 4)
        c.restore()
        c.strokeStyle = '#ffffff'
        c.lineWidth = 8
        c.beginPath()
        c.arc(cw / 2, ch / 2, cw * 0.46, 0, pi * 2)
        c.stroke()
        label(c, '3F', cw * 0.5, ch * 0.41, ch * 0.38, fg, 860, 'center')
        label(c, sub, cw * 0.5, ch * 0.72, ch * 0.125, fg, 760, 'center', cw * 0.78)
      },
      { pxPerMeter: 512, transparent: true, lit: true, name, theme: 'osc', role: 'floor-badge' },
    )
  }

  const jrNavyBadge = circleBadge(
    'badge-3f-jr-navy',
    '#1b3664',
    '#284a82',
    '#ffffff',
    'JR改札階',
    'Navy 3F JR Gate Floor badge',
  )
  const sgYellowBadge = circleBadge(
    'badge-3f-southgate-yellow',
    '#f2c21a',
    '#fad246',
    '#171a20',
    'サウスゲートビル',
    'Yellow 3F South Gate Bldg badge',
  )

  function mountGlassBadgeFin(x: number, y: number, z: number, mat: T.MeshBasicMaterial, onExistingRail = false) {
    // Orient glass badge screen transversely along X (faces North/South, rot=0 & pi) so
    // travelers approaching escalators along the N-S corridor see the circular floor badge head-on.
    if (!onExistingRail) {
      b.block(x, y + 0.54, z, 0.68, 1.06, 0.045, 0x98bcc9, clearGlass)
      b.block(x, y + 1.08, z, 0.72, 0.052, 0.068, silver, steel)
      for (const s of sides) {
        b.block(x + s * 0.34, y + 0.54, z, 0.052, 1.08, 0.068, silver, steel)
      }
    }
    const off = onExistingRail ? 0.062 : 0.042
    b.wall(x, y + 0.64, z + off, 0.5, 0.5, 0, mat)
    b.wall(x, y + 0.64, z - off, 0.5, 0.5, pi, mat)
  }

  // JR 3F Bridge south descent escalators: navy 3F JR改札階 circular badges mounted cleanly
  // on the existing z=62.0 glass guardrail (3f_ns_bridge_south_escalator_lift_i_04.webp)
  for (const x of [-4.55, 4.55]) {
    mountGlassBadgeFin(x, 12, 62.0, jrNavyBadge, true)
  }
  // JR 3F->5F escalators: navy 3F JR改札階 badges on outer non-walkable newel side flanks
  for (const [x, z] of [
    [-9.55, 54.05],
    [-2.45, 54.05],
    [-4.15, -54.05],
    [4.15, -54.05],
  ]) {
    // Keep slim E/W glass side fin strictly within non-walkable flank zone + transverse front plate
    b.block(x, 12.54, z, 0.045, 1.06, 0.62, 0x98bcc9, clearGlass)
    b.block(x, 13.08, z, 0.065, 0.05, 0.66, silver, steel)
    b.wall(x + 0.04, 12.64, z, 0.48, 0.48, pi / 2, jrNavyBadge)
    b.wall(x - 0.04, 12.64, z, 0.48, 0.48, -pi / 2, jrNavyBadge)
  }

  // South Gate transfer landing escalators/stairs: yellow 3F サウスゲートビル badges facing N/S
  // inside the non-walkable flank pockets (x=±4.55, z=73.88; 3f_southgate_stairs_escalator_badge_06.webp)
  for (const x of [-4.55, 4.55]) {
    mountGlassBadgeFin(x, 6, 73.88, sgYellowBadge, false)
  }
}

// ── 10b. South 3F Bridge Finished Architectural Ceiling (z∈[41.35, 64.05], x∈[-12.2, 6.15]) ──
function southBridgeSoffit(b: Batch) {
  // Dresses the exposed raw grey-brown concrete underside of the 5F south slab (y=17.22)
  // with clean light acoustic ceiling panels + recessed circular LED downlights, cleanly
  // cutting out the 3F->5F south escalator well and Lift I glass shaft aperture.
  const soffitMat = slattedSoffitMaterial()
  const yC = 17.14
  const thick = 0.08 // underside at y=17.10, cleanly below raw concrete y=17.22
  const cutouts: readonly [x0: number, x1: number, z0: number, z1: number][] = [
    [-9.55, -2.44, 41.35, 54.28], // 3F->5F south escalator well
    [-9.22, -6.58, 61.52, 64.1], // Lift I glass shaft aperture
  ]
  const xStops = [-12.2, -9.55, -9.22, -6.58, -2.44, 1.85, 6.15]
  const zStops = [41.35, 45.65, 49.95, 54.28, 57.9, 61.52, 64.05]

  for (let xi = 0; xi < xStops.length - 1; xi++) {
    const x0 = xStops[xi]
    const x1 = xStops[xi + 1]
    const cx = (x0 + x1) / 2
    const dx = x1 - x0
    for (let zi = 0; zi < zStops.length - 1; zi++) {
      const z0 = zStops[zi]
      const z1 = zStops[zi + 1]
      const cz = (z0 + z1) / 2
      const dz = z1 - z0
      if (cutouts.some(([ax, bx, az, bz]) => cx > ax && cx < bx && cz > az && cz < bz)) continue
      b.block(cx, yC, cz, dx - 0.02, thick, dz - 0.02, 0xf0eee8, soffitMat)
      // Recessed circular LED downlights in full-sized bays
      if (dx >= 2.2 && dz >= 2.2) {
        for (const sx of dx > 3.6 ? [-0.95, 0.95] : [0]) {
          b.block(cx + sx, yC - 0.048, cz, 0.22, 0.024, 0.22, 0x3b4046, steel, 0, 0, 0, discGeo)
          b.block(cx + sx, yC - 0.062, cz, 0.16, 0.014, 0.16, 0xfff6e2, glow, 0, 0, 0, discGeo)
        }
      }
    }
  }
  // Brushed aluminum perimeter fascia along south edge (z=64.05, split around Lift I shaft x∈[-9.22,-6.58])
  b.block(-10.71, yC - 0.02, 64.05, 2.98, 0.16, 0.12, 0xd4d7db, steel)
  b.block(-0.215, yC - 0.02, 64.05, 12.73, 0.16, 0.12, 0xd4d7db, steel)
  b.block(-12.2, yC - 0.02, 52.7, 0.12, 0.16, 22.7, 0xd4d7db, steel)
  // Escalator well aperture trim
  b.block(-5.995, yC - 0.03, 54.28, 7.16, 0.14, 0.09, silver, steel)
  for (const ax of [-9.55, -2.44]) {
    b.block(ax, yC - 0.03, 47.815, 0.09, 0.14, 12.96, silver, steel)
  }
  // Lift I glass-shaft ceiling collar frame
  b.block(-7.9, yC - 0.03, 61.52, 2.7, 0.14, 0.08, silver, steel)
  for (const ax of [-9.22, -6.58]) {
    b.block(ax, yC - 0.03, 62.785, 0.08, 0.14, 2.58, silver, steel)
  }
}

// ── 11. South Gate 3F Transfer Landing (Ribbed Silver Soffit, Granite Pillar, Granvia Wall Box) ──
function southGateTransitionLanding(b: Batch) {
  // Ribbed silver metal soffit + paired recessed circular downlights (3f_southgate_landing_northbound_05.webp)
  const silverRibbed = ribbedMetal('South Gate 3F silver soffit', ['#b9bec2', '#cfd4d7', '#a8aeb3'], 10)
  const soffitY = 10.76 // 0.15 m below generic 10.912 2F South Gate ceiling -> zero z-fighting
  const soffitZones: readonly [x0: number, x1: number, z0: number, z1: number][] = [
    [-13.8, 9.2, 74.2, 80.4],
    [-10.55, -5.25, 69.8, 74.2], // cleanly east of Daimaru lift (x1=-10.67)
    [-11.5, -5.25, 64.5, 69.8], // cleanly south of Lift I (z1=64.40)
  ]
  for (const [x0, x1, z0, z1] of soffitZones) {
    const w = x1 - x0
    const d = z1 - z0
    const cx = (x0 + x1) / 2
    const cz = (z0 + z1) / 2
    b.block(cx, soffitY, cz, w, 0.12, d, 0xd4d8db, silverRibbed)
    const nx = Math.max(2, Math.round(w / 3.4))
    const nz = Math.max(1, Math.round(d / 3.2))
    for (let i = 0; i < nx; i++) {
      const lx = x0 + ((i + 0.5) * w) / nx
      for (let j = 0; j < nz; j++) {
        const lz = z0 + ((j + 0.5) * d) / nz
        for (const dx of [-0.22, 0.22]) {
          b.block(lx + dx, soffitY - 0.068, lz, 0.2, 0.025, 0.2, 0x3b4046, steel, 0, 0, 0, discGeo)
          b.block(lx + dx, soffitY - 0.084, lz, 0.145, 0.014, 0.145, 0xfff6e2, glow, 0, 0, 0, discGeo)
        }
      }
    }
  }
  // Brushed fascia edge framing the escalator mouth north soffit edge
  b.block(-2.3, soffitY - 0.04, 74.2, 23.0, 0.2, 0.16, 0x8e959c, steel)

  // Speckled grey granite directory pillar (← 連絡橋・連絡橋口エレベーター pointing to Lift I)
  const p = southGateDirectoryPillar
  const graniteMat = speckledGraniteMaterial()
  b.block(p.x, p.y + p.h / 2, p.z, p.w, p.h, p.d, 0xd4d2cc, graniteMat)
  b.block(p.x, p.y + 0.1, p.z, p.w + 0.04, 0.2, p.d + 0.04, darkFrame, steel)
  b.block(p.x, p.y + p.h - 0.06, p.z, p.w + 0.08, 0.12, p.d + 0.08, 0x62676d, steel)

  const pillarFaceW = 0.88
  const pillarFaceH = 2.48
  const pillarDirMat = signMaterial(
    'southgate-3f-granite-pillar-dir',
    pillarFaceW,
    pillarFaceH,
    (c, cw, ch) => {
      c.fillStyle = '#181b20'
      c.fillRect(0, 0, cw, ch)
      // Top dark directional block (up toward 3F North-South Bridge & JR Bridge Gate)
      drawArrow(c, cw * 0.14, ch * 0.085, cw * 0.14, 'up', '#ffffff')
      label(c, '3F 連絡橋口・時空の広場', cw * 0.26, ch * 0.065, ch * 0.032, '#ffffff', 760, 'left', cw * 0.68)
      label(c, 'JR Bridge Gate · Toki-no-Hiroba', cw * 0.26, ch * 0.11, ch * 0.022, '#cfd6df', 540, 'left', cw * 0.68)
      // Glowing white central floor directory panel (2026-12-15 South Gate Bldg. split)
      c.fillStyle = '#f9fafc'
      c.fillRect(cw * 0.07, ch * 0.17, cw * 0.86, ch * 0.62)
      c.fillStyle = '#1c3b6b'
      c.fillRect(cw * 0.07, ch * 0.17, cw * 0.86, ch * 0.068)
      label(c, 'SOUTH GATE BLDG. フロアガイド', cw * 0.5, ch * 0.205, ch * 0.023, '#ffffff', 760, 'center', cw * 0.8)
      // Stacked two-line rows per building zone keep all labels crisp with zero horizontal squishing.
      const floors = [
        ['19F–27F', '#1b3564', 'HOTEL GRANVIA', 'ホテルグランヴィア大阪'],
        ['14F・16F', '#c65322', 'LUCUA SOUTH', 'ダイニング · DINING'],
        ['10F–13F', '#d96b1f', 'LUCUA SOUTH', 'キャラクターズワールド'],
        ['B2–9F', '#4e3f35', 'DAIMARU', '大丸梅田店'],
        ['3F', '#20497c', 'JR 連絡橋口', '南北連絡橋 · 時空の広場'],
      ] as const
      for (let i = 0; i < floors.length; i++) {
        const [range, badgeBg, primary, secondary] = floors[i]
        const ry = ch * (0.252 + i * 0.106)
        c.fillStyle = badgeBg
        c.fillRect(cw * 0.1, ry + ch * 0.014, cw * 0.27, ch * 0.032)
        label(c, range, cw * 0.235, ry + ch * 0.03, ch * 0.019, '#ffffff', 800, 'center', cw * 0.24)
        label(c, primary, cw * 0.395, ry + ch * 0.03, ch * 0.02, '#1b3564', 780, 'left', cw * 0.5)
        label(c, secondary, cw * 0.11, ry + ch * 0.072, ch * 0.021, '#1d2228', 680, 'left', cw * 0.78)
        if (i < floors.length - 1) {
          c.fillStyle = '#d7dde4'
          c.fillRect(cw * 0.1, ry + ch * 0.101, cw * 0.8, 2)
        }
      }
      // Iconic bottom dark lift pointer plaque: ← 連絡橋・連絡橋口エレベーター (points left to Lift I!)
      c.fillStyle = '#14171c'
      c.fillRect(0, ch * 0.81, cw, ch * 0.19)
      drawArrow(c, cw * 0.13, ch * 0.905, cw * 0.15, 'left', '#ffffff')
      drawPictogram(c, cw * 0.29, ch * 0.905, cw * 0.15, 'elevator', '#ffffff', '#14171c')
      label(c, '連絡橋・連絡橋口', cw * 0.42, ch * 0.87, ch * 0.029, '#ffffff', 760, 'left', cw * 0.54)
      label(c, 'エレベーター', cw * 0.42, ch * 0.915, ch * 0.032, '#ffd400', 780, 'left', cw * 0.54)
      label(c, 'Bridge Gate Elevator', cw * 0.42, ch * 0.96, ch * 0.02, '#cfd5de', 540, 'left', cw * 0.54)
    },
    {
      pxPerMeter: 360,
      maxH: 1024,
      lit: true,
      name: 'South Gate granite directory pillar',
      theme: 'osc',
      role: 'directory',
      texts: [
        '19F–27F ホテルグランヴィア大阪',
        '14F・16F LUCUA SOUTH ダイニング',
        '10F–13F LUCUA SOUTH キャラクターズワールド',
        'B2–9F 大丸梅田店 DAIMARU',
        '3F 南北連絡橋・JR連絡橋口',
      ],
    },
  )
  b.block(p.x, p.y + 1.98, p.z + p.d / 2 + 0.02, pillarFaceW + 0.08, pillarFaceH + 0.08, 0.04, darkFrame, steel)
  b.wall(p.x, p.y + 1.98, p.z + p.d / 2 + 0.048, pillarFaceW, pillarFaceH, 0, pillarDirMat)
  // East face compact elevator pointer for players stepping off the escalator
  const eastDirMat = umedaFaceMaterial(
    { jp: 'エレベーター', en: 'Bridge Lift', arrow: 'right', arrowSide: 'right', icons: ['elevator'] },
    0.88,
    0.42,
    'osc',
    'South Gate pillar east lift sign',
  )
  b.wall(p.x + p.w / 2 + 0.03, p.y + 2.38, p.z, 0.88, 0.42, pi / 2, eastDirMat)

  // Backlit white HOTEL GRANVIA OSAKA architectural wall lightboxes (routes_10)
  const granviaWallMat = signMaterial(
    'southgate-3f-granvia-wallbox',
    4.6,
    1.04,
    (c, cw, ch) => {
      c.fillStyle = '#fcfbf7'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c8aa6e'
      c.fillRect(0, 0, cw, 10)
      c.fillRect(0, ch - 10, cw, 10)
      label(c, 'HOTEL GRANVIA OSAKA', cw * 0.5, ch * 0.42, ch * 0.34, '#242220', 740, 'center', cw * 0.88)
      label(c, 'ホテルグランヴィア大阪  フロント 19F', cw * 0.5, ch * 0.77, ch * 0.2, '#5a5248', 620, 'center', cw * 0.84)
    },
    { pxPerMeter: 260, lit: true, name: 'South Gate backlit Hotel Granvia wall box', theme: 'oscLight', role: 'fascia' },
  )
  // East return wall of Daimaru 2F west block (x=-14.20 -> proud at x=-14.12, facing East toward escalator foot)
  b.block(-14.14, 8.85, 77.8, 0.1, 1.14, 4.72, 0x3b3632, steel)
  b.wall(-14.07, 8.85, 77.8, 4.6, 1.04, pi / 2, granviaWallMat)
  // Companion north-corridor wall box west of Lift I (facing South toward Granvia passage)
  b.block(-16.2, 8.95, 61.42, 4.72, 1.14, 0.1, 0x3b3632, steel)
  b.wall(-16.2, 8.95, 61.49, 4.6, 1.04, 0, granviaWallMat)
}

export function bridgeConcourseArt(scene: T.Scene) {
  const paidGroup = new T.Group()
  paidGroup.name = '3F Bridge Gate Paid Concourse'
  scene.add(paidGroup)
  const pb = new Batch(paidGroup)
  paidCeiling(pb)
  paidColumns(pb)
  paidIcocaAndAed(pb)
  curicoAndBenches(pb)
  eastPlatformOverlook(pb)
  pb.finish(180)

  const bridgeGroup = new T.Group()
  bridgeGroup.name = '3F North-South Bridge & Portals'
  scene.add(bridgeGroup)
  const nb = new Batch(bridgeGroup)
  nsBridgeHangingSigns(nb)
  nsBridgeDetails(nb)
  northWest3fPortals(nb)
  nb.finish(180)

  const southGroup = new T.Group()
  southGroup.name = '3F South Gate Grid Wall & Transition'
  scene.add(southGroup)
  const sb = new Batch(southGroup)
  southGateIlluminatedGridWall(sb)
  floorDistinctionBadges(sb)
  southBridgeSoffit(sb)
  southGateTransitionLanding(sb)
  sb.finish(190)

  return (p: Pos) => {
    const onUpper = p.y >= 2 && p.y <= 24
    paidGroup.visible = onUpper && p.x > -40 && p.x < 95 && p.z > -95 && p.z < 90
    bridgeGroup.visible = onUpper && p.x > -65 && p.x < 55 && p.z > -105 && p.z < 100
    southGroup.visible = p.y >= 1 && p.y <= 24 && p.x > -55 && p.x < 55 && p.z > -20 && p.z < 120
  }
}
