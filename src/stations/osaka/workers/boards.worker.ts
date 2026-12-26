import { boardSize, paintPlatform, type BoardFace } from '../rail/platformPainter.ts'
import { paintVision, visionSize, type VisionFrame } from '../districts/east/grandVisionPainter.ts'

export type OsakaBoardFace = BoardFace | VisionFrame

let canvas: OffscreenCanvas | undefined
function handle(reply: (image: ImageBitmap | null) => void, data: OsakaBoardFace) {
  render(data)
    .then((image) => reply(image))
    .catch(() => reply(null))
}
self.onmessage = ({ data }: MessageEvent<OsakaBoardFace | MessagePort>) => {
  if (data instanceof MessagePort) {
    data.onmessage = (event: MessageEvent<OsakaBoardFace>) =>
      handle((image) => (image ? data.postMessage(image, [image]) : data.postMessage(null)), event.data)
    return
  }
  handle((image) => (image ? self.postMessage(image, { transfer: [image] }) : self.postMessage(null)), data)
}
async function render(data: OsakaBoardFace) {
  const { w, h } = 'poster' in data ? visionSize : boardSize(data.track)
  if (!canvas || canvas.width !== w || canvas.height !== h) canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  if ('poster' in data) paintVision(ctx, data.poster)
  else paintPlatform(ctx, data)
  // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap. Match CanvasTexture's
  // orientation before transferring ownership to the device.
  return createImageBitmap(canvas, {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
}
