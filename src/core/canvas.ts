// Sign painters only use the shared 2D API. OffscreenCanvas also works as a
// Three CanvasTexture and as a drawImage source inside a device worker.
const owned = new WeakSet<HTMLCanvasElement | OffscreenCanvas>()
export function drawingSurface(width: number, height: number) {
  let canvas: HTMLCanvasElement | OffscreenCanvas
  if (typeof document === 'undefined') canvas = new OffscreenCanvas(width, height)
  else {
    canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
  }
  owned.add(canvas)
  return canvas
}

// Only at visit teardown. Texture disposal can also mean eviction, when
// the next draw still needs the source pixels. Clones share their source.
export function releaseDrawingSurface(canvas: HTMLCanvasElement | OffscreenCanvas) {
  if (owned.delete(canvas)) {
    canvas.width = 0
    canvas.height = 0
  }
}

export function context2D(canvas: ReturnType<typeof drawingSurface>) {
  // These surfaces feed texture uploads and drawImage, never the display.
  // Hint at frequent readback to avoid expensive GPU canvas imports on turns.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('A 2D texture canvas is required')
  return ctx as CanvasRenderingContext2D
}

export const font = '"Noto Sans JP","Meiryo","Microsoft YaHei",sans-serif'
export function label(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  c: string,
  weight = 600,
  align: CanvasTextAlign = 'left',
  width = 4096,
) {
  ctx.fillStyle = c
  ctx.font = weight + ' ' + size + 'px ' + font
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(s, x, y, width)
}
