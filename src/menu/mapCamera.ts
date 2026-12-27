export interface Point { x: number; y: number }
export interface Size { width: number; height: number; left?: number }
export interface Camera extends Point { zoom: number }
export interface Frame extends Point, Size { scale: number }

// The entire atlas uses one north-up grid, approximately 10 m per unit.
// Zoom 1 frames the main islands; the southwestern islands remain in that grid.
export const ZOOM_MS = 160
export const STEP = 1.24
export const MIN_ZOOM = 0.74
export const MAX_ZOOM = 420
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const openWidth = (size: Size) => Math.max(1, size.width - (size.left ?? 0))
export const visualCenter = (size: Size): Point => ({
  x: (size.width + (size.left ?? 0)) / 2,
  y: size.height / 2,
})
const fit = (size: Size) => Math.min(openWidth(size) / 177000, size.height / 181000)

export function camera(): Camera {
  return { x: 137500, y: 89900, zoom: 1 }
}

export function wholeCountry(size: Size): Camera {
  const scale = Math.min(openWidth(size) / 230000, size.height / 244000)
  return { x: 113000, y: 123000, zoom: scale / fit(size) }
}

export function cityView(p: Point, size: Size): Camera {
  const scale = Math.min(openWidth(size) / 1450, size.height / 900)
  return { x: p.x, y: p.y, zoom: scale / fit(size) }
}

export function frame(view: Camera, size: Size): Frame {
  const scale = fit(size) * view.zoom
  const width = size.width / scale
  const height = size.height / scale
  const center = visualCenter(size)
  return { x: view.x - center.x / scale, y: view.y - center.y / scale, width, height, scale }
}

export function project(f: Frame, p: Point): Point {
  return { x: (p.x - f.x) * f.scale, y: (p.y - f.y) * f.scale }
}

export function unproject(f: Frame, p: Point): Point {
  return { x: f.x + p.x / f.scale, y: f.y + p.y / f.scale }
}

// A drag is a pinch with factor 1. Keep the geographic point under the fingers.
export function transform(view: Camera, size: Size, from: Point, to: Point, factor: number): Camera {
  const anchor = unproject(frame(view, size), from)
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM)
  const scale = fit(size) * zoom
  const center = visualCenter(size)
  return {
    x: clamp(anchor.x + (center.x - to.x) / scale, 5000, 290000),
    y: clamp(anchor.y + (center.y - to.y) / scale, 2800, 286000),
    zoom,
  }
}

export function zoomTarget(view: Camera, pending: Camera | undefined, size: Size, p: Point, factor: number) {
  // Coalesce wheel ticks in the same direction. Reversal cancels all residual motion.
  const base = pending && (pending.zoom - view.zoom) * (factor - 1) > 0 ? pending.zoom : view.zoom
  return transform(view, size, p, p, (base * factor) / view.zoom)
}

function interpolate(from: Camera, to: Camera, t: number): Camera {
  if (t <= 0) return from
  if (t >= 1) return to
  const zoom = from.zoom * (to.zoom / from.zoom) ** t
  // Interpolate in screen space: a shared anchor stays fixed even between frames.
  const k = Math.abs(to.zoom - from.zoom) < 1e-9 ? t : (1 - from.zoom / zoom) / (1 - from.zoom / to.zoom)
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, zoom }
}

export function sampleMotion(from: Camera, to: Camera, progress: number) {
  return interpolate(from, to, 1 - (1 - progress) ** 3)
}

export function sampleFlight(from: Camera, to: Camera, size: Size, progress: number): Camera {
  if (progress <= 0) return from
  if (progress >= 1) return to
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const span = Math.max(Math.abs(to.x - from.x) / openWidth(size), Math.abs(to.y - from.y) / size.height)
  const zoom = Math.max(MIN_ZOOM, .72 / (span * fit(size)))
  if (zoom >= Math.min(from.zoom, to.zoom)) return interpolate(from, to, smooth(progress))
  const midpoint = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, zoom }
  return progress < .5
    ? interpolate(from, midpoint, smooth(progress * 2))
    : interpolate(midpoint, to, smooth(progress * 2 - 1))
}
