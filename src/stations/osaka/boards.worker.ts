import { boardSize, paintPlatform, type BoardFace } from './platformPainter.ts'

let canvas: OffscreenCanvas | undefined
self.onmessage = ({ data }: MessageEvent<BoardFace>) => {
  render(data).catch(() => self.postMessage(null))
}
async function render(data: BoardFace) {
  const { w, h } = boardSize(data.track)
  if (!canvas || canvas.width !== w || canvas.height !== h) canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  paintPlatform(ctx, data)
  // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap. Match CanvasTexture's
  // orientation before transferring ownership to the device.
  const image = await createImageBitmap(canvas, {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
  self.postMessage(image, { transfer: [image] })
}
