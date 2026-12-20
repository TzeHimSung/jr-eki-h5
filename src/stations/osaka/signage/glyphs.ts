import {
  drawArrow,
  drawCityZoneMark,
  drawExitCodeBox,
  drawFloorCircle,
  drawJrMonogram as kitDrawJrMonogram,
  drawLineBadgeSpec,
  drawOperatorBadgeSpec,
  drawPictogram,
  parseArrow,
  reverseArrow,
} from '../../../kit/signage/glyphs.ts'
import type { ArrowDir, Ink, PictogramKind } from '../../../kit/signage/types.ts'
import { JR, JR_LINES, OPERATOR_BADGES, type JrLineCode, type OperatorBadgeId } from './palette.ts'

export type { ArrowDir, Ink, PictogramKind }
export { parseArrow, reverseArrow, drawArrow, drawFloorCircle, drawExitCodeBox, drawPictogram }

export function drawJrMonogram(c: Ink, x: number, y: number, scale: number, color: string = JR.jrBlue) {
  kitDrawJrMonogram(c, x, y, scale, color)
}

// Osaka specific city zone square badge ("阪").
export function drawCityMark(c: Ink, cx: number, cy: number, size: number, bg: string = JR.jrBlue, fg = '#fffced') {
  drawCityZoneMark(c, cx, cy, size, '阪', bg, fg)
}

export function drawLineBadge(c: Ink, cx: number, cy: number, size: number, code: JrLineCode) {
  drawLineBadgeSpec(c, cx, cy, size, JR_LINES[code])
}

export function drawOperatorBadge(c: Ink, cx: number, cy: number, size: number, id: OperatorBadgeId) {
  const spec = OPERATOR_BADGES[id]
  drawOperatorBadgeSpec(c, cx, cy, size, id === 'JR' ? { ...spec, monogram: 'jr' } : spec)
}
