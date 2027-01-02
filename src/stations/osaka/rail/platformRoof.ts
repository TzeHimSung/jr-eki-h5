import * as T from 'three'
import { Batch, moduleCanvas, glow, label, rod16, steel, warm, type Color } from '../../../core/art.ts'
import { localPoint } from '../../../core/world.ts'
import { ramps } from '../layout.ts'
import { surfaces } from '../world.ts'
import { bridgeLifts } from '../lifts/bridgeLiftLayout.ts'
import { westDeckFor, umekitaPlatformLifts } from '../lifts/westLiftLayout.ts'
import { fenceSpans } from '../station/flightEdges.ts'
import { coveWash, umekitaLight } from '../station/jrOptics.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { addWellCollar, archPlasterMat } from '../station/plenumKit.ts'
import { undergroundBoardXs } from './railProfiles.ts'
import { JR, JR_LINES, signMaterial, type JrLineCode } from '../signage/index.ts'
import { platformAt, platformPosts, stationSign, tracks, type Platform } from './rail.ts'
import { hangLoopPlate, stationPlate } from './loopSigns.ts'
import { platformVault } from './platformVault.ts'
import { loopCeiling, platformFittings } from './loopCeiling.ts'
import { pillarDirections } from './loopDetails.ts'
import { posters } from '../signage/posters.ts'

export const loopSoffitY = 4.57

// A local frame for the transverse members, furniture and island signs.
// Bake it into the instances so the long platform does not cost a draw per bay.
export class Bay extends Batch {
  origin = { x: 0, z: 0, yaw: 0 }
  at(x: number, z: number) {
    return localPoint(this.origin.x, this.origin.z, this.origin.yaw, x, z)
  }
  override block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Color,
    m?: T.Material,
    ry = 0,
    rx = 0,
    rz = 0,
    g?: T.BufferGeometry,
  ) {
    const [X, Z] = this.at(x, z)
    super.block(X, y, Z, w, h, d, c, m, ry + this.origin.yaw, rx, rz, g)
  }
  override pipe(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    d: number,
    c: Color,
    m?: T.Material,
    rect = false,
    smooth = false,
  ) {
    const a = this.at(x, z),
      b = this.at(X, Z)
    super.pipe(a[0], y, a[1], b[0], Y, b[1], d, c, m, rect, smooth)
  }
}

const charcoal = 0x394348,
  aluminium = 0xb8c0bd,
  slate = 0x5b696c
const pane = new T.PlaneGeometry()
const clear = new T.MeshStandardMaterial({
  userData: { glazing: true },
  color: 0xb6cdc9,
  metalness: 0.38,
  roughness: 0.236,
  opacity: 0.32,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
})
const windGlass = new T.MeshStandardMaterial({
  userData: { glazing: true },
  color: 0xaad0de,
  metalness: 0.44,
  roughness: 0.16,
  opacity: 0.28,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
})
const frostedGlass = new T.MeshStandardMaterial({
  color: 0xdce6ea,
  metalness: 0.18,
  roughness: 0.56,
  opacity: 0.52,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
})
const perforatedTray = new T.MeshStandardMaterial({
  roughness: 0.36,
  metalness: 0.48,
  map: moduleCanvas(512, 128, (c) => {
    c.fillStyle = '#aeb6b9'
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = '#cfd6d8'
    c.fillRect(0, 58, 512, 12)
    c.fillStyle = '#6f787c'
    c.fillRect(0, 0, 512, 8)
    c.fillRect(0, 120, 512, 8)
    c.fillStyle = '#252b30'
    for (let x = 10; x < 512; x += 24) {
      c.fillRect(x, 18, 12, 30)
      c.fillRect(x, 80, 12, 30)
    }
  }),
})
const acousticSoffit = new T.MeshStandardMaterial({
  roughness: 0.52,
  metalness: 0.14,
  emissive: 0x383631,
  emissiveIntensity: 0.06,
  map: moduleCanvas(512, 512, (c) => {
    c.fillStyle = '#e7e5dd'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#b9b6ae'
    for (let i = 0; i < 512; i += 128) {
      c.fillRect(0, i, 512, 2)
      c.fillRect(i, 0, 2, 512)
    }
    c.fillStyle = '#cfcdc4'
    for (let y = 16; y < 512; y += 16) {
      for (let x = 16; x < 512; x += 16) {
        c.fillRect(x, y, 2, 2)
      }
    }
  }),
})
const louvres = new T.MeshStandardMaterial({
  roughness: 0.43,
  metalness: 0.34,
  map: moduleCanvas(512, 192, (c) => {
    c.fillStyle = '#202427'
    c.fillRect(0, 0, 512, 192)
    for (let x = 31; x < 512; x += 96) {
      c.fillStyle = '#51565c'
      c.fillRect(x, 0, 6, 192)
    }
    for (let y = 0; y < 192; y += 24) {
      c.fillStyle = '#969d9e'
      c.fillRect(0, y, 512, 17)
      c.fillStyle = '#eceeea'
      c.fillRect(0, y, 512, 2)
      c.fillStyle = '#616a6d'
      c.fillRect(0, y + 13, 512, 4)
    }
  }),
})

type Cover = 'open' | 'glass' | 'vault' | 'bridge' | 'west' | 'north'

const dome = new T.SphereGeometry(0.5, 16, 6, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2)
dome.name = 'Canopy CCTV dome'

// The outboard ends of the cross-member remain continuous even beside stair
// wells. Swap shoulders each time so neither PA nor CCTV shadows the lamp run.
function wingFittings(b: Bay, half: number, side: number) {
  const { paintedSteel, perforatedMetal } = jrPbr()
  const z = side * (half - 0.62)
  const pitch = 0.26
  const body = 0x262c32
  b.block(0, 4.59, z, 0.206, 0.036, 0.31, slate, steel)
  for (const d of [-1, 1]) {
    const x = d * 0.181
    b.pipe(d * 0.046, 4.58, z, x, 4.34, z, 0.042, aluminium, steel, true)
    b.block(x, 4.298, z, 0.259, 0.244, 0.407, body, paintedSteel, 0, 0, -d * pitch)
    b.block(x + d * 0.133 * Math.cos(pitch), 4.298 - 0.133 * Math.sin(pitch), z,
      0.012, 0.207, 0.366, 0x808c93, perforatedMetal, 0, 0, -d * pitch)
  }
  b.block(0, 4.586, -z, 0.226, 0.044, 0.226, aluminium, steel)
  b.block(0, 4.524, -z, 0.21, 0.086, 0.21, 0xebece7, paintedSteel, 0, 0, 0, rod16)
  b.block(0, 4.477, -z, 0.198, 0.024, 0.198, charcoal, steel, 0, 0, 0, rod16)
  b.block(0, 4.469, -z, 0.168, 0.166, 0.168, 0x172432, steel, 0, 0, 0, dome)
  b.pipe(0.043 * side, 4.427, -z, 0.065 * side, 4.406, -z, 0.042, 0x517896, steel, false, true)
}

function glassWing(b: Bay, l: number, s: number, gap: number, cover: number) {
  const v = (s * (cover + gap)) / 2
  const slope = Math.atan(0.063)
  const width = (cover - gap) / Math.cos(slope)
  const h = 5.348 - Math.abs(v) * 0.063
  b.block(0, h, v, l + 0.003, width, 1, 0xffffff, clear, 0, -Math.PI / 2 + s * slope, 0, pane)
  const n = Math.ceil(l / 1.76)
  for (let i = 0; i < n; i++) {
    const x = l * (i / n - 0.5)
    b.block(x, h - 0.028, v, 0.042, 0.074, width, slate, steel, 0, s * slope)
    b.block(x, h + 0.013, v, 0.062, 0.016, width, aluminium, steel, 0, s * slope)
  }
  for (let j = 1; j < 3; j++) {
    const z = gap + ((cover - gap) * j) / 3
    b.block(0, 5.331 - z * 0.063, s * z, l, 0.064, 0.051, slate, steel)
  }
  b.block(0, h - 0.112, v, 0.189, 0.194, width, charcoal, steel, 0, s * slope)
  b.block(0, h - 0.208, v, 0.227, 0.033, width, aluminium, steel, 0, s * slope)
  b.block(0, 5.348 - cover * 0.063 - 0.093, s * cover, l + 0.058, 0.23, 0.118, slate, steel)
  b.block(0, 5.348 - cover * 0.063 - 0.027, s * (cover - 0.094), l + 0.058, 0.089, 0.143, aluminium, steel)
}

// Keep the LED tubes separate. The dark sleeves are visible even from the
// next platform; the longitudinal wiring is screened on the underside.
function lights(b: Bay, l: number, v: number, s: number, inside: boolean) {
  const { paintedSteel } = jrPbr()
  const steelwork = inside ? 0xbfc8c6 : slate
  b.block(0, 4.526, v, l + 0.022, 0.116, 0.476, steelwork, steel)
  b.block(0, 4.466, v, l + 0.024, 0.032, 0.336, 0x293238, paintedSteel)
  const n = Math.max(1, Math.round(l / 2.73))
  for (const d of [-1, 1]) {
    b.block(0, 4.614, v + d * 0.178, l + 0.034, 0.064, 0.047, charcoal, paintedSteel)
    for (let i = 0; i < n; i++) {
      const x = l * ((i + 0.5) / n - 0.5)
      b.block(x, 4.432, v + d * 0.094, l / n - 0.144, 0.05, 0.067, inside ? 0xf3fcff : 0xffefdb, glow)
      b.block(x + l / (2 * n) - 0.036, 4.428, v + d * 0.094, 0.127, 0.073, 0.099, charcoal, paintedSteel)
    }
  }
  for (const u of [-0.36, 0.36]) {
    b.block(l * u, 4.666, v, 0.073, 0.039, 0.515, aluminium, steel)
    b.block(l * u, 4.732, v + s * 0.185, 0.043, 0.298, 0.052, steelwork, steel)
  }
}

// Deck soffit and daylight joints seen looking up from the platform.
function bridge(
  b: Bay,
  l: number,
  s: number,
  gap: number,
  cover: number,
  acoustic = false,
  liftBay = false,
) {
  const { paintedSteel } = jrPbr()
  const v = (s * (cover + gap)) / 2,
    width = cover - gap
  b.block(0, 5.173, v, 0.218, 0.287, width, 0x5c686b, steel)
  b.block(0, 5.031, v, 0.423, 0.063, width, 0xadbbb9, steel)
  b.block(0, 5.313, v, l + 0.012, 0.132, width, 0x909593, archPlasterMat())
  for (let j = 0; j < 7; j++) b.block(((j - 3) * l) / 7, 5.199, v, 0.042, 0.111, width, slate, steel)
  for (const dx of [-0.318, 0.318]) b.block(l * dx, 4.87, s * (cover - 1.84), 0.063, 0.712, 0.063, aluminium, paintedSteel)
  if (!gap) {
    b.block(0, 5.117, s * 0.635, l, 0.215, 0.528, 0x263740, steel)
    b.block(0, 4.997, s * 0.635, l - 0.12, 0.037, 0.137, 0xffebc7, glow)
  }
  if (acoustic) {
    // Segmented off-white acoustic soffit cassettes framed cleanly between the
    // cross-girders above Platforms 3-11 (y = 5.08 m, >5.0 m headroom; opens
    // around bridgeLift shafts at |z| <= 1.52 m and stair wells).
    const inner = Math.max(gap, liftBay ? 1.54 : 1.04)
    const outer = cover - 0.34
    const panW = outer - inner
    if (panW > 0.35) {
      const pz = s * (inner + outer) * 0.5
      const segL = l * 0.5 - 0.26
      if (segL > 0.4) {
        for (const sx of [-1, 1]) {
          const cx = sx * l * 0.25
          b.block(cx, 5.082, pz, segL, 0.044, panW, 0xf2f0e8, acousticSoffit)
          b.block(cx, 5.042, pz, segL - 0.36, 0.02, 0.11, 0xfff3dc, glow)
          for (const edgeZ of [s * inner, s * outer]) {
            b.block(cx, 5.048, edgeZ, segL + 0.02, 0.036, 0.052, aluminium, steel)
          }
        }
      }
    }
  }
}

function steelwork(
  b: Bay,
  kind: Cover,
  l: number,
  half: number,
  gap: number,
  acousticBridge = false,
  liftBay = false,
) {
  const { matteRubber, paintedSteel } = jrPbr()
  const cover = half + 0.44,
    rail = Math.max(gap + 0.487, half - 1.43)
  const enamel = kind === 'west' || kind === 'north'
  const frame = enamel ? 0xe2e0d6 : 0x747d80
  for (const s of [-1, 1]) {
    const width = cover - gap,
      v = (s * (cover + gap)) / 2
    if (kind === 'glass') glassWing(b, l, s, gap, cover)
    else if (kind === 'bridge') bridge(b, l, s, gap, cover, acousticBridge, liftBay)
    else if (enamel) {
      const incline = kind === 'west' ? 0.065 : 0.017
      const top = 4.941 + (cover - Math.abs(v)) * incline
      b.block(
        0,
        top,
        v,
        l + 0.084,
        0.116,
        width * Math.hypot(incline, 1),
        frame,
        paintedSteel,
        0,
        s * Math.atan(incline),
      )
      b.block(0, top - 0.16, v, 0.162, 0.235, width, 0xd1d3cd, steel, 0, s * Math.atan(incline))
      b.block(0, 4.859, s * cover, l + 0.076, 0.278, 0.215, aluminium, steel)
      for (let j = 1; j < 4; j++) {
        const z = gap + (j * width) / 4
        b.block(0, 4.84 + (cover - z) * incline, s * z, l + 0.055, 0.14, 0.101, aluminium, steel)
      }
    }
    b.block(0, 4.731, v, 0.144, 0.231, width, frame, steel)
    b.block(0, 4.621, v, 0.243, 0.035, width, aluminium, steel)
    b.block(0, 4.735, s * rail, l + 0.027, 0.256, 0.093, frame, steel)
    lights(b, l, s * rail, s, enamel)
    if (kind !== 'bridge' && kind !== 'open') {
      // Under-eave rainwater box gutter & aluminum drip flashing tucked cleanly below eave beam.
      b.block(0, 4.585, s * (cover - 0.12), l - 0.02, 0.116, 0.22, 0x626c70, steel)
      b.block(0, 4.508, s * (cover - 0.12), l - 0.02, 0.028, 0.264, aluminium, steel)
    }
    if (kind !== 'bridge' && !gap && rail > 1.72) {
      // Perforated steel underside cable tray + twin dark bundled feeder conduits.
      const trayZ = s * Math.max(1.12, rail - 0.66)
      b.block(0, 4.635, trayZ, l - 0.18, 0.048, 0.34, 0xffffff, perforatedTray)
      for (const dz of [-0.085, 0.085]) {
        b.block(0, 4.688, trayZ + dz, l - 0.16, 0.044, 0.056, 0x1d2227, matteRubber)
      }
      for (const ux of [-0.28, 0.28]) {
        b.block(l * ux, 4.755, trayZ, 0.046, 0.19, 0.38, slate, steel)
      }
    }
    if (kind === 'open' || kind === 'glass') {
      const z = gap + 0.103
      const run = cover - z
      const rise = kind === 'open' ? 0.104 : 0.052
      b.block(
        0,
        4.879 + (run * rise) / 2,
        s * (z + run / 2),
        0.139,
        0.154,
        run * Math.hypot(1, rise),
        frame,
        steel,
        0,
        s * Math.atan(rise),
      )
      b.block(
        0,
        4.778 + (run * rise) / 2,
        s * (z + run / 2),
        0.182,
        0.05,
        run * Math.hypot(1, rise),
        charcoal,
        steel,
        0,
        s * Math.atan(rise),
      )
      b.block(0, 4.857 + (run * rise) / 2, s * z, 0.155, run * rise + 0.227, 0.115, slate, paintedSteel)
      if (kind === 'open') {
        b.block(0, 4.921, s * (rail + 0.382), l + 0.033, 0.126, 0.122, charcoal, steel)
        b.block(0, 4.89, s * (rail + 0.543), l + 0.033, 0.057, 0.061, charcoal, paintedSteel)
      }
    }
    if (gap) {
      b.block(0, 4.821, s * gap, l + 0.056, 0.382, 0.093, frame, steel)
      b.block(0, 4.734, s * (gap + 0.092), l + 0.056, 0.056, 0.109, charcoal, steel)
    }
  }
  if (!gap && kind !== 'bridge') {
    const width = kind === 'vault' ? 1.489 : 1.022
    b.block(0, 4.624, 0, l + 0.018, 0.212, width, charcoal, steel)
    b.block(0, 4.511, 0, l + 0.013, 0.032, width + 0.013, 0xffffff, louvres)
    for (const s of [-1, 1]) {
      const z = (s * width) / 2
      b.block(0, 4.611, z, l + 0.037, 0.242, 0.038, frame, steel)
      b.block(0, 4.806, z * 0.644, l + 0.033, 0.079, 0.093, 0x282b2c, paintedSteel)
    }
  }
}

function tunnel(b: Bay, l: number, half: number, gap: number, odd: boolean, bayIndex: number, worldX: number, liftX: number, boards: number[]) {
  const { paintedSteel, perforatedMetal } = jrPbr()
  const plaster = archPlasterMat()
  const crown = 4.751 + (odd ? 0.008 : 0)
  for (const s of [-1, 1]) {
    const width = half + 5.65 - gap,
      v = s * (gap + width / 2)
    const rail = Math.max(gap + 0.45, half - 1.26)
    // When the bays turn, the outer edge above the rails opens by up
    // to 0.27 m. Stagger the interlocking architectural soffits by 8 mm.
    b.block(0, crown, v, l + 0.326, 0.143, width, 0xb8b9b5, plaster)
    b.block(0, crown - 0.096, v, 0.047, 0.064, width, 0x767f82, paintedSteel)
    const inner = rail - 0.44 - gap
    b.block(0, crown - 0.13, s * (gap + inner / 2), l + 0.146, 0.135, inner, 0xd7dcda, perforatedMetal)
    for (let j = 1; j < 5; j++) {
      b.block((j / 5 - 0.5) * l, crown - 0.201, s * (gap + inner / 2), 0.017, 0.018, inner, 0x959da1, paintedSteel)
    }
    if (gap) b.block(0, crown - 0.18, s * gap, l + 0.087, 0.377, 0.116, aluminium, paintedSteel)
    b.block(0, 4.564, s * rail, l + 0.094, 0.18, 0.921, 0x535a5d, paintedSteel)
    b.block(0, 4.506, s * (rail - 0.165), l + 0.086, 0.246, 0.145, 0xdce2e0, paintedSteel)
    const lightZ = s * (rail + 0.199)
    b.block(0, 4.432, lightZ, l - 0.027, 0.086, 0.323, 0xffffff, umekitaLight)
    b.block(0, 4.415, lightZ, l, 1.12, 1, 0xffffff, coveWash, 0, Math.PI / 2, 0, pane)
    b.block(0, 4.428, s * (rail + 0.024), l + 0.077, 0.095, 0.032, aluminium, steel)
    b.block(0, 4.436, s * (rail - 0.343), l + 0.034, 0.154, 0.233, 0xffffff, louvres)
    b.block(0, 4.612, s * (half - 0.16), l + 0.038, 0.125, 0.834, 0xbcbfbd, perforatedMetal)
  }
  const clearOfLiftsAndBoards =
    !gap &&
    half > 4.3 &&
    Math.abs(worldX - liftX) > 4.8 &&
    boards.every((bx) => Math.abs(worldX - bx) > 4.0)
  if (clearOfLiftsAndBoards && (bayIndex % 9 === 2 || bayIndex % 9 === 6)) {
    platformFittings(b, crown - 0.198, bayIndex % 9 === 2 ? 1 : -1, 0.92, true, Math.min(1.82, half - 2.25))
  }
}

function northWall(b: Bay, half: number, l: number, i: number, west: boolean, lastWest = false) {
  const { paintedSteel } = jrPbr()
  if (west) {
    // Platform 11 west windscreen glass curtain wall (x in [-181, -147]):
    // solid brushed-aluminum lower kick-panel, frosted safety band, clear
    // panoramic glazing, charcoal/aluminum mullions, and continuous canopy LED.
    const z0 = -half + 0.13
    const bayClear = l - 0.14
    // Base plinth & lower brushed-aluminum kick-panel with JR blue ribbon
    b.block(0, 0.08, z0, bayClear, 0.16, 0.18, charcoal, steel)
    b.block(0, 0.59, z0, bayClear, 0.86, 0.1, 0x8e979c, steel)
    for (let k = -1; k <= 1; k++) {
      b.block((k * l) / 3, 0.56, z0 + 0.068, l / 3 - 0.15, 0.68, 0.032, 0xb8c1c5, steel)
    }
    b.block(0, 0.955, z0 + 0.088, bayClear, 0.054, 0.02, 0x0072bc, paintedSteel)
    b.block(0, 1.055, z0 + 0.01, bayClear, 0.07, 0.16, aluminium, steel)
    // Lower frosted translucent safety band + crystal-clear upper windscreen glass
    b.block(0, 1.36, z0, bayClear, 0.48, 0.024, 0xffffff, frostedGlass)
    b.block(0, 1.615, z0, bayClear, 0.052, 0.112, aluminium, steel)
    b.block(0, 2.98, z0, bayClear, 2.66, 0.024, 0xffffff, windGlass)
    // Horizontal dark-charcoal structural transoms & proud aluminum face caps
    for (const y of [2.66, 3.68]) {
      b.block(0, y, z0, bayClear, 0.07, 0.12, charcoal, steel)
      b.block(0, y, z0 + 0.072, bayClear - 0.04, 0.034, 0.024, aluminium, steel)
    }
    b.block(0, 4.38, z0, bayClear, 0.16, 0.16, charcoal, steel)
    // Major structural bay-edge H-mullion (plus closing mullion at x = -147)
    for (const u of lastWest ? [-0.5, 0.5] : [-0.5]) {
      const mx = l * u
      b.block(mx, 2.24, z0 + 0.02, 0.11, 4.48, 0.21, charcoal, steel)
      b.block(mx, 2.24, z0 + 0.138, 0.052, 4.32, 0.024, aluminium, steel)
    }
    // Slender intermediate mullions subdividing each bay into 3 glazed modules
    for (const u of [-1 / 6, 1 / 6]) {
      const mx = l * u
      b.block(mx, 2.74, z0 + 0.005, 0.074, 3.28, 0.146, charcoal, steel)
      b.block(mx, 2.74, z0 + 0.092, 0.036, 3.16, 0.022, aluminium, steel)
    }
    // Continuous canopy linear LED cove valance along upper curtain wall
    b.block(0, 4.24, z0 + 0.16, l - 0.18, 0.08, 0.11, charcoal, steel)
    b.block(0, 4.18, z0 + 0.175, l - 0.24, 0.036, 0.052, 0xf4faff, glow)
    return
  }
  b.block(0, 2.36, -half + 0.1, l + 0.02, 4.76, 0.193, 0x65727d, archPlasterMat())
  b.block(0, 1.66, -half + 0.211, l - 0.16, 2.32, 0.066, 0xb4bdbc, paintedSteel)
  b.block(0, 2.96, -half + 0.223, l, 0.093, 0.076, 0x165c94, paintedSteel)
  b.block(0, 3.47, -half + 0.22, l - 0.4, 0.069, 0.025, warm, glow)
  if (i % 3 === 1 && posters.length) {
    b.block(0, 1.645, -half + 0.261, 4.32, 1.94, 0.084, 0x313940, steel)
    for (let j = 0; j < 3; j++) {
      const mat = posters[(i + j) % posters.length]
      b.wall((j - 1) * 1.401, 1.645, -half + 0.306, 1.351, 1.831, 0, mat)
    }
  }
}

function extensionCarSign(trackNumber: number, car: number, lineCode: JrLineCode) {
  const line = JR_LINES[lineCode]
  return signMaterial(
    `jr-ext-car-lightbox-${trackNumber}-${car}`,
    0.88,
    0.38,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      c.fillStyle = line.band
      c.fillRect(0, h - Math.max(8, h * 0.17), w, Math.max(8, h * 0.17))
      const pad = h * 0.12
      const box = h * 0.62
      c.fillStyle = line.bg
      c.beginPath()
      c.roundRect(pad, pad, box, box, 6)
      c.fill()
      label(c, String(trackNumber), pad + box * 0.5, pad + box * 0.54, box * 0.64, line.fg, 840, 'center', box * 0.88)
      const cx = pad + box + (w - pad * 2 - box) * 0.5
      label(c, `${car}号車`, cx, h * 0.36, h * 0.38, '#ffffff', 820, 'center', w - pad * 2 - box - 10)
      label(c, `Car ${car}`, cx, h * 0.69, h * 0.21, '#cfd6de', 620, 'center', w - pad * 2 - box - 10)
    },
    {
      pxPerMeter: 360,
      maxW: 320,
      maxH: 140,
      name: `Track ${trackNumber} Car ${car} extension lightbox`,
      theme: 'jrDark',
      texts: [`${car}号車`, `Car ${car}`],
      role: 'jr-extension-car-lightbox',
    },
  )
}

function hazardStripeSign(width: number, height: number, tag: string) {
  return signMaterial(
    `jr-platform-end-hazard-${tag}-${width.toFixed(2)}`,
    width,
    height,
    (c, w, h) => {
      c.fillStyle = '#f2c318'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#181b20'
      const pitch = Math.max(24, h * 0.85)
      for (let x = -h; x < w + h; x += pitch) {
        c.beginPath()
        c.moveTo(x, h)
        c.lineTo(x + pitch * 0.48, h)
        c.lineTo(x + pitch * 0.48 + h * 0.72, 0)
        c.lineTo(x + h * 0.72, 0)
        c.closePath()
        c.fill()
      }
      c.strokeStyle = '#181b20'
      c.lineWidth = Math.max(3, h * 0.06)
      c.strokeRect(2, 2, w - 4, h - 4)
    },
    {
      pxPerMeter: 220,
      maxW: 768,
      maxH: 96,
      name: `Platform end hazard stripe ${tag}`,
      theme: 'jrExit',
      texts: [],
      role: 'platform-end-hazard',
    },
  )
}

function smokeShaftPlaque() {
  return signMaterial(
    'jr-fr-smoke-shaft-plaque',
    0.72,
    0.26,
    (c, w, h) => {
      c.fillStyle = '#f4f4ef'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c2291f'
      c.fillRect(0, 0, w, h * 0.24)
      c.strokeStyle = '#262b30'
      c.lineWidth = 4
      c.strokeRect(2, 2, w - 4, h - 4)
      label(c, '排煙縦ダクト・FR排煙立管', w * 0.5, h * 0.55, h * 0.24, '#181b20', 760, 'center', w * 0.9)
      label(c, 'FR Smoke Extraction Shaft', w * 0.5, h * 0.82, h * 0.17, '#3c4248', 600, 'center', w * 0.9)
    },
    {
      pxPerMeter: 360,
      maxW: 288,
      maxH: 104,
      name: 'FR smoke extraction shaft plaque',
      theme: 'oscLight',
      texts: ['排煙縦ダクト', 'FR Smoke Extraction Shaft'],
      role: 'fr-smoke-shaft-plaque',
    },
  )
}

function platformExtensions(b: Bay, p: Platform) {
  const { flamedGranite, paintedSteel } = jrPbr()
  const islandTracks = tracks.filter((t) => t.number === p.number || t.number === p.number + 1)
  const sides = islandTracks.map((t) => ({ side: -t.side, material: stationPlate(t) }))

  // 1. Additional illuminated JR West station-name boards suspended along outer extension canopy spines
  // (strictly clear of platformPosts ray checks, departure-board viewing zones, lifts, and stairs).
  if (p.number >= 3) {
    for (const x of [-239.5, -155.5, 122.5, 155.5]) {
      if (x <= p.from + 4.5 || x >= p.to - 4.5) continue
      b.origin = platformAt(p, x)
      const plateSides =
        sides.length === 1
          ? [sides[0], { side: -sides[0].side, material: stationPlate(islandTracks[0], true) }]
          : sides
      hangLoopPlate(b, plateSides, true, 4.52)
    }
  }

  // 2. Illuminated car-number lightboxes suspended along east & west extension walkways (|x| > 88).
  const carSpots: readonly [x: number, car: number][] = [
    [-240, 1],
    [-209, 2],
    [-146, 3],
    [121, 11],
    [144, 12],
  ]
  for (const [x, car] of carSpots) {
    if (x <= p.from + 6 || x >= p.to - 6) continue
    const f = platformAt(p, x)
    b.origin = f
    const edgeZ = Math.max(1.5, f.width / 2 - 1.52)
    for (const t of islandTracks) {
      const z = -t.side * edgeZ
      const mat = extensionCarSign(t.number, car, stationSign(t).line)
      b.block(0, 3.64, z, 0.13, 0.42, 0.92, 0x1c2126, steel)
      b.block(0, 3.415, z, 0.08, 0.026, 0.78, 0xfff3d8, glow)
      for (const dz of [-0.32, 0.32]) {
        b.block(0, 4.18, z + dz, 0.036, 0.68, 0.036, aluminium, steel)
      }
      for (const d of [-1, 1]) {
        b.wall(d * 0.072, 3.64, z, 0.88, 0.38, (d * Math.PI) / 2, mat)
      }
    }
  }

  // 3. Platform-end safety gates, yellow-black warning stripes & FR smoke-extraction shaft cladding.
  const frPlaque = smokeShaftPlaque()
  for (const endX of [p.from, p.to]) {
    const f = platformAt(p, endX)
    b.origin = f
    const face = endX === p.from ? 1 : -1
    const spans = fenceSpans(p, endX, ramps)
    for (const [a, c] of spans) {
      const len = c - a
      const mid = (a + c) / 2
      if (len > 0.65) {
        const stripeW = Math.min(len - 0.14, 4.6)
        const hazard = hazardStripeSign(stripeW, 0.2, `${p.number}-${endX < 0 ? 'w' : 'e'}`)
        // Mounted below transport.ts's y=0.654..0.996 staff-only sign and proud of its x=0 rails.
        b.block(face * 0.052, 0.365, mid, 0.026, 0.22, stripeW + 0.04, 0x22272c, steel)
        b.wall(face * 0.07, 0.365, mid, stripeW, 0.2, (face * Math.PI) / 2, hazard)
      }
      // Outer lockable steel security gate & twin warning beacons strictly outside walkable floor.
      const ox = -face * 0.12
      b.block(ox, 1.34, mid, 0.052, 0.056, len, charcoal, steel)
      b.block(ox, 0.92, mid, 0.032, 0.036, len - 0.12, slate, steel)
      const pickets = Math.max(2, Math.round(len / 0.42))
      for (let k = 0; k <= pickets; k++) {
        b.block(ox, 0.72, a + (len * k) / pickets, 0.026, 1.24, 0.026, charcoal, steel)
      }
      for (const ez of [a + 0.08, c - 0.08]) {
        b.block(ox, 0.74, ez, 0.09, 1.44, 0.09, charcoal, steel)
        b.block(ox, 1.33, ez, 0.104, 0.11, 0.104, 0xf2c318, paintedSteel)
        b.block(ox, 1.49, ez, 0.072, 0.082, 0.072, 0xff3b2f, glow)
      }
      if (len > 2.2) {
        // External staff maintenance step outside the closed safety gate (non-walkable side).
        b.block(-face * 0.32, 0.24, mid, 0.28, 0.05, 0.86, slate, steel)
        b.block(-face * 0.56, 0.04, mid, 0.28, 0.05, 0.86, slate, steel)
      }
    }

    // FR smoke-extraction vertical shaft cladding behind closed outer ends of Platforms 3-9 (west) & 5-7 (east).
    const hasWestFr = endX === p.from && (p.number === 3 || p.number === 5 || p.number === 7 || p.number === 9)
    const hasEastFr = endX === p.to && (p.number === 5 || p.number === 7)
    if (hasWestFr || hasEastFr) {
      const sx = -face * 1.16
      const sW = 1.24
      const sD = 1.68
      // Concrete/steel structural deck bracket & stainless-clad vertical smoke shaft
      b.block(sx, -0.18, 0, sW + 0.36, 0.36, sD + 0.28, 0x596066, flamedGranite)
      b.block(sx, 2.62, 0, sW, 5.24, sD, 0xbcc4c7, steel)
      for (const ux of [-1, 1]) {
        for (const uz of [-1, 1]) {
          b.block(sx + ux * (sW * 0.5 + 0.015), 2.62, uz * (sD * 0.5 + 0.015), 0.11, 5.28, 0.11, charcoal, steel)
        }
      }
      for (const hy of [0.95, 2.15, 3.35, 4.55]) {
        b.block(sx, hy, 0, sW + 0.048, 0.064, sD + 0.048, 0x7a8489, steel)
      }
      // Red-framed fire-damper inspection hatch + equipment plaque facing the platform
      const inFace = sx + face * (sW * 0.5 + 0.022)
      b.block(inFace, 1.38, 0, 0.036, 0.82, 0.78, 0x70787d, steel)
      b.block(inFace + face * 0.018, 1.88, 0, 0.03, 0.3, 0.76, 0x262b30, steel)
      b.wall(inFace + face * 0.038, 1.88, 0, 0.72, 0.26, (face * Math.PI) / 2, frPlaque)
      // Rooftop louver exhaust penthouse & overhead collector duct tying into canopy spine
      b.block(sx, 5.46, 0, sW + 0.16, 0.48, sD + 0.16, 0xffffff, louvres)
      b.block(sx, 5.74, 0, sW + 0.24, 0.08, sD + 0.24, charcoal, steel)
      b.block(sx * 0.52, 4.64, 0, Math.abs(sx) + 0.6, 0.3, 0.82, 0xa8b2b6, steel)
    }
  }
}

function downspout(b: Bay, half: number, offset: number) {
  const { paintedSteel } = jrPbr()
  const iron = 0x414b50, x = 0.231
  for (const s of [-1, 1]) {
    const z = s * (half + 0.32) - offset
    b.block(x, 4.603, z, 0.156, 0.18, 0.17, slate, steel)
    b.pipe(x, 4.664, z, x, 4.615, 0, 0.066, iron, paintedSteel, false, true)
  }
  b.pipe(x, 0, 0, x, 4.646, 0, 0.096, iron, paintedSteel, false, true)
  b.block(x, 0.044, 0, 0.153, 0.088, 0.153, charcoal, steel, 0, 0, 0, rod16)
  b.block(x, 0.176, 0, 0.128, 0.199, 0.128, iron, paintedSteel, 0, 0, 0, rod16)
  for (const y of [0.276, 1.24, 2.53, 3.81]) {
    b.block(x, y, 0, 0.119, 0.046, 0.119, slate, steel, 0, 0, 0, rod16)
    b.block(0.18, y, 0, 0.055, 0.038, 0.147, slate, steel)
  }
  // Turn the cleanout along the flange, not out into the walking lane.
  b.pipe(x, 0.464, 0, x, 0.582, 0.118, 0.081, iron, paintedSteel, false, true)
  b.pipe(x, 0.575, 0.111, x, 0.6, 0.136, 0.108, slate, steel, false, true)
  b.block(x, 0.605, 0.141, 0.037, 0.024, 0.037, aluminium, steel, 0, Math.PI / 4)
}

function uprights(b: Bay, p: Platform, posts: typeof platformPosts) {
  const { paintedSteel } = jrPbr()
  for (const f of posts) {
    b.origin = f
    const paint = f.x < -147 ? 0xe0dfd8 : 0x82898c
    b.block(0, 2.399, 0, 0.316, 4.798, 0.354, paint, steel)
    b.block(0, 0.111, 0, 0.46, 0.223, 0.489, slate, steel)
    b.block(0, 0.251, 0, 0.414, 0.069, 0.415, aluminium, steel)
    b.block(0, 3.102, 0, 0.363, 0.441, 0.376, 0xbf4738, paintedSteel)
    for (const s of [-1, 1]) {
      for (const u of [-1, 1]) {
        b.block(u * 0.161, 2.188, s * 0.167, 0.048, 3.837, 0.043, aluminium, steel)
        b.block(u * 0.176, 0.246, s * 0.191, 0.053, 0.069, 0.051, charcoal, paintedSteel)
      }
      b.block(0, 2.581, s * 0.181, 0.21, 3.875, 0.041, paint, paintedSteel)
      for (let k = -2; k <= 2; k++)
        b.block(0, 3.12 + k * 0.082, s * 0.207, 0.328, 0.045, 0.019, 0xf7f2e4, paintedSteel, 0, 0, -0.247 * s)
      b.pipe(0, 3.532, s * 0.159, 0, 4.692, s * 2.106, 0.147, paint, steel, true)
    }
    b.block(0, 4.723, 0, 0.206, 0.216, f.width - 0.295, paint, steel)
    b.block(0, 4.61, 0, 0.285, 0.045, f.width - 0.318, aluminium, steel)
    const offset = (f.z - platformAt(p, f.x).z) / Math.cos(f.yaw)
    downspout(b, f.width / 2, offset)
  }
}

// Only the parts under the main sloping dome use clear panes. The
// footprint on each platform is approximate, not a surveyed glazing plan.
export function canopy(b: Bay, p: Platform) {
  const below = p.y < 0
  const stairs = ramps.filter((r) => r.platform === p.number && r.from.y === p.y)
  const lift = bridgeLifts.find((l) => l.platform === p.number)
  const shaft = umekitaPlatformLifts.find((l) => l.platform === p.number)
  const boards = below ? undergroundBoardXs(p.number) : []
  const posts = platformPosts.filter(f => f.number === p.number)
  let nextFitting = p.from + 5, shoulder = 1
  let i = 0
  const span = (from: number, to: number, kind: Cover | 'tunnel') => {
    const count = Math.ceil((to - from) / (below ? 4.25 : 6.23))
    for (let j = 0; j < count; j++, i++) {
      // Match the two bridge coffers to the actual edges of the
      // internal (west) well. Do not remove a six-metre bay on either side.
      const edge = (k: number) => {
        if (kind === 'bridge') {
          if (k === 4) return 12.18
          if (k === 5) return 18.24
          if (k === 6) return 24.36
          if (k === 7) return 28.06
        }
        return from + (k * (to - from)) / count
      }
      const x0 = edge(j)
      const x1 = edge(j + 1)
      const f = platformAt(p, (x0 + x1) / 2)
      const l = (x1 - x0) / Math.cos(f.yaw)
      const half = f.width / 2
      const liftBay = lift && x0 < lift.x + lift.shaft.depth / 2 + 0.12 && x1 > lift.x - lift.shaft.depth / 2 - 0.12
      let gap = liftBay ? 1.58 : 0
      for (const r of stairs) {
        const margin = r.dx > 0 && kind === 'bridge' ? 0.16 : 1.8
        if (x0 >= Math.max(r.from.x, r.to.x) + margin || x1 <= Math.min(r.from.x, r.to.x) - margin) continue
        const centre = platformAt(p, r.from.x)
        gap = Math.max(gap, r.w + 0.43 + Math.abs(r.from.z - centre.z))
      }
      b.origin = f
      if (kind === 'tunnel') {
        tunnel(b, l, half, gap, i % 2 === 1, j, f.x, shaft!.x, boards)
        continue
      }
      // Platform 11 sits beneath the continuous 3F North Gate sky corridor
      // (x∈[-126.5,127.6], y=12): keep identical bay indices for wall posters
      // while switching bays under the 3F deck from vaulted ribs to the flat
      // enamel soffit (y=10.94 m).
      const effectiveKind = p.number === 11 && kind === 'vault' && f.x >= -126 ? 'north' : kind
      if (effectiveKind === 'vault') {
        const end = j === 0 ? -1 : j === count - 1 ? 1 : 0
        platformVault(b, l, half + 0.44, end)
      }
      const acousticBridge = kind === 'bridge' && p.number !== 1
      steelwork(b, effectiveKind, l, half, gap, acousticBridge, liftBay)
      if (kind === 'bridge' && p.number === 1) loopCeiling(b, l, gap, j, loopSoffitY)
      else if (kind === 'bridge' && !gap && (j === 1 || j === 6)) platformFittings(b, 5.058, j === 1 ? 1 : -1, 1.22)
      else if (kind !== 'bridge' && f.x >= nextFitting && half - gap > 1 &&
        posts.every(post => Math.abs(post.x - f.x) > 0.72)) {
        wingFittings(b, half, shoulder)
        shoulder *= -1
        nextFitting = f.x + 16
      }
      if (p.number === 11) northWall(b, half, l, i, kind === 'west', kind === 'west' && j === count - 1)
    }
  }
  if (below) {
    span(p.from, p.to, 'tunnel')
    pillarDirections(b, p)
    return
  }
  const limit = p.number === 1 || p.number === 11 ? 91 : p.number < 7 ? 62 : 81
  const middle = p.number === 1 ? 'open' : p.number === 11 ? 'north' : 'glass'
  const deck = westDeckFor(p.number)
  if (deck) {
    const count = Math.ceil((p.from - deck.x0) / 6.23)
    const centerZ = (deck.z0 + deck.z1) / 2
    const half = (deck.z1 - deck.z0) / 2
    for (let j = 0; j < count; j++, i++) {
      const x0 = deck.x0 + (j * (p.from - deck.x0)) / count,
        x1 = deck.x0 + ((j + 1) * (p.from - deck.x0)) / count
      b.origin = { x: (x0 + x1) / 2, z: centerZ, yaw: 0 }
      steelwork(b, 'west', x1 - x0, half, 0)
      if (j === Math.floor(count / 2)) wingFittings(b, half, -shoulder)
    }
  }
  span(p.from, -147, 'west')
  span(-147, -limit, 'vault')
  span(-limit, -12, middle)
  span(-12, 34, 'bridge')
  span(34, 48, p.number === 3 || p.number === 5 ? 'open' : middle)
  span(48, limit, middle)
  span(limit, p.to, 'vault')
  // Cap both faces of each barrel. The flashing follows the actual
  // tangent at the joint, rather than either neighbouring panel's yaw.
  const caps = p.number === 11 ? [-147] : [-147, -limit, limit, p.to]
  for (const x of caps) {
    const f = platformAt(p, x)
    b.origin = f
    b.block(0, 4.784, 0, 0.248, 0.113, f.width + 0.856, slate, steel)
    b.block(0, 4.718, 0, 0.288, 0.036, f.width + 0.892, aluminium, steel)
  }
  if (p.number !== 1) {
    // Architectural soffit transition bulkheads at the 3F bridge crossing portals (x = -12, +34).
    for (const bx of [-12, 34]) {
      const f = platformAt(p, bx)
      b.origin = f
      const cover = f.width * 0.5 + 0.44
      if (bx === -12) {
        b.block(0, 5.1, 0, 0.15, 0.32, cover * 2 - 0.4, 0xd8ddd9, steel)
      } else {
        // Leave central stair/escalator opening clear at x = 34 (|z| <= 2.25 m).
        const sideW = cover - 2.35
        if (sideW > 0.4) {
          for (const s of [-1, 1]) {
            b.block(0, 5.1, s * (2.35 + sideW * 0.5), 0.15, 0.32, sideW, 0xd8ddd9, steel)
          }
        }
      }
    }
  }
  // Seal the 2F->3F Bridge Concourse internal stair/escalator well plenums
  // (y = 11.13..12.00 on P1, y = 11.32..12.00 on P3/5/7/9) strictly outside each
  // baked 3F floor cutout ring (East arrival edge x = 24.1 remains open).
  const bridge3f = surfaces.find((s) => s.y === 12 && s.style === 'bridge')
  if (bridge3f && p.number !== 11) {
    const centerZ = platformAt(p, 18.3).z
    for (const ring of bridge3f.rings.slice(1)) {
      const xs = ring.map((pt) => pt[0])
      const zs = ring.map((pt) => pt[1])
      const x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        z0 = Math.min(...zs),
        z1 = Math.max(...zs)
      if (x0 < 12.1 || x1 > 24.5 || centerZ < z0 - 2 || centerZ > z1 + 2) continue
      b.origin = { x: 0, z: 0, yaw: 0 }
      addWellCollar(b, {
        x0,
        x1,
        z0,
        z1,
        yLo: p.number === 1 ? 5.132 : 5.32,
        yHi: 5.995,
        outset: 0.028,
        thickness: 0.08,
        sides: ['N', 'S', 'W'],
        wallColor: 0xdcd9d0,
        trimColor: 0x4b5157,
        wallMaterial: archPlasterMat(),
      })
    }
  }
  uprights(b, p, posts)
  pillarDirections(b, p)
  platformExtensions(b, p)
}
