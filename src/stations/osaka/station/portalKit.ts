import * as T from 'three'
import { Batch, glow, onResetArt, solid, steel } from '../../../core/art.ts'
import { localPoint } from '../../../core/world.ts'
import { jrPbr } from './jrPbrPalette.ts'

// Refined low-iron grey-blue architectural glass tint used across all Osaka Station
// portals, windbreaks, clerestory windows, and entrance doors (replaces crude cyan).
export const ARCH_GLASS_COLOR = 0xb4c4ca

let cachedArchGlass: T.MeshStandardMaterial | null = null
let cachedFritBand: T.MeshStandardMaterial | null = null

export function archGlass(): T.MeshStandardMaterial {
  if (!cachedArchGlass) {
    cachedArchGlass = new T.MeshStandardMaterial({
      name: 'Osaka architectural low-iron glass',
      userData: { glazing: true },
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      metalness: 0.28,
      roughness: 0.12,
      side: T.FrontSide,
    })
  }
  return cachedArchGlass
}

export function frostedBandMat(): T.MeshStandardMaterial {
  if (!cachedFritBand) {
    cachedFritBand = new T.MeshStandardMaterial({
      name: 'Osaka ceramic frit safety band',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      metalness: 0.04,
      roughness: 0.72,
      side: T.FrontSide,
    })
  }
  return cachedFritBand
}

onResetArt(() => {
  if (cachedArchGlass) {
    cachedArchGlass.dispose()
    cachedArchGlass = null
  }
  if (cachedFritBand) {
    cachedFritBand.dispose()
    cachedFritBand = null
  }
})

export type PortalThresholdSpec = {
  x: number
  y: number
  z: number
  yaw: number
  width: number
  doorHeight?: number
  topHeight?: number
  frameColor?: number
  accentColor?: number
  stripeColor?: number
  depth?: number
  doors?: 'open-in' | 'open-out' | 'open-both' | 'none'
  doorLeafDepth?: number
  jambs?: readonly number[]
  transom?: boolean
  headerBand?: number
  headerColor?: number
  mat?: boolean
  matSide?: -1 | 0 | 1
  downlight?: boolean
}

// Pure-Batch architectural entrance portal builder (zero extra draw calls).
// Jambs and parked open double glass doors stay tucked strictly within <= 0.22 m
// of each outer wall edge so navigable passage widths and crowd lanes stay untouched.
export function drawPortalThreshold(b: Batch, spec: PortalThresholdSpec) {
  const {
    x,
    y,
    z,
    yaw,
    width,
    doorHeight = 2.74,
    topHeight,
    frameColor = 0x2f3338,
    accentColor = 0xb0b5b8,
    stripeColor,
    depth = 0.34,
    doors = 'open-in',
    jambs = [-1, 1],
    transom = true,
    headerBand = 0,
    headerColor = frameColor,
    mat = true,
    matSide,
    downlight = true,
  } = spec
  if (width < 1.2) return

  const glassMat = archGlass()
  const fritMat = frostedBandMat()
  const { matteRubber } = jrPbr()
  const jambW = Math.min(0.068, width * 0.04)
  const jambD = Math.min(depth, 0.22)
  const clearW = width - jambW * jambs.length
  const hasTransom = transom && topHeight !== undefined && topHeight > doorHeight + 0.22
  const frameTop = hasTransom ? topHeight! : doorHeight + 0.14

  const part = (
    u: number,
    h: number,
    v: number,
    W: number,
    H: number,
    D: number,
    color: number,
    m: T.Material = solid,
  ) => {
    const [X, Z] = localPoint(x, z, yaw, u, v)
    b.block(X, y + h, Z, W, H, D, color, m, yaw)
  }

  // Slim outer door jamb frames tucked flush at wall ends (never intruding into walkable clearance)
  for (const s of jambs) {
    const ju = s * (width / 2 - jambW / 2)
    part(ju, frameTop / 2, 0, jambW, frameTop, jambD, frameColor, steel)
    part(ju, 0.08, 0, jambW + 0.012, 0.16, jambD + 0.014, 0x23262a, steel)
    part(ju - s * (jambW / 2 + 0.006), doorHeight / 2, 0, 0.012, doorHeight - 0.08, jambD * 0.72, accentColor, steel)
  }

  // Door head sliding-track housing, overhead infrared automatic-door sensor bar & warm wash light
  const headH = 0.14
  part(0, doorHeight + headH / 2, 0, width - 0.02, headH, depth * 0.9, frameColor, steel)
  part(0, doorHeight + 0.01, 0, width - 0.04, 0.02, depth * 0.94, accentColor, steel)
  if (doors !== 'none') {
    for (const sv of [-1, 1]) {
      part(0, doorHeight + 0.072, sv * (depth * 0.45 + 0.024), Math.min(0.46, width * 0.24), 0.044, 0.046, 0x1a1c1f, steel)
    }
  }
  if (downlight && clearW > 0.6) {
    part(0, doorHeight - 0.01, 0, Math.max(0.4, clearW - 0.2), 0.02, 0.068, 0xfff0d4, glow)
  }

  // Upper glazed transom + vertical mullions + optional opaque ceiling fascia band
  if (hasTransom && topHeight !== undefined) {
    const bandH = Math.max(0, Math.min(headerBand, topHeight - doorHeight - headH - 0.12))
    const transomTop = topHeight - bandH
    const transomLo = doorHeight + headH
    const transomH = transomTop - transomLo
    if (transomH > 0.14) {
      part(0, transomLo + transomH / 2, 0, clearW - 0.01, transomH - 0.02, 0.026, ARCH_GLASS_COLOR, glassMat)
      const bays = Math.max(2, Math.ceil(clearW / 1.68))
      for (let i = 1; i < bays; i++) {
        const mu = -clearW / 2 + (clearW * i) / bays
        part(mu, transomLo + transomH / 2, 0, 0.056, transomH, depth * 0.44, frameColor, steel)
      }
      part(0, transomTop - 0.04, 0, width - 0.02, 0.08, depth * 0.78, frameColor, steel)
    }
    if (bandH > 0.08) {
      part(0, topHeight - bandH / 2, 0, width, bandH, depth * 0.96, headerColor, steel)
    }
  }

  // Recessed-pocket open automatic sliding glass door reveals tucked inside jamb plane (zero walkway protrusion)
  if (doors !== 'none' && clearW >= 1.9) {
    const leafH = doorHeight - 0.06
    const stripeMat = stripeColor !== undefined ? solid : fritMat
    const stripeHue = stripeColor ?? 0xe6ebed

    for (const s of jambs) {
      const innerFace = s * (width / 2 - jambW)
      // Visible retracted glass door leaf edge nestled cleanly in the sliding-door track plane (v = 0)
      const revealW = 0.054
      const lu = innerFace - s * (revealW / 2)
      part(lu, 0.04 + leafH / 2, 0, revealW, leafH - 0.14, 0.022, ARCH_GLASS_COLOR, glassMat)
      // Brushed top & bottom door clamp shoes
      part(lu, 0.082, 0, revealW + 0.008, 0.092, 0.05, accentColor, steel)
      part(lu, doorHeight - 0.062, 0, revealW + 0.008, 0.08, 0.05, accentColor, steel)
      // Leading brushed-steel stile + dark rubber meeting-edge seal
      const leadU = innerFace - s * (revealW + 0.006)
      part(leadU, 0.04 + leafH / 2, 0, 0.024, leafH - 0.04, 0.042, frameColor, steel)
      part(leadU - s * 0.015, 0.04 + leafH / 2, 0, 0.008, leafH - 0.06, 0.026, 0x1d1f22, matteRubber)
      // Twin eye-level ceramic-frit warning bands on the visible door-pocket reveal
      for (const hy of [1.04, 1.11]) {
        part(lu, hy, 0, revealW - 0.006, 0.028, 0.028, stripeHue, stripeMat)
      }
      // Dual-sided flush vertical tubular edge pull tucked cleanly within the wall depth
      for (const hs of [-1, 1]) {
        part(leadU, 1.14, hs * 0.044, 0.018, 0.48, 0.018, accentColor, steel)
      }
    }
  }

  // Flush stainless threshold plate + recessed grooved tracks + interior walk-off mat
  if (mat && clearW > 0.8) {
    const trackD = Math.max(0.26, depth * 0.8)
    part(0, 0.008, 0, clearW - 0.02, 0.008, trackD, 0xa2a7aa, steel)
    for (const tv of [-trackD * 0.22, trackD * 0.22]) {
      part(0, 0.013, tv, clearW - 0.06, 0.003, 0.018, 0x24272b, steel)
    }
    const sideDir = matSide ?? (doors === 'open-out' ? 1 : -1)
    if (sideDir !== 0) {
      const matV = sideDir * (depth * 0.5 + 0.34)
      part(0, 0.005, matV, Math.max(0.6, clearW - 0.14), 0.006, 0.62, 0x35383d, matteRubber)
    } else {
      for (const sd of [-1, 1]) {
        const matV = sd * (depth * 0.5 + 0.34)
        part(0, 0.005, matV, Math.max(0.6, clearW - 0.14), 0.006, 0.56, 0x35383d, matteRubber)
      }
    }
  }
}

export type WindbreakGlassSpec = {
  x: number
  y?: number
  z: number
  yaw?: number
  width: number
  height?: number
  railY?: number
  baseHeight?: number
  bayPitch?: number
  frameColor?: number
  accentColor?: number
  safetyBandY?: number
}

// High-craft architectural laminated-glass windbreak screen anchored onto kerbs
// (replaces floating thin cyan sheets on JR Highway Bus Terminal north curb, etc.).
export function drawWindbreakGlass(b: Batch, spec: WindbreakGlassSpec) {
  const {
    x,
    y = 0,
    z,
    yaw = 0,
    width,
    height = 2.15,
    railY = 1.08,
    baseHeight = 0.14,
    bayPitch = 2.4,
    frameColor = 0x2c3035,
    accentColor = 0xb0b6ba,
    safetyBandY = 1.42,
  } = spec
  if (width < 0.4) return

  const glassMat = archGlass()
  const fritMat = frostedBandMat()
  const bays = Math.max(1, Math.ceil(width / bayPitch))
  const step = width / bays
  const glassLo = baseHeight + 0.02
  const glassHi = height - 0.06
  const glassH = Math.max(0.2, glassHi - glassLo)

  const part = (
    u: number,
    h: number,
    v: number,
    W: number,
    H: number,
    D: number,
    color: number,
    m: T.Material = solid,
  ) => {
    const [X, Z] = localPoint(x, z, yaw, u, v)
    b.block(X, y + h, Z, W, H, D, color, m, yaw)
  }

  // Grounded extruded dark aluminum base shoe + brushed top gasket channel
  part(0, baseHeight / 2, 0, width + 0.04, baseHeight, 0.11, frameColor, steel)
  part(0, baseHeight + 0.012, 0, width + 0.02, 0.024, 0.12, accentColor, steel)
  // Horizontal mid transom locked cleanly to adjacent black picket rail height
  part(0, railY, 0, width, 0.062, 0.072, frameColor, steel)
  part(0, railY + 0.036, 0, width - 0.04, 0.014, 0.076, accentColor, steel)
  // Extruded aluminum top cap rail + satin stainless coping lip
  part(0, height - 0.032, 0, width + 0.04, 0.064, 0.098, frameColor, steel)
  part(0, height + 0.006, 0, width + 0.02, 0.014, 0.104, accentColor, steel)

  // Outer end posts & intermediate structural steel mullions with base plates & stainless clamps
  for (let i = 0; i <= bays; i++) {
    const pu = -width / 2 + i * step
    const end = i === 0 || i === bays
    const postW = end ? 0.092 : 0.072
    part(pu, height / 2, 0, postW, height, 0.092, frameColor, steel)
    part(pu, 0.014, 0, postW + 0.06, 0.028, 0.15, 0x222529, steel)
    for (const cy of [0.34, railY, height - 0.24]) {
      part(pu, cy, 0, postW + 0.032, 0.064, 0.106, accentColor, steel)
    }
    if (i < bays) {
      const cu = pu + step / 2
      const paneW = step - postW - 0.016
      if (paneW > 0.1) {
        part(cu, glassLo + glassH / 2, 0, paneW, glassH, 0.024, ARCH_GLASS_COLOR, glassMat)
        // Twin Japanese barrier-free eye-level ceramic-frit safety stripes
        for (const dy of [-0.042, 0.042]) {
          part(cu, safetyBandY + dy, 0, paneW - 0.03, 0.028, 0.03, 0xe5eaec, fritMat)
        }
      }
    }
  }
}

export type ArchGlassWallSpec = {
  x: number
  y: number
  z: number
  yaw: number
  length: number
  height: number
  mullionPitch?: number
  frameColor?: number
  accentColor?: number
}

// Refined architectural curtain-wall partition replacing crude bare cyan glass blocks
// on remaining enclosed halls / malls (e.g. halls.ts east halls & borders() mall wall).
export function drawArchitecturalGlassWall(b: Batch, spec: ArchGlassWallSpec) {
  const {
    x,
    y,
    z,
    yaw,
    length,
    height,
    mullionPitch = 2.2,
    frameColor = 0x34383d,
    accentColor = 0xa7adb0,
  } = spec
  if (length < 0.2) return

  const glassMat = archGlass()
  const fritMat = frostedBandMat()
  const plinthH = 0.26
  const topH = 0.18
  const glassH = Math.max(0.3, height - plinthH - topH)
  const bays = Math.max(1, Math.ceil(length / mullionPitch))
  const step = length / bays

  const part = (
    u: number,
    h: number,
    v: number,
    W: number,
    H: number,
    D: number,
    color: number,
    m: T.Material = solid,
  ) => {
    const [X, Z] = localPoint(x, z, yaw, u, v)
    b.block(X, y + h, Z, W, H, D, color, m, yaw)
  }

  // Dark stone/metal plinth, horizontal transoms, top fascia & safety stripe
  part(0, plinthH / 2, 0, length, plinthH, 0.18, 0x454648, jrPbr().flamedGranite)
  part(0, plinthH + 0.014, 0, length, 0.028, 0.19, accentColor, steel)
  part(0, height - topH / 2, 0, length, topH, 0.2, frameColor, steel)
  part(0, 1.16, 0, length * 0.998, 0.068, 0.16, frameColor, steel)
  if (height > 3.2) {
    part(0, 2.78, 0, length * 0.998, 0.062, 0.15, frameColor, steel)
  }
  part(0, plinthH + glassH / 2, 0, length, glassH, 0.036, ARCH_GLASS_COLOR, glassMat)
  for (const hy of [1.38, 1.45]) {
    part(0, hy, 0, length - 0.08, 0.024, 0.044, 0xe5eaec, fritMat)
  }
  for (let i = 0; i <= bays; i++) {
    const mu = -length / 2 + i * step
    part(mu, height / 2, 0, 0.082, height - 0.02, 0.168, frameColor, steel)
  }
}
