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
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('A 2D texture canvas is required')
  return ctx as CanvasRenderingContext2D
}
