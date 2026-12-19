import { label } from '../../../core/canvas.ts'
import { JR, JR_LINES, OPERATOR_BADGES, type JrLineCode, type OperatorBadgeId } from './palette.ts'

export type Ink = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export type ArrowDir =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'upLeft'
  | 'upRight'
  | 'downLeft'
  | 'downRight'
  | 'turnLeft'
  | 'turnRight'
  | 'uturnLeft'
  | 'uturnRight'

export type PictogramKind =
  | 'train'
  | 'shinkansen'
  | 'stairs'
  | 'escalatorUp'
  | 'escalatorDown'
  | 'elevator'
  | 'wheelchair'
  | 'restroom'
  | 'restroomM'
  | 'restroomF'
  | 'restroomMulti'
  | 'locker'
  | 'info'
  | 'ticket'
  | 'airplane'
  | 'bus'
  | 'taxi'
  | 'ic'
  | 'exit'
  | 'noEntry'

export function parseArrow(symbol: string | undefined): ArrowDir | undefined {
  switch (symbol?.trim()) {
    case '↑':
      return 'up'
    case '↓':
      return 'down'
    case '←':
      return 'left'
    case '→':
      return 'right'
    case '↖':
      return 'upLeft'
    case '↗':
      return 'upRight'
    case '↙':
      return 'downLeft'
    case '↘':
      return 'downRight'
    case '↰':
      return 'turnLeft'
    case '↱':
      return 'turnRight'
    default:
      return undefined
  }
}

export function reverseArrow(dir: ArrowDir | undefined): ArrowDir | undefined {
  switch (dir) {
    case 'left':
      return 'right'
    case 'right':
      return 'left'
    case 'upLeft':
      return 'upRight'
    case 'upRight':
      return 'upLeft'
    case 'downLeft':
      return 'downRight'
    case 'downRight':
      return 'downLeft'
    case 'turnLeft':
      return 'turnRight'
    case 'turnRight':
      return 'turnLeft'
    case 'uturnLeft':
      return 'uturnRight'
    case 'uturnRight':
      return 'uturnLeft'
    case 'down':
      return 'down'
    default:
      return undefined
  }
}

// JR West connected J-R monogram shared by station nameplates, clocks and headers.
export function drawJrMonogram(c: Ink, x: number, y: number, scale: number, color: string = JR.jrBlue) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.beginPath()
  c.moveTo(0, 18)
  c.lineTo(11, 18)
  c.lineTo(11, 32)
  c.bezierCurveTo(11, 39, 34, 39, 34, 32)
  c.lineTo(34, 0)
  c.lineTo(74, 0)
  c.bezierCurveTo(91, 0, 91, 29, 74, 29)
  c.lineTo(88, 47)
  c.lineTo(74, 47)
  c.lineTo(51, 19)
  c.lineTo(71, 19)
  c.bezierCurveTo(77, 19, 77, 10, 71, 10)
  c.lineTo(45, 10)
  c.lineTo(45, 32)
  c.bezierCurveTo(45, 53, 0, 53, 0, 32)
  c.closePath()
  c.fillStyle = color
  c.fill()
  c.restore()
}

// Osaka specific city zone square badge ("阪").
export function drawCityMark(c: Ink, cx: number, cy: number, size: number, bg: string = JR.jrBlue, fg = '#fffced') {
  c.fillStyle = bg
  c.fillRect(cx - size / 2, cy - size / 2, size, size)
  label(c, '阪', cx, cy + size * 0.02, size * 0.84, fg, 680, 'center')
}

// JR West elongated straight, diagonal, L-turn and U-turn vector arrows.
// Never uses Unicode arrows on signage canvases.
export function drawArrow(c: Ink, cx: number, cy: number, size: number, dir: ArrowDir, color: string) {
  c.save()
  c.translate(cx, cy)
  c.fillStyle = color
  c.strokeStyle = color

  if (dir === 'turnLeft' || dir === 'turnRight') {
    const s = dir === 'turnLeft' ? -1 : 1
    const u = size / 100
    c.lineWidth = 14 * u
    c.lineCap = 'butt'
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(-s * 16 * u, 42 * u)
    c.lineTo(-s * 16 * u, -4 * u)
    c.arc(s * 4 * u, -4 * u, 20 * u, s > 0 ? Math.PI : 0, -Math.PI / 2, s < 0)
    c.lineTo(s * 28 * u, -24 * u)
    c.stroke()
    c.beginPath()
    c.moveTo(s * 46 * u, -24 * u)
    c.lineTo(s * 16 * u, -46 * u)
    c.lineTo(s * 4 * u, -46 * u)
    c.lineTo(s * 26 * u, -24 * u)
    c.lineTo(s * 4 * u, -2 * u)
    c.lineTo(s * 16 * u, -2 * u)
    c.closePath()
    c.fill()
    c.restore()
    return
  }

  if (dir === 'uturnLeft' || dir === 'uturnRight') {
    const s = dir === 'uturnLeft' ? -1 : 1
    const u = size / 100
    c.lineWidth = 14 * u
    c.lineCap = 'butt'
    c.beginPath()
    c.moveTo(-s * 22 * u, 40 * u)
    c.lineTo(-s * 22 * u, -10 * u)
    c.arc(0, -10 * u, 22 * u, s > 0 ? Math.PI : 0, s > 0 ? 0 : Math.PI, s < 0)
    c.lineTo(s * 22 * u, 16 * u)
    c.stroke()
    c.beginPath()
    c.moveTo(s * 22 * u, 44 * u)
    c.lineTo(s * 44 * u, 16 * u)
    c.lineTo(s * 44 * u, 4 * u)
    c.lineTo(s * 22 * u, 25 * u)
    c.lineTo(0, 4 * u)
    c.lineTo(0, 16 * u)
    c.closePath()
    c.fill()
    c.restore()
    return
  }

  const angleMap: Record<
    'up' | 'down' | 'left' | 'right' | 'upLeft' | 'upRight' | 'downLeft' | 'downRight',
    number
  > = {
    right: 0,
    downRight: Math.PI / 4,
    down: Math.PI / 2,
    downLeft: (3 * Math.PI) / 4,
    left: Math.PI,
    upLeft: (-3 * Math.PI) / 4,
    up: -Math.PI / 2,
    upRight: -Math.PI / 4,
  }
  c.rotate(angleMap[dir])
  // JR West style elongated chevron + straight shaft centered on origin.
  const u = size / 100
  c.beginPath()
  c.moveTo(49 * u, 0)
  c.lineTo(6 * u, -42 * u)
  c.lineTo(-13 * u, -42 * u)
  c.lineTo(22 * u, -9 * u)
  c.lineTo(-49 * u, -9 * u)
  c.lineTo(-49 * u, 9 * u)
  c.lineTo(22 * u, 9 * u)
  c.lineTo(-13 * u, 42 * u)
  c.lineTo(6 * u, 42 * u)
  c.closePath()
  c.fill()
  c.restore()
}

export function drawLineBadge(c: Ink, cx: number, cy: number, size: number, code: JrLineCode) {
  const line = JR_LINES[code]
  const r = size * 0.1
  const x = cx - size / 2
  const y = cy - size / 2
  c.fillStyle = line.bg
  c.beginPath()
  c.roundRect(x, y, size, size, r)
  c.fill()
  label(c, line.code, cx, cy + size * 0.04, size * 0.72, line.fg, 820, 'center', size * 0.86)
}

export function drawOperatorBadge(c: Ink, cx: number, cy: number, size: number, id: OperatorBadgeId) {
  const spec = OPERATOR_BADGES[id]
  if (id === 'JR') {
    const x = cx - size / 2
    const y = cy - size / 2
    c.fillStyle = spec.bg
    c.beginPath()
    c.roundRect(x, y, size, size, size * 0.1)
    c.fill()
    drawJrMonogram(c, cx - size * 0.36, cy - size * 0.21, size / 118, '#ffffff')
    return
  }
  if (spec.shape === 'circle') {
    const rad = size / 2
    if (spec.ring) {
      c.fillStyle = spec.ring
      c.beginPath()
      c.arc(cx, cy, rad, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = spec.bg
    c.beginPath()
    c.arc(cx, cy, spec.ring ? rad * 0.88 : rad, 0, Math.PI * 2)
    c.fill()
    const chars = spec.label.length
    label(c, spec.label, cx, cy + size * 0.03, size * (chars > 2 ? 0.37 : chars > 1 ? 0.48 : 0.6), spec.fg, 820, 'center', size * 0.8)
    return
  }
  if (spec.shape === 'pill') {
    const w = size * 1.48
    const h = size * 0.84
    c.fillStyle = spec.bg
    c.beginPath()
    c.roundRect(cx - w / 2, cy - h / 2, w, h, h * 0.24)
    c.fill()
    label(c, spec.label, cx, cy + h * 0.03, h * 0.56, spec.fg, 800, 'center', w * 0.86)
    return
  }
  const r = size * 0.1
  c.fillStyle = spec.bg
  c.beginPath()
  c.roundRect(cx - size / 2, cy - size / 2, size, size, r)
  c.fill()
  const chars = spec.label.length
  label(c, spec.label, cx, cy + size * 0.04, size * (chars > 2 ? 0.42 : chars > 1 ? 0.52 : 0.72), spec.fg, 820, 'center', size * 0.88)
}

// Solid black circle floor badge used on Osaka Station exit signs (e.g. 1F, 3F, B1, B2).
export function drawFloorCircle(
  c: Ink,
  cx: number,
  cy: number,
  diameter: number,
  floor: string,
  bg = '#14161a',
  fg = '#ffffff',
) {
  c.fillStyle = bg
  c.beginPath()
  c.arc(cx, cy, diameter / 2, 0, Math.PI * 2)
  c.fill()
  const compact = floor.length >= 3
  label(c, floor, cx, cy + diameter * 0.04, diameter * (compact ? 0.44 : 0.52), fg, 800, 'center', diameter * 0.84)
}

// Osaka-Umeda Standard dark exit-number badge (M-10, 3A, D-22, 11-28, E-13, F23...).
export function drawExitCodeBox(
  c: Ink,
  cx: number,
  cy: number,
  w: number,
  h: number,
  code: string,
  bg = '#14161a',
  fg = '#ffd200',
) {
  c.fillStyle = bg
  c.beginPath()
  c.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(w, h) * 0.1)
  c.fill()
  label(c, code, cx, cy + h * 0.04, h * 0.62, fg, 840, 'center', w * 0.86)
}

// JIS Z 8210 inspired standardized vector pictograms.
export function drawPictogram(
  c: Ink,
  cx: number,
  cy: number,
  size: number,
  kind: PictogramKind,
  color: string,
  cutout = '#ffffff',
) {
  c.save()
  c.translate(cx, cy)
  const u = size / 100
  c.fillStyle = color
  c.strokeStyle = color

  switch (kind) {
    case 'train': {
      c.beginPath()
      c.roundRect(-28 * u, -42 * u, 56 * u, 64 * u, 11 * u)
      c.fill()
      c.fillStyle = cutout
      c.beginPath()
      c.roundRect(-20 * u, -30 * u, 40 * u, 24 * u, 4 * u)
      c.fill()
      for (const sx of [-14, 14]) {
        c.beginPath()
        c.arc(sx * u, 8 * u, 5.5 * u, 0, Math.PI * 2)
        c.fill()
      }
      c.strokeStyle = color
      c.lineWidth = 7 * u
      c.beginPath()
      c.moveTo(-16 * u, 24 * u)
      c.lineTo(-30 * u, 44 * u)
      c.moveTo(16 * u, 24 * u)
      c.lineTo(30 * u, 44 * u)
      c.moveTo(-22 * u, 36 * u)
      c.lineTo(22 * u, 36 * u)
      c.stroke()
      break
    }
    case 'shinkansen': {
      c.beginPath()
      c.moveTo(-44 * u, 18 * u)
      c.lineTo(30 * u, 18 * u)
      c.quadraticCurveTo(48 * u, 18 * u, 44 * u, 2 * u)
      c.quadraticCurveTo(36 * u, -24 * u, 4 * u, -28 * u)
      c.lineTo(-44 * u, -28 * u)
      c.closePath()
      c.fill()
      c.fillStyle = cutout
      c.fillRect(-38 * u, -17 * u, 24 * u, 12 * u)
      c.beginPath()
      c.moveTo(-6 * u, -17 * u)
      c.lineTo(14 * u, -17 * u)
      c.lineTo(24 * u, -5 * u)
      c.lineTo(-6 * u, -5 * u)
      c.closePath()
      c.fill()
      c.fillStyle = color
      c.fillRect(-46 * u, 28 * u, 92 * u, 7 * u)
      break
    }
    case 'stairs': {
      c.lineWidth = 8 * u
      c.lineCap = 'square'
      c.beginPath()
      c.moveTo(-38 * u, 36 * u)
      c.lineTo(-14 * u, 36 * u)
      c.lineTo(-14 * u, 16 * u)
      c.lineTo(6 * u, 16 * u)
      c.lineTo(6 * u, -4 * u)
      c.lineTo(26 * u, -4 * u)
      c.lineTo(26 * u, -24 * u)
      c.lineTo(42 * u, -24 * u)
      c.stroke()
      // Walking figure ascending steps
      c.beginPath()
      c.arc(-18 * u, -30 * u, 8 * u, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = 7 * u
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(-18 * u, -19 * u)
      c.lineTo(-22 * u, 0)
      c.lineTo(-32 * u, 18 * u)
      c.moveTo(-22 * u, 0)
      c.lineTo(-8 * u, 10 * u)
      c.moveTo(-20 * u, -12 * u)
      c.lineTo(-6 * u, -18 * u)
      c.stroke()
      break
    }
    case 'escalatorUp':
    case 'escalatorDown': {
      c.lineWidth = 8 * u
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(-42 * u, 32 * u)
      c.lineTo(-20 * u, 32 * u)
      c.lineTo(20 * u, -8 * u)
      c.lineTo(42 * u, -8 * u)
      c.stroke()
      c.beginPath()
      c.arc(-4 * u, -24 * u, 7.5 * u, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = 7 * u
      c.beginPath()
      c.moveTo(-4 * u, -14 * u)
      c.lineTo(-4 * u, 6 * u)
      c.stroke()
      drawArrow(c, -26 * u, -22 * u, 28 * u, kind === 'escalatorUp' ? 'upRight' : 'downLeft', color)
      break
    }
    case 'elevator': {
      // JIS elevator: up/down triangles above cab containing two figures.
      c.beginPath()
      c.moveTo(-14 * u, -46 * u)
      c.lineTo(-25 * u, -30 * u)
      c.lineTo(-3 * u, -30 * u)
      c.closePath()
      c.moveTo(14 * u, -30 * u)
      c.lineTo(3 * u, -46 * u)
      c.lineTo(25 * u, -46 * u)
      c.closePath()
      c.fill()
      c.lineWidth = 6 * u
      c.beginPath()
      c.roundRect(-34 * u, -20 * u, 68 * u, 64 * u, 5 * u)
      c.stroke()
      for (const sx of [-13, 13]) {
        c.beginPath()
        c.arc(sx * u, -4 * u, 6.5 * u, 0, Math.PI * 2)
        c.fill()
        c.beginPath()
        c.roundRect((sx - 7) * u, 5 * u, 14 * u, 22 * u, 4 * u)
        c.fill()
        c.fillRect((sx - 4.5) * u, 25 * u, 3.5 * u, 12 * u)
        c.fillRect((sx + 1) * u, 25 * u, 3.5 * u, 12 * u)
      }
      break
    }
    case 'wheelchair': {
      c.beginPath()
      c.arc(-6 * u, -34 * u, 8.5 * u, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = 8 * u
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(-6 * u, -22 * u)
      c.lineTo(-6 * u, 6 * u)
      c.lineTo(20 * u, 6 * u)
      c.lineTo(30 * u, 32 * u)
      c.moveTo(-6 * u, -8 * u)
      c.lineTo(14 * u, -8 * u)
      c.stroke()
      c.beginPath()
      c.arc(-10 * u, 18 * u, 22 * u, -0.3 * Math.PI, 1.15 * Math.PI, false)
      c.stroke()
      break
    }
    case 'restroom': {
      // Men (blue) | Women (red)
      drawPictogram(c, -23 * u, 0, size * 0.88, 'restroomM', '#1062b5', cutout)
      c.fillStyle = color
      c.fillRect(-1.5 * u, -36 * u, 3 * u, 72 * u)
      drawPictogram(c, 23 * u, 0, size * 0.88, 'restroomF', '#cc2929', cutout)
      break
    }
    case 'restroomM': {
      c.beginPath()
      c.arc(0, -32 * u, 9 * u, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.roundRect(-14 * u, -19 * u, 28 * u, 28 * u, 6 * u)
      c.fill()
      c.fillRect(-10 * u, 7 * u, 8 * u, 33 * u)
      c.fillRect(2 * u, 7 * u, 8 * u, 33 * u)
      break
    }
    case 'restroomF': {
      c.beginPath()
      c.arc(0, -32 * u, 9 * u, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.moveTo(-9 * u, -19 * u)
      c.lineTo(9 * u, -19 * u)
      c.lineTo(20 * u, 15 * u)
      c.lineTo(-20 * u, 15 * u)
      c.closePath()
      c.fill()
      c.fillRect(-9 * u, 15 * u, 7 * u, 25 * u)
      c.fillRect(2 * u, 15 * u, 7 * u, 25 * u)
      break
    }
    case 'restroomMulti': {
      drawPictogram(c, 0, 0, size * 0.92, 'wheelchair', '#1062b5', cutout)
      break
    }
    case 'locker': {
      // Key above luggage box
      c.lineWidth = 6 * u
      c.beginPath()
      c.arc(-14 * u, -32 * u, 9 * u, 0, Math.PI * 2)
      c.stroke()
      c.beginPath()
      c.moveTo(-5 * u, -32 * u)
      c.lineTo(24 * u, -32 * u)
      c.moveTo(14 * u, -32 * u)
      c.lineTo(14 * u, -22 * u)
      c.moveTo(22 * u, -32 * u)
      c.lineTo(22 * u, -22 * u)
      c.stroke()
      c.lineWidth = 6 * u
      c.beginPath()
      c.roundRect(-34 * u, -12 * u, 68 * u, 54 * u, 5 * u)
      c.stroke()
      c.fillRect(-18 * u, 2 * u, 36 * u, 28 * u)
      c.lineWidth = 4 * u
      c.beginPath()
      c.arc(0, 2 * u, 8 * u, Math.PI, 0)
      c.stroke()
      break
    }
    case 'info': {
      c.beginPath()
      c.arc(0, 0, 42 * u, 0, Math.PI * 2)
      c.fill()
      label(c, '?', 0, 4 * u, 62 * u, cutout, 820, 'center')
      break
    }
    case 'ticket': {
      // JR Midori-no-Madoguchi / ticket machine seat + ticket glyph
      c.beginPath()
      c.roundRect(-40 * u, -26 * u, 80 * u, 52 * u, 7 * u)
      c.fill()
      c.fillStyle = cutout
      c.beginPath()
      c.arc(-40 * u, 0, 10 * u, -Math.PI / 2, Math.PI / 2)
      c.arc(40 * u, 0, 10 * u, Math.PI / 2, (3 * Math.PI) / 2)
      c.fill()
      c.strokeStyle = cutout
      c.lineWidth = 5 * u
      c.beginPath()
      c.moveTo(10 * u, -22 * u)
      c.lineTo(10 * u, 22 * u)
      c.stroke()
      // Reclining seat mark inside ticket
      c.lineWidth = 6 * u
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(-24 * u, -12 * u)
      c.lineTo(-18 * u, 8 * u)
      c.lineTo(-2 * u, 8 * u)
      c.stroke()
      break
    }
    case 'airplane': {
      c.beginPath()
      c.moveTo(0, -44 * u)
      c.lineTo(8 * u, -34 * u)
      c.lineTo(8 * u, -10 * u)
      c.lineTo(44 * u, 8 * u)
      c.lineTo(44 * u, 18 * u)
      c.lineTo(8 * u, 8 * u)
      c.lineTo(8 * u, 28 * u)
      c.lineTo(22 * u, 38 * u)
      c.lineTo(22 * u, 44 * u)
      c.lineTo(0, 38 * u)
      c.lineTo(-22 * u, 44 * u)
      c.lineTo(-22 * u, 38 * u)
      c.lineTo(-8 * u, 28 * u)
      c.lineTo(-8 * u, 8 * u)
      c.lineTo(-44 * u, 18 * u)
      c.lineTo(-44 * u, 8 * u)
      c.lineTo(-8 * u, -10 * u)
      c.lineTo(-8 * u, -34 * u)
      c.closePath()
      c.fill()
      break
    }
    case 'bus': {
      c.beginPath()
      c.roundRect(-34 * u, -40 * u, 68 * u, 66 * u, 9 * u)
      c.fill()
      c.fillRect(-26 * u, 24 * u, 12 * u, 14 * u)
      c.fillRect(14 * u, 24 * u, 12 * u, 14 * u)
      c.fillStyle = cutout
      c.fillRect(-24 * u, -26 * u, 48 * u, 24 * u)
      c.beginPath()
      c.arc(-18 * u, 12 * u, 5.5 * u, 0, Math.PI * 2)
      c.arc(18 * u, 12 * u, 5.5 * u, 0, Math.PI * 2)
      c.fill()
      break
    }
    case 'taxi': {
      c.fillRect(-14 * u, -40 * u, 28 * u, 10 * u)
      c.beginPath()
      c.moveTo(-26 * u, -28 * u)
      c.lineTo(26 * u, -28 * u)
      c.lineTo(36 * u, -4 * u)
      c.lineTo(36 * u, 24 * u)
      c.lineTo(-36 * u, 24 * u)
      c.lineTo(-36 * u, -4 * u)
      c.closePath()
      c.fill()
      c.fillRect(-28 * u, 24 * u, 12 * u, 12 * u)
      c.fillRect(16 * u, 24 * u, 12 * u, 12 * u)
      c.fillStyle = cutout
      c.beginPath()
      c.moveTo(-21 * u, -22 * u)
      c.lineTo(21 * u, -22 * u)
      c.lineTo(28 * u, -6 * u)
      c.lineTo(-28 * u, -6 * u)
      c.closePath()
      c.fill()
      c.beginPath()
      c.arc(-20 * u, 10 * u, 5.5 * u, 0, Math.PI * 2)
      c.arc(20 * u, 10 * u, 5.5 * u, 0, Math.PI * 2)
      c.fill()
      break
    }
    case 'ic': {
      c.lineWidth = 6 * u
      c.beginPath()
      c.roundRect(-38 * u, -26 * u, 76 * u, 52 * u, 8 * u)
      c.stroke()
      label(c, 'IC', 0, 3 * u, 36 * u, color, 820, 'center')
      break
    }
    case 'exit': {
      c.lineWidth = 6 * u
      c.strokeRect(-34 * u, -40 * u, 68 * u, 80 * u)
      c.beginPath()
      c.arc(-4 * u, -20 * u, 8 * u, 0, Math.PI * 2)
      c.fill()
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(-4 * u, -10 * u)
      c.lineTo(-10 * u, 10 * u)
      c.lineTo(-24 * u, 32 * u)
      c.moveTo(-10 * u, 10 * u)
      c.lineTo(14 * u, 32 * u)
      c.moveTo(-18 * u, 0)
      c.lineTo(16 * u, -6 * u)
      c.stroke()
      break
    }
    case 'noEntry': {
      c.beginPath()
      c.arc(0, 0, 40 * u, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = cutout
      c.fillRect(-26 * u, -8 * u, 52 * u, 16 * u)
      break
    }
  }
  c.restore()
}
