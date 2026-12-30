import { label } from '../../../core/art.ts'
import type { Ink } from '../../../kit/signage/types.ts'

const drinks = [
  ['水', '#acd8de', '#1673a7'],
  ['緑茶', '#548744', '#fff7c1'],
  ['柚子', '#eb9c21', '#fff1bb'],
  ['微糖', '#32323b', '#dfbe72'],
  ['紅茶', '#9d3130', '#fff2d9'],
  ['珈琲', '#623c26', '#f6ca7b'],
  ['炭酸', '#3288b2', '#ffffff'],
  ['ほうじ', '#9c6941', '#fff6c9'],
  ['ミルク', '#f8f5e2', '#2d699f'],
] as const
const rows = [
  [0, 0, 1, 1, 2, 6, 4],
  [6, 4, 0, 2, 1, 7, 8],
  [3, 5, 5, 8, 4, 7, 2],
]

// The sample rows are backlit pack art under a separate physical pane;
// do not flicker product lights or invent prices and availability.
export function drinkDisplay(c: Ink, x: number, y: number, w: number, h: number, variant = 0) {
  c.save()
  c.translate(x, y)
  c.scale(w / 700, h / 690)
  c.fillStyle = '#b1c4c9'
  c.fillRect(0, 0, 700, 690)
  for (const [row, stock] of rows.entries()) {
    const top = row * 230
    const light = c.createLinearGradient(0, top, 0, top + 215)
    light.addColorStop(0, '#8c9ba2')
    light.addColorStop(0.15, '#f3fcff')
    light.addColorStop(0.83, '#e0ebeb')
    light.addColorStop(1, '#9aa1a1')
    c.fillStyle = light
    c.fillRect(5, top, 690, 224)
    c.fillStyle = '#526473'
    c.fillRect(4, top + 182, 692, 39)
    c.fillStyle = '#fffbed'
    c.fillRect(4, top + 222, 692, 7)
    for (let i = 0; i < 7; i++) {
      const index = stock[(i + 2 * variant) % stock.length]
      const [name, color, ink] = drinks[index]
      const cx = 56 + i * 98,
        can = index === 3 || index === 5
      const rx = can ? 32 : 28,
        py = top + (can ? 55 : 46)
      c.fillStyle = color
      c.beginPath()
      c.roundRect(cx - rx, py, rx * 2, top + 180 - py, can ? 6 : 13)
      c.fill()
      if (can) {
        c.fillStyle = '#bebdba'
        c.fillRect(cx - rx + 2, py - 3, rx * 2 - 4, 7)
        c.fillRect(cx - rx + 3, top + 173, rx * 2 - 6, 5)
      } else {
        c.beginPath()
        c.moveTo(cx - rx + 3, py + 6)
        c.lineTo(cx - 13, py - 14)
        c.lineTo(cx - 13, py - 24)
        c.lineTo(cx + 13, py - 24)
        c.lineTo(cx + 13, py - 14)
        c.lineTo(cx + rx - 3, py + 6)
        c.fill()
        c.fillStyle = ink
        c.fillRect(cx - 15, py - 30, 30, 13)
      }
      c.fillStyle = ink
      c.fillRect(cx - rx + 1, top + 74, 2 * rx - 2, 4)
      c.fillRect(cx - rx + 1, top + 149, 2 * rx - 2, 3)
      label(c, name, cx, top + 107, name.length > 2 ? 19 : 26, ink, 780, 'center', 2 * rx - 4)
      label(c, can ? 'COFFEE' : row === 2 ? 'HOT' : 'COLD', cx, top + 132, 12, ink, 660, 'center', 2 * rx - 7)
      const shade = c.createLinearGradient(cx - rx, 0, cx + rx, 0)
      shade.addColorStop(0, '#26101a50')
      shade.addColorStop(0.23, '#ffffff47')
      shade.addColorStop(0.34, '#ffffff00')
      shade.addColorStop(1, '#22233955')
      c.fillStyle = shade
      c.fillRect(cx - rx, py + 7, rx * 2, top + 167 - py)
      c.fillStyle = row === 2 ? '#f16444' : '#3cacf1'
      c.fillRect(cx - 41, top + 186, 82, 14)
      c.fillStyle = '#f8fbfd'
      c.beginPath()
      c.roundRect(cx - 30, top + 204, 60, 13, 6)
      c.fill()
      c.fillStyle = '#c1d1d9'
      c.fillRect(cx - 12, top + 207, 24, 5)
    }
  }
  c.restore()
}
