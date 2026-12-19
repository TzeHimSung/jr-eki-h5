// Sign painters only use the shared 2D API. OffscreenCanvas also works as a
// Three CanvasTexture and as a drawImage source inside a device worker.
export function drawingSurface(width: number, height: number) {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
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
