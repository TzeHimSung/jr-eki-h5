import * as T from 'three'
import { Batch, canvas, label, steel, glow, solid } from '../../core/art.ts'
import type { gates } from './layout.ts'
import { clockText, localMinutes, tracks, trainState } from './rail.ts'

export type TicketLine = (typeof gates)[number]
type Ink = CanvasRenderingContext2D
const black = '#17191e'
const yellow = '#ffdd26'
const white = '#fffffb'

// Public side: train pictogram. Paid side: yellow exit with the destinations
// on the traveller's left and right, not on the drawing's west and east.
export const onward: Record<string, [string, string, string, string]> = {
  中央口: ['中央北口　LUCUA', 'Central North Gate', '中央南口　阪神電車', 'Central South Gate / Hanshin'],
  御堂筋口: ['阪急電車　御堂筋線', 'Hankyu / Midosuji Line', '阪神電車　谷町線', 'Hanshin / Tanimachi Line'],
  桜橋口: ['中央南口', 'Central South Gate', '四つ橋線　北新地駅', 'Yotsubashi Line / Kitashinchi'],
  南口: ['御堂筋南口', 'Midosuji South Gate', '大阪シティバス', 'Osaka City Bus'],
  エキマルシェ大阪口: ['桜橋口', 'Sakurabashi Gate', 'JR 高速バス', 'Expressway Buses'],
  連絡橋口: ['南ゲート広場', 'South Gate Plaza', 'LUCUA　アトリウム広場', 'LUCUA / Atrium Plaza'],
  西口: ['JPタワー大阪', 'JP Tower Osaka', 'イノゲート大阪', 'Inogate Osaka'],
  うめきた地下口: [
    'グラングリーン大阪',
    'Grand Green Osaka',
    'うめきたグリーンプレイス',
    'Umekita Green Place',
  ],
}

function trainMark(c: Ink, x: number, y: number) {
  c.save()
  c.translate(x, y)
  c.fillStyle = white
  c.beginPath()
  c.roundRect(-73, -72, 146, 144, 14)
  c.fill()
  c.fillStyle = black
  c.beginPath()
  c.roundRect(-45, -57, 90, 92, 16)
  c.fill()
  c.strokeStyle = black
  c.lineWidth = 11
  for (const d of [-1, 1]) {
    c.beginPath()
    c.moveTo(d * 19, 22)
    c.lineTo(d * 45, 57)
    c.stroke()
  }
  c.fillStyle = white
  c.fillRect(-18, -52, 36, 8)
  c.fillRect(-36, -36, 72, 39)
  for (const d of [-1, 1]) {
    c.beginPath()
    c.arc(d * 28, 19, 6, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

function entrance({ name, en }: TicketLine) {
  const central = name === '中央口',
    west = name === '西口',
    basement = name === 'うめきた地下口'
  const map = canvas(1792, 224, (c) => {
    c.fillStyle = central ? '#49423e' : black
    c.fillRect(0, 0, 1792, 224)
    if (name === '桜橋口') {
      label(c, name, 896, 56, 73, white, 650, 'center')
      label(c, en, 896, 130, 49, white, 570, 'center')
      label(c, '사쿠라바시 게이트　　樱桥口', 896, 189, 32, '#dfe4eb', 530, 'center')
      return
    }
    if (basement) {
      trainMark(c, 100, 112)
      label(c, 'JR大阪駅', 193, 39, 42, white)
      label(c, 'うめきた地下口', 191, 131, 76, white, 670, 'left', 501)
      label(c, 'Umekita Underground Gate', 194, 193, 32, white, 550, 'left', 491)
      c.fillStyle = '#edf7ff'
      c.fillRect(731, 0, 1061, 224)
      label(c, '↑ 21–24', 778, 110, 91, '#18273c', 670, 'left', 347)
      label(c, 'おおさか東線', 1177, 52, 47, '#153846')
      label(c, '関西空港・和歌山方面', 1179, 115, 45, '#153846', 640, 'left', 574)
      label(c, 'Osaka Higashi Line / Kansai-airport', 1180, 176, 29, '#153846', 500, 'left', 565)
      return
    }
    const long = name === 'エキマルシェ大阪口'
    const start = long ? 251 : 416
    trainMark(c, start, 112)
    const main = central || west ? 'JR大阪駅　' + name : 'JR線のりば（' + name + '）'
    const sub = central
      ? 'JR Osaka Sta. (Central Gate)'
      : west
        ? 'JR Osaka Station West Gate'
        : 'JR Lines (' + en + ')'
    label(c, main, start + 118, 76, 82, white, 660, 'left', long ? 1310 : 1030)
    label(c, sub, start + 120, 165, 55, white, 550, 'left', long ? 1310 : 1030)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}
function exit({ name, en }: TicketLine) {
  const map = canvas(2048, 216, (c) => {
    const [left, englishLeft, right, englishRight] = onward[name]
    c.fillStyle = yellow
    c.fillRect(0, 0, 2048, 216)
    for (const edge of [626, 1422]) {
      c.fillStyle = '#b29d28'
      c.fillRect(edge, 18, 2, 180)
    }
    const title = name.replace(/口$/, '出口')
    const translated = en.replace(/Gate$/, 'Exit').replace('Umekita ', 'Umekita Underground ')
    label(c, '↑', 710, 100, 145, black, 700, 'center', 127)
    label(c, title, 795, 66, 67, black, 740, 'left', 589)
    label(c, translated, 798, 156, 42, black, 600, 'left', 586)
    label(c, '←', 74, 102, 101, black, 700, 'center')
    label(c, '→', 1976, 102, 101, black, 700, 'center')
    for (const [x, jp, sub] of [
      [149, left, englishLeft],
      [1463, right, englishRight],
    ] as const) {
      label(c, jp, x, 72, 47, black, 630, 'left', 438)
      label(c, sub, x, 144, 31, black, 490, 'left', 440)
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// Each bank lists a corridor, not four arbitrary early departures from
// the entire station. All clocks and destination fields follow the trains.
const families: [number[], string][] = [
  [[1, 2], '大阪環状線'],
  [[3, 4], 'JR宝塚線'],
  [[5, 6], 'JR神戸線'],
  [[7, 8, 9, 10], 'JR京都線'],
  [[11], '北陸方面　特急'],
  [[21, 24], '関西空港・京都方面'],
  [[22, 23], 'おおさか東線'],
]
function serviceBoard(numbers: number[], title: string) {
  const lines = tracks.filter((t) => numbers.includes(t.number))
  const map = canvas(1024, 352, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = 'JR departures'
  let until = -1
  function update(time: number) {
    if (time < until) return
    const rows = lines
      .map((t) => ({ t, departure: trainState(t, time).departure }))
      .sort((a, b) => a.departure - b.departure)
    until = rows[0].departure
    c.clearRect(0, 0, 1024, 352)
    c.fillStyle = '#080c0e'
    c.fillRect(0, 0, 1024, 352)
    c.fillStyle = '#24282b'
    c.fillRect(0, 0, 1024, 65)
    c.fillStyle = '#' + lines[0].color.toString(16).padStart(6, '0')
    c.fillRect(0, 0, 18, 65)
    label(c, title, 42, 31, 43, white, 620, 'left', 452)
    label(c, '種別　　　 時刻　　　 行先　　　 のりば', 1001, 33, 26, '#dddddd', 500, 'right', 492)
    for (const [i, { t, departure }] of rows.entries()) {
      const h = 72 + i * 69
      c.fillStyle = i % 2 ? '#0f171b' : '#11181a'
      c.fillRect(0, h, 1024, 63)
      const limited = t.service.startsWith('特急')
      label(
        c,
        t.service,
        24,
        h + 30,
        45,
        limited ? '#ff755b' : t.service === '普通' ? '#82ddbc' : '#ffa653',
        600,
        'left',
        272,
      )
      label(c, clockText(departure), 312, h + 30, 53, '#ffe0a9', 600, 'left', 175)
      label(c, t.destination, 502, h + 30, 46, '#edfff6', 640, 'left', 383)
      label(c, String(t.number), 956, h + 30, 53, '#fcfcf2', 650, 'center')
    }
    map.needsUpdate = true
  }
  update(0)
  return { material, update }
}
export function departureClock() {
  const map = canvas(256, 256, () => {}),
    c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  let last = -1
  function update(time: number) {
    const minute = localMinutes(time)
    if (last === minute) return
    last = minute
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = '#13191a'
    c.fillRect(0, 0, 256, 256)
    c.save()
    c.translate(128, 128)
    c.fillStyle = '#142b1a'
    c.beginPath()
    c.arc(0, 0, 115, 0, Math.PI * 2)
    c.fill()
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30
      c.fillStyle = i % 5 ? '#628749' : '#c3ff77'
      c.fillRect(110 * Math.sin(a) - 1, -110 * Math.cos(a) - 1, 3, 3)
      if (!(i % 5))
        label(c, String(i / 5 || 12), 91 * Math.sin(a), -91 * Math.cos(a), 24, '#b9fc78', 620, 'center')
    }
    for (const [step, period, length, width] of [
      [minute, 720, 56, 10],
      [minute, 60, 80, 6],
    ]) {
      c.save()
      c.rotate((Math.PI * 2 * step) / period)
      c.fillStyle = '#c6ff80'
      c.fillRect(-width / 2, -length, width, length + 9)
      c.restore()
    }
    c.restore()
    map.needsUpdate = true
  }
  update(0)
  return { material, update }
}

// The bridge joists carry lights below the continuous structural ceiling.
// Hangers and partition returns must reach the sheet even between joists.
export function gateCeiling({ name, y }: TicketLine) {
  return name === '桜橋口' ? 2.814 : y === 12 ? 5.346 : y === -6 ? 4.29 : 4.005
}
export function jrWaymarks() {
  const boards = families.map(([tracks, title]) => serviceBoard(tracks, title))
  const clock = departureClock()
  function place(b: Batch, g: TicketLine) {
    const { sign, y, name } = g
    const short = name === '桜橋口'
    const umekita = y === -6,
      bridge = y === 12,
      central = name === '中央口',
      south = name === '南口'
    const top = y + gateCeiling(g)
    function suspend(x: number, from: number, z: number) {
      b.block(x, (top + from) * 0.5, z, 0.066, top - from, 0.071, 0x4c5051, steel)
      b.block(x, top - 0.019, z, 0.214, 0.044, 0.219, 0x7a7976, steel)
    }
    const beam = short ? 2.467 : bridge ? 3.47 : central ? 3.53 : south ? 3.03 : 3.22
    const height = short ? 0.637 : central ? 0.806 : south ? 0.742 : 0.968
    const width = short ? 6.17 : central ? 12.44 : umekita ? 11.32 : 8.69
    const service = entrance(g)
    const outside = (sign * Math.PI) / 2
    const metal = short || umekita ? 0x25262a : central ? 0x6f5948 : 0xc4c2b7
    const rear = exit(g)
    const raised = short || central || umekita
    b.block(0, y + beam, 0, 0.51, height + 0.047, raised ? 13.92 : width + 0.22, metal, steel)
    // A thin enamel surround and two short suspension clevises.
    for (const d of [-1, 1]) {
      suspend(0, y + beam + height * 0.5, d * width * 0.395)
      b.block(sign * 0.257, y + beam + d * height * 0.5, 0, 0.058, 0.036, width + 0.06, 0x242629, steel)
      b.block(0, y + beam, (d * (width + 0.04)) / 2, 0.56, height + 0.072, 0.035, 0x26292b, steel)
    }
    const printWidth = Math.min(width, (height - 0.013) * 8.76)
    if (printWidth < width)
      b.block(
        sign * 0.265,
        y + beam,
        0,
        width,
        height - 0.013,
        0.01,
        central ? 0x514d47 : 0x23262a,
        solid,
        outside,
      )
    b.wall(sign * 0.276, y + beam, 0, printWidth, height - 0.013, outside, service)
    b.wall(-sign * 0.264, y + beam, 0, Math.min(width, 9.81), height - 0.013, -outside, rear)
    const centralArray = central || bridge || name === '御堂筋口' || name === '西口'
    if (!centralArray && !short && !umekita) return []
    // The two small faces at Sakurabashi share the low lintel below M2.
    const indices = short ? [0, 2] : umekita ? [5, 6] : [0, 1, 2, 3, 4]
    const parts = indices.map((index) => boards[index])
    const h = short ? 0.624 : umekita ? 0.756 : 0.817
    const w = short ? 2.99 : umekita ? 2.6 : 2.38
    const cx = short ? 0 : -sign * (bridge ? 5.45 : umekita ? 4.82 : 4.05)
    const cy = y + (short ? 2.467 : bridge ? 3.39 : 2.866)
    const clockWidth = h + 0.06
    const run = indices.length * (w + 0.07) + (short ? 0 : clockWidth)
    const offset = short ? 3.17 : 0
    // The board back is the first thing an alighting passenger sees.
    if (!short) {
      const span = Math.min(run - 0.16, h * 10.4)
      b.wall(cx - sign * 0.228, cy, 0, span, h, -outside, rear)
    }
    let cursor = -run * 0.5 - offset
    for (const [i, board] of parts.entries()) {
      if (i === Math.floor(indices.length / 2)) {
        if (short) cursor += offset * 2
        else {
          const z = -sign * (cursor + clockWidth * 0.5)
          b.block(cx, cy, z, 0.41, h + 0.074, clockWidth, 0x171b1e)
          const dial = new T.Mesh(new T.PlaneGeometry(h, h), clock.material)
          dial.name = 'JR departures clock'
          dial.position.set(cx + sign * 0.211, cy, z)
          dial.rotation.y = outside
          b.parent.add(dial)
          cursor += clockWidth
        }
      }
      const cz = -sign * (cursor + (w + 0.07) / 2)
      b.block(cx, cy, cz, short ? 0.51 : 0.4, h + 0.072, w + 0.07, 0x141819)
      b.wall(cx + sign * (short ? 0.268 : 0.208), cy, cz, w, h, outside, board.material)
      b.block(cx + sign * 0.186, cy - h * 0.5 - 0.025, cz, 0.03, 0.012, w, 0x454747, steel)
      if (!short) {
        suspend(cx, cy + h * 0.5, cz)
        if (Math.abs(cz) > h * 5.2) {
          for (let k = -4; k <= 4; k++)
            b.block(cx - sign * 0.205, cy + 0.21, cz + 0.097 * k, 0.024, 0.056, 0.022, 0x474b4c)
          b.block(cx - sign * 0.209, cy - 0.28, cz + 0.356, 0.015, 0.011, 0.024, 0x56cd97, glow)
        }
      }
      cursor += w + 0.07
    }
    return parts
  }
  return { place, clock }
}
