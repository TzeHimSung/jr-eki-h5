import * as T from 'three'
import { context2D, drawingSurface } from './canvas.ts'

type Paint = (ctx: CanvasRenderingContext2D) => void
type Sheet = {
  width: number
  height: number
  paint: Paint
  advance?: (ctx: CanvasRenderingContext2D, deadline: number) => boolean
  dirty: boolean
  whole: boolean
  mip: number
}
const sheets = new WeakMap<T.CanvasTexture['source'], Sheet>()

// Keep dimensions available via source.data without rasterizing. Three reads
// image for uploads (including shadow passes), as do drawImage and prefetch.
// Cloned textures share the same source and therefore paint only once.
class PrintedTexture extends T.CanvasTexture {
  override get image() {
    const surface = super.image
    const sheet = sheets.get(this.source)
    if (sheet?.dirty) {
      const ctx = context2D(surface)
      if (sheet.mip) ctx.scale(surface.width / sheet.width, surface.height / sheet.height)
      sheet.paint(ctx)
      sheet.dirty = false
      if (!sheet.whole) sheets.delete(this.source)
    }
    return surface
  }
  override set image(value) {
    sheets.delete(this.source)
    super.image = value
  }
}

// Off-line scene builders can inspect painted words immediately. Only a
// live render device has a guaranteed future texture upload step.
let builds = 0
export async function withDeferredPrints<T>(build: () => Promise<T>) {
  builds++
  try {
    return await build()
  } finally {
    builds--
  }
}

// Only immutable painters belong here. Keep clocks, LED boards, shared RNGs
// and any changes to geometry outside the callback.
export function printedTexture(width: number, height: number, paint: Paint, whole = false) {
  const surface = drawingSurface(width, height)
  const map = new PrintedTexture(surface as HTMLCanvasElement)
  if (!builds) paint(context2D(surface))
  else sheets.set(map.source, { width, height, paint, dirty: true, whole, mip: 0 })
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// A shelf of independent prints can be prepared a few panels at a time.
// image still drains the same cursor synchronously on unexpected visibility.
// The cursor belongs to the shared source, including all texture clones.
export function printedAtlas<T>(
  width: number, height: number, panels: readonly T[],
  draw: (ctx: CanvasRenderingContext2D, panel: T, index: number) => void,
) {
  let next = 0
  function paint(ctx: CanvasRenderingContext2D, deadline = Infinity) {
    while (next < panels.length) {
      draw(ctx, panels[next], next)
      next++
      if (deadline !== Infinity && performance.now() >= deadline) break
    }
    return next === panels.length
  }
  const map = printedTexture(width, height, paint)
  const sheet = sheets.get(map.source)
  if (sheet) sheet.advance = paint
  return map
}

export function advanceAtlas(map: T.CanvasTexture, budgetMs: number) {
  const sheet = sheets.get(map.source)
  if (!sheet?.advance) return false
  const deadline = performance.now() + budgetMs
  if (sheet.advance(context2D(map.source.data), deadline)) sheets.delete(map.source)
  return true
}

export function needsPrint(map: T.CanvasTexture) {
  return sheets.get(map.source)?.dirty ?? false
}

export function signSheet(map: T.CanvasTexture) {
  const sheet = sheets.get(map.source)
  return sheet?.whole ? sheet : undefined
}

export function resizeSign(map: T.CanvasTexture, mip: number) {
  const sheet = signSheet(map)
  if (!sheet || sheet.mip === mip) return
  const surface = map.source.data
  map.dispose()
  surface.width = Math.ceil(sheet.width / (1 << mip))
  surface.height = Math.ceil(sheet.height / (1 << mip))
  sheet.mip = mip
  sheet.dirty = true
  map.needsUpdate = true
}
