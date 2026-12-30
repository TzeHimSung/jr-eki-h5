export type Presentation = 'gl' | 'native' | 'fsr'

const fsrRatios = {
  native: 1.0,
  quality: 1.5,
  balanced: 1.7,
  performance: 2.0,
  ultraPerformance: 3.0,
} as const
export type FsrQuality = keyof typeof fsrRatios

// Migrate retired 'quality' (legacy custom temporal) into FSR 3.1.
export function normalizePresentation(value: unknown): Presentation {
  if (value === 'native') return 'native'
  if (value === 'fsr' || value === 'quality') return 'fsr'
  return 'gl'
}

// Migrate retired FSR 1 'ultra' (1.3x) preset to FSR 3.1 'quality' (1.5x).
export function fsrQuality(value: unknown): FsrQuality {
  if (typeof value === 'string' && Object.hasOwn(fsrRatios, value)) return value as FsrQuality
  return 'quality'
}

export function fsrSharpness(value: unknown) {
  // Preserve the original RCAS coefficient until the player moves the slider.
  return typeof value === 'number' && value >= 0 && value <= 1 ? value : 2 ** -0.6
}

// Output dimensions always come from the user's resolution choice. Unavailable
// or stale options must never silently lower the resolution.
export function renderPlan(
  { width, height, fsrQuality: preset }: { width: number; height: number; fsrQuality?: FsrQuality },
  mode: string | undefined,
  available: boolean,
) {
  const normalized = mode === 'native' || mode === 'fsr' || mode === 'quality' ? normalizePresentation(mode) : 'gl'
  const gpu = available && (normalized === 'native' || normalized === 'fsr')
  const fsr = gpu && normalized === 'fsr'
  const ratio = fsr ? fsrRatios[fsrQuality(preset)] : 1
  const scale = (n: number) => (ratio === 1 ? n : Math.max(1, Math.round(n / ratio)))
  return { width: scale(width), height: scale(height), fsr, gpu, ratio }
}

// AMD FSR 3.1 recommended Halton(2, 3) jitter phase count: ceil(8 * scale^2).
export function fsrJitterPhaseCount(renderWidth: number, displayWidth: number) {
  const ratio = displayWidth / Math.max(1, renderWidth)
  return Math.max(8, Math.ceil(8 * ratio * ratio))
}

function halton(index: number, base: number) {
  let f = 1
  let r = 0
  let i = index
  while (i > 0) {
    f /= base
    r += f * (i % base)
    i = Math.floor(i / base)
  }
  return r
}

// Returns subpixel camera jitter offset in [-0.5, 0.5] in render-pixel units.
export function fsrJitter(frame: number, phaseCount: number): readonly [number, number] {
  const count = Math.max(1, Math.floor(phaseCount))
  const i = (((frame % count) + count) % count) + 1
  return [halton(i, 2) - 0.5, halton(i, 3) - 0.5] as const
}

// AMD FSR 3.1 recommended negative texture mip bias: log2(render / display) - 1.
// Keep Native AA (1.0x) at 0 to preserve stationary sign stability.
export function fsrMipBias(renderWidth: number, displayWidth: number) {
  if (renderWidth <= 0 || displayWidth <= renderWidth) return 0
  return Math.log2(renderWidth / displayWidth) - 1.0
}

export type HandoffKind = 'vertical' | 'horizontal' | 'split'
export interface FsrHandoffLayout {
  readonly kind: HandoffKind
  readonly canvasWidth: number
  readonly canvasHeight: number
  readonly tiles: readonly [readonly [number, number], readonly [number, number], readonly [number, number]]
}

// Pack 3 opaque (A=255) RGB8 tiles per render pixel:
// Tile 0: RGB9E5 high 8-bit mantissas
// Tile 1: R = RGB9E5 exp5 + 3 LSBs, G = reactive mask, B = transparency mask
// Tile 2: bfloat24 (top 24 bits of IEEE-754 float32 reversed depth)
export function fsrHandoffLayout(renderWidth: number, renderHeight: number, maxDim = 8192): FsrHandoffLayout {
  const w = Math.max(1, Math.floor(renderWidth))
  const h = Math.max(1, Math.floor(renderHeight))
  if (w >= h && 3 * h <= maxDim && w <= maxDim) {
    return {
      kind: 'vertical',
      canvasWidth: w,
      canvasHeight: 3 * h,
      tiles: [
        [0, 0],
        [0, h],
        [0, 2 * h],
      ],
    }
  }
  if (3 * w <= maxDim && h <= maxDim) {
    return {
      kind: 'horizontal',
      canvasWidth: 3 * w,
      canvasHeight: h,
      tiles: [
        [0, 0],
        [w, 0],
        [2 * w, 0],
      ],
    }
  }
  if (3 * h <= maxDim && w <= maxDim) {
    return {
      kind: 'vertical',
      canvasWidth: w,
      canvasHeight: 3 * h,
      tiles: [
        [0, 0],
        [0, h],
        [0, 2 * h],
      ],
    }
  }
  return {
    kind: 'split',
    canvasWidth: w,
    canvasHeight: h,
    tiles: [
      [0, 0],
      [0, 0],
      [0, 0],
    ],
  }
}
