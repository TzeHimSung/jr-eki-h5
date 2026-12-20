import { boardSize, paintPlatform, type BoardFace } from '../rail/platformPainter.ts'

let canvas: OffscreenCanvas | undefined
function handle(reply: (image: ImageBitmap | null) => void, data: BoardFace) {
  render(data)
    .then((image) => reply(image))
    .catch(() => reply(null))
}
self.onmessage = ({ data }: MessageEvent<BoardFace | MessagePort>) => {
  if (data instanceof MessagePort) {
    data.onmessage = (event: MessageEvent<BoardFace>) =>
      handle((image) => (image ? data.postMessage(image, [image]) : data.postMessage(null)), event.data)
    return
  }
  handle((image) => (image ? self.postMessage(image, { transfer: [image] }) : self.postMessage(null)), data)
}
async function render(data: BoardFace) {
  const { w, h } = boardSize(data.track)
  if (!canvas || canvas.width !== w || canvas.height !== h) canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  paintPlatform(ctx, data)
  // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap. Match CanvasTexture's
  // orientation before transferring ownership to the device.
  return createImageBitmap(canvas, {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
}
