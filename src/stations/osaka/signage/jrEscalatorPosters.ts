import { label, random, steel } from '../../../core/art.ts'
import { print, side, type Shop } from '../districts/interiors/interiorArt.ts'

// Local z, centre height, paper width and height, from the foot (F) to the
// landing (A). The last sheets overlap in plan, but not in elevation.
const mounts = [
  [1.85, 3, 3.6, 1.1],
  [4.6, 3.98, 1.78, 0.9],
  [6.43, 4.8, 1.78, 0.9],
  [8.26, 5.63, 1.78, 0.9],
  [9.49, 6.57, 1.78, 0.9],
  [10.71, 7.68, 2.4, 1.1],
]

const series = {
  5: [
    ['海へ、列車で。', 'SETOUCHI BY RAIL', 'train', '#ffdfa6', '#de7053', '#154258'],
    ['神戸', 'KOBE', 'port', '#a8e4e3', '#329aaa', '#0f4053'],
    ['明石', 'AKASHI', 'bridge', '#ffcede', '#bb7181', '#422c50'],
    ['姫路', 'HIMEJI', 'castle', '#ffea98', '#e99a45', '#1d4a45'],
    ['尾道', 'ONOMICHI', 'pagoda', '#ffc199', '#d75b4d', '#522640'],
    ['瀬戸内', 'SETOUCHI', 'sail', '#aee8f5', '#42b3cb', '#133d68'],
  ],
  7: [
    ['冬の車窓', 'WINTER BY RAIL', 'train', '#164679', '#568cbf', '#092845'],
    ['京都', 'KYOTO', 'pagoda', '#592d55', '#c26077', '#351d46'],
    ['大津', 'OTSU', 'sail', '#125760', '#4ca6ad', '#0f344e'],
    ['彦根', 'HIKONE', 'castle', '#424287', '#807dbb', '#202349'],
    ['湖北', 'KOHOKU', 'pines', '#185861', '#5398a1', '#152c3d'],
    ['湖西', 'KOSEI', 'gate', '#294473', '#737ebe', '#141f44'],
  ],
} as const
type Motif = (typeof series)[5 | 7][number][2]

// Each cut-paper silhouette is drawn around its own horizon at (0, 0).
function landmark(c: CanvasRenderingContext2D, motif: Motif, ink: string, winter: boolean) {
  const ivory = '#fff8dd',
    red = '#e94525',
    gold = '#ffbc46'
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function shape(color: string, ...coords: number[]) {
    c.beginPath()
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
    c.fillStyle = color
    c.fill()
  }
  if (motif === 'train') {
    rect(ink, -480, -4, 680, 9)
    for (let x = -420; x < 170; x += 60) {
      rect(ink, x, 4, 9, 51)
      shape(ink, x - 10, 3, x + 19, 3, x + 4, 16)
    }
    for (const x of [-143, -47, 49]) {
      rect(ink, x + 8, -9, 78, 6)
      rect(ink, x + 12, -43, 36, 5)
      rect(ivory, x, -39, 94, 31)
      rect(winter ? gold : red, x, -21, 94, 7)
      for (let j = 0; j < 7; j++) rect(ink, x + 3 + j * 13, -35, 10, 11)
      for (const dx of [14, 66]) rect(ink, x + dx, -39, 1, 30)
    }
    shape(ivory, 143, -39, 156, -27, 159, -8, 143, -8)
    shape(ink, 143, -36, 147, -36, 158, -23, 143, -23)
    rect(gold, 151, -18, 7, 4)
  } else if (motif === 'port') {
    rect(ink, 20, -5, 61, 6)
    for (const s of [-1, 1]) {
      shape(red, 27 * s, 0, 9 * s, -43, 19 * s, -83, 13 * s, -83, 4 * s, -43, 19 * s, 0)
      shape(red, 24 * s, 0, -9 * s, -46, 16 * s, -83, 11 * s, -83, -13 * s, -46, 18 * s, 0)
    }
    rect(red, -22, -94, 44, 14)
    rect(ink, -21, -91, 42, 6)
    shape(ivory, 23, -6, 61, -49, 75, -6)
    shape(ink, 34, -6, 59, -34, 66, -6)
  } else if (motif === 'bridge') {
    rect(ink, -190, -20, 315, 6)
    for (const x of [-57, 51]) rect(ink, x, -78, 6, 80)
    c.strokeStyle = ink
    c.lineWidth = 2.5
    c.beginPath()
    for (let x = -120; x <= 120; x += 3) {
      const top = Math.abs(x) <= 54 ? -35 - 40 * (x / 54) ** 2 : -75 + (55 * (Math.abs(x) - 54)) / 66
      c.lineTo(x, top)
      if (x % 9 === 0) rect(ink, x, top, 1, -20 - top)
    }
    c.stroke()
  } else if (motif === 'castle' || motif === 'pagoda') {
    const castle = motif === 'castle'
    if (castle) {
      for (const x of [-50, 50]) {
        rect(ivory, x - 13, -21, 26, 21)
        shape(ink, x - 20, -19, x, -33, x + 20, -19)
        rect(ink, x - 4, -13, 8, 9)
      }
      rect(gold, -10, -83, 20, 4)
    } else rect(ink, -2, -105, 4, 75)
    for (let j = 0; j < (castle ? 3 : 5); j++) {
      const span = (castle ? 55 : 48) - 6 * j,
        y = -j * (castle ? 25 : 17)
      rect(castle ? ivory : red, -span * 0.65, y - 15, span * 1.3, 16)
      for (let x = -span * 0.5; x < span * 0.52; x += 9) rect(ink, x, y - 9, 4, 8)
      shape(
        ink,
        -span,
        y - 16,
        -span * 0.7,
        y - 16,
        0,
        y - 32,
        span * 0.7,
        y - 16,
        span,
        y - 16,
        span * 0.8,
        y - 10,
        -span * 0.8,
        y - 10,
      )
      if (winter) shape(ivory, -span, y - 16, 0, y - 32, span, y - 16, 0, y - 27)
    }
    rect(ink, -64, -3, 128, 6)
  } else if (motif === 'sail') {
    shape(ink, -48, -7, 47, -7, 32, 5, -36, 5)
    rect(ink, -2, -97, 3, 92)
    shape(ivory, -6, -90, -6, -12, -53, -12)
    shape(winter ? gold : red, 5, -79, 40, -12, 5, -12)
  } else if (motif === 'gate') {
    for (const x of [-32, 24]) rect(red, x, -72, 8, 80)
    rect(red, -42, -58, 84, 6)
    rect(red, -46, -72, 92, 9)
    shape(ink, -54, -81, 0, -76, 54, -81, 49, -71, -49, -71)
    rect(gold, -4, -69, 8, 15)
  } else {
    for (const [x, h] of [
      [-44, 69],
      [36, 83],
      [-7, 106],
    ]) {
      for (let j = 0; j < 3; j++) {
        const y = -h + j * h * 0.25,
          r = h * (0.17 + j * 0.06)
        shape(ink, x, y, x + r, y + h / 2, x - r, y + h / 2)
        shape(ivory, x, y, x + r / 2, y + h / 4, x, y + h / 6, x - r / 2, y + h / 4)
      }
    }
  }
}

export function jrEscalatorPosters(b: Shop, platform: 5 | 7, halfWidth: number): void {
  const winter = platform === 7
  for (const [i, [z, y, w, h]] of mounts.entries()) {
    const [jp, en, motif, sky, ridge, ink] = series[platform][i]
    const poster = print(Math.round(w * 208), Math.round(h * 208), (c, width, height) => {
      const scale = height / 180,
        W = width / scale,
        type = winter ? '#fff9de' : ink,
        rng = random(platform * 100 + i)
      c.scale(scale, scale)
      c.fillStyle = sky
      c.fillRect(0, 0, W, 180)
      c.fillStyle = winter ? '#ffe398' : '#fff6d8'
      c.beginPath()
      c.arc(W * 0.82, 59, 36, 0, 2 * Math.PI)
      c.fill()
      for (const layer of [0, 1]) {
        c.fillStyle = layer ? ink : ridge
        c.globalAlpha = layer ? 0.55 : 1
        c.beginPath()
        c.moveTo(0, 180)
        for (let x = 0; x < W + 20; x += 20) {
          const crest = Math.max(0, x / W - 0.33)
          c.lineTo(x, 118 + layer * 14 - crest * (winter ? 110 : 70) * rng())
        }
        c.lineTo(W, 180)
        c.fill()
      }
      c.globalAlpha = 1
      c.fillStyle = ridge
      c.fillRect(0, 134, W, 46)
      for (let j = 0; j < 95; j++) {
        c.fillStyle = j % 3 ? '#ffffff69' : ink
        c.fillRect(W * rng(), 134 + rng() * 45, 22 * rng(), 1.5)
      }
      c.save()
      c.translate(W * (motif === 'train' ? 0.708 : 0.743), 134)
      landmark(c, motif, ink, winter)
      c.restore()
      if (winter) {
        c.fillStyle = '#fffefeab'
        for (let j = 0; j < 73; j++) {
          const d = 1 + rng() * 2.1
          c.fillRect(W * (0.47 + rng() * 0.53), rng() * 179, d, d)
        }
      }
      label(c, jp, 22, 55, 49, type, 800, 'left', W * 0.45)
      label(c, en, 25, 94, 16, type, 700)
    })
    for (const s of [-1, 1]) {
      b.block(s * (halfWidth - 0.011), y, z, 0.022, h + 0.024, w + 0.024, 0x697073, steel)
      b.stamp(poster, s * (halfWidth - 0.026), y, z, w, h, -s * side)
    }
  }
}
