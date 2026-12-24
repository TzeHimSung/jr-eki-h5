import * as T from 'three'
import { canvas, label, onResetArt, random } from '../../../core/art.ts'
import { landing } from '../../../core/lift.ts'
import { ramps } from '../layout.ts'
import { bridgeLifts } from '../lifts/bridgeLiftLayout.ts'
import { jrLifts } from '../lifts/jrLiftLayout.ts'
import { westDeckFor, westLifts } from '../lifts/westLiftLayout.ts'
import {
  carLength,
  carNumber,
  doorCenters,
  platformAt,
  trackAt,
  tracks,
  type Platform,
  type Track,
} from './rail.ts'
import { JR, JR_LINES, drawArrow, drawLineBadge, drawPictogram } from '../signage/index.ts'

type Brush = CanvasRenderingContext2D
type Tile = [left: number, top: number, right: number, bottom: number]
const ink = JR.exitInk,
  white = '#faf9f1',
  red = JR_LINES.O.bg,
  green = '#128457',
  blue = '#1774b7',
  orange = '#dc681e'

function box(c: Brush, color: string, x: number, y: number, w: number, h: number, radius = 0) {
  c.fillStyle = color
  if (!radius) return c.fillRect(x, y, w, h)
  c.beginPath()
  c.roundRect(x, y, w, h, radius)
  c.fill()
}

function band(c: Brush, n: number, outside: boolean) {
  box(c, red, 0, 0, 512, 128)
  box(c, ink, 0, 112, 512, 16)
  for (const [i, mark] of ['○', '△'].entries()) {
    box(c, ink, 14, 12 + i * 48, 51, 44, 5)
    label(c, mark, 39, 34 + i * 48, 40, white, 800, 'center')
  }
  label(c, String(n), 116, 62, 115, white, 800, 'center', 86)
  box(c, ink, 177, 12, 219, 92, 13)
  box(c, red, 192, 23, 39, 35)
  label(c, 'O', 211, 42, 33, white, 700, 'center')
  label(c, '普通', 236, 42, 36, white)
  label(c, outside ? '大阪環状線外回り' : '大阪環状線内回り', 286, 81, 25, white, 600, 'center', 202)
  box(c, white, 407, 12, 91, 92, 14)
  for (let i = 0; i < 19; i++) {
    const a = (i * Math.PI * 2) / 19
    box(c, red, 449 + 34 * Math.cos(a), 54 + 34 * Math.sin(a), 7, 8)
  }
}

function rapidBand(c: Brush, n: number) {
  const services = [
    [green, '大和路快速', '区間快速'],
    [n <= 4 ? blue : orange, n <= 4 ? '関空快速' : '紀州路快速', '直通快速'],
  ]
  for (const [i, [color, service, other]] of services.entries()) {
    const x = i * 256
    box(c, color, x, 0, 256, 128)
    box(c, ink, x + 9, 16, 33, 35, 4)
    label(c, '△', x + 25, 34, 30, white, 700, 'center')
    label(c, String(n), x + 69, 36, 66, white, 800, 'center')
    box(c, ink, x + 98, 9, 150, 66, 8)
    label(c, service, x + 173, 29, 25, white, 700, 'center')
    label(c, other, x + 173, 57, 21, white, 600, 'center')
    box(c, ink, x, 81, 256, 47)
    box(c, i ? blue : green, x + 10, 88, 32, 29)
    label(c, i ? 'S' : 'Q', x + 26, 104, 26, white, 800, 'center')
    if (i) {
      box(c, orange, x + 44, 88, 32, 29)
      label(c, 'R', x + 60, 104, 26, white, 800, 'center')
    }
    label(c, '2列にお並びください', x + 147 + i * 17, 103, 21, white, 600, 'center', 189 - i * 34)
  }
}

// The Sakurabashi end uses thin strips over the paving. Elsewhere the
// footprints sit on coloured mats. Each pair has a separate toe and heel.
function queue(c: Brush, rapid: boolean, strips: boolean) {
  const columns = rapid ? 4 : 2
  for (let i = 0; i < columns; i++) {
    const w = 416 / columns,
      x = i * w
    const color = !rapid ? red : i < 2 ? green : strips ? blue : orange
    for (let j = 0; j < 4; j++) {
      const u = x + w / 2,
        v = j * 144 + 72
      if (!strips) {
        box(c, color, x, v - 72, w, 144)
        box(c, '#35233250', x, v - 72, w, 2)
        box(c, '#35233250', x, v - 72, 2, 144)
      }
      box(c, '#393841', u - 37, v - 37, 74, 74, 9)
      for (const d of [-15, 15]) {
        box(c, white, u + d - 12, v - 31, 24, 42, 12)
        box(c, white, u + d - 12, v + 14, 24, 17, 8)
      }
    }
    if (strips && i % 2 === 0) {
      box(c, color, x + w - 14, 0, 28, 576)
      for (let y = 40; y < 576; y += 72) {
        box(c, white, x + w - 11, y - 12, 22, 24, 4)
        if (rapid && i) {
          const u = x + w
          box(c, ink, u - 2, y - 10, 4, 20, 2)
          box(c, ink, u - 5, y + 7, 10, 2)
          c.beginPath()
          c.moveTo(u, y - 5)
          c.lineTo(u + 9, y + 3)
          c.lineTo(u, y)
          c.lineTo(u - 9, y + 3)
          c.fill()
        } else label(c, rapid ? 'Q' : 'O', x + w, y, 21, ink, 800, 'center')
      }
    }
  }
}

function exit(c: Brush) {
  box(c, '#757632', 0, 0, 320, 448)
  box(c, '#e4df39', 12, 0, 296, 448)
  box(c, red, 110, 17, 100, 100, 50)
  box(c, white, 120, 27, 80, 80, 40)
  for (const x of [136, 160, 184]) {
    box(c, ink, x - 6, 40, 12, 12, 6)
    box(c, ink, x - 9, 54, 18, 23, 5)
    for (const d of [-8, 1]) box(c, ink, x + d, 74, 7, 19)
  }
  c.strokeStyle = red
  c.lineWidth = 9
  c.beginPath()
  c.moveTo(125, 32)
  c.lineTo(195, 102)
  c.stroke()
  label(c, '降車エリア', 160, 157, 47, ink, 800, 'center')
  label(c, 'ここをあけてください', 160, 206, 26, ink, 700, 'center')
  label(c, 'Area for getting off', 160, 252, 28, ink, 700, 'center', 266)
  label(c, 'Please keep clear', 160, 284, 24, ink, 600, 'center')
  for (const x of [74, 160, 246]) drawArrow(c, x, 368, 86, 'down', ink)
}

function expressExitBand(c: Brush) {
  box(c, '#c4291f', 0, 0, 384, 128)
  box(c, '#f4de36', 8, 8, 368, 112, 8)
  box(c, '#c4291f', 16, 16, 352, 54, 6)
  label(c, '降車専用', 192, 44, 36, '#ffffff', 840, 'center', 320)
  label(c, 'Disembarkation Area · Keep Clear', 192, 95, 21, ink, 740, 'center', 348)
}

function expressQueueTile(
  c: Brush,
  fill: string,
  accent: string,
  titleJp: string,
  titleEn: string,
  clover = false,
) {
  box(c, fill, 0, 0, 256, 576)
  box(c, ink, 0, 0, 256, 98)
  box(c, accent, 0, 0, 256, 14)
  box(c, accent, 0, 92, 256, 6)
  if (clover) {
    // Gold four-leaf Green Car clover emblem
    c.fillStyle = accent
    for (const [dx, dy] of [
      [-7, -7],
      [7, -7],
      [-7, 7],
      [7, 7],
    ]) {
      c.beginPath()
      c.arc(36 + dx, 48 + dy, 9, 0, Math.PI * 2)
      c.fill()
    }
    label(c, titleJp, 146, 42, 29, '#ffffff', 800, 'center', 176)
    label(c, titleEn, 146, 74, 18, accent, 660, 'center', 176)
  } else {
    label(c, titleJp, 128, 42, 33, '#ffffff', 820, 'center', 228)
    label(c, titleEn, 128, 74, 19, '#e7eef4', 620, 'center', 228)
  }
  // 2-column paired footprints down the remaining 478 px
  for (let col = 0; col < 2; col++) {
    const w = 128
    const x = col * w
    for (let j = 0; j < 3; j++) {
      const u = x + w / 2
      const v = 104 + j * 156 + 78
      box(c, '#20222a48', x, 104 + j * 156, w, 3)
      box(c, '#20222a48', x, 104 + j * 156, 3, 156)
      box(c, '#2b2f38', u - 36, v - 36, 72, 72, 10)
      for (const d of [-14, 14]) {
        box(c, white, u + d - 11, v - 29, 22, 39, 10)
        box(c, white, u + d - 11, v + 13, 22, 16, 7)
      }
    }
  }
  box(c, accent, 122, 104, 12, 472)
}

function heading(t: Track) {
  if (t.number === 11) return '特急サンダーバード'
  if (t.number === 21 || t.number === 24) return '特急はるか・くろしお'
  return t.stock === 'express' || t.stock === 'haruka' ? t.service : t.line
}

function printSheet() {
  const tiles = new Map<string, Tile>()
  const width = 2048,
    height = 2816
  const map = canvas(width, height, (c) => {
    function tile(key: string, x: number, y: number, w: number, h: number, draw: () => void) {
      c.save()
      c.translate(x, y)
      draw()
      c.restore()
      // Leave a four-pixel gutter for oblique filtering.
      tiles.set(key, [(x + 4) / width, 1 - (y + 4) / height, (x + w - 4) / width, 1 - (y + h - 4) / height])
    }
    const chips = [...Array.from({ length: 12 }, (_, i) => String(i + 1)), '○', '△', '白△', '↑', '号車']
    chips.forEach((s, i) => {
      tile(s, (i % 6) * 288, Math.floor(i / 6) * 224, 288, 224, () => {
        box(c, white, 0, 0, 288, 224)
        box(c, ink, 12, 10, 264, 202)
        if (s === '号車') {
          label(c, s, 144, 81, 90, white, 700, 'center')
          label(c, 'Car', 144, 163, 53, white, 600, 'center')
        } else label(c, s, 144, 116, 190, white, 800, 'center', 238)
      })
    })
    tile('arrow', 1728, 0, 128, 448, () => {
      box(c, white, 54, 101, 20, 324)
      box(c, '#215e8b', 58, 101, 12, 301)
      for (const y of [22, 78]) {
        c.strokeStyle = white
        c.lineWidth = 17
        c.beginPath()
        c.moveTo(18, y + 51)
        c.lineTo(64, y)
        c.lineTo(110, y + 51)
        c.stroke()
      }
    })
    const names = Array.from(new Set(tracks.filter((t) => t.stock !== 'loop').map(heading)))
    names.forEach((s, i) => {
      tile(s, (i % 4) * 512, 672 + Math.floor(i / 4) * 112, 512, 112, () => {
        box(c, white, 0, 0, 512, 112)
        const isEast = s === 'おおさか東線'
        const isTakarazuka = s === 'JR宝塚線'
        const isThunderbird = s === '特急サンダーバード'
        const isHarukaKuroshio = s === '特急はるか・くろしお'
        const isExpress = s.startsWith('特急')
        const fill = isEast
          ? JR_LINES.F.bg
          : isTakarazuka
            ? JR_LINES.G.bg
            : isExpress
              ? '#1b222c'
              : JR_LINES.A.bg
        const fg = isTakarazuka ? ink : white
        box(c, fill, 12, 12, 488, 93)
        if (isThunderbird) {
          box(c, JR_LINES.A.bg, 12, 12, 20, 93)
          box(c, '#d4a63a', 32, 12, 6, 93)
        } else if (isHarukaKuroshio) {
          box(c, JR_LINES.S.bg, 12, 12, 14, 93)
          box(c, '#008b9e', 26, 12, 14, 93)
        } else if (isExpress) {
          box(c, JR_LINES.O.bg, 12, 12, 16, 93)
        }
        let textX = 166
        let textW = 284
        if (isEast || isTakarazuka || s === 'JR神戸線' || s === 'JR京都線') {
          const code = isEast ? 'F' : isTakarazuka ? 'G' : 'A'
          drawLineBadge(c, 50, 58, 52, code)
          textX = 192
          textW = 224
        } else if (isHarukaKuroshio) {
          drawPictogram(c, 68, 58, 42, 'airplane', white, fill)
          textX = 200
          textW = 216
        } else if (isThunderbird) {
          drawLineBadge(c, 64, 58, 48, 'A')
          textX = 198
          textW = 218
        }
        label(c, s, textX, 59, isHarukaKuroshio || isThunderbird ? 36 : 46, fg, 780, 'center', textW)
        box(c, fg, 318, 24, 2, 69)
        label(c, '乗車位置', 410, 44, 32, fg, 740, 'center')
        label(c, 'Boarding Position', 410, 80, 20, fg, 600, 'center', 156)
      })
    })
    // Slot 8 in the 2x4 header strip (x=1536, y=784): Track 22/23 Cars 1-2 Direct Rapid (8-Car) banner
    tile('directRapid8', 1536, 784, 512, 112, () => {
      box(c, white, 0, 0, 512, 112)
      box(c, JR_LINES.F.bg, 12, 12, 488, 93)
      box(c, '#f3c11d', 12, 12, 16, 93)
      drawLineBadge(c, 58, 58, 50, 'F')
      label(c, '直通快速 8両', 196, 45, 36, white, 820, 'center', 220)
      label(c, 'Direct Rapid · Cars 1–8', 196, 82, 18, '#e3eef7', 620, 'center', 220)
      box(c, white, 318, 24, 2, 69)
      label(c, '乗車位置', 410, 44, 32, white, 740, 'center')
      label(c, '白△1〜8', 410, 80, 22, '#ffe873', 760, 'center', 156)
    })
    for (let i = 0; i < 8; i++) {
      const x = (i % 4) * 512,
        y = 896 + Math.floor(i / 4) * 128
      tile('inner' + (i + 1), x, y, 512, 128, () => band(c, i + 1, false))
      tile('outer' + (i + 1), x, y + 256, 512, 128, () => band(c, i + 1, true))
      tile('rapid' + (i + 1), x, y + 512, 512, 128, () => rapidBand(c, i + 1))
    }
    for (const [i, name] of ['red', 'split', 'redStrips', 'splitStrips'].entries())
      tile(name, i * 416, 1664, 416, 576, () => queue(c, i % 2 === 1, i >= 2))
    tile('exit', 1664, 1664, 320, 448, () => exit(c))
    tile('expressExitBand', 1664, 2112, 384, 128, () => expressExitBand(c))
    // Mainline JR Kobe/Kyoto (A) and JR Takarazuka (G) colored queue lanes for Tracks 3-10.
    const mainlineQueues = [
      ['blueQueue', JR_LINES.A.bg, JR_LINES.A.bg, 'A', white],
      ['rapidBlueQueue', JR_LINES.A.bg, orange, 'A', white],
      ['yellowQueue', JR_LINES.G.bg, JR_LINES.G.bg, 'G', ink],
    ] as const
    for (const [i, [name, leftCol, rightCol, badgeCode, badgeInk]] of mainlineQueues.entries()) {
      tile(name, i * 416, 2240, 416, 576, () => {
        for (let col = 0; col < 2; col++) {
          const w = 208
          const x = col * w
          const colFill = col === 0 ? leftCol : rightCol
          for (let j = 0; j < 4; j++) {
            const u = x + w / 2
            const v = j * 144 + 72
            box(c, colFill, x, v - 72, w, 144)
            box(c, '#20222a48', x, v - 72, w, 3)
            box(c, '#20222a48', x, v - 72, 3, 144)
            box(c, '#343640', u - 38, v - 38, 76, 76, 10)
            for (const d of [-15, 15]) {
              box(c, white, u + d - 12, v - 31, 24, 42, 12)
              box(c, white, u + d - 12, v + 14, 24, 17, 8)
            }
          }
        }
        // Center guide stripe with JR West line letter
        box(c, ink, 198, 0, 20, 576)
        for (let y = 72; y < 576; y += 144) {
          box(c, leftCol, 194, y - 16, 28, 32, 5)
          label(c, badgeCode, 208, y + 1, 24, badgeInk, 800, 'center')
        }
      })
    }
    // Limited-express color-coded queue mats for Tracks 11, 21 & 24 (Green Car / Reserved / Non-Reserved)
    tile('expressGreenQueue', 1248, 2240, 256, 576, () =>
      expressQueueTile(c, '#2c3d35', '#dfba4c', 'グリーン車', 'Green Car', true),
    )
    tile('expressReservedQueue', 1504, 2240, 256, 576, () =>
      expressQueueTile(c, green, '#6be79e', '指定席', 'Reserved'),
    )
    tile('expressFreeQueue', 1760, 2240, 256, 576, () =>
      expressQueueTile(c, blue, '#7ad0ff', '自由席', 'Non-Reserved'),
    )
    const rand = random(115)
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 17000; i++)
      box(c, i % 2 ? '#ffffff20' : '#2020291b', rand() * width, rand() * height, rand() * 4, 1)
  })
  map.anisotropy = 8
  return { tiles, material: new T.MeshStandardMaterial({ map, roughness: 0.76, alphaTest: 0.5 }) }
}

function buildTactileSheet() {
  // 512 x 256 shared Japanese yellow tactile block atlas:
  // Left half (u in [0, 0.5]): grooved directional bar tiles (線状・誘導用点字ブロック)
  // Right half (u in [0.5, 1]): 5x5 studded warning tiles (点状・警告用点字ブロック)
  const map = canvas(512, 256, (c) => {
    c.fillStyle = '#c88c14'
    c.fillRect(0, 0, 512, 256)
    // Left half: directional guide grooves (4 longitudinal raised ridges along V)
    c.fillStyle = '#ffbe24'
    c.fillRect(2, 2, 252, 252)
    for (let i = 0; i < 4; i++) {
      const rx = 24 + i * 62
      c.fillStyle = '#b67512'
      c.fillRect(rx + 3, 12, 24, 232)
      c.fillStyle = '#ffe27c'
      c.fillRect(rx - 2, 10, 24, 232)
      c.fillStyle = '#ffd347'
      c.fillRect(rx, 11, 22, 232)
    }
    // Right half: 5x5 warning domes
    c.fillStyle = '#ffbe24'
    c.fillRect(258, 2, 252, 252)
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const cx = 282 + col * 50
        const cy = 28 + row * 50
        for (const [dy, colHex] of [
          [3, '#b57414'],
          [-2, '#ffe48a'],
          [0, '#ffd44c'],
        ] as const) {
          c.fillStyle = colHex
          c.beginPath()
          c.arc(cx, cy + dy, 12, 0, Math.PI * 2)
          c.fill()
        }
      }
    }
  })
  map.anisotropy = 8
  const material = new T.MeshStandardMaterial({
    name: 'Platform lateral tactile blocks',
    map,
    roughness: 0.72,
    metalness: 0.04,
  })
  return { material }
}

let sheet: ReturnType<typeof printSheet> | undefined
let tactileSheet: ReturnType<typeof buildTactileSheet> | undefined
onResetArt(() => {
  sheet = undefined
  tactileSheet = undefined
})

export function boardingArt(parent: T.Object3D, t: Track, mark: string, first: number): void {
  const { tiles, material } = (sheet ??= printSheet())
  const position: number[] = [],
    uv: number[] = [],
    index: number[] = []
  // Both axes reverse across an island. Sample each corner independently:
  // the long queue strips and the Umekita stickers follow the platform arc.
  function decal(s: number, key: string, left: number, right: number, near: number, far: number) {
    const [u, v, U, V] = tiles.get(key)!
    const i = position.length / 3
    for (const d of [near, far]) {
      for (const x of [left, right]) {
        const p = trackAt(t, s + t.side * x, t.side * d)
        position.push(p.x, 0.024, p.z)
      }
    }
    uv.push(u, v, U, v, u, V, U, V)
    index.push(i, i + 2, i + 1, i + 1, i + 2, i + 3)
  }
  const isUpgradedExpress = t.number === 11 || t.number === 21 || t.number === 24
  for (const s of doorCenters(t)) {
    const car = carNumber(t, Math.floor(s / carLength + t.cars / 2))
    const n = first + car - 1
    if (t.stock === 'loop') {
      for (const side of [-1, 1]) {
        const rapid = t.number === 1 && side < 0
        const strips = t.number === 1 && car <= 4
        const key = (rapid ? 'rapid' : t.number === 1 ? 'inner' : 'outer') + n
        const left = side < 0 ? -2.06 : 0.48,
          right = side < 0 ? -0.48 : 2.06
        decal(s, key, left, right, 2.71, 3.1)
        decal(s, (rapid ? 'split' : 'red') + (strips ? 'Strips' : ''), left, right, 3.1, 5.22)
        decal(s, key, left, right, 5.22, 5.61)
      }
      decal(s, 'exit', -0.48, 0.48, 2.71, 4.342)
    } else if (t.number >= 3 && t.number <= 10) {
      // Mainline Tracks 3-10: keep line header + boarding position mark in front,
      // add yellow clear-exit apron behind, flanked by line-colored 2-column queue mats.
      decal(s, heading(t), -0.56, 0.56, 2.72, 2.96)
      decal(s, mark ? mark : String(car), -0.56, 0, 2.96, 3.41)
      decal(s, mark ? String(n) : '号車', 0, 0.56, 2.96, 3.41)
      decal(s, 'exit', -0.48, 0.48, 3.44, 4.84)
      const qKey =
        t.number <= 4 ? 'yellowQueue' : t.stock === 'local' ? 'blueQueue' : 'rapidBlueQueue'
      decal(s, qKey, -1.5, -0.58, 2.72, 4.86)
      decal(s, qKey, 0.58, 1.5, 2.72, 4.86)
    } else if (isUpgradedExpress) {
      // Upgraded Limited Express boarding bays (Tracks 11 Thunderbird, 21 & 24 HARUKA / KUROSHIO):
      // Train header + car chip + yellow 降車専用/降車エリア exit apron + Green/Reserved/Non-Reserved color-coded queues.
      decal(s, heading(t), -0.56, 0.56, 2.72, 2.98)
      decal(s, String(car), -0.56, 0, 2.98, 3.42)
      decal(s, '号車', 0, 0.56, 2.98, 3.42)
      decal(s, 'expressExitBand', -0.48, 0.48, 3.44, 3.74)
      decal(s, 'exit', -0.48, 0.48, 3.74, 4.76)
      const qKey =
        car === 1
          ? 'expressGreenQueue'
          : (t.number === 21 || t.number === 24) && (car === 5 || car === 6)
            ? 'expressFreeQueue'
            : 'expressReservedQueue'
      decal(s, qKey, -1.42, -0.56, 2.72, 4.78)
      decal(s, qKey, 0.56, 1.42, 2.72, 4.78)
    } else {
      decal(s, heading(t), -0.56, 0.56, 2.72, 2.96)
      decal(s, mark ? (t.stock === 'east' ? '白' : '') + mark : String(car), -0.56, 0, 2.96, 3.41)
      decal(s, mark ? String(n) : '号車', 0, 0.56, 2.96, 3.41)
      for (const x of [-0.72, 0.72]) decal(s, 'arrow', x - 0.12, x + 0.12, 2.72, 3.61)
    }
  }
  // Track 22 & 23 (Osaka Higashi Line): add Cars 1-2 Direct Rapid 8-car (直通快速 8両, 白△1 & 白△2)
  // boarding decals immediately west of the 6-car Local berth (Cars 3-8 at s = -50..+50).
  if (t.number === 22 || t.number === 23) {
    for (const [carNo, centerS] of [
      [1, -90],
      [2, -70],
    ] as const) {
      for (const doorOff of t.doors) {
        const s = centerS + doorOff
        if (s < t.start + 1.5 || s > t.end - 1.5) continue
        decal(s, 'directRapid8', -0.56, 0.56, 2.72, 2.96)
        decal(s, '白△', -0.56, 0, 2.96, 3.41)
        decal(s, String(carNo), 0, 0.56, 2.96, 3.41)
        for (const x of [-0.72, 0.72]) decal(s, 'arrow', x - 0.12, x + 0.12, 2.72, 3.61)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  parent.add(mesh)
}

// Lateral yellow tactile guide strips (誘導用点字ブロック + 点状警告ブロック) connecting
// every stair, escalator and lift throat cleanly to the platform-edge warning strip on
// ALL 8 islands (1/2, 3/4, 5/6, 7/8, 9/10, 11, 21/22, 23/24).
// Sits at y = 0.019 m (proud of 0.000 m concrete deck by 19 mm, cleanly below 0.024 m decals).
export function platformTactileLinks(parent: T.Object3D, p: Platform): void {
  const { material } = (tactileSheet ??= buildTactileSheet())
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const y = 0.019
  const tileSize = 0.36

  // Push a single quad aligned in world XZ (facing +Y), sampling UV for either grooved
  // directional bar tiles ('guide') or 5x5 studded warning tiles ('warn').
  function pushQuad(
    cx: number,
    cz: number,
    dirX: number,
    dirZ: number,
    len: number,
    wid: number,
    kind: 'guide' | 'warn',
  ) {
    const ux = dirX
    const uz = dirZ
    // Right vector in XZ so (p2 - p0) x (p1 - p0) = (0, +(ux^2 + uz^2), 0) faces +Y
    const rx = uz
    const rz = -ux
    const hl = len * 0.5
    const hw = wid * 0.5
    const i = position.length / 3
    const corners: readonly [number, number][] = [
      [cx - rx * hw - ux * hl, cz - rz * hw - uz * hl],
      [cx + rx * hw - ux * hl, cz + rz * hw - uz * hl],
      [cx - rx * hw + ux * hl, cz - rz * hw + uz * hl],
      [cx + rx * hw + ux * hl, cz + rz * hw + uz * hl],
    ]
    for (const [px, pz] of corners) position.push(px, y, pz)
    const u0 = kind === 'guide' ? 0.01 : 0.51
    const u1 = kind === 'guide' ? 0.49 : 0.99
    const v0 = 0.02
    const v1 = 0.98
    uv.push(u0, v0, u1, v0, u0, v1, u1, v1)
    index.push(i, i + 2, i + 1, i + 1, i + 2, i + 3)
  }

  function addGuideRun(ax: number, az: number, bx: number, bz: number) {
    const dx = bx - ax
    const dz = bz - az
    const dist = Math.hypot(dx, dz)
    if (dist < 0.28) return
    const ux = dx / dist
    const uz = dz / dist
    const tiles = Math.max(1, Math.round(dist / tileSize))
    const step = dist / tiles
    for (let k = 0; k < tiles; k++) {
      const f = (k + 0.5) / tiles
      pushQuad(ax + dx * f, az + dz * f, ux, uz, step - 0.006, tileSize, 'guide')
    }
  }

  function addWarnPad(cx: number, cz: number, dirX: number, dirZ: number, size = 0.4) {
    pushQuad(cx, cz, dirX, dirZ, size, size, 'warn')
  }

  // Connect a centerline-or-offset throat point at station coordinate x & lateral lat0
  // laterally to platform edge warning strip(s) at ±(halfWidth - 1.04 m).
  function connectLateral(x: number, lat0: number) {
    if (x < p.from + 0.6 || x > p.to - 0.6) return
    const base = platformAt(p, x)
    const nx = Math.sin(base.yaw)
    const nz = Math.cos(base.yaw)
    const edgeLat = Math.max(1.2, base.width * 0.5 - 1.04)
    const origin = platformAt(p, x, lat0)
    addWarnPad(origin.x, origin.z, nx, nz, 0.42)
    // Platform 11 has track only on the south (+lateral) edge; all other islands serve both edges.
    const edgeSigns = p.number === 11 ? [1] : [-1, 1]
    for (const s of edgeSigns) {
      const targetLat = s * edgeLat
      if (Math.abs(targetLat - lat0) < 0.65) continue
      const stepSign = Math.sign(targetLat - lat0)
      const startPt = platformAt(p, x, lat0 + stepSign * 0.22)
      const endPt = platformAt(p, x, targetLat - stepSign * 0.22)
      const tipPt = platformAt(p, x, targetLat)
      addGuideRun(startPt.x, startPt.z, endPt.x, endPt.z)
      addWarnPad(tipPt.x, tipPt.z, nx, nz, 0.42)
    }
  }

  // 1. Deduplicated stair & escalator throat landings on this island
  const throatXs: { x: number; lat: number }[] = []
  for (const r of ramps) {
    if (r.platform !== p.number) continue
    if (r.from.y !== p.y && r.to.y !== p.y) continue
    const atTop = r.to.y === p.y
    const mouth = atTop ? r.to : r.from
    const outSign = atTop ? 1 : -1
    const offset = r.moving ? 1.25 : 1.08
    const tx = mouth.x + outSign * r.dx * offset
    const tz = mouth.z + outSign * r.dz * offset
    if (tx < p.from + 0.8 || tx > p.to - 0.8) continue
    const center = platformAt(p, tx)
    const lat = (tx - center.x) * Math.sin(center.yaw) + (tz - center.z) * Math.cos(center.yaw)
    // Group paired side-by-side flights (e.g. Midosuji stair + escalator banks) at the same X
    const existing = throatXs.find((item) => Math.abs(item.x - tx) < 1.6)
    if (existing) {
      // Bridge laterally across paired stair+escalator mouths onto one unified strip
      const a = platformAt(p, existing.x, existing.lat)
      const b = platformAt(p, existing.x, lat)
      addGuideRun(a.x, a.z, b.x, b.z)
      addWarnPad(b.x, b.z, Math.sin(center.yaw), Math.cos(center.yaw), 0.42)
    } else {
      throatXs.push({ x: tx, lat })
      connectLateral(tx, lat)
    }
  }

  // 2. All lift landings (Midosuji, Bridge, West & Umekita) serving this island
  const allLifts = [...jrLifts, ...westLifts, ...bridgeLifts]
  for (const lift of allLifts) {
    if (lift.platform !== p.number) continue
    if (!lift.levels.includes(p.y)) continue
    const lp = landing(lift, p.y)
    if (lp.x >= p.from + 0.8 && lp.x <= p.to - 0.8) {
      if (p.number === 11 && lift.ref === 'K') {
        // Lift K on Platform 11 opens north (-Z) on 2F behind its shaft at x = 102.22:
        // route tactile guide strip cleanly west around the shaft before heading south to Track 11 edge.
        const clearX = lift.x - 2.15
        const center = platformAt(p, clearX)
        const lat = (clearX - center.x) * Math.sin(center.yaw) + (lp.z - center.z) * Math.cos(center.yaw)
        addWarnPad(lp.x, lp.z, -1, 0, 0.42)
        addGuideRun(lp.x - 0.24, lp.z, clearX + 0.24, lp.z)
        connectLateral(clearX, lat)
      } else {
        const center = platformAt(p, lp.x)
        const lat = (lp.x - center.x) * Math.sin(center.yaw) + (lp.z - center.z) * Math.cos(center.yaw)
        connectLateral(lp.x, lat)
      }
    } else {
      // Dedicated west footbridge deck lifts (West Lift AA on P1, West Lift V on P11):
      // route tactile guide strip around the open west stair well (x in [-186, -174])
      // along the clear lateral footbridge aisle, rejoining the platform at x = -172.8.
      const deck = westDeckFor(p.number)
      if (deck) {
        const bypassZ = p.number === 1 ? deck.z0 + 1.75 : deck.z1 - 1.65
        const turnSign = Math.sign(bypassZ - lp.z)
        const joinX = -172.8
        addWarnPad(lp.x, lp.z, 1, 0, 0.42)
        addGuideRun(lp.x, lp.z + turnSign * 0.24, lp.x, bypassZ - turnSign * 0.24)
        addWarnPad(lp.x, bypassZ, 1, 0, 0.42)
        addGuideRun(lp.x + 0.24, bypassZ, joinX - 0.24, bypassZ)
        addWarnPad(joinX, bypassZ, 1, 0, 0.42)
      }
    }
  }

  if (!position.length) return
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.name = `platform-tactile-links-${p.number}`
  mesh.receiveShadow = true
  parent.add(mesh)
}
