import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, onResetArt, random, steel } from '../../../core/art.ts'
import { releaseDrawingSurface } from '../../../core/canvas.ts'
import { localPoint } from '../../../core/world.ts'

// ============================================================================
// Shared Architectural Plenum Closure & Plaster/Ceiling PBR Kit (Wave 0)
//
// Pure-Batch (zero extra draw calls), strictly FrontSide, disjoint Y tiers
// (zero coplanar faces), and >= 0.02 m outward well clearances so walkable
// capsules and crowd lanes remain 100% unobstructed.
// ============================================================================

const TEX_SIZE = 256
const rng = random(20261215)
const lattice = Float32Array.from({ length: TEX_SIZE * TEX_SIZE }, () => rng() - 0.5)

function pNoise(u: number, v: number, nx: number, ny = nx): number {
  const x = (u - Math.floor(u)) * nx
  const y = (v - Math.floor(v)) * ny
  const i = Math.floor(x)
  const j = Math.floor(y)
  const right = (i + 1) % nx
  const below = ((j + 1) % ny) * TEX_SIZE
  const a = x - i
  const b = y - j
  const s = a * a * (3 - 2 * a)
  const t = b * b * (3 - 2 * b)
  return (
    (lattice[j * TEX_SIZE + i] * (1 - s) + lattice[j * TEX_SIZE + right] * s) * (1 - t) +
    (lattice[below + i] * (1 - s) + lattice[below + right] * s) * t
  )
}

function jointSeam(x: number, width: number): number {
  return Math.max(0, 1 - Math.abs(x - Math.round(x)) / width)
}

type ReliefSample = (
  u: number,
  v: number,
  grit: number,
) => [r: number, g: number, b: number, heightMm: number, roughness: number, ao?: number]

function buildReliefTriplet(meters: number, sample: ReliefSample) {
  let pixels: { diffuse: ImageData; normal: ImageData; arm: ImageData } | null | undefined

  const paintAll = (c: CanvasRenderingContext2D) => {
    const diffuse = c.createImageData?.(TEX_SIZE, TEX_SIZE)
    if (!diffuse?.data?.length) return null
    const normal = c.createImageData(TEX_SIZE, TEX_SIZE)
    const arm = c.createImageData(TEX_SIZE, TEX_SIZE)
    const rgb = diffuse.data
    const n = normal.data
    const packed = arm.data
    const height = new Float32Array(TEX_SIZE * TEX_SIZE)

    for (let y = 0; y < TEX_SIZE; y++) {
      for (let x = 0; x < TEX_SIZE; x++) {
        const i = y * TEX_SIZE + x
        const k = i * 4
        const [r, g, b, mm, rough, ao = 1] = sample((x + 0.5) / TEX_SIZE, (y + 0.5) / TEX_SIZE, lattice[i])
        rgb[k] = Math.max(0, Math.min(255, r))
        rgb[k + 1] = Math.max(0, Math.min(255, g))
        rgb[k + 2] = Math.max(0, Math.min(255, b))
        height[i] = mm
        packed[k] = Math.max(0, Math.min(255, 255 * ao))
        packed[k + 1] = Math.max(0, Math.min(255, 255 * rough))
        packed[k + 2] = 255
        rgb[k + 3] = packed[k + 3] = n[k + 3] = 255
      }
    }

    const slope = TEX_SIZE / (2000 * meters)
    for (let y = 0; y < TEX_SIZE; y++) {
      const row = y * TEX_SIZE
      const above = ((y + TEX_SIZE - 1) % TEX_SIZE) * TEX_SIZE
      const below = ((y + 1) % TEX_SIZE) * TEX_SIZE
      for (let x = 0; x < TEX_SIZE; x++) {
        const k = (row + x) * 4
        const dx = (height[row + ((x + TEX_SIZE - 1) % TEX_SIZE)] - height[row + ((x + 1) % TEX_SIZE)]) * slope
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
    const tex = canvas(TEX_SIZE, TEX_SIZE, (c) => {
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

const plasterSample: ReliefSample = (u, v, grit) => {
  const trowel = pNoise(u, v, 10, 10) * 0.55 + pNoise(u, v, 42, 42) * 0.45
  const seam = Math.max(jointSeam(u * 2, 0.012), jointSeam(v * 2, 0.012))
  const tone = 244 + 4.5 * trowel + 3.2 * grit - 11 * seam
  return [tone, tone - 0.5, tone - 1.5, 0.35 * trowel + 0.14 * grit - 0.85 * seam, 0.96 - 0.05 * trowel, 1 - 0.08 * seam]
}

const acousticPanelSample: ReliefSample = (u, v, grit) => {
  const stipple = pNoise(u, v, 56, 56) + 0.45 * grit
  const seam = Math.max(jointSeam(u * 2, 0.022), jointSeam(v * 2, 0.022))
  const bevel = Math.max(jointSeam(u * 2, 0.045), jointSeam(v * 2, 0.045))
  const tone = 238 + 4.5 * stipple - 22 * seam - 6 * bevel
  return [tone, tone - 1, tone - 2.5, 0.25 * stipple - 1.4 * seam - 0.3 * bevel, 0.92 + 0.06 * seam, 1 - 0.16 * seam]
}

let cachedArchPlaster: T.MeshStandardMaterial | null = null
let cachedPlasterTextures: T.CanvasTexture[] = []

/**
 * Clean architectural matte painted plaster / interior gypsum finish with
 * subtle micro-trowel relief and 1.2 m panel shadow joints. Shares the
 * `instanced-world-uv` shader program (zero extra WebGL shaders, zero emissive).
 * Use instead of raw concrete `solid` for retail/station plaster walls & soffits.
 */
export function archPlasterMat(): T.MeshStandardMaterial {
  if (!cachedArchPlaster) {
    const { map, normalMap, arm } = buildReliefTriplet(2.4, plasterSample)
    cachedPlasterTextures = [map, normalMap, arm]
    cachedArchPlaster = new T.MeshStandardMaterial({
      name: 'Osaka architectural matte plaster',
      map,
      normalMap,
      roughnessMap: arm,
      aoMap: arm,
      metalnessMap: arm,
      roughness: 0.78,
      metalness: 0.02,
      side: T.FrontSide,
    })
    applyInstancedWorldUv(cachedArchPlaster, 2.4)
  }
  return cachedArchPlaster
}

/**
 * Fresh per-visit satin architectural panel material for non-instanced slab
 * undersides (`environment.ts` soffitMat & `wayfinding.ts` B1 soffits.json).
 * Disposed automatically by `disposeScene()` on station exit.
 */
export function satinCeilingBacksideMat(
  name: string,
  color: number,
  tileMeters: number,
  uvMetersPerUnit: number,
  roughness = 0.62,
  metalness = 0.14,
): T.MeshStandardMaterial {
  const { map, normalMap, arm } = buildReliefTriplet(tileMeters, acousticPanelSample)
  const rep = uvMetersPerUnit / tileMeters
  for (const t of [map, normalMap, arm]) t.repeat.set(rep, rep)
  return new T.MeshStandardMaterial({
    name,
    color,
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness,
    metalness,
    side: T.BackSide,
  })
}

onResetArt(() => {
  for (const t of cachedPlasterTextures) {
    t.dispose()
    releaseDrawingSurface(t.source.data)
  }
  cachedPlasterTextures = []
  if (cachedArchPlaster) {
    cachedArchPlaster.map = null
    cachedArchPlaster.normalMap = null
    cachedArchPlaster.roughnessMap = null
    cachedArchPlaster.aoMap = null
    cachedArchPlaster.metalnessMap = null
    cachedArchPlaster.dispose()
    cachedArchPlaster = null
  }
})

// ----------------------------------------------------------------------------
// 1. Escalator / Stair / Atrium Well Interlayer Collar (addWellCollar)
// ----------------------------------------------------------------------------

export type CollarSide = 'N' | 'S' | 'W' | 'E'

export interface WellCollarSpec {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly yLo: number
  readonly yHi: number
  /** Collar wall thickness extending strictly OUTWARD from the opening (default 0.08 m). */
  readonly thickness?: number
  /** Outward offset from [x0,x1]x[z0,z1] (default 0.024 m) so opening stay 100% clear. */
  readonly outset?: number
  readonly wallColor?: number
  readonly trimColor?: number
  readonly wallMaterial?: T.Material
  readonly trimMaterial?: T.Material
  readonly sides?: readonly CollarSide[]
  /** Optional local coordinate frame (origin + yaw) for rotated buildings (Hankyu/Hanshin/GFO/GGO). */
  readonly origin?: { readonly x: number; readonly z: number; readonly yaw: number }
  /** Emit crisp bottom & top disjoint metal reveal strips (default true when height >= 0.22 m). */
  readonly trim?: boolean
}

/**
 * Seals the open interlayer plenum around an escalator, stair, or atrium floor
 * cutout between `yLo` (typically `lowerCeilY - 0.02`) and `yHi` (`upperFloorY + 0.005`).
 * Uses strictly non-overlapping corner geometry and disjoint Y trim tiers (0 coplanar).
 */
export function addWellCollar(b: Batch, spec: WellCollarSpec): void {
  const minX = Math.min(spec.x0, spec.x1)
  const maxX = Math.max(spec.x0, spec.x1)
  const minZ = Math.min(spec.z0, spec.z1)
  const maxZ = Math.max(spec.z0, spec.z1)
  const h = spec.yHi - spec.yLo
  if (h <= 0.02 || maxX - minX <= 0.1 || maxZ - minZ <= 0.1) return

  const t = Math.max(0.03, spec.thickness ?? 0.08)
  const pad = Math.max(0.015, spec.outset ?? 0.024)
  const wallColor = spec.wallColor ?? 0xd8d5ce
  const trimColor = spec.trimColor ?? 0x45494e
  const wallMat = spec.wallMaterial ?? archPlasterMat()
  const trimMat = spec.trimMaterial ?? steel
  const sides = new Set<CollarSide>(spec.sides ?? ['N', 'S', 'W', 'E'])
  const hasTrim = (spec.trim ?? true) && h >= 0.22
  const trimH = hasTrim ? Math.min(0.045, h * 0.14) : 0
  const gap = 0.001
  const mainLo = spec.yLo + (hasTrim ? trimH + gap : 0)
  const mainHi = spec.yHi - (hasTrim ? trimH + gap : 0)
  const mainH = mainHi - mainLo
  const mainMid = (mainLo + mainHi) / 2

  const yaw = spec.origin?.yaw ?? 0
  const place = (u: number, wy: number, v: number, w: number, bh: number, d: number, col: number, mat: T.Material) => {
    if (spec.origin) {
      const [wx, wz] = localPoint(spec.origin.x, spec.origin.z, spec.origin.yaw, u, v)
      b.block(wx, wy, wz, w, bh, d, col, mat, yaw)
    } else {
      b.block(u, wy, v, w, bh, d, col, mat)
    }
  }

  const cx = (minX + maxX) / 2
  const cz = (minZ + maxZ) / 2
  // N/S walls extend across the full corner width; W/E walls fit cleanly between them (0 corner overlap)
  const spanNS = maxX - minX + 2 * (pad + t)
  const spanWE = maxZ - minZ + 2 * pad - 0.002

  const emitWall = (u: number, v: number, w: number, d: number) => {
    if (mainH > 0.01) place(u, mainMid, v, w, mainH, d, wallColor, wallMat)
    if (hasTrim) {
      const trimOut = 0.008
      const tw = w > d ? w : w + trimOut
      const td = d > w ? d : d + trimOut
      place(u, spec.yLo + trimH / 2, v, tw, trimH, td, trimColor, trimMat)
      place(u, spec.yHi - trimH / 2, v, tw, trimH, td, trimColor, trimMat)
    }
  }

  if (sides.has('N')) emitWall(cx, minZ - pad - t / 2, spanNS, t)
  if (sides.has('S')) emitWall(cx, maxZ + pad + t / 2, spanNS, t)
  if (sides.has('W')) emitWall(minX - pad - t / 2, cz, t, spanWE)
  if (sides.has('E')) emitWall(maxX + pad + t / 2, cz, t, spanWE)
}

// ----------------------------------------------------------------------------
// 2. Glass Observation Lift Shaft Interlayer Fascia Collar (addShaftCollar)
// ----------------------------------------------------------------------------

export interface ShaftCollarSpec {
  readonly cx: number
  readonly cz: number
  readonly width: number
  readonly depth: number
  readonly yaw?: number
  readonly yLo: number
  readonly yHi: number
  readonly wallColor?: number
  readonly accentColor?: number
  readonly wallMaterial?: T.Material
  readonly thickness?: number
  readonly outset?: number
  readonly skipSides?: readonly CollarSide[]
}

/**
 * Wraps a glazed observation lift shaft with an opaque brushed-metal fascia band
 * across each floor-slab / ceiling interlayer (`yLo..yHi`), hiding exposed slab edges
 * and ceiling plenums behind glass. Disjoint Y tiers guarantee 0 coplanar overlap.
 */
export function addShaftCollar(b: Batch, spec: ShaftCollarSpec): void {
  const skip = new Set<CollarSide>(spec.skipSides ?? [])
  const sides = (['N', 'S', 'W', 'E'] as const).filter((s) => !skip.has(s))
  if (!sides.length) return
  const hw = spec.width / 2
  const hd = spec.depth / 2
  addWellCollar(b, {
    x0: -hw,
    x1: hw,
    z0: -hd,
    z1: hd,
    yLo: spec.yLo,
    yHi: spec.yHi,
    thickness: spec.thickness ?? 0.064,
    outset: spec.outset ?? 0.026,
    wallColor: spec.wallColor ?? 0x383d44,
    trimColor: spec.accentColor ?? 0xb8bec4,
    wallMaterial: spec.wallMaterial ?? steel,
    trimMaterial: steel,
    sides,
    origin: { x: spec.cx, z: spec.cz, yaw: spec.yaw ?? 0 },
    trim: true,
  })
}

// ----------------------------------------------------------------------------
// 3. Linear Ceiling-Step / Perimeter Plenum Bulkhead (addPlenumBulkhead)
// ----------------------------------------------------------------------------

export interface PlenumBulkheadSpec {
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  readonly yLo: number
  readonly yHi: number
  readonly thickness?: number
  readonly color?: number
  readonly trimColor?: number
  readonly material?: T.Material
  readonly trim?: boolean
}

/**
 * Emits a clean architectural vertical bulkhead closing an open ceiling-height
 * step or slab-to-curtain-wall perimeter gap from `(x0, z0)` to `(x1, z1)`.
 */
export function addPlenumBulkhead(b: Batch, spec: PlenumBulkheadSpec): void {
  const dx = spec.x1 - spec.x0
  const dz = spec.z1 - spec.z0
  const length = Math.hypot(dx, dz)
  const h = spec.yHi - spec.yLo
  if (length <= 0.05 || h <= 0.02) return

  const cx = (spec.x0 + spec.x1) / 2
  const cz = (spec.z0 + spec.z1) / 2
  const yaw = Math.atan2(-dz, dx)
  const t = Math.max(0.04, spec.thickness ?? 0.12)
  const color = spec.color ?? 0xd8d5ce
  const trimColor = spec.trimColor ?? 0x45494e
  const mat = spec.material ?? archPlasterMat()
  const hasTrim = (spec.trim ?? true) && h >= 0.24
  const trimH = hasTrim ? Math.min(0.048, h * 0.12) : 0
  const gap = 0.001
  const mainLo = spec.yLo + (hasTrim ? trimH + gap : 0)
  const mainHi = spec.yHi - (hasTrim ? trimH + gap : 0)
  const mainH = mainHi - mainLo

  if (mainH > 0.01) {
    b.block(cx, (mainLo + mainHi) / 2, cz, length, mainH, t, color, mat, yaw)
  }
  if (hasTrim) {
    b.block(cx, spec.yLo + trimH / 2, cz, length, trimH, t + 0.014, trimColor, steel, yaw)
    b.block(cx, spec.yHi - trimH / 2, cz, length, trimH, t + 0.014, trimColor, steel, yaw)
  }
}
