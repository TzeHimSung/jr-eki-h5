import * as T from 'three'
import { Batch, canvas, label, random } from '../../../../core/art.ts'
import { localMinutes } from '../../rail/rail.ts'

// Osaka Midosuji Grand Vision 2026, pp. 2-4: example running order, including
// the 2 s handles around each 15 s travel print. The artwork is original.
type Scene = 'umeda' | 'paving' | 'phone' | 'osaka' | 'pagoda' | 'kobe' | 'torii' | 'sails' | 'himeji' | 'bridge'
type Palette = [sky: string, mid: string, sun: string, ink: string]
type Print = [seconds: number, title: string, line: string, english: string, scene: Scene, palette: Palette]
const notices = new Set<Scene>(['umeda', 'paving', 'phone'])
const roll: Print[] = [
  [15, '大阪駅', '御堂筋南口', 'Midosuji South Entrance', 'umeda', ['#004977', '#3aaac9', '#b0f0ed', '#083762']],
  [19, '大阪城', '冬の旅', 'OSAKA CASTLE', 'osaka', ['#101a53', '#495abe', '#ff5935', '#111b46']],
  [19, '京都', '東山の夕暮れ', 'KYOTO', 'pagoda', ['#661130', '#e75234', '#ffde83', '#401329']],
  [19, '神戸', '港の灯り', 'KOBE', 'kobe', ['#161256', '#2255a2', '#ffad56', '#101a51']],
  [
    15, '点字ブロック', 'の上はあけてください', 'Please keep tactile paving clear.',
    'paving', ['#104348', '#018988', '#ffcb47', '#104247'],
  ],
  [19, '宮島', '潮風の参道', 'MIYAJIMA', 'torii', ['#143654', '#078f91', '#ffda90', '#103758']],
  [19, '琵琶湖', '湖上の夏', 'LAKE BIWA', 'sails', ['#124080', '#1186cf', '#ffbf52', '#15417a']],
  [19, '姫路城', '桜の季節', 'HIMEJI CASTLE', 'himeji', ['#671950', '#cd496b', '#fff3bd', '#471a47']],
  [19, '瀬戸内', '島々を渡る', 'SETOUCHI', 'bridge', ['#342a78', '#b84975', '#ffc154', '#29205d']],
  [
    17, '歩きスマホ', 'はやめましょう', 'Please stop walking to use your phone.',
    'phone', ['#222956', '#5e61ad', '#ffb29b', '#181e4e'],
  ],
]
const period = roll.reduce((total, [duration]) => total + duration, 0)
const fade = 2

type Context = CanvasRenderingContext2D
const ivory = '#fff8da',
  gold = '#ffd073',
  red = '#ff502a'

function landscape(c: Context, scene: Scene, ink: string, rng: () => number) {
  // Offset banks of haze and progressively darker ridges.
  for (let i = 0; i < 14; i++) {
    const x = 995 + rng() * 935,
      y = 171 + rng() * 472
    c.fillStyle = '#fff1c954'
    c.fillRect(x, y, 121 + rng() * 260, 7)
    c.fillRect(x + 39, y - 12, 75 + rng() * 126, 12)
  }
  for (let j = 0; j < 3; j++) {
    c.fillStyle = [ink + '42', ink + '78', ink][j]
    c.beginPath()
    c.moveTo(0, 850)
    for (let x = 0; x <= 1930; x += 10) {
      const crest = Math.sin(x / 137 + j * 2) * 44 + Math.cos(x / 47 + j) * 18
      c.lineTo(x, 684 + 67 * j + crest + rng() * 10 - x / 27)
    }
    c.lineTo(1920, 850)
    c.fill()
  }
  if (notices.has(scene) || scene === 'kobe' || scene === 'osaka') {
    for (let x = 0; x < 1920; x += 54) {
      const y = 586 + rng() * 130 + (x < 1010 ? 113 : 0)
      c.fillStyle = ink
      c.fillRect(x, y, 60, 850 - y)
      c.fillRect(x + 9, y - 14, 24, 14)
      for (let v = y + 9; v < 830; v += 17) {
        c.fillStyle = rng() > 0.5 ? gold : '#abd9e7'
        if (rng() < 0.54) c.fillRect(x + 7, v, rng() * 36 + 6, 5)
      }
    }
  }
}

// Castle and pagoda roofs share the same swept eave profile. The origin
// for each silhouette is its centre at the waterline.
function tower(c: Context, scene: Scene, ink: string) {
  const pagoda = scene === 'pagoda',
    white = scene === 'himeji'
  const tile = white ? '#454868' : pagoda ? '#511b30' : '#086270'
  c.fillStyle = ink
  c.beginPath()
  c.moveTo(-299, 0)
  c.lineTo(-247, -118)
  c.lineTo(247, -118)
  c.lineTo(299, 0)
  c.fill()
  if (pagoda) {
    c.fillRect(-6, -650, 12, 587)
    for (let i = 0; i < 9; i++) c.fillRect(-12 - i, -621 + i * 9, 24 + i * 2, 5)
  } else {
    c.fillStyle = '#c0ccee54'
    for (let n = 0; n < 3; n++) {
      for (let x = -261 + 24 * (n % 2); x < 244; x += 54) c.fillRect(x, -45 + n * 16, 49, 11)
    }
    c.fillStyle = gold
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(58 * s, -590)
      c.quadraticCurveTo(82 * s, -592, 94 * s, -627)
      c.lineTo(87 * s, -578)
      c.lineTo(52 * s, -577)
      c.fill()
    }
    c.fillRect(-81, -593, 162, 15)
  }
  for (let i = 0; i < 5; i++) {
    const y = (pagoda ? -487 : -539) + i * (pagoda ? 88 : 99)
    const r = pagoda ? 195 + 20 * i : 142 + 39 * i,
      w = r * (pagoda ? 0.54 : 0.79)
    c.fillStyle = pagoda ? ink : i === 0 && !white ? '#192b42' : ivory
    c.fillRect(-w, y, 2 * w, 95)
    c.fillStyle = pagoda || (i === 0 && !white) ? gold : ink
    for (let x = -w + 17; x < w - 15; x += 31) c.fillRect(x, y + 29, 13, 16)
    c.fillStyle = tile
    c.beginPath()
    c.moveTo(-r, y - 16)
    c.quadraticCurveTo(-r * 0.63, y + 1, -r * 0.39, y - 48)
    c.lineTo(r * 0.39, y - 48)
    c.quadraticCurveTo(r * 0.63, y + 1, r, y - 16)
    c.lineTo(r * 0.86, y + 23)
    c.lineTo(-r * 0.86, y + 23)
    c.closePath()
    c.fill()
    c.strokeStyle = ink
    c.lineWidth = 8
    c.stroke()
    c.beginPath()
    c.moveTo(-r, y - 17)
    c.quadraticCurveTo(0, y + 32, r, y - 17)
    c.strokeStyle = pagoda ? '#ed7a47' : white ? ivory : gold
    c.lineWidth = 7
    c.stroke()
    if (!pagoda && (i === 2 || i === 4)) {
      c.beginPath()
      c.moveTo(-w * 0.55, y + 11)
      c.lineTo(0, y - 58)
      c.lineTo(w * 0.55, y + 11)
      c.fillStyle = ivory
      c.fill()
      c.strokeStyle = ink
      c.stroke()
      c.fillStyle = ink
      c.fillRect(-12, y - 23, 24, 25)
    }
  }
}

function pictogram(c: Context, scene: 'paving' | 'phone', ink: string) {
  c.fillStyle = ink
  c.translate(0, -440)
  if (scene === 'paving') {
    c.transform(0.9, -0.49, 0.9, 0.49, 0, 0)
    for (const [x, y] of [[-163, 0], [0, 0], [163, 0], [0, 163]]) {
      c.fillStyle = ink
      c.fillRect(x - 77, y - 77, 154, 154)
      c.fillStyle = gold
      for (let t = -48; t <= 48; t += 32) {
        if (x) c.fillRect(x - 58, t - 8, 116, 16)
        else if (y) c.fillRect(t - 8, y - 58, 16, 116)
        else {
          for (let u = -48; u <= 48; u += 32) {
            c.beginPath()
            c.arc(t, u, 10, 0, Math.PI * 2)
            c.fill()
          }
        }
      }
    }
  } else {
    c.beginPath()
    c.roundRect(-104, -185, 208, 370, 28)
    c.fill()
    c.fillStyle = ivory
    c.fillRect(-82, -149, 164, 282)
    c.fillRect(-29, 152, 58, 10)
    c.beginPath()
    c.arc(0, 0, 226, 0, Math.PI * 2)
    c.moveTo(-160, -160)
    c.lineTo(160, 160)
    c.lineWidth = 33
    c.strokeStyle = '#d32434'
    c.stroke()
  }
}

function landmark(c: Context, scene: Scene, ink: string) {
  const line = (x: number, y: number, u: number, v: number, width: number, color: string) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  c.save()
  c.translate(1420, 850)
  if (scene === 'osaka' || scene === 'pagoda' || scene === 'himeji') {
    if (scene === 'himeji') {
      for (const s of [-1, 1]) {
        c.save()
        c.translate(276 * s, 0)
        c.scale(0.54, 0.54)
        tower(c, scene, ink)
        c.restore()
      }
    }
    tower(c, scene, ink)
  } else if (scene === 'phone' || scene === 'paving') {
    pictogram(c, scene, ink)
  } else if (scene === 'umeda') {
    for (const x of [-262, 93]) {
      c.fillStyle = ink
      c.fillRect(x, -462, 169, 462)
      for (let i = 0; i < 37; i++) {
        c.fillStyle = i % 6 ? '#68adcb' : ivory
        c.fillRect(x + 10, -453 + i * 12, 149, 6)
      }
    }
    c.fillStyle = ink
    c.fillRect(-292, -541, 584, 79)
    c.fillStyle = ivory
    c.fillRect(-284, -520, 568, 12)
    for (const s of [-1, 1]) line(126 * s, -298, -48 * s, -467, 28, ink)
  } else if (scene === 'kobe') {
    const rings = [101, 78, 63, 56, 63, 83, 116, 153, 195]
    for (let i = 0; i < rings.length - 1; i++) {
      const y = -488 + i * 61
      for (let j = -3; j < 3; j++) {
        line((rings[i] * j) / 3, y, (rings[i + 1] * (j + 1)) / 3, y + 61, 12, '#b11737')
        line((rings[i] * (j + 1)) / 3, y, (rings[i + 1] * j) / 3, y + 61, 9, red)
      }
    }
    c.fillStyle = red
    c.fillRect(-106, -623, 212, 142)
    c.fillStyle = ivory
    for (let i = 0; i < 4; i++) c.fillRect(-100, -607 + i * 32, 200, 17)
  } else if (scene === 'torii') {
    for (const s of [-1, 1]) {
      line(s * 205, 0, s * 180, -443, 64, red)
      line(s * 271, 0, s * 266, -218, 24, red)
      line(s * 149, -174, s * 314, -174, 31, red)
    }
    c.fillStyle = red
    c.fillRect(-306, -350, 612, 39)
    c.fillRect(-33, -451, 66, 112)
    c.fillRect(-337, -478, 674, 55)
    c.fillStyle = ink
    c.beginPath()
    c.moveTo(-405, -529)
    c.quadraticCurveTo(0, -470, 405, -529)
    c.lineTo(367, -469)
    c.quadraticCurveTo(0, -431, -367, -469)
    c.fill()
  } else if (scene === 'sails') {
    for (const [x, h] of [[-372, 201], [287, 276], [-28, 540]]) {
      line(x, 0, x, -h, 8, ink)
      for (const s of [-1, 1]) {
        c.fillStyle = s < 0 ? ivory : red
        c.beginPath()
        c.moveTo(x + s * 9, -h * (s < 0 ? 1 : 0.76))
        c.quadraticCurveTo(x + s * h * 0.29, -h * 0.49, x + s * h * 0.38, -h * 0.13)
        c.lineTo(x + s * 9, -h * 0.09)
        c.fill()
      }
      line(x - h * 0.41, -14, x + h * 0.41, -14, 27, ivory)
    }
  } else {
    for (const x of [-211, 413]) {
      c.fillStyle = ivory
      c.fillRect(x - 20, -489, 40, 489)
      for (const d of [-1, 1]) {
        c.beginPath()
        c.moveTo(x, -461)
        const drop = x < 0 && d === -1 ? 340 : 259
        for (let i = 1; i <= 12; i++) {
          const y = -461 + drop * (1 - (1 - i / 12) ** 2)
          c.lineTo(x + i * 26 * d, y)
          c.fillRect(x + i * 26 * d, y, 4, -127 - y)
        }
        c.strokeStyle = ivory
        c.lineWidth = 10
        c.stroke()
      }
    }
    line(-546, -121, 520, -121, 30, ivory)
    c.fillStyle = ink
    c.beginPath()
    c.moveTo(-882, 0)
    c.quadraticCurveTo(-555, -372, -338, 0)
    c.fill()
  }
  c.restore()
}

function paint(c: Context, index: number) {
  const [, title, line, english, scene, [sky, mid, sun, ink]] = roll[index]
  const rng = random(526 + index)
  c.save()
  const gradient = c.createLinearGradient(0, 0, 0, 910)
  gradient.addColorStop(0, sky)
  gradient.addColorStop(0.62, mid)
  gradient.addColorStop(1, '#ffbc87')
  c.fillStyle = gradient
  c.fillRect(0, 0, 1920, 1080)
  c.fillStyle = sun
  c.beginPath()
  c.arc(1420, 438, 329, 0, 2 * Math.PI)
  c.fill()
  landscape(c, scene, ink, rng)
  landmark(c, scene, ink)
  // Mirror the finished skyline once, then break it up with flecks of light.
  c.fillStyle = ink
  c.fillRect(0, 850, 1920, 230)
  c.save()
  c.translate(0, 850)
  c.scale(1, -0.55)
  c.globalAlpha = 0.47
  c.drawImage(c.canvas, 0, 430, 1920, 420, 0, -420, 1920, 420)
  c.restore()
  for (let i = 0; i < 256; i++) {
    const x = rng() * 1920
    c.fillStyle = Math.abs(x - 1410) < 300 && i % 3 ? sun + 'b0' : '#ffecc34f'
    c.fillRect(x, 854 + rng() * 228, 10 + rng() * 99, 2 + rng() * 6)
  }
  if (scene === 'osaka' || scene === 'himeji') {
    c.fillStyle = scene === 'osaka' ? '#fffffff0' : '#ffccdd'
    for (let i = 0; i < 230; i++) {
      const x = rng() * 1920,
        y = rng() * 1060
      if (x < 1000 && y > 110 && y < 700) continue
      c.beginPath()
      c.ellipse(x, y, rng() * 7, scene === 'osaka' ? 4 : 12, i, 0, 2 * Math.PI)
      c.fill()
    }
  }
  if (notices.has(scene)) {
    label(c, title, 114, 314, 194, '#ffffff', 800, 'left', 895)
    label(c, line, 119, 503, 95, '#ffffff', 650, 'left', 895)
    label(c, english, 120, 621, 54, '#ffffff', 500, 'left', 925)
  } else {
    label(c, line, 126, 204, 79, '#ffebc2')
    c.fillStyle = '#fffef0'
    c.textBaseline = 'middle'
    c.font = '700 280px "Yu Mincho","Noto Serif JP","MS PMincho",serif'
    c.fillText(title, 105, 437, 860)
    label(c, english, 126, 654, 72, '#fffef0', 600)
  }
  c.restore()
}

export function grandVision(g: T.Group): (seconds: number) => void {
  // Begin on the first full-brightness travel frame at the walk's 18:18 start.
  let current = 1
  const map = canvas(1920, 1080, (c) => paint(c, current))
  const display = new T.MeshBasicMaterial({ map, toneMapped: false })
  display.name = 'Midosuji Grand Vision'
  const black = new T.MeshBasicMaterial({ color: 0, toneMapped: false })
  const b = new Batch(g)
  b.wall(0, 0, 0.004, 4.8, 2.7, 0, display)
  for (const d of [-1, 1]) b.wall(0, d * 1.395, 0.004, 4.8, 0.09, 0, black)
  b.finish()

  return (seconds) => {
    if (localMinutes(seconds) < 6 * 60) {
      display.color.setScalar(0)
      return
    }
    let elapsed = T.MathUtils.euclideanModulo(seconds + roll[0][0] + fade, period)
    let next = 0
    while (elapsed >= roll[next][0]) {
      elapsed -= roll[next][0]
      next++
    }
    if (next !== current) {
      current = next
      paint(map.image.getContext('2d')!, next)
      map.needsUpdate = true
    }
    display.color.setScalar(Math.min(1, elapsed / fade, (roll[next][0] - elapsed) / fade))
  }
}
