import * as T from 'three'
import { canvas, label, onResetArt, random } from '../../../core/art.ts'
import { carLength, carNumber, doorCenters, trackAt, tracks, type Track } from './rail.ts'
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

function heading(t: Track) {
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
    const names = new Set(tracks.filter((t) => t.stock !== 'loop').map(heading))
    Array.from(names).forEach((s, i) => {
      tile(s, (i % 4) * 512, 672 + Math.floor(i / 4) * 112, 512, 112, () => {
        box(c, white, 0, 0, 512, 112)
        const isEast = s === 'おおさか東線'
        const isTakarazuka = s === 'JR宝塚線'
        const isExpress = s.startsWith('特急')
        const fill = isEast
          ? JR_LINES.F.bg
          : isTakarazuka
            ? JR_LINES.G.bg
            : isExpress
              ? '#1e242c'
              : JR_LINES.A.bg
        const fg = isTakarazuka ? ink : white
        box(c, fill, 12, 12, 488, 93)
        if (isExpress) {
          box(c, s === '特急はるか' ? JR_LINES.S.bg : JR_LINES.O.bg, 12, 12, 16, 93)
        }
        let textX = 166
        let textW = 284
        if (isEast || isTakarazuka || s === 'JR神戸線' || s === 'JR京都線') {
          const code = isEast ? 'F' : isTakarazuka ? 'G' : 'A'
          drawLineBadge(c, 50, 58, 52, code)
          textX = 192
          textW = 224
        } else if (s === '特急はるか') {
          drawPictogram(c, 58, 58, 46, 'airplane', white, fill)
          textX = 194
          textW = 220
        }
        label(c, s, textX, 59, 46, fg, 760, 'center', textW)
        box(c, fg, 318, 24, 2, 69)
        label(c, '乗車位置', 410, 44, 32, fg, 740, 'center')
        label(c, 'Boarding Position', 410, 80, 20, fg, 600, 'center', 156)
      })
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
    const rand = random(115)
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 17000; i++)
      box(c, i % 2 ? '#ffffff20' : '#2020291b', rand() * width, rand() * height, rand() * 4, 1)
  })
  map.anisotropy = 8
  return { tiles, material: new T.MeshStandardMaterial({ map, roughness: 0.76, alphaTest: 0.5 }) }
}

let sheet: ReturnType<typeof printSheet> | undefined
onResetArt(() => {
  sheet = undefined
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
    } else {
      decal(s, heading(t), -0.56, 0.56, 2.72, 2.96)
      decal(s, mark ? (t.stock === 'east' ? '白' : '') + mark : String(car), -0.56, 0, 2.96, 3.41)
      decal(s, mark ? String(n) : '号車', 0, 0.56, 2.96, 3.41)
      for (const x of [-0.72, 0.72]) decal(s, 'arrow', x - 0.12, x + 0.12, 2.72, 3.61)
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
