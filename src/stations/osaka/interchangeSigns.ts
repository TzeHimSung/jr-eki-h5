import * as T from 'three'
import { canvas, label } from '../../core/art.ts'
import type { GateDesign } from './interchangeGate.ts'
import { drawArrow, drawJrMonogram, drawPictogram } from './signage/index.ts'

type Ink = CanvasRenderingContext2D
const paper = '#f4f7fa',
  black = '#14191f',
  metro = '#0f2461',
  jr = '#0072bc'
const gateNames: Record<string, string> = {
  北改札: 'Kita',
  中北東改札: 'Naka-kita-higashi',
  中北西改札: 'Naka-kita-nishi',
  中南改札: 'Naka-minami',
  南改札: 'Minami',
  北東改札: 'Kita-higashi',
  北西改札: 'Kita-nishi',
  中東改札: 'Naka-higashi',
  中西改札: 'Naka-nishi',
  中改札: 'Naka',
  東口: 'East',
  西口: 'West',
  百貨店口: 'Department Store',
  東改札口: 'East',
  西改札口: 'West',
}
const lines = {
  M16: 'Midosuji Line',
  T20: 'Tanimachi Line',
  Y11: 'Yotsubashi Line',
  HS01: 'Hanshin Railway',
  'JR-H44': 'JR Tozai Line',
}
const routes = {
  M16: ['新大阪', '西中島南方', '中津', '梅田', '淀屋橋', '本町', '心斎橋', 'なんば'],
  T20: ['都島', '天神橋筋六丁目', '中崎町', '東梅田', '南森町', '天満橋', '谷町四丁目', '谷町六丁目'],
  Y11: ['西梅田', '肥後橋', '本町', '四ツ橋', 'なんば', '大国町', '花園町', '岸里'],
  HS01: ['大阪梅田', '福島', '野田', '淀川', '姫島', '千船', '杭瀬', '大物'],
  'JR-H44': ['尼崎', '加島', '御幣島', '海老江', '新福島', '北新地', '大阪天満宮', '大阪城北詰', '京橋'],
}
// Fixed directions rather than a departure board with fictitious live times.
const tracks = {
  M16: [
    ['1', 'なんば・天王寺・なかもず', 'Namba, Tennoji, Nakamozu'],
    ['2', '新大阪・箕面萱野', 'Shin-Osaka, Minoh-kayano'],
  ],
  T20: [
    ['1', '天満橋・天王寺・八尾南', 'Temmabashi, Tennoji, Yaominami'],
    ['2', '都島・大日', 'Miyakojima, Dainichi'],
  ],
  Y11: [['1·2', '本町・なんば・住之江公園', 'Hommachi, Namba, Suminoekoen']],
  HS01: [['1-4', '尼崎・甲子園・神戸三宮', 'Amagasaki, Koshien, Kobe-Sannomiya']],
  'JR-H44': [
    ['1', '尼崎・宝塚・三ノ宮', 'Amagasaki, Takarazuka, Sannomiya'],
    ['2', '京橋・四条畷・松井山手', 'Kyobashi, Shijonawate, Matsuiyamate'],
  ],
}

function rect(c: Ink, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function disc(c: Ink, x: number, y: number, r: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
function train(c: Ink, x: number, y: number, ink: string, bg: string) {
  drawPictogram(c, x + 45, y + 48, 92, 'train', ink, bg)
}
function header(c: Ink, s: GateDesign) {
  const gate = gateNames[s.exit] + ' Gate',
    line = lines[s.code]
  if (s.code === 'JR-H44') {
    rect(c, 0, 0, 1280, 160, '#101115')
    train(c, 32, 25, paper, black)
    label(c, 'JR' + s.name + '駅（' + s.exit + '）', 158, 54, 67, paper, 700, 'left', 728)
    label(c, 'JR ' + s.en + ' Sta. (' + gate + ')', 158, 120, 36, paper, 540, 'left', 720)
    rect(c, 906, 19, 3, 122, '#b0b7b9')
    label(c, s.line, 928, 55, 44, paper, 600, 'left', 210)
    label(c, line, 928, 106, 26, paper, 500, 'left', 190)
    rect(c, 1142, 23, 113, 113, s.color)
    label(c, s.code, 1198, 80, 37, paper, 800, 'center', 103)
    return
  }
  if (s.code === 'HS01') {
    const east = s.exit === '東口',
      ink = east ? '#094bb1' : black
    rect(c, 0, 0, 1280, 160, east ? '#f8f4df' : paper)
    rect(c, 0, 0, 151, 160, s.color)
    train(c, 30, 10, paper, s.color)
    label(c, s.code, 75, 135, 33, paper, 670, 'center')
    label(c, s.line, 184, 61, 67, ink, 720, 'left', 294)
    label(c, line, 185, 122, 32, ink, 570, 'left', 311)
    label(c, s.name + '駅（' + s.exit + '）', 525, 61, 73, ink, 730, 'left', 737)
    label(c, s.en + ' Station (' + gate + ')', 526, 122, 35, ink, 550, 'left', 720)
    return
  }
  const north = s.code === 'M16' && s.exit === '北改札',
    ink = north ? paper : black
  rect(c, 0, 0, 1280, 160, north ? '#1b1f23' : paper)
  if (!north) rect(c, 0, 151, 1280, 9, metro)
  rect(c, 12, 15, 287, 136, metro)
  // The folded white and pale blue ribbons on the Osaka Metro sign.
  const ribbon = [
    [32, 86],
    [46, 123],
    [58, 43],
    [74, 123],
    [87, 43],
    [103, 123],
    [114, 86],
  ]
  c.lineWidth = 16
  c.lineCap = 'round'
  for (const i of [0, 2, 4, 1, 3, 5]) {
    c.strokeStyle = i % 2 === 0 ? '#acc2f9' : 'white'
    c.beginPath()
    c.moveTo(ribbon[i][0], ribbon[i][1])
    c.lineTo(ribbon[i + 1][0], ribbon[i + 1][1])
    c.stroke()
  }
  label(c, 'Osaka Metro', 128, 107, 29, 'white', 690, 'left', 159)
  label(c, s.name + '駅  ' + s.exit, 325, 53, 59, ink, 690, 'left', 562)
  label(c, s.en + ' Sta., ' + gate, 326, 110, 33, ink, 520, 'left', 555)
  rect(c, 911, 9, 109, 134, s.color)
  disc(c, 965, 56, 40, paper)
  label(c, s.code[0], 965, 57, 62, s.color, 740, 'center')
  label(c, s.code, 965, 122, 32, paper, 660, 'center')
  label(c, s.line, 1042, 53, 49, ink, 670, 'left', 223)
  label(c, line, 1042, 107, 30, ink, 510, 'left', 222)
}

const printed = new WeakMap<T.Object3D, Map<string, T.MeshBasicMaterial>>()
export function gatePrints(g: T.Group, s: GateDesign) {
  const root = g.parent ?? g
  const maps = printed.get(root) ?? new Map<string, T.MeshBasicMaterial>()
  printed.set(root, maps)
  function print(key: string, w: number, h: number, draw: (c: Ink) => void) {
    let m = maps.get(key)
    if (!m) {
      m = new T.MeshBasicMaterial({ map: canvas(w, h, draw), toneMapped: false })
      maps.set(key, m)
    }
    return m
  }
  const hanshin = s.code === 'HS01',
    west = s.code === 'JR-H44'
  const brand = hanshin ? s.color : west ? jr : metro
  const platform =
    s.code === 'T20' && s.exit.includes('東') ? 1 : s.code === 'T20' && s.exit.includes('西') ? 2 : 0
  const id = s.code + s.exit
  return {
    name: print(id, 1280, 160, (c) => header(c, s)),
    platform: () =>
      print('tracks' + s.code + platform, 864, 128, (c) => {
        const rows = tracks[s.code].filter((_, i) => !platform || i === platform - 1),
          w = 864 / rows.length
        rect(c, 0, 0, 864, 128, '#14191d')
        rows.forEach(([n, dest, en], i) => {
          const x = i * w
          rect(c, x + 8, 11, 78, 106, s.color)
          label(c, n, x + 47, 64, 66, 'white', 740, 'center', 73)
          label(c, dest + ' 方面', x + 101, 44, rows.length === 1 ? 47 : 34, paper, 680, 'left', w - 117)
          label(c, en, x + 102, 92, rows.length === 1 ? 29 : 22, '#e8edf2', 530, 'left', w - 117)
        })
      }),
    number: (n: number) =>
      print('number' + n, 116, 134, (c) => {
        rect(c, 0, 0, 116, 134, '#171c23')
        label(c, String(n), 58, 63, 96, paper, 520, 'center')
      }),
    tap: () =>
      print('tap', 512, 108, (c) => {
        rect(c, 0, 0, 512, 108, '#0c4ca3')
        c.lineWidth = 5
        c.strokeStyle = paper
        c.lineCap = 'round'
        for (let k = 0; k < 4; k++) {
          c.beginPath()
          c.arc(28, 53, 19 + k * 12, -0.674, 0.674)
          c.stroke()
        }
        label(c, 'タッチ決済', 120, 34, 44, paper, 730)
        label(c, 'Tap to ride', 124, 80, 24, paper, 550)
        drawArrow(c, 446, 54, 62, 'down', '#ffd400')
      }),
    lantern: () =>
      print('lantern', 164, 432, (c) => {
        const light = c.createLinearGradient(0, 0, 0, 432)
        light.addColorStop(0, '#e3c196')
        light.addColorStop(0.13, '#fff2d5')
        light.addColorStop(0.35, '#f3ddbc')
        light.addColorStop(0.52, '#cac2ae')
        light.addColorStop(0.79, '#f8eddb')
        light.addColorStop(1, '#ddd4bd')
        c.fillStyle = light
        c.fillRect(0, 0, 164, 432)
        for (const x of [9, 21, 143, 155]) rect(c, x, 0, 2, 432, '#5c5046')
        for (const y of [9, 33, 91, 129, 215, 221, 225, 398, 421]) rect(c, 0, y, 164, 2, '#5b534d')
      }),
    indicator: (entry: boolean) => {
      const m = print(entry ? 'go' : 'stop', 96, 100, (c) => {
        rect(c, 0, 0, 96, 100, '#0e1518')
        if (entry) {
          drawArrow(c, 48, 50, 68, 'left', '#72ff43')
        } else {
          c.strokeStyle = '#ff273b'
          c.lineWidth = 14
          c.lineCap = 'round'
          c.beginPath()
          c.moveTo(22, 24)
          c.lineTo(74, 76)
          c.moveTo(74, 24)
          c.lineTo(22, 76)
          c.stroke()
        }
      })
      m.userData.signMeta = {
        kind: entry ? 'gate-go' : 'gate-stop',
        arrows: entry ? ['left'] : [],
      }
      return m
    },
    reader: () =>
      print('pad', 112, 120, (c) => {
        rect(c, 0, 0, 112, 120, '#132143')
        disc(c, 56, 60, 46, '#47d4ff')
        disc(c, 56, 60, 39, '#1a71d1')
        label(c, 'IC', 56, 60, 44, '#f8fbfd', 800, 'center')
      }),
    decal: () =>
      print('entry' + brand, 256, 164, (c) => {
        rect(c, 0, 0, 256, 164, brand)
        c.strokeStyle = '#e7edf5'
        c.lineWidth = 3
        c.strokeRect(6, 6, 244, 152)
        label(c, hanshin ? 'タッチ決済' : 'IC専用', 22, 66, 45, paper, 700, 'left', 152)
        label(c, hanshin ? 'Tap to ride' : 'IC Card Only', 22, 120, 23, paper, 520, 'left', 150)
        drawArrow(c, 211, 82, 74, 'up', paper)
      }),
    restriction: () =>
      print('mode' + s.mode, 576, 124, (c) => {
        const out = s.mode === 'out',
          am = s.mode === 'am'
        rect(c, 0, 0, 576, 124, out ? '#242628' : metro)
        if (out) {
          disc(c, 63, 62, 44, '#ec343d')
          rect(c, 33, 55, 60, 14, 'white')
        }
        const x = out ? 339 : 288
        label(
          c,
          am ? '平日 8:00～9:00 乗車専用' : out ? '出口専用' : '乗車専用',
          x,
          43,
          53,
          paper,
          750,
          'center',
          532,
        )
        label(
          c,
          am ? 'Entrance only  8:00-9:00  Weekdays' : out ? 'Exit Only' : 'Entrance Only',
          x,
          96,
          28,
          paper,
          520,
          'center',
          523,
        )
      }),
    route: () =>
      print('route' + s.code, 768, 176, (c) => {
        const stops = routes[s.code],
          step = 636 / (stops.length - 1)
        rect(c, 0, 0, 768, 176, paper)
        rect(c, 0, 0, 768, 57, brand)
        label(c, 'きっぷうりば   Tickets', 48, 28, 35, 'white', 640)
        label(c, s.line, 719, 28, 30, 'white', 610, 'right')
        rect(c, 66, 95, 636, 11, s.color)
        stops.forEach((stop, i) => {
          const x = 66 + i * step
          disc(c, x, 100, stop === s.name ? 21 : 12, stop === s.name ? '#dd323c' : black)
          disc(c, x, 100, 7, 'white')
          label(c, stop, x, 143, 20, black, 590, 'center', step - 7)
        })
      }),
    screen: () =>
      print('ticket' + brand, 256, 174, (c) => {
        rect(c, 0, 0, 256, 174, '#ecf5ee')
        rect(c, 0, 0, 256, 38, brand)
        label(c, 'きっぷ   Tickets', 13, 19, 22, 'white', 610)
        for (const [i, t] of ['乗車券', 'ICカード', 'チャージ', 'English'].entries()) {
          const x = 8 + (i % 2) * 125,
            y = 46 + Math.floor(i / 2) * 61
          rect(c, x, y, 115, 54, ['#f9c068', '#8cdce0', '#acdda7', '#cee4f4'][i])
          label(c, t, x + 57, y + 26, 21, black, 580, 'center', 108)
        }
      }),
    pier: () =>
      print('pier' + id, 200, 522, (c) => {
        rect(c, 0, 0, 200, 522, hanshin ? '#17202a' : paper)
        if (hanshin) {
          train(c, 55, 43, paper, black)
          for (const [i, t] of [
            s.line,
            'Hanshin Railway',
            s.name + '駅',
            s.exit,
            gateNames[s.exit] + ' Gate',
          ].entries())
            label(c, t, 100, 201 + i * 51, i === 1 || i === 4 ? 21 : 35, paper, 610, 'center', 179)
          rect(c, 0, 273, 200, 6, s.color)
        } else {
          rect(c, 0, 0, 200, 128, jr)
          drawJrMonogram(c, 27, 25, 1.65, '#ffffff')
          rect(c, 35, 151, 130, 48, s.color)
          label(c, s.code, 100, 176, 28, 'white', 670, 'center')
          for (const [i, t] of [...(s.name + '駅')].entries())
            label(c, t, 100, 239 + i * 65, 58, black, 730, 'center')
          label(c, s.en, 100, 482, 27, black, 570, 'center', 181)
        }
      }),
    poster: (i: number) =>
      print('poster' + i, 240, 336, (c) => {
        const [title, sub, sky, ink] = [
          ['神戸', 'KOBE', '#14345c', '#faf1d5'],
          ['水都大阪', 'OSAKA', '#f8edd2', '#115752'],
          ['北摂', 'HOKUSETSU', '#edc876', '#55281f'],
        ][i]
        rect(c, 0, 0, 240, 336, sky)
        if (i === 0) {
          // Port Tower and the curved roofline at Meriken Park.
          for (let k = 0; k < 7; k++) {
            c.strokeStyle = k % 2 ? '#ff7354' : ink
            c.lineWidth = 3
            c.beginPath()
            c.moveTo(149 + k * 9, 250)
            c.lineTo(203 - k * 9, 112)
            c.stroke()
            c.strokeStyle = '#88cbda'
            c.beginPath()
            c.arc(4, 261, 85 + k * 7, -1.44, -0.11)
            c.stroke()
          }
          for (let k = 0; k < 5; k++) rect(c, 146, 76 + k * 8, 60, 6, k % 2 ? ink : '#ef4e3c')
          rect(c, 0, 244, 240, 10, ink)
        } else if (i === 1) {
          disc(c, 161, 153, 52, '#f0934d')
          for (let k = 0; k < 4; k++) {
            const y = 131 + 31 * k,
              w = 38 + k * 11
            rect(c, 112 - w, y, 2 * w, 32, '#fffcf1')
            c.fillStyle = ink
            c.beginPath()
            c.moveTo(95 - w, y + 7)
            c.lineTo(112, y - 27)
            c.lineTo(129 + w, y + 7)
            c.fill()
            for (let j = -2 - k; j <= 2 + k; j++) rect(c, 110 + j * 12, y + 13, 6, 14, ink)
          }
          for (let x = 0; x < 252; x += 22) disc(c, x, 258 + 14 * Math.sin(x), 26, '#4b9271')
        } else {
          // Autumn hills around the waterfall at Minoh.
          for (let k = 0; k < 5; k++) {
            c.fillStyle = ['#d88738', '#af4930', '#8a3022', '#523733', '#213e42'][k]
            c.beginPath()
            c.moveTo(0, 65 + 35 * k)
            c.lineTo(121, 175 + 32 * k)
            c.lineTo(240, 48 + 36 * k)
            c.lineTo(240, 336)
            c.lineTo(0, 336)
            c.fill()
          }
          for (let k = 0; k < 5; k++) rect(c, 105 + k * 7, 177 + Math.abs(k - 2) * 11, 6, 127, '#fbf9e2')
        }
        rect(c, 0, 267, 240, 69, i === 1 ? ink : '#143e59')
        for (let k = 0; k < 15; k++)
          rect(c, (k * 47) % 181, 274 + k * 4, 13 + k * 3, 2, i === 0 ? '#ffd192' : paper)
        label(c, title, 14, 41, 48, ink, 820)
        label(c, sub, 17, 88, 21, ink, 610)
      }),
  }
}
export type GatePrints = ReturnType<typeof gatePrints>
