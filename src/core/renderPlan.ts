export type Presentation = 'gl' | 'native' | 'quality' | 'fsr'

// Output dimensions always come from the user's resolution choice. Unavailable
// or stale options must never silently lower the resolution.
export function renderPlan(
  { width, height }: { width: number; height: number },
  mode: string | undefined,
  available: boolean,
) {
  const gpu = available && (mode === 'native' || mode === 'quality' || mode === 'fsr')
  const temporal = gpu && mode === 'quality'
  const upscale = temporal || (gpu && mode === 'fsr')
  const scale = (n: number) => (upscale ? Math.max(1, Math.round((n * 2) / 3)) : n)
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
