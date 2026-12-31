import { label } from '../../../core/canvas.ts'

export type PassageFrame = { kind: 'jrClock'; text: string }
export const passageSize = { w: 512, h: 179 }

export function paintPassageClock(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, { text }: PassageFrame) {
  c.clearRect(0, 0, 512, 179)
  c.fillStyle = '#12131a'
  c.fillRect(0, 0, 512, 179)
  label(c, text, 256, 87, 135, '#aaccff', 570, 'center')
}
