import { font, label } from '../../../core/canvas.ts'
import { displayEnglish, platformRows, trackOnLeft, type PlatformRow } from './platformDepartures.ts'
import { clockText, tracks, type ScheduledTrip, type Track } from './rail.ts'
import { resolveTrainSigns } from './trainSigns.ts'
import { JR, JR_LINES, type JrLineCode } from '../signage/palette.ts'

export type BoardFace = { track: number; face: number; time: number }
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
const amber = JR.led.rapid,
  green = JR.led.local,
  white = '#fbfbef'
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
    '特急はるか・くろしお',
    'HARUKA  /  KUROSHIO',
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
  badge('O', x, 11, 39, JR_LINES.O.bg)
  label(c, t.line + (inner ? '（内回り）' : '（外回り）'), x + 47, 21, 22, white, 690, 'left', 148)
  label(c, 'Osaka Loop Line', x + 47, 43, 18, white, 660, 'left', 148)
  const start = x + 204
  if (inner) {
    const codes: JrLineCode[] = ['P', 'Q', 'R', 'S']
    for (const [i, code] of codes.entries()) badge(code, x + i * 26, 56, 23, JR_LINES[code].bg)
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
      const lineSpec = JR_LINES[code as JrLineCode]
      c.fillStyle = lineSpec ? lineSpec.bg : '#0072bc'
      c.fillRect(x, 18, 54, 55)
      label(c, code, x + 27, 46, 43, lineSpec ? lineSpec.fg : white, 780, 'center')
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

function service(trip: ScheduledTrip, en: boolean) {
  return en ? trip.serviceEn : trip.service
}

function position(t: Track, trip: ScheduledTrip, en: boolean) {
  if (trip.kind === 'express') {
    return en ? trip.trainNameEn : trip.trainName
  }
  const color = t.stock === 'east' && !en ? '白' : ''
  return color + trip.boardingMark + trip.boardingFirst + '～' + (trip.boardingFirst + trip.cars - 1)
}

function lamps(c: Context, n: number, row: PlatformRow, face: number, y: number, h: number, en: boolean) {
  const { track: t, trip, departure, state } = row
  const warn = state === 'arriving'
  const express = trip.kind === 'express'
  const plan = resolveTrainSigns(trip)
  const accent = plan.boardLedColor
  const put = (text: string, x: number, w: number, color: string, scale = 0.788) =>
    label(c, text, x, y, h * scale, color, 560, 'center', w)
  const approaching = en
    ? 'Train Approaching'
    : express
      ? '列車がまいります'
      : '電車がまいります'
  if (n <= 2) {
    const [[type], [slot], [clock], [target]] = loopColumns
    const svcText = service(trip, en)
    if (plan.boardLedSplitColor) {
      const grad = c.createLinearGradient(type - 105, 0, type + 105, 0)
      grad.addColorStop(0, plan.boardLedColor)
      grad.addColorStop(0.45, plan.boardLedColor)
      grad.addColorStop(0.55, plan.boardLedSplitColor)
      grad.addColorStop(1, plan.boardLedSplitColor)
      c.fillStyle = grad
      c.font = `560 ${h * (en ? 0.62 : 0.72)}px ${font}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(svcText, type, y, 210)
    } else {
      put(svcText, type, 210, accent, en ? 0.62 : 0.72)
    }
    if (warn) put(approaching, slot, 249, amber, en ? 0.56 : 0.66)
    else put(position(t, trip, en), slot, 204, green)
    put(clockText(departure), clock, 171, amber)
    put(en ? trip.english : trip.destination, target, 375, green, en ? 0.598 : 0.788)
    return
  }
  if (n >= 3 && n <= 11) {
    const left = trackOnLeft(t, face)
    put(left ? '←' : '→', left ? 33 : 1247, 57, amber)
  }
  put(service(trip, en), 151, 178, accent)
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
  } else put(position(t, trip, en), 429, 331, express ? amber : green)
  put(clockText(departure), 699, 176, amber)
  const via = en ? trip.viaEn : trip.via
  if (via) label(c, via, 879, y, h * 0.43, green, 550, 'center', 127)
  const dest = en ? trip.english : trip.destination
  put(dest, via ? 1071 : 952, via ? 238 : 298, green)
}

export function boardSize(n: number) {
  const underground = n > 20
  const loop = n <= 2
  const w = underground ? 960 : 1280
  const { h, start, end, inset, gap, pitch, line } = loop
    ? { h: 576, start: 136, end: 561, inset: 37, gap: 10, pitch: 3, line: 0.85 }
    : { h: 512, start: 145, end: 495, inset: 11, gap: 2, pitch: 4, line: 1.12 }
  return { w, h, underground, loop, start, end, inset, gap, pitch, line }
}
export function paintPlatform(c: Context, { track: n, face, time }: BoardFace) {
  const { w, h, underground, loop, start, end, inset, gap, pitch, line } = boardSize(n)
  const t = tracks.find((track) => track.number === n)!
  const rows = platformRows(n, time),
    en = displayEnglish(n, time)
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
}
