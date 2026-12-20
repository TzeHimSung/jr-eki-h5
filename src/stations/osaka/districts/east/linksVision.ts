import * as T from 'three'
import { canvas, label, random } from '../../../../core/art.ts'
import { localMinutes } from '../../rail/rail.ts'

type Context = CanvasRenderingContext2D
type Illustration = (c: Context, left: number, right: number, narrow: boolean) => void
type Print = [
  title: string,
  line: string,
  sky: string,
  base: string,
  ink: string,
  foil: string,
  art: Illustration,
]
const cream = '#fff9e7',
  gold = '#ffda84',
  night = '#152455'
const programme: Print[] = [
  ['雪の旅へ', 'SNOW COUNTRY', '#07377b', '#49bed1', cream, '#c1f8ff', snow],
  ['冬の贈り物', 'WINTER GIFT', '#003937', '#08745a', cream, gold, gift],
  ['梅田の夜', 'UMEDA LIGHTS', '#38154f', '#ff7654', cream, gold, dusk],
  ['冬つばき', 'CAMELLIA', '#fff9eb', '#ffe6c2', '#a21b33', '#895326', camellia],
]

function disc(c: Context, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fill()
}

function shape(c: Context, color: string, ...points: number[]) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.fill()
}

function snow(c: Context, left: number, right: number, narrow: boolean) {
  disc(c, 179, -233, 161, '#ffdf99')
  const peaks = narrow ? [-114, 187] : [-816, -484, -71, 366, 784]
  if (narrow) shape(c, '#477cb3', left, 97, 0, -93, right, 97, right, 245, left, 245)
  for (const [i, x] of peaks.entries()) {
    const y = -329 + Math.abs(x) * (narrow ? 0.79 : 0.48)
    const radius = narrow ? Math.min(x - left, right - x) - 12 : 520
    c.save()
    c.translate(x, y)
    c.scale(radius / 520, (245 - y) / 520)
    shape(c, i % 2 ? '#428cc4' : '#2864a2', -520, 520, 0, 0, 520, 520)
    shape(c, '#164981', -520, 520, 0, 0, -97, 520)
    shape(c, '#e4fbff', -138, 138, 0, 0, 128, 128, 62, 92, 41, 120, 7, 80, -45, 144, -62, 104)
    c.restore()
  }
  const rng = random(182)
  for (let x = left + 29; x < right - 29; x += 22) {
    const h = 69 + 75 * rng() + 59 * Math.cos((x - left) / 103)
    const y = 226 - h * (0.31 + 0.69 * T.MathUtils.smoothstep(x, -1280, -1040))
    shape(c, '#07376a', x - 26, 243, x, y, x + 26, 243)
  }
  if (narrow) for (const x of [left, right]) shape(c, '#07376a', x - 73, 243, x, 26, x + 73, 243)
  // The train sits on a continuous blue viaduct, even at the column's UV seam.
  c.fillStyle = night
  c.fillRect(left, 236, right - left, 264)
  const span = (right - left) / (narrow ? 3 : 13)
  for (let x = left + span / 2; x < right; x += span) {
    disc(c, x, 406, span * 0.38, '#80cfdb')
    c.fillRect(x - span * 0.38, 406, span * 0.76, 94)
  }
  c.fillStyle = cream
  c.fillRect(left, 230, right - left, 9)
  for (let j = 0; j < (narrow ? 2 : 4); j++) {
    const x = (j - (narrow ? 1 : 2)) * 370
    c.fillStyle = '#ec3840'
    c.beginPath()
    c.roundRect(x, 105, 363, 111, 19)
    c.fill()
    c.fillStyle = cream
    c.fillRect(x + 6, 113, 351, 64)
    c.fillRect(x + 13, 192, 337, 6)
    for (let k = 0; k < 7; k++) {
      c.fillStyle = k % 3 ? '#ffbc4e' : night
      c.fillRect(x + 19 + k * 48, 128, 37, 37)
    }
    for (const dx of [36, 277]) {
      c.fillStyle = night
      c.fillRect(x + dx, 216, 53, 14)
    }
  }
  for (let j = 0; j < 164; j++) {
    const x = left + 12 + rng() * (right - left - 24)
    const y = rng() * (narrow ? 1700 : 1000) - (narrow ? 1200 : 500)
    if (narrow ? y > -660 : x > -1660 || y > 157) disc(c, x, y, 1 + rng() * 5, '#ffffffcb')
  }
}

function ribbon(c: Context, left: number, right: number, y: number, rise: number) {
  c.beginPath()
  c.moveTo(left, y)
  c.bezierCurveTo(left * 0.65, y, left * 0.27, y - rise, 0, y - rise)
  c.bezierCurveTo(right * 0.27, y - rise, right * 0.65, y, right, y)
  c.stroke()
}

function gift(c: Context, left: number, right: number, narrow: boolean) {
  for (const offset of [0, 26, 39]) {
    c.strokeStyle = '#f3cd7e'
    c.lineWidth = offset ? 4 : 13
    ribbon(c, left, right, 290 + offset, 185)
  }
  function parcel(x: number, y: number, size: number, body: string, lid: string, ribbon: string) {
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    c.lineWidth = 29
    c.strokeStyle = ribbon
    for (const d of [-1, 1]) {
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(193 * d, -357, 368 * d, -47, 0, 0)
      c.stroke()
    }
    c.fillStyle = body
    c.fillRect(-234, 0, 468, 409)
    for (let j = 0; j < 5; j++) {
      for (let i = -3; i <= 3; i++) disc(c, i * 65 + (j % 2) * 21, 125 + j * 60, 12, lid)
    }
    c.fillStyle = '#19001d40'
    c.fillRect(-234, 71, 468, 23)
    c.fillStyle = lid
    c.fillRect(-250, 0, 500, 77)
    c.fillStyle = ribbon
    c.fillRect(-44, 0, 88, 409)
    c.fillStyle = '#ffffff80'
    c.fillRect(-32, 0, 7, 409)
    c.restore()
  }
  if (!narrow) parcel(-453, -14, 0.88, '#d59b42', '#ffca70', cream)
  parcel(-27, -216, 1.32, '#c71037', '#ef3749', gold)
  parcel(narrow ? 166 : 423, 56, 0.87, '#ffe0bc', cream, '#ff5048')
  const rng = random(364)
  for (let i = 0; i < 59; i++) {
    const x = left + 18 + rng() * (right - left - 36),
      y = rng() * 1000 - 500
    if ((x < -1028 && y < 236) || (Math.abs(x) < 493 && y > -242)) continue
    const s = 7 + rng() * 17
    shape(c, gold, x, y - s, x + s * 0.52, y, x, y + s, x - s * 0.52, y)
  }
}

function dusk(c: Context, left: number, right: number, narrow: boolean) {
  const x = narrow ? 0 : 113
  disc(c, x, -57, 304, '#ff987754')
  c.beginPath()
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    c.moveTo(x, -57)
    c.lineTo(x + Math.sin(a) * 304, -57 + Math.cos(a) * 304)
  }
  c.strokeStyle = '#ffd798'
  c.lineWidth = 3
  c.stroke()
  for (const r of [136, 276, 306]) {
    c.beginPath()
    c.arc(x, -57, r, 0, Math.PI * 2)
    c.lineWidth = 7
    c.stroke()
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    disc(c, x + Math.sin(a) * 318, -57 + Math.cos(a) * 318, 17, '#f73939')
    disc(c, x + Math.sin(a) * 318, -57 + Math.cos(a) * 318, 10, cream)
  }
  for (const d of [-1, 1]) shape(c, '#d42440', x - 13, -57, x + 13, -57, x + d * 155, 302, x + d * 91, 302)
  disc(c, x, -57, 33, gold)
  const rng = random(577)
  c.fillStyle = night
  c.fillRect(left, 312, right - left, 188)
  for (let i = left; i < right; i += 65) {
    const y = 274 - rng() * (Math.abs(i - x) > 306 && i > -1144 ? 397 : 94)
    c.fillStyle = night
    c.fillRect(i, y, 68, 337 - y)
    c.fillRect(i + 11, y - 18, 32, 21)
    for (let k = y + 9; k < 310; k += 18) {
      c.fillStyle = rng() > 0.3 ? '#ffb55f' : '#82cde2'
      c.fillRect(i + 8, k, rng() * 41 + 5, 6)
    }
    for (let j = 0; j < 12; j++) {
      c.fillStyle = j % 3 ? '#ff9086a6' : '#ffda84c2'
      const u = i + 4 + rng() * 42
      if (u < right - 36) c.fillRect(u, 352 + rng() * 148, Math.min(right - u - 4, 22 + rng() * 55), 5)
    }
  }
  // A tower straddles the join instead of cutting through arbitrary windows.
  if (narrow) {
    for (const edge of [left, right]) {
      c.fillStyle = night
      c.fillRect(edge - 43, -183, 86, 518)
      c.fillRect(edge - 25, -219, 50, 39)
      c.fillStyle = gold
      for (let j = -160; j < 301; j += 26) c.fillRect(edge - 33, j, 66, 7)
    }
  }
}

function camellia(c: Context, left: number, right: number, narrow: boolean) {
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = '#ca8c46'
    c.lineWidth = 3
    ribbon(c, left, right, 252 + i * 19, 161 + i * 15)
  }
  function bloom(x: number, y: number, r: number) {
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    for (let i = 0; i < 5; i++) {
      c.rotate((2 * Math.PI) / 5)
      c.fillStyle = i % 2 ? '#075148' : '#16826a'
      c.beginPath()
      c.moveTo(41, 0)
      c.quadraticCurveTo(264, -214, 431, -36)
      c.quadraticCurveTo(259, 142, 41, 0)
      c.fill()
      shape(c, '#ffd08c', 94, 5, 397, -34, 92, 15)
    }
    for (const petal of ['#bf0931', '#f54642', '#de1630']) {
      c.fillStyle = petal
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3)
        c.beginPath()
        c.ellipse(116, 0, 139, 126, 0, 0, Math.PI * 2)
        c.fill()
      }
      c.rotate(Math.PI / 6)
      c.scale(0.76, 0.76)
    }
    for (let i = 0; i < 21; i++) {
      c.rotate((2 * Math.PI) / 21)
      c.fillStyle = gold
      c.fillRect(0, -4, 176, 8)
      disc(c, 176, 0, 19, cream)
    }
    disc(c, 0, 0, 82, gold)
    c.restore()
  }
  if (!narrow) bloom(-645, -181, 0.64)
  bloom(narrow ? -16 : -55, -15, narrow ? 0.91 : 1.13)
  bloom(narrow ? 144 : 525, 236, 0.55)
}

function print(c: Context, width: number, height: number, index: number, copies: number) {
  const [title, english, sky, base, ink, foil, art] = programme[index]
  const gradient = c.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, sky)
  gradient.addColorStop(1, base)
  c.fillStyle = gradient
  c.fillRect(0, 0, width, height)
  const w = width / copies
  const narrow = w < height
  const scale = height / (narrow ? 1700 : 1000)
  const center = w * (narrow ? 0.5 : 0.746)
  for (let i = 0; i < copies; i++) {
    // Give each approach to the pillar a complete cover. Keep all letter
    // forms inside the middle 80% of its quadrant, including at the UV seam.
    c.save()
    c.beginPath()
    c.rect(i * w, 0, w, height)
    c.clip()
    c.translate(i * w + center, height - 500 * scale)
    c.scale(scale, scale)
    art(c, -center / scale, (w - center) / scale, narrow)
    c.restore()
    const x = w * (i + (narrow ? 0.5 : 0.26))
    const max = w * (narrow ? 0.8 : 0.427)
    const size = Math.min(max / title.length, height * (narrow ? 0.104 : 0.291))
    label(c, 'LINKS UMEDA', x, height * (narrow ? 0.085 : 0.158), scale * 56, foil, 850, 'center', max)
    c.fillStyle = ink
    c.font = '700 ' + size + 'px "Yu Mincho","Noto Serif JP","MS PMincho",serif'
    c.fillText(title, x, height * (narrow ? 0.2 : 0.381), max)
    label(c, english, x, height * (narrow ? 0.303 : 0.603), scale * 71, foil, 650, 'center', max)
  }
}

export function linksVision() {
  const redraw: ((slot: number) => void)[] = []
  function screen(w: number, h: number, copies = 1) {
    const phase = redraw.length
    const map = canvas(w, h, (c) => print(c, w, h, phase, copies))
    if (copies > 1) map.wrapS = T.RepeatWrapping
    const c = map.image.getContext('2d')!
    redraw.push((slot) => {
      print(c, w, h, (slot + phase) % programme.length, copies)
      map.needsUpdate = true
    })
    return new T.MeshBasicMaterial({ map, toneMapped: false })
  }

  const atrium = screen(2640, 720)
  const curve = screen(2496, 704)
  const column = screen(2048, 1044, 4)
  const portrait = screen(960, 1682)
  const displays = [atrium, curve, column, portrait]
  let current = 0
  let lit = true
  function update(seconds: number) {
    // Yodobashi Media Space, Umeda: 07:00-24:00 JST, 15-second spots.
    // The original stills start one slot apart at the walk's 18:18 opening.
    const open = localMinutes(seconds) >= 7 * 60
    if (open !== lit) {
      lit = open
      for (const panel of displays) panel.color.setScalar(open ? 1 : 0)
    }
    if (!open) return
    const slot = T.MathUtils.euclideanModulo(Math.floor(seconds / 15), programme.length)
    if (slot === current) return
    current = slot
    for (const draw of redraw) draw(slot)
  }
  return { atrium, curve, column, portrait, update }
}
