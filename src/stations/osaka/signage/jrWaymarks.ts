import * as T from 'three'
import { Batch, canvas, label, steel, glow, solid } from '../../../core/art.ts'
import type { gates } from '../layout.ts'
import { clockText, localMinutes, nextDepartures, tracks } from '../rail/rail.ts'
import {
  JR,
  JR_LINES,
  drawArrow,
  drawFloorCircle,
  drawJrMonogram,
  drawLedGrid,
  drawLineBadge,
  drawOperatorBadge,
  drawPictogram,
  type JrLineCode,
  type OperatorBadgeId,
} from './index.ts'

export type TicketLine = (typeof gates)[number]
type Ink = CanvasRenderingContext2D
const black = JR.darkBg
const yellow = JR.exitBg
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

const gateExitBadges: Record<string, { floor: string; left?: OperatorBadgeId[]; right?: OperatorBadgeId[]; multi?: string }> = {
  中央口: { floor: '1F', left: ['BUS'], right: ['HS', 'M16', 'H44'], multi: '中央检票口　중앙 개찰구' },
  御堂筋口: { floor: '1F', left: ['HK', 'M16'], right: ['HS', 'T20'], multi: '御堂筋口　미도스지 출구' },
  桜橋口: { floor: '1F', right: ['Y11', 'H44'], multi: '樱桥口　사쿠라바시 게이트' },
  南口: { floor: '1F', right: ['BUS'], multi: '南口　남쪽 출구' },
  エキマルシェ大阪口: { floor: '1F', right: ['BUS'], multi: 'Eki Marché Osaka Gate' },
  連絡橋口: { floor: '3F', multi: '联络桥口　렌라쿠바시 게이트' },
  西口: { floor: '1F', multi: '西口　서쪽 출구' },
  うめきた地下口: { floor: 'B1', multi: '梅北地下口　우메키타 지하 출구' },
}

function trainMark(c: Ink, x: number, y: number) {
  c.save()
  c.fillStyle = white
  c.beginPath()
  c.roundRect(x - 72, y - 72, 144, 144, 14)
  c.fill()
  drawPictogram(c, x, y, 120, 'train', JR.exitInk, white)
  c.restore()
}

function entrance({ name, en }: TicketLine) {
  const central = name === '中央口',
    west = name === '西口',
    basement = name === 'うめきた地下口'
  const meta = gateExitBadges[name]
  const map = canvas(1792, 224, (c) => {
    // Authentic JR West matte charcoal gate fascia with subtle bronze undertone at Central Gate
    c.fillStyle = central ? '#252321' : black
    c.fillRect(0, 0, 1792, 224)
    c.fillStyle = central ? '#8c765a' : '#353a44'
    c.fillRect(0, 0, 1792, 6)
    c.fillRect(0, 218, 1792, 6)
    if (name === '桜橋口') {
      drawOperatorBadge(c, 535, 112, 118, 'JR')
      label(c, name, 920, 56, 73, white, 760, 'center')
      label(c, en, 920, 129, 48, white, 580, 'center')
      label(c, '사쿠라바시 게이트　　樱桥口', 920, 188, 30, '#d8dde6', 530, 'center')
      return
    }
    if (basement) {
      trainMark(c, 100, 112)
      label(c, 'JR大阪駅', 193, 39, 42, white, 700)
      label(c, 'うめきた地下口', 191, 128, 74, white, 780, 'left', 501)
      label(c, 'Umekita Underground Gate', 194, 191, 31, '#d6dce6', 560, 'left', 491)
      c.fillStyle = JR.whiteBg
      c.fillRect(728, 0, 1064, 224)
      drawArrow(c, 788, 112, 92, 'up', JR.exitInk)
      label(c, '21–24', 955, 112, 96, JR.exitInk, 800, 'center', 240)
      drawLineBadge(c, 1128, 60, 62, 'F')
      drawPictogram(c, 1128, 152, 58, 'airplane', JR.exitInk, JR.whiteBg)
      label(c, 'おおさか東線', 1182, 56, 46, JR.exitInk, 740)
      label(c, '関西空港・和歌山方面', 1182, 118, 44, JR.exitInk, 700, 'left', 574)
      label(c, 'Osaka Higashi Line / Kansai-airport', 1182, 178, 29, '#2b3440', 540, 'left', 565)
      return
    }
    const long = name === 'エキマルシェ大阪口'
    const start = long ? 220 : 380
    trainMark(c, start, 112)
    const main = central || west ? 'JR大阪駅　' + name : 'JR線のりば（' + name + '）'
    const sub = central
      ? 'JR Osaka Sta. (Central Gate)'
      : west
        ? 'JR Osaka Station West Gate'
        : 'JR Lines (' + en + ')'
    label(c, main, start + 114, 68, 78, white, 760, 'left', long ? 1340 : 1080)
    label(c, sub, start + 116, 144, 48, '#e3e7ee', 560, 'left', long ? 1340 : 1080)
    if (meta?.multi) label(c, meta.multi, start + 116, 194, 26, '#b8c0cc', 500, 'left', 920)
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}
function exit({ name, en }: TicketLine) {
  const meta = gateExitBadges[name] ?? { floor: '1F' }
  const map = canvas(2048, 216, (c) => {
    const [left, englishLeft, right, englishRight] = onward[name]
    c.fillStyle = yellow
    c.fillRect(0, 0, 2048, 216)
    for (const edge of [626, 1422]) {
      c.fillStyle = '#1d1f24'
      c.fillRect(edge, 18, 3, 180)
    }
    const title = name.replace(/口$/, '出口')
    const translated = en.replace(/Gate$/, 'Exit').replace('Umekita ', 'Umekita Underground ')
    drawArrow(c, 696, 108, 108, 'up', JR.exitInk)
    drawFloorCircle(c, 816, 108, 96, meta.floor, JR.exitInk, yellow)
    label(c, title, 888, 72, 64, JR.exitInk, 780, 'left', 514)
    label(c, translated, 890, 152, 38, JR.exitInk, 600, 'left', 514)

    drawArrow(c, 74, 108, 92, 'left', JR.exitInk)
    drawArrow(c, 1974, 108, 92, 'right', JR.exitInk)

    let lx = 146
    if (meta.left?.length) {
      for (const bId of meta.left) {
        drawOperatorBadge(c, lx + 26, 154, 46, bId)
        lx += 58
      }
    }
    label(c, left, 146, 72, 46, JR.exitInk, 720, 'left', 456)
    label(c, englishLeft, meta.left?.length ? lx + 8 : 146, 152, 30, '#22252b', 540, 'left', 456 - (lx - 146))

    let rx = 1456
    if (meta.right?.length) {
      for (const bId of meta.right) {
        drawOperatorBadge(c, rx + 24, 154, 44, bId)
        rx += 54
      }
    }
    label(c, right, 1456, 72, 46, JR.exitInk, 720, 'left', 446)
    label(c, englishRight, meta.right?.length ? rx + 8 : 1456, 152, 30, '#22252b', 540, 'left', 446 - (rx - 1456))
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

// Each bank lists a corridor, not four arbitrary early departures from
// the entire station. All clocks and destination fields follow the trains.
const families: [number[], string, JrLineCode | 'AIR'][] = [
  [[1, 2], '大阪環状線', 'O'],
  [[3, 4], 'JR宝塚線', 'G'],
  [[5, 6], 'JR神戸線', 'A'],
  [[7, 8, 9, 10], 'JR京都線', 'A'],
  [[11], '北陸方面　特急', 'A'],
  [[21, 24], '関西空港・京都方面', 'AIR'],
  [[22, 23], 'おおさか東線', 'F'],
]
function serviceBoard(numbers: number[], title: string, badgeCode: JrLineCode | 'AIR') {
  const lines = tracks.filter((t) => numbers.includes(t.number))
  const map = canvas(1024, 352, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = 'JR departures'
  let until = -1
  function update(time: number) {
    if (time < until) return
    const rows = lines
      .flatMap((t) => nextDepartures(t.number, time, 4).map((occ) => ({ t, trip: occ.trip, departure: occ.departure })))
      .sort((a, b) => a.departure - b.departure || a.t.number - b.t.number)
      .slice(0, 4)
    until = rows[0].departure
    c.clearRect(0, 0, 1024, 352)
    c.fillStyle = '#0a0d10'
    c.fillRect(0, 0, 1024, 352)
    c.fillStyle = '#20242a'
    c.fillRect(0, 0, 1024, 68)
    c.fillStyle = '#' + lines[0].color.toString(16).padStart(6, '0')
    c.fillRect(0, 0, 14, 68)
    if (badgeCode === 'AIR') {
      drawPictogram(c, 48, 34, 44, 'airplane', '#ffffff', '#20242a')
    } else {
      drawLineBadge(c, 48, 34, 46, badgeCode)
    }
    label(c, title, 84, 34, 39, white, 720, 'left', 436)
    label(c, '種別　　　 時刻　　　 行先　　　 のりば', 1004, 34, 24, '#d8dde6', 540, 'right', 480)
    for (const [i, { t, trip, departure }] of rows.entries()) {
      const h = 74 + i * 68
      c.fillStyle = i % 2 ? '#0e1318' : '#12181e'
      c.fillRect(0, h, 1024, 62)
      const serviceColor =
        trip.kind === 'express'
          ? JR.led.express
          : trip.kind === 'specialRapid'
            ? JR.led.specialRapid
            : trip.kind === 'local'
              ? JR.led.local
              : JR.led.rapid
      const kindText = trip.trainName ? trip.service + trip.trainName : trip.service
      label(c, kindText, 24, h + 31, 44, serviceColor, 680, 'left', 270)
      label(c, clockText(departure), 310, h + 31, 52, JR.led.amber, 680, 'left', 176)
      label(c, trip.destination, 502, h + 31, 45, '#e8fff2', 680, 'left', 382)
      c.fillStyle = '#1f262e'
      c.beginPath()
      c.roundRect(916, h + 7, 80, 48, 6)
      c.fill()
      label(c, String(t.number), 956, h + 32, 48, '#fcfcf2', 740, 'center')
    }
    drawLedGrid(c, 0, 72, 1024, 280, 7)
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
    drawJrMonogram(c, -26, -68, 0.56, '#719e5c')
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
  const boards = families.map(([tracks, title, badgeCode]) => serviceBoard(tracks, title, badgeCode))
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
    const cx = short ? 0 : -sign * (bridge ? 4.35 : umekita ? 4.82 : 4.05)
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
