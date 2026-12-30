import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import type { Pos } from '../../../core/world.ts'
import { atriumBank, atriumLift, atriumLiftRange, atriumLiftZ, atriumStops } from './atriumLiftLayout.ts'
import { drawArrow, drawFloorCircle, SIGN_THEMES, signMaterial, umedaFaceMaterial } from '../signage/index.ts'

const pi = Math.PI
const sides = [-1, 1] as const
const bronze = 0x453b34
const champagne = 0xcec1ae
const limestone = 0xe4dcd0
const aluminum = 0xc5c9cc
const steelDoor = 0x9b9fa4
const darkFrame = 0x262b33
const darkFloor = 0x3b3835
const panelBacking = 0x525c66
const discGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)
const carSpacing = atriumBank.width / 3

const stone = new T.MeshStandardMaterial({
  roughness: 0.72,
  metalness: 0.08,
  emissive: 0x4f4438,
  emissiveIntensity: 0.42,
})
const doorMetal = new T.MeshStandardMaterial({
  color: 0xaeb2b7,
  roughness: 0.34,
  metalness: 0.78,
  emissive: 0x2a2d32,
  emissiveIntensity: 0.25,
})
const glassTint = new T.MeshStandardMaterial({
  userData: { glazing: true },
  color: 0x344c58,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
  metalness: 0.55,
  roughness: 0.14,
})

function floorIndicator(initial: string) {
  let last = ''
  const map = canvas(256, 128, () => {})
  const draw = (text: string, dir: -1 | 0 | 1) => {
    const key = text + '|' + dir
    if (key === last) return
    last = key
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#15181e'
    c.fillRect(0, 0, 256, 128)
    c.strokeStyle = '#6c5a44'
    c.lineWidth = 4
    c.strokeRect(4, 4, 248, 120)
    if (dir !== 0) {
      c.fillStyle = '#f8ca68'
      c.beginPath()
      if (dir > 0) {
        c.moveTo(46, 34)
        c.lineTo(74, 86)
        c.lineTo(18, 86)
      } else {
        c.moveTo(46, 94)
        c.lineTo(74, 42)
        c.lineTo(18, 42)
      }
      c.closePath()
      c.fill()
    }
    label(c, text, dir === 0 ? 128 : 156, 66, 64, '#fff1cf', 720, 'center', 150)
    map.needsUpdate = true
  }
  draw(initial, 0)
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return {
    draw,
    material,
  }
}

// Evening Atrium panorama printed behind tinted glass on the west (-Z) wall of
// the observation cabin so the enclosed ride layer reflects the Sky Saloon view.
function atriumPanorama() {
  const map = canvas(1024, 1024, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 1024)
    sky.addColorStop(0, '#101b33')
    sky.addColorStop(0.28, '#1b2c48')
    sky.addColorStop(0.58, '#293545')
    sky.addColorStop(1, '#1c1d24')
    c.fillStyle = sky
    c.fillRect(0, 0, 1024, 1024)
    // Iconic diagonal roof truss glow above the Atrium court
    c.strokeStyle = '#c8d2dc44'
    c.lineWidth = 5
    for (let x = -120; x < 1140; x += 96) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 120, 260)
      c.stroke()
      c.beginPath()
      c.moveTo(x + 120, 0)
      c.lineTo(x, 260)
      c.stroke()
    }
    // Warm multi-storey LUCUA 1100 gallery bands across the atrium
    for (let row = 0; row < 5; row++) {
      const y = 260 + row * 124
      c.fillStyle = '#332b26'
      c.fillRect(0, y, 1024, 18)
      c.fillStyle = '#ffd99958'
      c.fillRect(0, y + 18, 1024, 5)
      for (let col = 0; col < 6; col++) {
        const x = 32 + col * 166
        const warmBay = (row + col) % 3 !== 0
        c.fillStyle = warmBay ? '#8e623f88' : '#2a404c77'
        c.fillRect(x, y + 24, 144, 92)
        if (warmBay) {
          const glowGrad = c.createRadialGradient(x + 72, y + 52, 8, x + 72, y + 52, 76)
          glowGrad.addColorStop(0, '#fff2cfcc')
          glowGrad.addColorStop(1, '#ffcf8000')
          c.fillStyle = glowGrad
          c.fillRect(x, y + 24, 144, 92)
        }
      }
    }
    // Warm Toki-no-Hiroba / Atrium Plaza evening lights below
    const floorGlow = c.createRadialGradient(512, 920, 40, 512, 920, 420)
    floorGlow.addColorStop(0, '#ffe3a885')
    floorGlow.addColorStop(1, '#1c1d2400')
    c.fillStyle = floorGlow
    c.fillRect(0, 740, 1024, 284)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function operatingPanel(g: T.Group, b: Batch, front: number) {
  // One unnumbered insert between 10 and 5. Only the numbered windows
  // transmit light from the moving selection lamp behind the printed face.
  const slots = [...atriumStops].reverse().flatMap((s) => s.number === 5 ? [null, s] : [s])
  const buttonX = 76
  const buttonY = (row: number) => 88 + row * 104
  const map = canvas(384, 1152, (c) => {
    const metal = c.createLinearGradient(0, 0, 384, 0)
    metal.addColorStop(0, '#858787')
    metal.addColorStop(0.3, '#c3c5c6')
    metal.addColorStop(0.77, '#999b9b')
    metal.addColorStop(1, '#777a7e')
    c.fillStyle = metal
    c.fillRect(0, 0, 384, 1152)
    for (const [i, stop] of slots.entries()) {
      const y = buttonY(i)
      c.fillStyle = '#52555a'
      c.fillRect(buttonX - 41, y - 41, 82, 82)
      if (!stop) {
        c.fillStyle = '#b5b9bb'
        c.fillRect(buttonX - 39, y - 39, 78, 78)
        continue
      }
      c.clearRect(buttonX - 39, y - 39, 78, 78)
      const key = stop.number < 0 ? liftFloor(stop.number) : String(stop.number)
      label(c, key, buttonX, y, 47, '#1e2025', 560, 'center', 72)
      c.fillStyle = '#eff0ed'
      c.fillRect(139, y - 49, 221, 66)
      const [title, sub] = stop.jp.split('・')
      label(c, title, 249, y - (sub ? 30 : 16), 23, '#222526', 600, 'center', 209)
      if (sub) label(c, sub, 249, y - 3, 20, '#303033', 500, 'center', 209)
      c.fillStyle = '#313235'
      c.fillRect(139, y + 17, 221, 31)
      label(c, liftFloor(stop.number), 249, y + 33, 21, '#f7f6f2', 560, 'center')
    }
    for (const dir of sides) {
      const x = 192 + dir * 116
      c.fillStyle = '#e5e6e7'
      c.fillRect(x - 40, 1018, 80, 78)
      c.fillStyle = '#313235'
      for (const s of sides) {
        c.fillRect(x + 29 * s, 1033, 3, 48)
        c.beginPath()
        c.moveTo(x + s * (14 - dir * 10), 1057)
        c.lineTo(x + s * (14 + dir * 10), 1038)
        c.lineTo(x + s * (14 + dir * 10), 1076)
        c.fill()
      }
    }
  })
  const plate = new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: 0.3 })
  plate.name = 'North Central operating panel'
  const x = -0.97, y = 1.49, w = 0.46, h = 1.38
  b.block(x, y, front + 0.025, w + 0.02, h + 0.02, 0.036, darkFrame, steel)
  b.block(x, y, front + 0.006, w, h, 0.002, 0xd0d3d5, glow)
  b.wall(x, y, front, w, h, pi, plate)
  const lamp = new T.Mesh(
    new T.BoxGeometry(0.095, 0.095, 0.002),
    new T.MeshBasicMaterial({ color: 0xbdeaff, toneMapped: false }),
  )
  lamp.name = 'North Central selected button'
  lamp.visible = false
  g.add(lamp)
  return (to: number, active: boolean) => {
    const row = slots.findIndex((s) => s?.y === to)
    lamp.visible = active && row >= 0
    if (lamp.visible) lamp.position.set(x + (0.5 - buttonX / 384) * w, y + (0.5 - buttonY(row) / 1152) * h, front + 0.0025)
  }
}

// Architectural champagne-limestone, brushed-mullion, and glazed-transom cladding
// mounted cleanly proud of atrium.ts's dark 0x263140 east shaft backing wall (x=17.80)
// without overlapping any door leaves or static center/north car trims.
function dressEastShaftWall(b: Batch, y: number, d: number, wallH: number) {
  const uMin = -1.58
  const fullBank = y === 0 || y === 6 || y === 45
  const uMax = fullBank ? 7.92 : y === 39 ? 1.58 : 2.68
  const cx = (uMin + uMax) / 2
  const span = uMax - uMin
  const zFace = d + 0.012
  const doorTop = y === 6 ? 2.86 : 2.54

  // Determine vertical pier strips clear of door cutouts (south car at u=0; center/north cars at 3.167, 6.333 on 1F/2F)
  const cutouts: readonly [number, number][] = fullBank
    ? y === 6
      ? [
          [-0.86, 0.86],
          [3.167 - 1.12, 3.167 + 1.12],
          [6.333 - 1.12, 6.333 + 1.12],
        ]
      : [
          [-0.86, 0.86],
          [3.167 - 0.88, 3.167 + 0.88],
          [6.333 - 0.88, 6.333 + 0.88],
        ]
    : y === 26 ? [] : [[-0.86, 0.86]]

  const piers: [number, number][] = []
  let cursor = uMin
  for (const [lo, hi] of cutouts) {
    if (lo > cursor + 0.04) piers.push([cursor, lo])
    cursor = Math.max(cursor, hi)
  }
  if (uMax > cursor + 0.04) piers.push([cursor, uMax])

  // Lower warm limestone/champagne architectural piers with bronze plinth & horizontal joint reveals
  for (const [lo, hi] of piers) {
    const pw = hi - lo
    const pu = (lo + hi) / 2
    b.block(pu, doorTop / 2, zFace, pw, doorTop, 0.022, y === 45 ? 0x8c7767 : limestone, stone)
    b.block(pu, 0.09, zFace + 0.014, pw, 0.18, 0.018, bronze, steel)
    b.block(pu, 1.26, zFace + 0.012, pw - 0.02, 0.024, 0.014, bronze, steel)
  }

  // Upper transom / clerestory band above doors: glazed architectural panel bays with mullions & cornice cove
  const upperH = wallH - doorTop
  if (upperH > 0.25) {
    const upperCy = doorTop + upperH / 2
    b.block(cx, upperCy, zFace - 0.002, span, upperH, 0.016, champagne, stone)
    // Recessed tinted architectural glass transom strips echoing the glass observation shaft behind
    const glassBays: readonly [number, number][] = fullBank
      ? [
          [1.68, 4.66],
          [4.84, 7.82],
        ]
      : y === 12 || y === 18 || y === 26
        ? [[1.64, 2.58]]
        : []
    const gh = Math.max(0.28, upperH - 0.34)
    const gCy = doorTop + 0.14 + gh / 2
    for (const [lo, hi] of glassBays) {
      const gw = hi - lo
      const gu = (lo + hi) / 2
      b.block(gu, gCy, zFace + 0.01, gw, gh, 0.014, panelBacking, steel)
      b.block(gu, gCy, zFace + 0.024, gw - 0.06, gh - 0.06, 0.012, 0x89b3c0, glassTint)
      const subs = Math.max(1, Math.round(gw / 0.85))
      for (let i = 0; i <= subs; i++) {
        b.block(lo + (gw * i) / subs, gCy, zFace + 0.028, 0.036, gh, 0.026, aluminum, steel)
      }
      b.block(gu, doorTop + 0.14, zFace + 0.028, gw, 0.036, 0.028, aluminum, steel)
      b.block(gu, doorTop + 0.14 + gh, zFace + 0.028, gw, 0.036, 0.028, aluminum, steel)
    }
    // On 1F and 2F, continue the glazed architectural clerestory cleanly above the south car header (y>=3.44)
    if (fullBank && wallH > 3.9) {
      const sh = wallH - 3.66
      const sCy = 3.44 + sh / 2
      const slo = -1.46
      const shi = 1.48
      const sw = shi - slo
      const su = (slo + shi) / 2
      b.block(su, sCy, zFace + 0.01, sw, sh, 0.014, panelBacking, steel)
      b.block(su, sCy, zFace + 0.024, sw - 0.06, sh - 0.06, 0.012, 0x89b3c0, glassTint)
      for (let i = 0; i <= 3; i++) {
        b.block(slo + (sw * i) / 3, sCy, zFace + 0.028, 0.036, sh, 0.026, aluminum, steel)
      }
      b.block(su, 3.44, zFace + 0.028, sw, 0.036, 0.028, aluminum, steel)
      b.block(su, 3.44 + sh, zFace + 0.028, sw, 0.036, 0.028, aluminum, steel)
    }
    // Warm horizontal transom divider & upper cornice with recessed cove glow
    b.block(cx, doorTop + 0.015, zFace + 0.018, span, 0.048, 0.024, bronze, steel)
    b.block(cx, wallH - 0.06, zFace + 0.022, span + 0.02, 0.12, 0.038, bronze, steel)
    b.block(cx, wallH - 0.145, zFace + 0.026, span - 0.12, 0.036, 0.024, warm, glow)
  }

  // Vertical brushed-aluminum & bronze architectural bay mullions framing each elevator shaft
  const mullions = fullBank ? [-1.56, 1.58, 4.75, 7.9] : y === 39 ? [-1.56, 1.56] : [-1.56, 1.58, 2.65]
  for (const mu of mullions) {
    b.block(mu, wallH / 2, zFace + 0.022, 0.075, wallH, 0.042, bronze, steel)
    b.block(mu, wallH / 2, zFace + 0.046, 0.032, wallH - 0.08, 0.016, aluminum, steel)
  }
}

// OSC North 3F/5F: the public aisle turns south beyond the cars. This
// compact wall plate stays in view on portrait screens at the exit point.
function liftExitSign(b: Batch, y: 12 | 18, wall: number) {
  const [floor, jp, en] = y === 12 ? ['3F', '連絡橋口', 'Bridge Gate'] : ['5F', '時空の広場', 'Toki Plaza']
  const theme = SIGN_THEMES.osc
  const width = 0.736, height = 0.356
  const face = signMaterial(
    'atrium-lift-exit-' + floor,
    width,
    height,
    (c, w, h) => {
      c.fillStyle = theme.bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = theme.accent
      c.fillRect(w * 0.766, 0, w * 0.234, h)
      drawArrow(c, w * 0.883, h / 2, h * 0.307, 'right', theme.accentInk)
      drawFloorCircle(c, w * 0.13, h * 0.325, h * 0.312, floor, theme.fg, theme.bg)
      label(c, jp, w * 0.245, h * 0.225, h * 0.187, theme.fg, 760, 'left', w * 0.47)
      label(c, en, w * 0.245, h * 0.459, h * 0.116, theme.sub, 580, 'left', w * 0.47)
      c.fillStyle = theme.rule
      c.fillRect(w * 0.051, h * 0.627, w * 0.664, h * 0.008)
      label(c, 'LUCUA', w * 0.058, h * 0.807, h * 0.132, theme.fg, 760, 'left', w * 0.33)
      label(c, 'ルクア', w * 0.41, h * 0.807, h * 0.117, theme.sub, 590, 'left', w * 0.29)
    },
    {
      pxPerMeter: 1160,
      name: 'North Central lift exit ' + floor,
      theme: 'osc',
      role: 'umeda-wayfinding',
      arrows: ['right'],
      texts: [floor, jp, en, 'LUCUA', 'ルクア'],
    },
  )
  b.block(0, 1.38, wall - 0.03, width + 0.022, height + 0.022, 0.02, bronze, steel)
  b.wall(0, 1.38, wall - 0.043, width, height, pi, face)
}

// Illuminated stone framing, ceiling soffit, cove lighting & architectural wall
// articulation for the 3F (y=12), 5F (y=18), and 7F (y=26) lift lobbies.
function dressUpperLobby(b: Batch, y: number, d: number, soffitH: number) {
  const uNorth = 2.66 // world z = -76.0 (north balustrade)
  // 3F extends south along access corridor to z=-65.0; 5F extends to z=-68.43 (clear of atriumGallery i===2 cut).
  const uSouth = y === 12 ? -8.35 : y === 18 ? -4.9 : -1.58
  const uMid = (uSouth + uNorth) / 2
  const uLen = uNorth - uSouth
  const v0 = d // 1.95 (east shaft wall x=17.80)
  const vCanopy = 3.24 // world x = 19.09 (clear of atriumGallery east slabs)
  const vMid = (v0 + vCanopy) / 2
  const vDepth = vCanopy - v0 // 1.29 m

  // Warm limestone ceiling canopy soffit with bronze edge fascia, dual linear LED coves & circular downlights
  b.block(uMid, soffitH + 0.05, vMid, uLen, 0.1, vDepth, limestone, stone)
  b.block(uMid, soffitH - 0.01, vCanopy - 0.03, uLen, 0.09, 0.07, bronze, steel)
  b.block(uMid, soffitH - 0.015, v0 + 0.08, uLen - 0.16, 0.032, 0.05, 0xffefd2, glow)
  b.block(uMid, soffitH - 0.015, vCanopy - 0.09, uLen - 0.16, 0.032, 0.05, 0xffefd2, glow)

  const downlights = Math.max(3, Math.round(uLen / 1.9))
  for (let i = 0; i < downlights; i++) {
    const lu = uSouth + ((i + 0.5) * uLen) / downlights
    b.block(lu, soffitH - 0.012, vMid, 0.24, 0.028, 0.24, bronze, steel, 0, 0, 0, discGeo)
    b.block(lu, soffitH - 0.028, vMid, 0.17, 0.016, 0.17, 0xfff3d8, glow, 0, 0, 0, discGeo)
  }

  // On 3F (y=12) and 5F (y=18): full-height champagne-limestone east wall cladding +
  // bright east-overhang acoustic soffit & warm LED strip across v∈[3.24, 3.96].
  // On 3F, cut a clean 3.6 m walk-through portal (world z∈[-69.5, -65.9], local
  // u∈[-7.433, -3.833], y∈[0, 2.68]) directly from the atriumLift3 hall into LUCUA East 3F.
  if (y === 12 || y === 18) {
    const eastV = 3.96 // world x = 19.81 (cleanly inside x=19.84/19.93 wall, 0.75 m clear of x=19.06 landing)
    const eastH = 3.2 // cleanly below 3.23 soffit (zero coplanar overlap)
    liftExitSign(b, y, eastV)
    if (y === 12) {
      const pLo = -7.433 // world z = -65.9
      const pHi = -3.833 // world z = -69.5
      const pMid = (pLo + pHi) / 2 // -5.633 (world z = -67.7)
      const pW = pHi - pLo // 3.6 m
      const pH = 2.68
      for (const [s0, s1] of [
        [uSouth, pLo],
        [pHi, uNorth],
      ]) {
        const slen = s1 - s0
        const smid = (s0 + s1) / 2
        b.block(smid, eastH / 2, eastV, slen, eastH, 0.04, champagne, stone)
        b.block(smid, 0.1, eastV - 0.024, slen, 0.2, 0.024, bronze, steel)
      }
      // Transom header above the 3F LUCUA East portal (y ∈ [2.68, 3.20])
      b.block(pMid, (pH + eastH) / 2, eastV, pW, eastH - pH, 0.04, champagne, stone)
      for (const ju of [pLo + 0.05, pHi - 0.05]) {
        b.block(ju, pH / 2, eastV - 0.015, 0.1, pH, 0.09, bronze, steel)
      }
      b.block(pMid, pH + 0.035, eastV - 0.015, pW + 0.06, 0.07, 0.09, bronze, steel)
      b.block(pMid, 2.95, eastV - 0.042, 2.48, 0.4, 0.04, darkFrame, steel)
      b.wall(
        pMid,
        2.95,
        eastV - 0.068,
        2.4,
        0.36,
        pi,
        umedaFaceMaterial(
          { jp: 'ルクア 3F 入口', en: 'LUCUA East 3F', floor: '3F', align: 'center' },
          2.4,
          0.36,
          'lucua',
          'Atrium lift 3F east LUCUA portal header',
        ),
      )
      b.block(uMid, eastH - 0.08, eastV - 0.028, uLen, 0.038, 0.026, 0xffefd2, glow)
    } else {
      b.block(uMid, eastH / 2, eastV, uLen, eastH, 0.04, champagne, stone)
      b.block(uMid, 0.1, eastV - 0.024, uLen, 0.2, 0.024, bronze, steel)
      b.block(uMid, eastH - 0.08, eastV - 0.028, uLen, 0.038, 0.026, 0xffefd2, glow)
    }
    // Bright acoustic soffit panel lining the east overhang strip (v ∈ [3.24, 3.96]) at local y = 3.23
    b.block(uMid, 3.23, 3.6, uLen, 0.04, 0.72, limestone, stone)
    b.block(uMid, 3.2, 3.6, uLen - 0.2, 0.025, 0.08, 0xfff1d4, glow)
    const bays = Math.max(4, Math.round(uLen / 2.0))
    for (let i = 0; i <= bays; i++) {
      const pu = uSouth + (uLen * i) / bays
      if (y === 12 && pu > -7.45 && pu < -3.8) continue
      b.block(pu, eastH / 2, eastV - 0.026, 0.065, eastH, 0.036, bronze, steel)
    }
    if (y === 18) {
      // Crisp bronze trim caps along the exposed west & south edges of the 5F entry canopy
      const openLen = -1.58 - uSouth
      b.block((uSouth - 1.58) / 2, soffitH + 0.02, v0 + 0.035, openLen, 0.14, 0.07, bronze, steel)
      b.block(uSouth + 0.035, soffitH + 0.02, vMid, 0.07, 0.14, vDepth, bronze, steel)
      b.block(uSouth + 0.035, 3.23, 3.6, 0.07, 0.08, 0.72, bronze, steel)
    }
  }

  // On 3F (y=12): overhead double-sided OSC directional blade at the south shaft corner (u=-1.62, world z=-71.71).
  if (y === 12) {
    const bladeW = 1.24
    const bladeH = 0.36
    const bladeSouth = umedaFaceMaterial(
      { jp: 'ノース中央エレベーター', en: 'North Central Lift · ' + atriumLiftRange, floor: '3F', icons: ['elevator'] },
      bladeW,
      bladeH,
      'osc',
      'Atrium lift 3F approach blade south',
    )
    const bladeNorth = umedaFaceMaterial(
      { jp: '連絡橋口・3F 連絡通路', en: 'Bridge Gate · 3F Sky Corridor', floor: '3F', badges: ['JR'] },
      bladeW,
      bladeH,
      'osc',
      'Atrium lift 3F approach blade north',
    )
    b.block(-1.62, 2.94, vMid, 0.08, bladeH + 0.06, bladeW + 0.06, darkFrame, steel)
    b.wall(-1.666, 2.94, vMid, bladeW, bladeH, -pi / 2, bladeSouth)
    b.wall(-1.574, 2.94, vMid, bladeW, bladeH, pi / 2, bladeNorth)
    for (const rv of [vMid - 0.42, vMid + 0.42]) {
      b.block(-1.62, 3.34, rv, 0.03, 0.44, 0.03, bronze, steel)
    }
  }

  // On 7F (y=26): keep east side (x >= 19.47) 100% open into LUCUA 7F gallery,
  // adding a bright warm under-overhang cove strip at local y = 2.74 (world 28.74).
  if (y === 26) {
    b.block(uMid, 2.74, 3.6, uLen, 0.04, 0.72, limestone, stone)
    b.block(uMid, 2.71, 3.6, uLen - 0.2, 0.025, 0.08, 0xfff1d4, glow)
  }
}

function landingPortal(
  scene: T.Scene,
  y: number,
  floorNum: number,
  ledMat: T.Material,
) {
  const { shaft } = atriumLift
  const d = shaft.depth / 2 // 1.95 (east face at local z = +1.95 -> world x = 17.80)
  const hw = shaft.width / 2 // 1.45
  const floorCode = liftFloor(floorNum)
  const g = new T.Group()
  g.name = 'Atrium observation lift ' + floorCode
  g.position.set(atriumLift.x, y, atriumLift.z)
  g.rotation.y = shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const doorH = 2.24
  const jambW = 0.22

  // The basements and cinema landings lie outside the glass shaft in atrium.ts.
  if (y === -6 || y === -12) {
    const h = y === -12 ? 4.35 : 4.34
    // Back (-Z) and side (±X) limestone walls with bronze corner reveals
    b.block(0, h / 2, -d + 0.14, shaft.width - 0.6, h, 0.28, limestone, stone)
    for (const s of sides) {
      b.block(s * (hw - 0.14), h / 2, -0.13, 0.28, h, shaft.depth - 0.34, limestone, stone)
      b.block(s * (hw - 0.01), h / 2, -d + 0.01, 0.08, h, 0.08, bronze, steel)
      b.block(s * (hw - 0.01), h / 2, d - 0.01, 0.08, h, 0.08, bronze, steel)
      // Side plinth + glowing top cornice
      b.block(s * (hw + 0.01), 0.12, 0, 0.04, 0.24, shaft.depth - 0.12, bronze, steel)
      b.block(s * (hw + 0.01), h - 0.14, 0, 0.04, 0.22, shaft.depth - 0.12, bronze, steel)
      b.block(s * (hw + 0.02), h - 0.27, 0, 0.03, 0.04, shaft.depth - 0.2, warm, glow)
    }
    b.block(0, 0.12, -d - 0.01, shaft.width - 0.12, 0.24, 0.04, bronze, steel)
    b.block(0, h - 0.14, -d - 0.01, shaft.width - 0.12, 0.22, 0.04, bronze, steel)
    // East front flanking piers and lintel above doorway
    for (const s of sides) {
      b.block(s * 1.02, h / 2, d - 0.14, 0.84, h, 0.28, champagne, stone)
    }
    b.block(0, doorH + (h - doorH) / 2, d - 0.14, 1.2, h - doorH - 0.01, 0.28, champagne, stone)
    // B2/B1 wayfinding plaques on north (-X) and south (+X) shaft faces
    const sideSign = umedaFaceMaterial(
      {
        jp: 'ノース中央エレベーター',
        en: 'North Central Lift · ' + atriumLiftRange,
        floor: floorCode,
        icons: ['elevator'],
      },
      2.6,
      0.48,
      'osc',
      `Atrium lift ${floorCode} side`,
    )
    b.wall(hw + 0.032, 3.22, 0, 2.6, 0.48, pi / 2, sideSign)
    b.wall(-hw - 0.032, 3.22, 0, 2.6, 0.48, -pi / 2, sideSign)
  } else {
    const wallH = y === 0 ? 4.6 : y === 6 ? 4.95 : y === 12 ? 3.55 : y === 39 ? 4.18 : y === 45 ? 4.8 : 3.45
    if (y === 45) {
      // Return the solid lift wall behind the two closed cars. The opening
      // at the south end must be clear all the way into the moving cabin.
      const u0 = -carSpacing / 2
      const u1 = atriumBank.width + u0
      for (const [lo, hi] of [[u0, -0.62], [0.62, u1]]) {
        b.block((lo + hi) / 2, wallH / 2, d - 0.12, hi - lo, wallH, 0.24, bronze, steel)
      }
      b.block(0, (wallH + doorH) / 2, d - 0.12, 1.24, wallH - doorH, 0.24, bronze, steel)
    }
    dressEastShaftWall(b, y, d, wallH)
    if (y === 12 || y === 18) {
      dressUpperLobby(b, y, d, wallH)
    }
  }

  // Portal jambs, transom, brushed stainless surround, warm LED door-jamb halos,
  // LED hall indicator, and call button panel.
  for (const s of sides) {
    b.block(s * (0.6 + jambW / 2), doorH / 2, d + 0.032, jambW, doorH, 0.09, aluminum, steel)
    b.block(s * 0.59, doorH / 2, d - 0.04, 0.04, doorH, 0.14, bronze, steel)
    b.block(s * 0.835, doorH / 2 + 0.04, d + 0.068, 0.022, doorH - 0.16, 0.02, 0xfff2d6, glow)
  }
  b.block(0, doorH + 0.14, d + 0.036, 1.24 + jambW * 2, 0.28, 0.1, aluminum, steel)
  b.block(0, doorH + 0.004, d + 0.055, 1.24, 0.022, 0.05, 0xfff2d6, glow)
  b.block(0, doorH + 0.14, d + 0.094, 0.56, 0.22, 0.026, darkFrame, steel)
  b.wall(0, doorH + 0.14, d + 0.11, 0.46, 0.18, 0, ledMat)

  // Call button column on right jamb (+X in local frame = north side)
  b.block(0.96, 1.08, d + 0.044, 0.16, 0.42, 0.05, darkFrame, steel)
  b.block(0.96, 1.15, d + 0.076, 0.06, 0.06, 0.018, 0xffe096, glow)
  b.block(0.96, 1.01, d + 0.076, 0.06, 0.06, 0.018, 0xffe096, glow)

  // OSC header uses the same endpoints as the in-car directory.
  const headerY = y === 39 ? 3.268 : 2.98
  const headerMat = umedaFaceMaterial(
    {
      jp: 'ノース中央エレベーター',
      en: 'North Central Lift · ' + atriumLiftRange,
      floor: floorCode,
      icons: ['elevator'],
    },
    2.54,
    0.47,
    'osc',
    `Atrium lift header ${floorCode}`,
  )
  b.block(0, headerY, d + 0.042, 2.6, 0.52, 0.07, darkFrame, steel)
  b.wall(0, headerY, d + 0.086, 2.54, 0.47, 0, headerMat)

  // The centre and north cars are architectural only, not extra call points.
  if (y === 0 || y === 45) {
    for (const u of [carSpacing, 2 * carSpacing]) {
      for (const s of sides) {
        b.block(u + s * 0.305, doorH / 2, d + 0.006, 0.59, doorH, 0.032, steelDoor, steel)
        b.block(u + s * (0.62 + jambW / 2), doorH / 2, d + 0.032, jambW, doorH, 0.09, aluminum, steel)
      }
      b.block(u, doorH + 0.14, d + 0.036, 1.24 + jambW * 2, 0.28, 0.1, aluminum, steel)
      b.block(u, doorH + 0.14, d + 0.094, 0.42, 0.13, 0.03, 0xffdb90, glow)
    }
  }

  // Yellow tactile warning pad & ribbed guide strip on the east landing apron
  const padZ = d + shaft.approach
  b.block(0, 0.015, padZ, 1.6, 0.024, 0.42, 0xe1aa30)
  for (let i = -8; i <= 8; i++) {
    for (let j = -2; j <= 2; j++) {
      b.block(i * 0.085, 0.033, padZ + j * 0.078, 0.03, 0.014, 0.03, 0xffdd51)
    }
  }
  for (const u of [-0.12, -0.06, 0, 0.06, 0.12]) {
    b.block(u, 0.014, d + shaft.approach / 2, 0.032, 0.02, shaft.approach - 0.4, 0xf4bb42)
  }
  b.finish(85)

  // Animated landing door leaves sliding open from center
  const leafGeo = new T.BoxGeometry(0.584, doorH - 0.02, 0.044)
  const leaves = sides.map((s) => {
    const mesh = new T.Mesh(leafGeo, doorMetal)
    mesh.position.set(0.294 * s, doorH / 2, d - 0.045)
    mesh.userData.slideClosedX = 0.294 * s
    mesh.userData.slideOpenX = 0.875 * s
    g.add(mesh)
    return mesh
  })

  return {
    g,
    y,
    slide: (open: number) => {
      const q = 0.294 + 0.581 * open
      leaves[0].position.x = -q
      leaves[1].position.x = q
    },
  }
}

function observationCabin(scene: T.Scene, ledMat: T.Material) {
  const g = new T.Group()
  g.name = 'North Gate Atrium lift cabin'
  g.visible = false
  // Park at its resting shaft coordinates instead of (0,0,0) to stay separate
  // from JR/HERBIS cabin prefabs in offline matrix audits.
  g.position.set(atriumLift.x, 6, atriumLift.z)
  g.rotation.y = atriumLift.shaft.yaw
  scene.add(g)

  const b = new Batch(g)
  const w = 2.66 // local X
  const d = 3.56 // local Z (east door at +1.78, panoramic Atrium glass at -1.78)
  const h = 2.64
  const hd = d / 2
  const hw = w / 2

  // Floor & illuminated coffered ceiling
  b.block(0, -0.042, 0, w, 0.078, d, darkFloor, stone)
  b.block(0, 0.014, hd - 0.08, w - 0.08, 0.018, 0.16, aluminum, steel)
  b.block(0, h + 0.04, 0, w, 0.08, d, darkFrame, steel)
  for (const x of [-0.62, 0.62]) {
    for (const z of [-0.95, 0, 0.95]) {
      b.block(x, h - 0.018, z, 0.96, 0.024, 0.72, 0xfff0d2, glow)
    }
  }
  b.block(0, h - 0.02, 0, 0.16, 0.05, d - 0.12, bronze, steel)

  // Warm limestone & champagne-bronze side walls (±X) with brushed handrails
  for (const s of sides) {
    b.block(s * (hw + 0.03), h / 2, 0, 0.06, h - 0.02, d - 0.02, champagne, stone)
    b.block(s * (hw - 0.01), 0.12, 0, 0.04, 0.22, d - 0.12, bronze, steel)
    b.block(s * (hw - 0.01), h - 0.1, 0, 0.04, 0.18, d - 0.12, bronze, steel)
    b.pipe(s * (hw - 0.08), 0.92, -hd + 0.25, s * (hw - 0.08), 0.92, hd - 0.35, 0.042, aluminum, steel)
    for (const z of [-1.1, 0, 1.1]) {
      b.block(s * (hw - 0.01), h / 2, z, 0.025, h - 0.44, 0.03, bronze, steel)
    }
  }

  // Panoramic west wall (-Z): evening Atrium vista behind glass + bronze mullions + handrail
  b.wall(0, h / 2, -hd - 0.02, w - 0.06, h - 0.08, 0, atriumPanorama())
  b.wall(0, h / 2, -hd + 0.02, w - 0.06, h - 0.08, 0, glassTint)
  for (const x of [-hw + 0.05, -0.58, 0.58, hw - 0.05]) {
    b.block(x, h / 2, -hd + 0.03, 0.07, h - 0.04, 0.06, bronze, steel)
  }
  b.block(0, 0.29, -hd + 0.04, w - 0.18, 0.54, 0.04, darkFrame, steel)
  b.pipe(-hw + 0.14, 0.92, -hd + 0.12, hw - 0.14, 0.92, -hd + 0.12, 0.044, aluminum, steel)

  // East door wall (+Z) flanking returns, header LED display & Car Operating Panel
  for (const s of sides) {
    b.block(s * 0.97, h / 2, hd - 0.035, 0.68, h - 0.04, 0.06, aluminum, steel)
  }
  b.block(0, 2.44, hd - 0.035, w - 0.04, 0.38, 0.07, darkFrame, steel)
  b.wall(0, 2.44, hd - 0.078, 0.52, 0.2, pi, ledMat)

  const select = operatingPanel(g, b, hd - 0.13)
  b.finish()

  // Inner cabin sliding doors synchronized with landing doors
  const innerGeo = new T.BoxGeometry(0.584, 2.22, 0.042)
  const innerDoors = sides.map((s) => {
    const m = new T.Mesh(innerGeo, doorMetal)
    m.position.set(0.294 * s, 1.11, hd - 0.06)
    g.add(m)
    return m
  })

  g.traverse((o) => o.layers.set(cabinLayer))

  return {
    g,
    slide: (open: number) => {
      const q = 0.294 + 0.581 * open
      innerDoors[0].position.x = -q
      innerDoors[1].position.x = q
    },
    select,
  }
}

export function atriumLiftArt(scene: T.Scene) {
  // Preserve the illuminated 7F crosswalk, with a solid wall instead of a
  // door, a tactile boarding pad or a call button on this non-stop floor.
  const gallery = new T.Group()
  gallery.position.set(atriumLift.x, 26, atriumLift.z)
  gallery.rotation.y = atriumLift.shaft.yaw
  scene.add(gallery)
  const b = new Batch(gallery)
  dressEastShaftWall(b, 26, atriumLift.shaft.depth / 2, 3.22)
  dressUpperLobby(b, 26, atriumLift.shaft.depth / 2, 3.22)
  b.finish(85)

  const led = floorIndicator('2F')
  const portals = atriumLift.levels.map((y, i) => landingPortal(scene, y, atriumLift.numbers[i], led.material))
  const cabin = observationCabin(scene, led.material)

  return (_time: number, p: Pos, ride?: LiftRide) => {
    const dist = Math.hypot(p.x - atriumLift.x, p.z - atriumLift.z)
    gallery.visible = dist < 95 && Math.abs(p.y - gallery.position.y) < 5.2
    const docked = ride && (ride.y === ride.from || ride.y === ride.to)
    const open = docked ? ride.open : 0

    for (const { g, y, slide } of portals) {
      g.visible = dist < 95 && Math.abs(p.y - y) < 5.2
      slide(docked && ride.y === y ? open : 0)
    }

    cabin.g.visible = !!ride
    if (!ride) {
      if (dist < 95) {
        let best = 0
        for (let i = 1; i < atriumLift.levels.length; i++) {
          if (Math.abs(atriumLift.levels[i] - p.y) < Math.abs(atriumLift.levels[best] - p.y)) best = i
        }
        led.draw(liftFloor(atriumLift.numbers[best]), 0)
      }
      return
    }
    const dir: -1 | 0 | 1 = ride.moving ? (ride.to > ride.from ? 1 : -1) : 0
    led.draw(liftFloor(ride.floor), dir)
    cabin.g.position.set(atriumLift.x, ride.y, atriumLift.z)
    cabin.slide(open)
    cabin.select(ride.to, ride.y !== ride.to)
  }
}

export { atriumLiftZ }
