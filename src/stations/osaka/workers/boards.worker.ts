import { boardSize, paintPlatform, type BoardFace } from '../rail/platformPainter.ts'
import { paintVision, visionSize, type VisionFrame } from '../districts/east/grandVisionPainter.ts'
import { linksSizes, paintLinksVision, type LinksVisionFrame } from '../districts/east/linksVisionPainter.ts'
import { linksMediaSize, paintLinksMedia, type LinksMediaFrame } from '../districts/east/linksMediaPainter.ts'
import {
  bigmanSize, departureSize, paintBigman, paintHankyuDeparture, type BigmanFrame, type HankyuDeparture,
} from '../districts/east/hankyuTerminalPainter.ts'
import { laboPainter, type LaboFrame } from '../station/laboProjectionPainter.ts'
import { paintPassageClock, passageSize, type PassageFrame } from '../station/jrPassagesPainter.ts'
import { paintServiceScreen, type ServiceFrame } from '../station/serviceScreensPainter.ts'
import { paintWaterCurtain, waterSize, type WaterFrame } from '../station/waterCurtainPainter.ts'

export type OsakaBoardFace =
  | BoardFace | VisionFrame | LinksVisionFrame | LinksMediaFrame | BigmanFrame | HankyuDeparture
  | LaboFrame | PassageFrame | ServiceFrame | WaterFrame

const labo = laboPainter()
let canvas: OffscreenCanvas | undefined
function draw<F>(
  { w, h }: { w: number; h: number },
  paint: (c: OffscreenCanvasRenderingContext2D, frame: F) => void,
  frame: F,
) {
  if (!canvas) canvas = new OffscreenCanvas(w, h)
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  paint(c, frame)
  return canvas
}

function render(data: OsakaBoardFace) {
  if ('track' in data) return draw(boardSize(data.track), paintPlatform, data)
  if ('poster' in data) return draw(visionSize, paintVision, data.poster)
  switch (data.kind) {
    case 'linksVision': return draw(linksSizes[data.screen], paintLinksVision, data)
    case 'linksMedia': return draw(linksMediaSize(data.portrait), paintLinksMedia, data)
    case 'bigman': return draw(bigmanSize, paintBigman, data)
    case 'hankyuDeparture': return draw(departureSize, paintHankyuDeparture, data)
    case 'labo': return labo.render(data)
    case 'jrClock': return draw(passageSize, paintPassageClock, data)
    case 'service': return draw(data, paintServiceScreen, data)
    case 'waterCurtain': return draw(waterSize, paintWaterCurtain, data)
  }
}

async function handle(reply: (image: ImageBitmap | null) => void, data: OsakaBoardFace) {
  let image: ImageBitmap | undefined
  try {
    // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap. Match CanvasTexture
    // orientation before transferring ownership to the device.
    image = await createImageBitmap(render(data), {
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
    reply(image)
  } catch {
    image?.close()
    labo.dispose()
    if (canvas) canvas.width = canvas.height = 0
    canvas = undefined
    reply(null)
  }
}

self.onmessage = ({ data }: MessageEvent<OsakaBoardFace | MessagePort>) => {
  if (data instanceof MessagePort) {
    data.onmessage = (event: MessageEvent<OsakaBoardFace>) =>
      handle((image) => (image ? data.postMessage(image, [image]) : data.postMessage(null)), event.data)
    return
  }
  handle((image) => (image ? self.postMessage(image, { transfer: [image] }) : self.postMessage(null)), data)
}
