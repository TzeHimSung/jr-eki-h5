import type { ScreenKind, serviceFaces } from './serviceScreenFaces.ts'

type Rect = [number, number, number, number]
type Ink = Pick<CanvasRenderingContext2D, 'fillStyle' | 'font' | 'textAlign' | 'createLinearGradient' | 'fillRect' | 'fillText'>
type Gradient = { points: Rect; stops: [number, string][] }
type Command =
  | { rect: Rect; fill: string | Gradient }
  | { text: string; x: number; y: number; width: number; fill: string; font: string; align: CanvasTextAlign }
export type ServiceFrame = { kind: 'service'; screen: ScreenKind; w: number; h: number; commands: Command[] }

// The equipment catalogue also serves the scene builders and imports their
// material library. Keep its single source of copy, hours and layout, but send
// only rectangles, gradient stops and typeset labels across the worker port.
export function serviceFrame(
  screen: ScreenKind, face: (typeof serviceFaces)[ScreenKind], stamp: number, minute: number,
): ServiceFrame {
  const { width: w, height: h } = face
  const commands: Command[] = []
  const c: Ink = {
    fillStyle: '',
    font: '',
    textAlign: 'left',
    createLinearGradient(...points: Rect) {
      const stops: Gradient['stops'] = []
      return { points, stops, addColorStop: (at: number, color: string) => stops.push([at, color]) }
    },
    fillRect(...rect: Rect) {
      const fill = this.fillStyle as string | (CanvasGradient & Gradient)
      commands.push({ rect, fill: typeof fill === 'string' ? fill : { points: fill.points, stops: fill.stops } })
    },
    fillText(text: string, x: number, y: number, width = 4096) {
      commands.push({ text, x, y, width, fill: this.fillStyle as string, font: this.font, align: this.textAlign })
    },
  }
  face.paint(c as CanvasRenderingContext2D, w, h, stamp, minute)
  return { kind: 'service', screen, w, h, commands }
}

export function paintServiceScreen(c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, frame: ServiceFrame) {
  c.clearRect(0, 0, frame.w, frame.h)
  c.save()
  c.textBaseline = 'middle'
  for (const command of frame.commands) {
    const { fill } = command
    if (typeof fill === 'string') c.fillStyle = fill
    else {
      const gradient = c.createLinearGradient(...fill.points)
      for (const [at, color] of fill.stops) gradient.addColorStop(at, color)
      c.fillStyle = gradient
    }
    if ('rect' in command) c.fillRect(...command.rect)
    else {
      c.font = command.font
      c.textAlign = command.align
      c.fillText(command.text, command.x, command.y, command.width)
    }
  }
  c.restore()
}
