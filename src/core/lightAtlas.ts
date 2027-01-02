// File format JRGL v1. A page is anchored to a real station slab. Two metres
// of padding cover the shear of a 4 m shadow at the allowed light angles.
export const tileSize = 16, border = 2, reach = 4, probeSize = tileSize + 2
export const densities = [2, 4, 10] as const
export const probeRange = 2, highProbe = 1.65, lowProbe = 0.32
export const shadowWidth = 8000
const maxLightBytes = 96 * 1024 * 1024
type Triple = readonly [number, number, number]
export type LightHeader = {
  origin: Triple // grid units: 16 m in XZ, half metres in Y
  size: Triple
  counts: Triple
  key: Triple
}

export function atlasLayout(header: LightHeader, limit: number) {
  for (const v of [header.origin, header.size, header.counts, header.key]) {
    if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite)) throw Error('Invalid lighting header')
  }
  const { origin, size, counts, key } = header
  const count = counts[0] + counts[1] + counts[2]
  if (origin.some(n => !Number.isInteger(n) || Math.abs(n) > 32768) ||
      size.some(n => !Number.isInteger(n) || n < 1 || n > 255) ||
      counts.some(n => !Number.isInteger(n) || n < 0) || count < 1 || count > 65535 ||
      key[1] <= 0 || Math.max(Math.abs(key[0]), Math.abs(key[2])) / key[1] * reach > border - 0.5)
    throw Error('Invalid lighting bounds')
  const width = shadowWidth
  let first = 0, height = 0
  const rows = densities.map((scale, i) => {
    const span = (tileSize + 2 * border) * scale
    const columns = Math.floor(width / span)
    const band = { first, top: height, columns, scale, span }
    first += counts[i]
    height += Math.ceil(counts[i] / columns) * span
    return band
  })
  const probeColumns = Math.min(count, 160)
  const probeWidth = probeColumns * probeSize, probeHeight = Math.ceil(count / probeColumns) * probeSize * 2
  const pageBytes = size[0] * size[1] * size[2] * 4
  const bytes = pageBytes + width * height + probeWidth * probeHeight * 4
  if (Math.max(width, height, probeWidth, probeHeight) > limit || bytes > maxLightBytes)
    throw Error(`Light atlas ${width}×${height}, ${bytes} bytes exceeds device limits`)
  return { rows, width, height, probeColumns, probeWidth, probeHeight, pageBytes, bytes, count }
}
