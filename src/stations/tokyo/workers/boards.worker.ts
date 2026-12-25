import { paintTokyoBoard, tokyoBoardSize, type TokyoBoardFace } from '../rail/rail.ts'

let surface: OffscreenCanvas | undefined

function handle(reply: (image: ImageBitmap | null) => void, data: TokyoBoardFace) {
  render(data)
    .then((image) => reply(image))
    .catch(() => reply(null))
}

self.onmessage = ({ data }: MessageEvent<TokyoBoardFace | MessagePort>) => {
  if (data instanceof MessagePort) {
    data.onmessage = (event: MessageEvent<TokyoBoardFace>) =>
      handle((image) => (image ? data.postMessage(image, [image]) : data.postMessage(null)), event.data)
    return
  }
  handle((image) => (image ? self.postMessage(image, { transfer: [image] }) : self.postMessage(null)), data)
}

async function render(data: TokyoBoardFace): Promise<ImageBitmap> {
  const { w, h } = tokyoBoardSize(data.kind)
  if (!surface || surface.width !== w || surface.height !== h) {
    surface = new OffscreenCanvas(w, h)
  }
  const ctx = surface.getContext('2d', { willReadFrequently: true })!
  paintTokyoBoard(ctx, data)
  // Match CanvasTexture vertical orientation for WebGL ImageBitmap uploads.
  return createImageBitmap(surface, {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
}
