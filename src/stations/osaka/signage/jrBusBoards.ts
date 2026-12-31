import * as T from 'three'
import { Batch, canvas, glow, label, steel, warm } from '../../../core/art.ts'
import { context2D } from '../../../core/canvas.ts'
import { jrBays } from '../city/forecourtLayout.ts'
import { localMinutes } from '../rail/rail.ts'
import { nextBusRuns } from '../station/busTicketCenterLayout.ts'
import { boardingZ, departureTotem, gateHalf } from '../station/perimeter1fLayout.ts'
import { signMaterial } from './canvas.ts'

type Runs = ReturnType<typeof nextBusRuns>
type Bay = typeof jrBays[number]
const black = 0x15191e, blue = '#0066bd', ink = '#142339'
const white = '#f6fafc'
const pi = Math.PI
const timeOf = (min: number) => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0')

// Only the bay faces and the two-column departure list change. Each face
// is shared by both directions and owned by this visit, not the sign cache.
function lcd(name: string, w: number, h: number) {
  const map = canvas(w, h, () => {})
  const material = new T.MeshBasicMaterial({ name, map, toneMapped: false })
  material.userData.reactive = 0.75
  return { c: context2D(map.image), material, map }
}

function bayFace(c: CanvasRenderingContext2D, bay: Bay, runs: Runs) {
  const arrivals = bay.alighting
  c.fillStyle = '#0d131c'
  c.fillRect(0, 0, 384, 312)
  const header = c.createLinearGradient(0, 0, 384, 0)
  header.addColorStop(0, '#00459a')
  header.addColorStop(1, '#0399ee')
  c.fillStyle = header
  c.fillRect(0, 0, 384, 87)
  label(c, String(bay.number), 62, 44, 82, white, 800, 'center')
  label(c, arrivals ? 'おりば' : 'のりば', 128, 28, 28, white)
  label(c, arrivals ? 'Arrivals' : 'JR HIGHWAY BUS', 128, 62, 22, white)
  const rows = runs.filter(({ r }) => Number(r.bay) === bay.number)
  if (arrivals) {
    label(c, '降車専用', 192, 166, 58, white, 700, 'center')
    label(c, 'Alighting only', 192, 222, 31, '#9cddff', 600, 'center')
  } else if (rows.length) {
    const { r, delta } = rows[0]
    label(c, timeOf(r.min), 18, 129, 43, '#ffe18a')
    label(c, r.destJp, 153, 128, 33, white, 750, 'left', 218)
    label(c, r.serviceEn, 18, 176, 23, '#9cddff', 550, 'left', 182)
    label(c, r.destEn, 368, 176, 23, white, 600, 'right', 153)
    c.fillStyle = delta <= 5 ? '#198458' : '#26384d'
    c.fillRect(14, 205, 356, 45)
    label(c, delta <= 5 ? 'ご乗車ください   Boarding' : 'お待ちください   Please wait', 192, 228, 22, white, 650, 'center', 338)
    const next = rows[1]?.r
    label(c, next ? '次発   ' + timeOf(next.min) + '   ' + next.destJp : 'JR 高速バス', 17, 280, 20, white)
  } else {
    label(c, '発車予定はありません', 192, 166, 30, white, 700, 'center')
    label(c, 'No departures', 192, 222, 24, '#9cddff', 600, 'center')
  }
}

function directoryFace(c: CanvasRenderingContext2D, runs: Runs) {
  c.fillStyle = '#fffaf0'
  c.fillRect(0, 0, 896, 960)
  // Original angular wing mark on the white illuminated header.
  c.fillStyle = blue
  c.beginPath()
  c.moveTo(28, 69)
  for (const [x, y] of [[72, 63], [91, 31], [212, 23], [114, 45], [180, 48],
    [107, 61], [91, 74], [178, 87], [72, 79], [55, 73]]) c.lineTo(x, y)
  c.fill()
  label(c, '出発便のご案内', 308, 58, 45, ink, 760)
  label(c, 'Departures', 864, 61, 37, ink, 700, 'right')
  c.fillStyle = '#101a26'
  c.fillRect(23, 113, 850, 494)
  const half = Math.ceil(runs.length / 2)
  for (let col = 0; col < 2; col++) {
    const x = 36 + col * 422
    label(c, '時刻      行先              便名                 番', x, 140, 20, '#b2dff8', 650, 'left', 398)
    for (const [i, { r, delta }] of runs.slice(col * half, (col + 1) * half).entries()) {
      const y = 174 + i * (409 / half)
      c.fillStyle = i % 2 ? '#1e2938' : '#263447'
      c.fillRect(x - 5, y - 18, 411, 37)
      label(c, timeOf(r.min), x, y, 22, delta <= 5 ? '#6dfc9f' : white)
      c.fillStyle = '#edf6fc'
      c.fillRect(x + 72, y - 15, 116, 30)
      label(c, r.destJp, x + 77, y, 19, ink, 650, 'left', 106)
      label(c, r.serviceJp, x + 196, y, 18, white, 600, 'left', 158)
      c.fillStyle = blue
      c.fillRect(x + 366, y - 17, 35, 34)
      label(c, r.bay, x + 384, y, 26, white, 750, 'center')
    }
  }
  label(c, 'JR HIGHWAY BUS     /     OSAKA STATION     /     NORTH GATE', 448, 583, 18, '#afe5fb', 650, 'center')
  c.fillStyle = '#162b43'
  c.fillRect(23, 618, 850, 67)
  c.fillStyle = '#ff8c44'
  c.fillRect(46, 632, 8, 38)
  label(c, '大阪駅 JR 高速バスターミナル ご案内', 77, 652, 35, white, 730)
  label(c, 'バスのりば  /  Terminal map', 43, 721, 23, ink)
  c.fillStyle = '#ccd6dc'
  c.fillRect(43, 754, 810, 28)
  for (const bay of jrBays) {
    const u = 448 + bay.x * 3.31
    c.fillStyle = bay.alighting ? '#267961' : blue
    c.fillRect(u - 25, 787, 50, 53)
    label(c, String(bay.number), u, 813, 32, white, 720, 'center')
    c.fillStyle = '#df693a'
    c.fillRect(u - 25, 842, 50, 5)
  }
  c.fillStyle = '#c9c4bb'
  c.fillRect(43, 878, 810, 9)
  label(c, 'チケットセンター', 45, 914, 22, ink)
  label(c, '▲ 現在地・中央北口', 448, 915, 24, '#b02e22', 700, 'center')
  label(c, '御堂筋北口 →', 851, 915, 23, ink, 700, 'right')
}

function occupancyBar(b: Batch, x: number) {
  const face = signMaterial('jr-coach-occupancy', 4.18, 0.99, (c, w, h) => {
    c.fillStyle = '#101720'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#dfeaf7'
    c.fillRect(0, 0, w, 0.34 * h)
    for (const bay of jrBays) {
      const u = w * (bay.number - 0.5) / jrBays.length
      const full = bay.occupied
      label(c, String(bay.number), u, 0.17 * h, h * 0.29, ink, 800, 'center')
      label(c, full ? '△' : '○', u, 0.537 * h, h * 0.38, full ? '#ff9b17' : '#70ff14', 850, 'center')
    }
    label(c, '高速バスのりば 空き状況', w / 2, 0.867 * h, 0.18 * h, white, 640, 'center')
  }, { name: 'JR coach bay occupancy', theme: 'bus' })
  const z = -98.65
  b.block(x, 4.63, z, 0.21, 1.086, 4.28, black, steel)
  for (const side of [-1, 1]) {
    b.wall(x + side * 0.111, 4.63, z, 4.18, 0.99, side * pi / 2, face)
    b.pipe(x, 5.13, z + side * 1.37, x, 5.6, z + side * 1.37, 0.069, black, steel)
  }
}

export function jrBusBoards(b: Batch) {
  const boards = jrBays.map(bay => {
    const { x, number } = bay
    const face = lcd('JR coach LCD ' + number, 384, 312)
    const z = boardingZ + 0.91
    b.block(x, 3.19, z, 0.204, 1.23, 1.49, black, steel)
    for (const side of [-1, 1]) {
      b.wall(x + side * 0.109, 3.19, z, 1.38, 1.12, side * pi / 2, face.material)
      b.pipe(x, 3.79, z + side * 0.434, x, 5.59, z + side * 0.434, 0.047, black, steel)
    }
    b.block(x, 2.534, z, 0.16, 0.102, 0.196, black)
    const lamp = new T.MeshBasicMaterial({ name: 'JR coach boarding lamp', toneMapped: false })
    lamp.userData.reactive = 0.75
    b.dot(x, 2.46, z, 0.126, 0.119, 0.126, 0xffffff, lamp)
    const cap = signMaterial('jr-bay-cap-' + number, 0.514, 0.514, (c, w, h) => {
      c.fillStyle = white
      c.fillRect(0, 0, w, h)
      label(c, String(number), w / 2, 0.4 * h, 0.68 * h, ink, 800, 'center')
      label(c, bay.alighting ? 'おりば' : 'のりば', w / 2, 0.85 * h, 0.146 * h, blue, 680, 'center')
    }, { theme: 'bus', minSide: 192, texts: [String(number)] })
    const post = x + gateHalf + 0.29
    b.block(post, 1.392, boardingZ, 0.533, 0.543, 0.113, 0xf0efec, steel)
    b.wall(post, 1.392, boardingZ + 0.061, 0.514, 0.514, 0, cap)
    b.wall(post, 1.392, boardingZ - 0.061, 0.514, 0.514, pi, cap)
    return { bay, face, lamp }
  })
  for (const x of [-85, 79]) occupancyBar(b, x)

  const { x, z, width, height } = departureTotem
  const directory = lcd('JR coach departures and terminal map', 896, 960)
  const faceW = width - 0.14, faceH = faceW * 960 / 896
  b.block(x, 0.092, z, width, 0.184, 0.5, 0x494749, steel)
  b.block(x, (height + 0.16) / 2, z, width - 0.04, height - 0.16, 0.302, 0xf2efe7, steel)
  for (const side of [-1, 1]) {
    b.wall(x, (height + 0.16) / 2, z + side * 0.156, faceW, faceH, side < 0 ? pi : 0, directory.material)
    b.block(x + side * (width / 2 - 0.026), (height + 0.16) / 2, z, 0.036, height - 0.17, 0.326, 0xbcb8b1, steel)
  }
  b.block(x, height - 0.05, z + 0.157, faceW, 0.021, 0.034, warm, glow)
  let last = -1
  return (time: number) => {
    const minute = localMinutes(time)
    if (last === minute) return
    last = minute
    const runs = nextBusRuns(minute)
    directoryFace(directory.c, runs)
    directory.map.needsUpdate = true
    for (const { bay, face, lamp } of boards) {
      bayFace(face.c, bay, runs)
      face.map.needsUpdate = true
      const open = runs.some(({ r, delta }) => Number(r.bay) === bay.number && delta <= 5)
      lamp.color.setRGB(open ? 0.08 : 3, open ? 3 : 0.055, 0.044)
    }
  }
}
