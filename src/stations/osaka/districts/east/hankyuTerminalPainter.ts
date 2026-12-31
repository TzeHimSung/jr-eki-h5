import { label } from '../../../../core/canvas.ts'
import { random } from '../../../../core/random.ts'
import { clockText } from '../../rail/rail.ts'
import type { nextHankyuDepartures } from '../../rail/timetable.ts'
import { drawOperatorBadge, type Ink } from '../../signage/glyphs.ts'

export type HankyuDeparture = { kind: 'hankyuDeparture'; line: number; rows: ReturnType<typeof nextHankyuDepartures> }
export type BigmanFrame = { kind: 'bigman'; theme: number; clock: string }
export const departureSize = { w: 1024, h: 344 }
export const bigmanSize = { w: 1280, h: 720 }

export const hankyuLines = [
  ['神戸線', 'Kobe Line', '神戸三宮・新開地', 0x0072bc, '7・8・9', 'HK-K'],
  ['宝塚線', 'Takarazuka Line', '豊中・川西能勢口・宝塚', 0xef7a00, '4・5・6', 'HK-T'],
  ['京都線', 'Kyoto Line', '高槻市・京都河原町', 0x008c45, '1・2・3', 'HK-Y'],
] as const
function hankyuServiceColor(type: string) {
  if (type.includes('特急')) return '#c81d25'
  if (type.includes('急行')) return '#df6f00'
  if (type === '快速') return '#16589e'
  if (type === '準急') return '#008c45'
  return '#262d34'
}

export function paintHankyuDeparture(c: Ink, { line, rows }: HankyuDeparture) {
  const [jp, en, , tint, numbers, badge] = hankyuLines[line]
  c.fillStyle = '#101518'
  c.fillRect(0, 0, 1024, 344)
  c.fillStyle = '#' + tint.toString(16).padStart(6, '0')
  c.fillRect(0, 0, 1024, 77)
  drawOperatorBadge(c, 48, 38, 56, badge)
  label(c, jp, 92, 38, 52, '#fff', 760)
  label(c, en, 306, 40, 32, '#fff', 560)
  label(c, numbers, 987, 38, 48, '#fff', 720, 'right')
  for (const [j, train] of rows.entries()) {
    const y = 124 + 86 * j
    c.fillStyle = hankyuServiceColor(train.type)
    c.fillRect(15, y - 34, 193, 68)
    if (train.type === '普通') {
      c.strokeStyle = '#6c7680'
      c.lineWidth = 2
      c.strokeRect(16, y - 33, 191, 66)
    }
    label(c, train.type, 111, y, 42, 'white', 720, 'center', 176)
    label(c, clockText(train.time), 244, y, 48, '#ffdd7b', 680)
    label(c, train.destination, 470, y, 44, '#f5f7ed', 650, 'left', 404)
    label(c, String(train.track), 960, y, 48, '#b8ffeb', 700, 'center')
    c.fillStyle = '#474b50'
    c.fillRect(8, y + 40, 1008, 2)
  }
  // Match the sign kit's six-pixel LED grid without loading its material cache.
  c.fillStyle = 'rgba(0, 0, 0, 0.24)'
  for (let y = 77; y < 344; y += 6) c.fillRect(0, y, 1024, 1.5)
  c.fillStyle = 'rgba(0, 0, 0, 0.14)'
  for (let x = 0; x < 1024; x += 6) c.fillRect(x, 77, 1, 267)
}

const rng = random(883)
const skyline = Array.from({ length: 60 }, () => [rng() * 1280, 20 + rng() * 185, rng() * 62 + 14])

export function paintBigman(c: Ink, { theme, clock }: BigmanFrame) {
  const accent = ['#ea9e6c', '#77d8c4', '#ebc67d'][theme]
  const grad = c.createLinearGradient(0, 0, 1190, 480)
  grad.addColorStop(0, ['#122f4e', '#006f7e', '#802339'][theme])
  grad.addColorStop(1, ['#664858', '#1c4a5a', '#392336'][theme])
  c.fillStyle = grad
  c.fillRect(0, 0, 1280, 720)
  for (const [x, h, w] of skyline) {
    c.fillStyle = '#15142791'
    c.fillRect(x, 669 - h, w, h)
    c.fillStyle = '#ffe2aeb3'
    for (let i = 12; i < h; i += 16) c.fillRect(x + 5, 669 - i, w * 0.54, 3)
  }
  c.fillStyle = accent
  c.fillRect(0, 667, 1280, 53)
  label(c, 'OSAKA    /    UMEDA', 68, 93, 47, accent)
  label(c, ['阪急三番街', '茶屋町', '大阪梅田'][theme], 62, 268, 135, '#fffaf2', 680)
  label(c, ['HANKYU SANBANGAI', 'CHAYAMACHI', 'OSAKA-UMEDA'][theme], 67, 394, 52, accent)
  label(c, clock, 1194, 100, 71, '#fff', 550, 'right')
  label(c, 'HANKYU TERMINAL VISION      BIG MAN', 635, 694, 26, '#211d20', 700, 'center')
}
