import { MeshBasicMaterial } from 'three'
import { canvas, label, steel, steelGray, type Batch } from '../../../core/art.ts'
import { rampPoint, type Ramp } from '../../../core/world.ts'
import { onward } from './jrWaymarks.ts'
import { platformExits } from '../layout.ts'
import { JR, JR_LINES, drawPictogram, umedaHangingSign } from './index.ts'

type Ink = CanvasRenderingContext2D
type Exit = NonNullable<ReturnType<typeof platformExits.get>>
const black = JR.exitInk,
  white = JR.whiteBg,
  yellow = JR.exitBg

// The white transfer insert is independent of the arrow and the yellow exits.
export function transferLegend(c: Ink, x: number, y: number, w: number, h: number) {
  c.save()
  c.translate(x, y)
  c.scale(w / 768, h / 352)
  c.fillStyle = white
  c.fillRect(0, 0, 768, 352)
  label(c, 'のりかえ', 12, 60, 58, black, 740)
  label(c, 'Transfer', 14, 117, 40, black, 620)
  label(c, '21–24', 6, 225, 146, black, 720, 'left', 322)
  c.fillStyle = JR_LINES.F.bg
  c.fillRect(351, 33, 90, 90)
  label(c, 'F', 396, 79, 78, white, 780, 'center')
  label(c, 'おおさか東線', 457, 54, 45, black, 710, 'left', 288)
  label(c, 'Osaka Higashi Line', 458, 106, 33, black, 610, 'left', 288)
  for (const [v, start, jp, en] of [
    [174, 410, 'はるか', 'HARUKA'],
    [251, 362, 'くろしお', 'KUROSHIO'],
  ] as const) {
    c.fillStyle = black
    c.beginPath()
    c.roundRect(351, v - 30, 395, 60, 8)
    c.fill()
    label(c, '特急', start, v, 26, white, 610)
    label(c, jp, start + 59, v, 42, white, 720, 'left', 575 - start)
    label(c, en, 733, v, 31, white, 670, 'right', 145)
  }
  c.fillStyle = white
  c.fillRect(356, 149, 49, 50)
  drawPictogram(c, 380, 174, 44, 'airplane', black, white)
  c.restore()
}

// JR West filled elongated arrow (straight down or U-turn behind stairwell).
function arrow(c: Ink, x: number, y: number, behind: boolean) {
  c.save()
  c.translate(x, y)
  c.fillStyle = black
  c.strokeStyle = black
  c.lineWidth = 15
  c.lineCap = 'butt'
  const stem = behind ? -18 : 0
  if (behind) {
    c.beginPath()
    c.moveTo(46, -6)
    c.arc(14, -6, 32, 0, Math.PI, true)
    c.lineTo(stem, 24)
    c.stroke()
  } else {
    c.fillRect(-8, -48, 16, 72)
  }
  c.beginPath()
  c.moveTo(stem, 46)
  c.lineTo(stem - 36, 10)
  c.lineTo(stem - 36, -6)
  c.lineTo(stem, 26)
  c.lineTo(stem + 36, -6)
  c.lineTo(stem + 36, 10)
  c.closePath()
  c.fill()
  c.restore()
}

type Approach = 'steps' | 'esc' | 'both'
function face(west: Exit, behind: boolean, mode: Approach) {
  const map = canvas(2048, 352, (c) => {
    c.fillStyle = white
    c.fillRect(0, 0, 936, 352)
    transferLegend(c, 152, 0, 784, 352)
    arrow(c, 78, 100, behind)
    const [jp, en] = mode === 'steps' ? ['階段', 'Stairs'] :
      mode === 'esc' ? ['エスカレーター', 'Escalator'] : ['階段・エスカレーター', 'Stairs / Esc.']
    label(c, behind ? '後方' : jp, 77, 210, 41, black, 680, 'center', 138)
    label(c, behind ? 'Behind' : en, 77, 254, 32, black, 610, 'center', 138)
    c.fillStyle = black
    c.fillRect(936, 0, 1112, 352)
    for (const [y, jp, en, ko, floor, gate, badge] of [
      [86, west.jp, west.en, '서쪽 출구', west.floor, west.heading, 1397],
      [
        266,
        'うめきた地下出口',
        'Umekita Underground Exit',
        '우메키타 지하 출구',
        'B1',
        'うめきた地下口',
        1603,
      ],
    ] as const) {
      c.fillStyle = yellow
      c.fillRect(948, y - 86, 1100, 172)
      arrow(c, 1019, y, behind)
      label(c, jp, 1093, y - 29, 76, black, 750, 'left', badge - 1153)
      c.fillStyle = black
      c.beginPath()
      c.arc(badge, y - 29, 43, 0, Math.PI * 2)
      c.fill()
      label(c, floor, badge, y - 29, 46, yellow, 750, 'center', 68)
      label(c, en, 1095, y + 47, 39, black, 630, 'left', 357)
      label(c, ko, 1655, y + 48, 30, black, 580, 'right', 188)
      c.fillStyle = '#a6942d'
      c.fillRect(1674, y - 63, 3, 126)
      const [a, , b] = onward[gate]
      label(c, a, 1697, y - 30, 36, black, 640, 'left', 332)
      label(c, b, 1697, y + 29, 36, black, 640, 'left', 332)
    }
  })
  return new MeshBasicMaterial({ name: 'West platform transfer', map, toneMapped: false })
}

// Share both prints within this visit's platform batch, not between visits.
const prints = new WeakMap<Batch, Map<Approach, MeshBasicMaterial[]>>()
export function westPlatformSigns(b: Batch, r: Ramp, mode: Approach | 'arrival', shift: number) {
  const exit = platformExits.get(r)
  if (!exit?.transfer) return
  const distance = r.length + 1.22
  const { x, z } = rampPoint(r, distance, shift)
  const yaw = Math.atan2(r.dx, r.dz)
  const y = r.to.y + 2.94
  if (mode === 'arrival') {
    // The separate up belt on the Loop Line does not lead back down.
    b.block(x, r.to.y + 4.606, z, 3.58, 0.142, 0.152, steelGray, steel, yaw)
    umedaHangingSign(b, {
      name: 'West Loop Line arrival', x, z, y, rot: yaw + Math.PI,
      w: 3.28, h: 0.56, ceilingY: 10.56, theme: 'jrDark',
      front: { arrow: 'left', badges: ['O'], jp: '1・2 番のりば', en: 'Osaka Loop Line' },
      back: { theme: 'jrExit', arrow: 'uturnLeft', jp: '西出口・のりかえ', en: 'West Exit · Transfer', icons: ['stairs'] },
    })
    return
  }
  const cache = prints.get(b) ?? new Map<Approach, MeshBasicMaterial[]>()
  let pair = cache.get(mode)
  if (!pair) {
    pair = [face(exit, false, mode), face(exit, true, mode)]
    cache.set(mode, pair)
    prints.set(b, cache)
  }
  const w = mode === 'both' ? 4.86 : 2 * r.w + 1.7
  const h = (w * 352) / 2048
  const beam = r.to.y + 4.606,
    top = y + h / 2 + 0.04
  const enamel = 0x262729
  b.block(x, beam, z, w + 0.24, 0.142, 0.212, steelGray, steel, yaw)
  b.block(x, y, z, w + 0.095, h + 0.08, 0.19, enamel, steel, yaw)
  for (const d of [-1, 1]) {
    const at = rampPoint(r, distance, shift + d * w * 0.38)
    b.block(at.x, beam - 0.077, at.z, 0.193, 0.034, 0.167, steelGray, steel, yaw)
    b.block(at.x, (beam + top) / 2, at.z, 0.066, beam - top, 0.072, enamel, steel, yaw)
    b.block(at.x, top + 0.025, at.z, 0.154, 0.056, 0.143, enamel, steel, yaw)
    b.block(x, y + d * (h / 2 + 0.022), z, w + 0.085, 0.039, 0.211, enamel, steel, yaw)
    // At the west end the two side aisles pass the open stairwell before
    // turning back onto it. The reverse cannot repeat a straight arrow.
    const p = rampPoint(r, distance + d * 0.099, shift)
    b.wall(p.x, y, p.z, w, h, yaw + (d < 0 ? Math.PI : 0), pair[d < 0 ? 1 : 0])
  }
}
