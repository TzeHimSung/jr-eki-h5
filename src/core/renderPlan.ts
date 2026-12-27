export type Presentation = 'gl' | 'native' | 'quality' | 'fsr'

const fsrRatios = { ultra: 1.3, quality: 1.5, balanced: 1.7, performance: 2 }
export type FsrQuality = keyof typeof fsrRatios

export function fsrQuality(value: unknown): FsrQuality {
  return typeof value === 'string' && Object.hasOwn(fsrRatios, value) ? (value as FsrQuality) : 'quality'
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
  const gpu = available && (mode === 'native' || mode === 'quality' || mode === 'fsr')
  const temporal = gpu && mode === 'quality'
  const ratio = temporal ? 1.5 : gpu && mode === 'fsr' ? fsrRatios[fsrQuality(preset)] : 1
  const scale = (n: number) => (ratio === 1 ? n : Math.max(1, Math.round(n / ratio)))
  return { width: scale(width), height: scale(height), temporal, gpu }
}

// Stratified x and bit-reversed y cover all 16 subpixel bins on both axes.
export function jitter(frame: number) {
  const x = (frame * 5) & 15
  const y = ((x & 1) << 3) | ((x & 2) << 1) | ((x & 4) >> 1) | ((x & 8) >> 3)
  return [(x - 7.5) / 16, (y - 7.5) / 16] as const
}

// RCAS samples the four immediate neighbours. Add one reconstructed row on
// each side of a band so the filter never clamps at an interior boundary.
export const maxFsrBands = 8
export function fsrBands(width: number, height: number) {
  const pixels = width * height
  const count = pixels <= 2 ** 21 ? 1 : Math.min(maxFsrBands, Math.ceil(pixels / 2 ** 20))
  const step = Math.ceil(height / count)
  const border = step < height ? 1 : 0
  const bands = []
  for (let top = 0; top < height; top += step) {
    bands.push({ top, origin: top - border, rows: Math.min(step, height - top) })
  }
  return { scratchHeight: step + 2 * border, bands }
}
