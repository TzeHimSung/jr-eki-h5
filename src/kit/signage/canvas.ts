import * as T from 'three'
import { printedTexture } from '../../core/printedTexture.ts'
import { onResetArt } from '../../core/art.ts'
import type { ArrowDir, Ink } from './types.ts'

export type SignMeta<TTheme extends string = string> = {
  readonly key: string
  readonly worldW: number
  readonly worldH: number
  readonly canvasW: number
  readonly canvasH: number
  readonly theme?: TTheme
  readonly arrows?: readonly ArrowDir[]
  readonly texts?: readonly string[]
  readonly role?: string
}

export type SignMaterialOpts<TTheme extends string = string> = {
  readonly pxPerMeter?: number
  readonly maxW?: number
  readonly maxH?: number
  readonly minSide?: number
  readonly lit?: boolean
  readonly transparent?: boolean
  readonly name?: string
  readonly theme?: TTheme
  readonly arrows?: readonly ArrowDir[]
  readonly texts?: readonly string[]
  readonly role?: string
}

const cache = new Map<string, T.MeshBasicMaterial>()
onResetArt(() => cache.clear())

function snap8(n: number) {
  return Math.max(32, Math.round(n / 8) * 8)
}

// Computes canvas dimensions matching worldW/worldH within <= 5% aspect error
// while keeping GPU texture memory proportional to sign area.
export function aspectCanvasSize(
  worldW: number,
  worldH: number,
  opts: Pick<SignMaterialOpts, 'pxPerMeter' | 'maxW' | 'maxH' | 'minSide'> = {},
) {
  const safeW = Math.max(0.05, worldW)
  const safeH = Math.max(0.05, worldH)
  const aspect = safeW / safeH
  const pxPerMeter = opts.pxPerMeter ?? 220
  const maxW = opts.maxW ?? 1280
  const maxH = opts.maxH ?? 768
  const minSide = opts.minSide ?? 128

  let w = safeW * pxPerMeter
  let h = safeH * pxPerMeter
  if (Math.min(w, h) < minSide) {
    const up = minSide / Math.min(w, h)
    w *= up
    h *= up
  }
  if (w > maxW) {
    const down = maxW / w
    w *= down
    h *= down
  }
  if (h > maxH) {
    const down = maxH / h
    w *= down
    h *= down
  }
  // Keep aspect intact when snapping to multiples of 8.
  let width = snap8(w)
  let height = snap8(width / aspect)
  if (height > maxH) {
    height = snap8(maxH)
    width = snap8(height * aspect)
  }
  if (width > maxW) {
    width = snap8(maxW)
    height = snap8(width / aspect)
  }
  return { width: Math.max(32, width), height: Math.max(32, height) }
}

export function signMaterial<TTheme extends string = string>(
  key: string,
  worldW: number,
  worldH: number,
  draw: (ctx: Ink, w: number, h: number) => void,
  opts: SignMaterialOpts<TTheme> = {},
) {
  const { width, height } = aspectCanvasSize(worldW, worldH, opts)
  const fullKey = `${key}|${width}x${height}|${opts.lit === false ? '0' : '1'}`
  const existing = cache.get(fullKey)
  if (existing) return existing

  const map = printedTexture(width, height, (ctx) => draw(ctx, width, height), true)
  const mat = new T.MeshBasicMaterial({
    map,
    toneMapped: opts.lit === false,
    transparent: opts.transparent ?? false,
    name: opts.name ?? '',
  })
  const meta: SignMeta<TTheme> = {
    key: fullKey,
    worldW,
    worldH,
    canvasW: width,
    canvasH: height,
    theme: opts.theme,
    arrows: opts.arrows,
    texts: opts.texts,
    role: opts.role,
  }
  mat.userData.signMeta = meta
  cache.set(fullKey, mat)
  return mat
}

export function signCacheSize() {
  return cache.size
}

export function drawLedGrid(c: Ink, x: number, y: number, w: number, h: number, pitch = 6) {
  c.save()
  c.fillStyle = 'rgba(0, 0, 0, 0.24)'
  for (let py = y; py < y + h; py += pitch) c.fillRect(x, py, w, 1.5)
  c.fillStyle = 'rgba(0, 0, 0, 0.14)'
  for (let px = x; px < x + w; px += pitch) c.fillRect(px, y, 1, h)
  c.restore()
}
