export interface Point { x: number; y: number }
export interface Size { width: number; height: number }
export interface Camera extends Point { zoom: number }
export interface Frame extends Point, Size { scale: number }
export interface Bounds { minX: number; maxX: number; minY: number; maxY: number }

// The entire atlas uses one north-up grid, approximately 10 m per unit.
// Zoom 1 frames the main islands; the southwestern islands remain in that grid.
export const ZOOM_MS = 160
export const STEP = 1.24
export const MIN_ZOOM = 0.74
export const MAX_ZOOM = 420
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const fit = (size: Size) => Math.min(size.width / 177000, size.height / 181000)

export function camera(): Camera {
  return { x: 137500, y: 89900, zoom: 1 }
}

export function wholeCountry(size: Size): Camera {
  const scale = Math.min(size.width / 230000, size.height / 244000)
  return { x: 113000, y: 123000, zoom: scale / fit(size) }
}

export function cityView(p: Point, size: Size): Camera {
  const scale = Math.min(size.width / 1450, size.height / 900)
  return { x: p.x, y: p.y, zoom: scale / fit(size) }
}

export function panBounds(zoom: number, _size?: Size): Bounds {
  // Convex interpolation in 1/zoom between the tight central zone (zoom <= 1)
  // and the full Japan archipelago land envelope (Wakkanai..Yaeyama, Yonaguni..Nemuro)
  // guarantees zero anchor drift when zooming in while keeping Japan centred at national scale.
  const t = Math.min(1, 1 / Math.max(MIN_ZOOM, zoom))
  return {
    minX: 8000 + (110000 - 8000) * t,
    maxX: 220000 - (220000 - 144000) * t,
    minY: 5000 + (76000 - 5000) * t,
    maxY: 244000 - (244000 - 128000) * t,
  }
}

export function clampCamera(view: Camera, size: Size): Camera {
  const zoom = clamp(view.zoom, MIN_ZOOM, MAX_ZOOM)
  const b = panBounds(zoom, size)
  return {
    x: clamp(view.x, b.minX, b.maxX),
    y: clamp(view.y, b.minY, b.maxY),
    zoom,
  }
}

export function frame(view: Camera, size: Size): Frame {
  const scale = fit(size) * view.zoom
  const width = size.width / scale
  const height = size.height / scale
  return { x: view.x - width / 2, y: view.y - height / 2, width, height, scale }
}

export function project(f: Frame, p: Point): Point {
  return { x: (p.x - f.x) * f.scale, y: (p.y - f.y) * f.scale }
}

export function unproject(f: Frame, p: Point): Point {
  return { x: f.x + p.x / f.scale, y: f.y + p.y / f.scale }
}

function dampAxis(current: number, raw: number, low: number, high: number, scale: number) {
  const maxOver = 130 / scale
  const delta = raw - current
  if (raw < low) {
    if (delta >= 0) return raw
    const startOut = Math.max(0, low - current)
    const stepOut = current > low ? low - raw : -delta
    const resistance = 1 / (1 + ((startOut * scale) / 52) ** 1.35)
    return low - Math.min(maxOver, startOut + stepOut * resistance)
  }
  if (raw > high) {
    if (delta <= 0) return raw
    const startOut = Math.max(0, current - high)
    const stepOut = current < high ? raw - high : delta
    const resistance = 1 / (1 + ((startOut * scale) / 52) ** 1.35)
    return high + Math.min(maxOver, startOut + stepOut * resistance)
  }
  return raw
}

// A drag is a pinch with factor 1. Keep the geographic point under the fingers.
export function transform(view: Camera, size: Size, from: Point, to: Point, factor: number): Camera {
  const anchor = unproject(frame(view, size), from)
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM)
  const scale = fit(size) * zoom
  const b = panBounds(zoom, size)
  return {
    x: clamp(anchor.x + (size.width / 2 - to.x) / scale, b.minX, b.maxX),
    y: clamp(anchor.y + (size.height / 2 - to.y) / scale, b.minY, b.maxY),
    zoom,
  }
}

export function dragTransform(view: Camera, size: Size, from: Point, to: Point, factor: number): Camera {
  const anchor = unproject(frame(view, size), from)
  const zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM)
  const scale = fit(size) * zoom
  const b = panBounds(zoom, size)
  const rawX = anchor.x + (size.width / 2 - to.x) / scale
  const rawY = anchor.y + (size.height / 2 - to.y) / scale
  return {
    x: dampAxis(view.x, rawX, b.minX, b.maxX, scale),
    y: dampAxis(view.y, rawY, b.minY, b.maxY, scale),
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
  const span = Math.max(Math.abs(to.x - from.x) / size.width, Math.abs(to.y - from.y) / size.height)
  const zoom = Math.max(MIN_ZOOM, .72 / (span * fit(size)))
  if (zoom >= Math.min(from.zoom, to.zoom)) return interpolate(from, to, smooth(progress))
  const midpoint = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, zoom }
  return progress < .5
    ? interpolate(from, midpoint, smooth(progress * 2))
    : interpolate(midpoint, to, smooth(progress * 2 - 1))
}
