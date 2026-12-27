import type { CityId } from '../stations/registry.ts'
import { SHEET } from './cityGuides.ts'
import { CITY_HUBS, COMPACT_VIEWBOX, FULL_VIEWBOX, FUTURE_CITIES, cityById } from './japanMapData.ts'

export interface Point { x: number; y: number }
export interface Size { width: number; height: number }
export interface Camera extends Point { city: CityId | null; zoom: number }
export interface Frame extends Point, Size { scale: number }

export const GUIDE_ZOOM = 2.6
export const zoomLimit = (view: Camera) => view.city ? 3 : 5
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const japan = { x: FULL_VIEWBOX[0] + FULL_VIEWBOX[2] / 2, y: FULL_VIEWBOX[1] + FULL_VIEWBOX[3] / 2 }

export function camera(city: CityId | null): Camera {
  return { city, zoom: 1, ...(city ? { x: SHEET.width / 2, y: SHEET.height / 2 } : japan) }
}

// Both layers use local north-up coordinates. Only their visible window is in CSS pixels.
export function frame(view: Camera, size: Size): Frame {
  const { width: w, height: h } = size
  const box = w <= 700 ? COMPACT_VIEWBOX : FULL_VIEWBOX
  const cover = Math.max(w / SHEET.width, h / SHEET.height)
  const scale = view.city
    ? Math.max(cover, Math.max(cover, Math.min(w / 1180, h / 710)) * view.zoom)
    : Math.min(w / box[2], h / box[3]) * view.zoom
  const width = w / scale, height = h / scale
  const x = view.city
    ? clamp(view.x - width / 2, 0, SHEET.width - width)
    : clamp(view.x, 165, 815) - width / 2
  const y = view.city
    ? clamp(view.y - height / 2, 0, SHEET.height - height)
    : clamp(view.y, 50, 735) - height / 2
  return { x, y, width, height, scale }
}

export function project(f: Frame, p: Point): Point {
  return { x: (p.x - f.x) * f.scale, y: (p.y - f.y) * f.scale }
}

export function unproject(f: Frame, p: Point): Point {
  return { x: f.x + p.x / f.scale, y: f.y + p.y / f.scale }
}

export function guideNear(point: Point) {
  const distance = (p: Point) => Math.hypot(p.x - point.x, p.y - point.y)
  return CITY_HUBS.find((hub) => distance(hub) < 52 && !FUTURE_CITIES.some((p) => distance(p) < distance(hub)))
}

// A drag is a pinch with factor 1; a wheel zoom has a fixed midpoint.
export function transform(view: Camera, size: Size, from: Point, to: Point, factor: number): Camera {
  const anchor = unproject(frame(view, size), from)
  const zoom = view.zoom * factor
  if (!view.city && factor > 1 && zoom >= GUIDE_ZOOM) {
    const hub = guideNear(anchor)
    if (hub) return camera(hub.id)
  }
  if (view.city && factor < 1 && zoom < 1) {
    const { x, y } = cityById(view.city)
    return zoom < 0.55 ? camera(null) : { city: null, x, y, zoom: GUIDE_ZOOM * 0.72 }
  }
  if (!view.city && factor < 1 && zoom <= 1) return camera(null)
  const next = { ...view, zoom: clamp(zoom, 1, zoomLimit(view)) }
  const { scale } = frame(next, size)
  next.x = anchor.x + (size.width / 2 - to.x) / scale
  next.y = anchor.y + (size.height / 2 - to.y) / scale
  const f = frame(next, size)
  return { ...next, x: f.x + f.width / 2, y: f.y + f.height / 2 }
}
