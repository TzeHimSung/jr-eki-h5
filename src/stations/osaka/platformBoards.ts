import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvas, label, steel } from '../../core/art.ts'
import { departureClock } from './jrWaymarks.ts'
import { loopClock, loopRack } from './loopSigns.ts'
import { boarding, displayEnglish, platformRows, trackOnLeft } from './platformDepartures.ts'
import { clockText, platformAt, tracks, type Platform, type Track } from './rail.ts'
import type { Bay } from './platformRoof.ts'

type Context = CanvasRenderingContext2D
type Row = ReturnType<typeof platformRows>[number]
const amber = '#ffb76d',
  green = '#a9dd76',
  red = '#ff7063',
  white = '#fbfbef'
const casing = 0x222428,
  hanger = 0x52595a
const curve = new RoundedBoxGeometry(2.128, 1.164, 0.227, 2, 0.112)
const headings: Record<number, [string, string, string, string, string]> = {
  3: [
    'G',
    'JR宝塚線',
    'JR Takarazuka Line',
    '宝塚・三田・城崎温泉  方面',
    'for Takarazuka, Sanda, Kinosakionsen',
  ],
  5: ['A', 'JR神戸線', 'JR Kobe Line', '三ノ宮・西明石・姫路  方面', 'for Sannomiya, Nishi-Akashi, Himeji'],
  7: ['A', 'JR京都線', 'JR Kyoto Line', '新大阪・高槻・京都  方面', 'for Shin-Osaka, Takatsuki, Kyoto'],
  9: [
    'A',
    'JR京都線',
    'JR Kyoto Line',
    '新大阪・高槻・京都・東海  方面',
    'for Shin-Osaka, Takatsuki, Kyoto, Tokai',
  ],
  11: [
    '',
    '特急サンダーバード',
    'THUNDERBIRD',
    '敦賀・福井・金沢・富山  方面',
    'for Tsuruga, Fukui, Kanazawa, Toyama',
  ],
  21: [
    '',
    '関空特急はるか',
    'HARUKA',
    '関西空港  ／  和歌山・白浜  方面',
    'for Kansai-airport, Wakayama, Shirahama',
  ],
  22: [
    'F',
    'おおさか東線',
    'Osaka Higashi Line',
    '新大阪・放出・久宝寺  方面',
    'for Shin-Osaka, Hanaten, Kyuhoji',
  ],
  24: ['', '特急はるか・くろしお', 'HARUKA  /  KUROSHIO', '新大阪・京都  方面', 'for Shin-Osaka, Kyoto'],
}
const notices: Record<number, [string, string]> = {
  3: ['宝塚・三田方面は JR宝塚線をご利用ください', 'JR Takarazuka Line for Takarazuka and Sanda'],
  5: ['三ノ宮・姫路方面  JR神戸線', 'JR Kobe Line for Sannomiya and Himeji'],
  7: ['7・8番のりばの電車は全て新大阪駅に停車します', 'All trains from tracks 7 and 8 stop at Shin-Osaka.'],
  9: ['新大阪で新幹線にお乗り換えください', 'Change at Shin-Osaka for the Shinkansen.'],
  11: ['北陸新幹線へは敦賀駅でお乗り換えください', 'Change at Tsuruga for the Hokuriku Shinkansen.'],
}

const loopColumns = [
  [146, '種　別', 'Type'],
  [362, '乗 車 位 置', 'Boarding Position'],
  [585, '時　刻', 'Departure Time'],
  [872, '行　先', 'Destination'],
  [1150, '遅　れ', 'Delay'],
] as const

function airport(c: Context, x: number) {
  c.fillStyle = white
  c.beginPath()
  c.roundRect(x, 10, 34, 34, 5)
  c.fill()
  c.fillStyle = '#1b1b20'
  c.beginPath()
  c.moveTo(x + 17, 13)
  for (const [u, v] of [
    [19, 16],
    [19, 23],
    [30, 30],
    [30, 33],
    [19, 29],
    [19, 35],
    [22, 38],
    [22, 40],
    [17, 39],
    [12, 40],
    [12, 38],
    [15, 35],
    [15, 29],
    [4, 33],
    [4, 30],
    [15, 23],
    [15, 16],
  ])
    c.lineTo(x + u, v)
  c.closePath()
  c.fill()
}

function loopHeader(c: Context, t: Track, face: number) {
  const left = trackOnLeft(t, face)
  const inner = t.number === 1
  const x = inner ? (left ? 136 : 44) : 289
  c.fillStyle = '#27272c'
  c.fillRect(0, 0, 1280, 85)
  label(c, String(t.number), left ? 68 : 1212, 41, 84, white, 610, 'center')
  const badge = (code: string, u: number, y: number, size: number, fill: string) => {
    c.fillStyle = fill
    c.fillRect(u, y, size, size)
    label(c, code, u + size / 2, y + size / 2, size * 0.84, code === 'R' ? '#171210' : white, 740, 'center')
  }
  badge('O', x, 11, 39, '#c52a31')
  label(c, t.line + (inner ? '（内回り）' : '（外回り）'), x + 47, 21, 22, white, 690, 'left', 148)
  label(c, 'Osaka Loop Line', x + 47, 43, 18, white, 660, 'left', 148)
  const start = x + 204
  if (inner) {
    const colors = ['#17468c', '#1a9c7c', '#f59a31', '#243a6e']
    for (const [i, color] of colors.entries()) badge('PQRS'[i], x + i * 26, 56, 23, color)
    label(c, '西九条・新今宮・天王寺・ユニバーサルシティ・奈良・', start, 28, 33, white, 670, 'left', 549)
    airport(c, start + 551)
    label(c, '関西空港・和歌山 方面', start + 590, 28, 33, white, 670, 'left', 275)
    label(
      c,
      'for Nishikujō, Shin-Imamiya, Tennōji, Universal-city, Nara, Kansai-airport, Wakayama',
      start,
      63,
      28,
      white,
      570,
      'left',
      865,
    )
  } else {
    label(c, '京橋・鶴橋  方面', start, 28, 33, white, 670)
    label(c, 'for Kyobashi, Tsuruhashi', start, 63, 28, white, 570)
  }
  c.fillStyle = '#18191f'
  c.fillRect(0, 85, 1280, 48)
  for (const [u, jp, en] of loopColumns) {
    label(c, jp, u, 97, 23, white, 680, 'center')
    label(c, en, u, 120, 19, '#f1ede5', 640, 'center')
  }
}

function header(c: Context, n: number, face: number, t: Track, time: number) {
  if (n <= 2) return loopHeader(c, t, face)
  const combined = n >= 3 && n <= 9
  const inner = n === 22 || n === 23
  const left = trackOnLeft(t, face)
  const num = (x: number, k: number) => label(c, String(k), x, 49, 80, white, 650, 'center', 116)
  if (combined) {
    num(67, face > 0 ? n : n + 1)
    num(1213, face > 0 ? n + 1 : n)
  } else num(left ? 67 : 1213, n)
  const shared = n === 3 || n === 5
  const mid = inner ? (left ? 475 : 805) : 640
  // The Takarazuka and Kobe corridors share both westbound islands.
  for (const route of shared ? [5, 3] : [n === 23 ? 22 : n]) {
    const [code, line, english, to, direction] = headings[route]
    const x = shared ? (route === 5 ? 135 : 648) : mid - (inner ? 316 : 415)
    if (code) {
      c.fillStyle = code === 'G' ? '#f6cd36' : '#1569a4'
      c.fillRect(x, 18, 54, 55)
      label(c, code, x + 27, 46, 43, code === 'G' ? '#151515' : white, 750, 'center')
    }
    const start = x + (code ? 69 : 0)
    const column = shared ? 125 : inner ? 169 : 252
    label(c, line, start, 32, 33, white, 630, 'left', column)
    label(c, english, start, 65, 24, white, 530, 'left', column)
    const target = x + (shared ? 205 : inner ? 249 : 345)
    const width = shared ? 282 : inner ? 397 : 528
    label(c, to, target, 30, 34, white, 640, 'left', width)
    label(c, direction, target, 65, 23, '#f0eee8', 520, 'left', width)
  }
  if (inner) {
    // The clock is built into the Higashi half only, towards the joint.
    label(c, clockText(time), left ? 1001 : 279, 47, 77, '#e8ecff', 700, 'center', 244)
  }
  for (const [u, jp, en] of [
    [151, '種　別', 'Type'],
    [434, '列車名／乗車位置', 'Train Name / Boarding Position'],
    [699, '時　刻', 'Departure Time'],
    [958, '行　先', 'Destination'],
    [1157, '遅　れ', 'Delay'],
  ] as const) {
    label(c, jp, u, 101, 23, '#ebe9dd', 540, 'center', 237)
    label(c, en, u, 125, 17, '#cbcbd0', 550, 'center', 245)
  }
}

function service(t: Track, en: boolean) {
  if (t.doors.length === 2) return en ? 'Ltd. Exp.' : '特急'
  if (!en) return t.service
  if (t.service === '普通') return 'Local'
  if (t.service === '新快速') return 'Special Rapid'
  return t.number === 4 ? 'Tambaji Rapid' : 'Rapid'
}
function position(t: Track, en: boolean) {
  if (t.doors.length === 2) {
    if (!en) return t.service.replace('特急', '')
    return t.number === 11 ? 'Thunderbird' : t.number === 3 ? 'Kounotori' : 'Haruka'
  }
  const { mark, first } = boarding(t)
  const color = t.stock === 'east' && !en ? '白' : ''
  return color + mark + first + '～' + (first + t.cars - 1)
}

function lamps(c: Context, n: number, row: Row, face: number, y: number, h: number, en: boolean) {
  const { track: t, departure, state } = row
  const warn = state === 'arriving'
  const accent = t.doors.length === 2 || t.service === '新快速' ? red : t.service === '普通' ? green : amber
  const put = (text: string, x: number, w: number, color: string, scale = 0.788) =>
    label(c, text, x, y, h * scale, color, 560, 'center', w)
  const approaching = en
    ? 'Train Approaching'
    : t.doors.length === 2
      ? '列車がまいります'
      : '電車がまいります'
  if (n <= 2) {
    const [[type], [slot], [clock], [target]] = loopColumns
    put(service(t, en), type, 151, accent)
    if (warn) put(approaching, slot, 249, amber, en ? 0.56 : 0.66)
    else put(position(t, en), slot, 204, green)
    put(clockText(departure), clock, 171, amber)
    put(en ? t.english : t.destination, target, 375, green, en ? 0.598 : 0.788)
    return
  }
  if (n >= 3 && n <= 11) {
    const left = trackOnLeft(t, face)
    put(left ? '←' : '→', left ? 33 : 1247, 57, amber)
  }
  put(service(t, en), 151, 178, accent)
  if (warn || state === 'here' || state === 'other') {
    const other = state === 'other'
    const word = other
      ? en
        ? 'Track ' + t.number
        : t.number + '番のりば'
      : warn
        ? approaching
        : en
          ? 'This Train'
          : '停車中'
    c.fillStyle = other ? '#342820' : amber
    c.strokeStyle = amber
    c.lineWidth = 3
    c.fillRect(257, y - h * 0.416, 342, h * 0.832)
    c.strokeRect(257, y - h * 0.416, 342, h * 0.832)
    put(word, 428, 326, other ? amber : '#251917')
  } else put(position(t, en), 429, 331, t.doors.length === 2 ? amber : green)
  put(clockText(departure), 699, 176, amber)
  const via = n === 11 ? (en ? 'via Kosei' : '湖西経由') : null
  if (via) label(c, via, 879, y, h * 0.43, green, 550, 'center', 127)
  const dest = en ? t.english : t.destination
  put(dest, via ? 1071 : 952, via ? 238 : 298, green)
}

function panel(n: number, face: number, t: Track) {
  const underground = n > 20
  const loop = n <= 2
  const w = underground ? 960 : 1280
  const { h, start, end, inset, gap, pitch, line } = loop
    ? { h: 576, start: 136, end: 561, inset: 37, gap: 10, pitch: 3, line: 0.85 }
    : { h: 512, start: 145, end: 495, inset: 11, gap: 2, pitch: 4, line: 1.12 }
  const map = canvas(w, h, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false, alphaTest: underground ? 0.41 : 0 })
  material.name = 'Platform display ' + n + ' ' + face
  function paint(time: number, rows: Row[], en: boolean) {
    c.save()
    c.clearRect(0, 0, w, h)
    c.scale(w / 1280, 1)
    c.beginPath()
    c.roundRect(0, 0, 1280, h, underground ? 45 : 0)
    c.clip()
    c.fillStyle = loop ? '#15151a' : '#1b1d20'
    c.fillRect(0, 0, 1280, h)
    header(c, n, face, t, time)
    const message = notices[n]
    const step = (end - start) / (rows.length + Number(!!message))
    const rowHeight = loop ? step - gap : step
    for (const [i, row] of rows.entries()) {
      const top = start + i * step
      c.fillStyle = loop ? '#382b24' : i % 2 ? '#171b1b' : '#202222'
      c.fillRect(inset, top, 1280 - 2 * inset, step - gap)
      lamps(c, n, row, face, top + rowHeight / 2, rowHeight, en)
    }
    if (message) {
      c.fillStyle = '#111518'
      c.fillRect(11, 495 - step, 1258, step)
      label(c, message[+en], 638, 495 - step / 2, step * 0.674, green, 555, 'center', 1191)
    }
    // Diodes have dark gaps in both directions. Keep printed labels
    // above the panel crisp at oblique platform sight lines.
    c.fillStyle = loop ? '#110a0966' : '#08100f65'
    for (let v = start - 1; v < end; v += pitch) c.fillRect(inset, v, 1280 - 2 * inset, line)
    for (let u = inset - 1; u < 1280 - inset - 2; u += pitch) c.fillRect(u, start - 1, line, end - start)
    c.restore()
    map.needsUpdate = true
  }
  return { material, paint }
}

function display(t: Track) {
  const n = t.number
  const faces = [-1, 1].map((d) => ({ d, ...panel(n, d, t) }))
  let last = '',
    sample = -1
  function update(time: number) {
    const stamp = Math.floor(time * 4)
    if (sample === stamp) return
    sample = stamp
    const en = displayEnglish(n, time)
    const rows = platformRows(n, time)
    const key = [
      en,
      n === 22 || n === 23 ? clockText(time) : '',
      ...rows.map((r) => r.track.number + ':' + r.departure + ':' + r.state),
    ].join('|')
    if (key === last) return
    last = key
    for (const face of faces) face.paint(time, rows, en)
  }
  update(0)
  return { track: t, faces, update }
}

export function platformBoards(b: Bay, p: Platform) {
  const underground = p.y < 0
  const loop = p.number === 1
  const double = underground || loop
  const panels = tracks
    .filter((t) => t.number === p.number || (double && t.number === p.number + 1))
    .map(display)
  // The eastern positions straddle different stair and lift banks;
  // leave standing room on *both* sides of the display.
  const east = loop ? [50.114, 81.2] : [57.636, p.number === 11 ? 95.12 : 115.68]
  const positions = underground
    ? [-252.33, -205.8, -173.6, -141.96]
    : [-197.5, -150.7, -80.5, -54.56, -7.72, 19.75, ...east]
  const w = underground ? 2.128 : 3.568
  const h = underground ? 1.164 : 1.377
  const y = 3.346
  const split = 0.046
  const dial = loop ? loopClock() : p.number === 3 || p.number === 7 ? departureClock() : null
  if (dial) dial.material.name = 'Platform clock'
  for (const x of positions) {
    if (x < p.from + 4 || x > p.to - 4) continue
    b.origin = platformAt(p, x)
    const bridge = x > -12 && x < 34
    if (loop && dial) {
      loopRack(b, bridge, panels, dial.material)
      continue
    }
    const roof = underground ? 4.65 : bridge ? 5.229 : 4.67
    const top = y + h / 2
    const length = underground ? 2 * w + split : w + (dial ? 0.65 : 0)
    const middle = dial ? 0.325 : 0
    b.block(0, roof - 0.064, middle, 0.122, 0.121, length, hanger, steel)
    for (const [i, board] of panels.entries()) {
      const z = underground ? (i ? -0.5 : 0.5) * (w + split) : 0
      if (underground) b.block(0, y, z, 1, 1, 1, casing, steel, Math.PI / 2, 0, 0, curve)
      else {
        b.block(0, y, z, 0.228, h, w, casing)
        for (const s of [-1, 1]) b.block(0, y + s * h * 0.494, z, 0.252, 0.041, w + 0.023, 0x4a5153, steel)
      }
      for (const s of [-1, 1]) {
        const position = z + s * w * 0.342
        b.block(0, (top + roof) / 2, position, 0.065, roof - top + 0.032, 0.073, hanger, steel)
        b.block(0, top + 0.035, position, 0.174, 0.079, 0.22, casing)
        b.block(0, y - h / 2 - 0.01, position, 0.194, 0.068, 0.148, hanger)
        for (let j = -4; j <= 4; j++)
          b.block(0, y + j * 0.054, z + s * w * 0.501, 0.139, 0.019, 0.018, 0x121619)
      }
      for (const { material, d } of board.faces)
        b.wall(d * 0.116, y, z, w - 0.047, h - 0.06, (d * Math.PI) / 2, material)
    }
    if (dial) {
      const z = w / 2 + 0.326
      b.block(0, y, z, 0.205, 0.609, 0.619, 0x272b2c)
      b.block(0, (roof + y + 0.3) / 2, z, 0.047, roof - y - 0.3, 0.064, hanger)
      for (const d of [-1, 1]) b.wall(0.104 * d, y, z, 0.565, 0.565, (d * Math.PI) / 2, dial.material)
    }
  }
  return (time: number) => {
    for (const board of panels) board.update(time)
    dial?.update(time)
  }
}
