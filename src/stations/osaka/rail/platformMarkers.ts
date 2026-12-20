import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, canvas, label, steel } from '../../../core/art.ts'
import { boardingArt } from './boardingArt.ts'
import { boarding } from './platformDepartures.ts'
import {
  carLength,
  carNumber,
  clockText,
  doorCenters,
  nextDepartures,
  trackAt,
  type Track,
  type TrainState,
} from './rail.ts'
import { JR, JR_LINES, drawLineBadge, drawPictogram, signMaterial } from '../signage/index.ts'

const marks = ['', '○', '△', '↑']
const ink = 0x181b20,
  silver = 0x9faaaa
type Stop = TrainState

export function numberAtlas() {
  const map = canvas(1024, 1536, (c) => {
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, 1024, 1536)
    for (const [k, symbol] of marks.entries()) {
      for (let i = 0; i < 12; i++) {
        const x = (i % 4) * 256,
          y = 384 * k + Math.floor(i / 4) * 128
        // Crisp JR West charcoal hanging car-number plate with subtle top trim
        c.fillStyle = '#242932'
        c.fillRect(x + 4, y + 4, 248, 120)
        c.fillStyle = JR.darkBg
        c.fillRect(x + 8, y + 8, 240, 112)
        if (symbol) {
          label(c, symbol, x + 56, y + 63, 74, k === 3 ? '#6be78e' : '#f8f7f2', 780, 'center', 78)
          label(c, String(i + 1), x + 172, y + 64, 92, '#ffffff', 780, 'center', 124)
        } else {
          label(c, String(i + 1), x + 78, y + 66, 92, '#ffffff', 780, 'center', 120)
          label(c, '号車', x + 184, y + 45, 42, '#f8f7f2', 700, 'center')
          label(c, 'Car', x + 184, y + 90, 34, '#c8cfd8', 560, 'center')
        }
      }
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function womenOnlySign() {
  return signMaterial(
    'jr-women-only-car',
    0.86,
    0.3,
    (c, w, h) => {
      c.fillStyle = '#e75480'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffffff'
      c.fillRect(0, h * 0.08, w, h * 0.06)
      c.fillRect(0, h * 0.86, w, h * 0.06)
      label(c, '女性専用車', w * 0.5, h * 0.41, h * 0.36, '#ffffff', 820, 'center', w * 0.88)
      label(c, 'Women-Only Car · 終日', w * 0.5, h * 0.72, h * 0.2, '#ffeef3', 640, 'center', w * 0.88)
    },
    {
      pxPerMeter: 320,
      maxW: 320,
      maxH: 120,
      name: 'JR Women-Only Car plate',
      theme: 'alert',
      texts: ['女性専用車', 'Women-Only Car'],
      role: 'jr-women-only-car',
    },
  )
}

function stopMarkerSign(cars: number) {
  return signMaterial(
    `jr-stop-marker-${cars}`,
    0.34,
    0.34,
    (c, w, h) => {
      c.fillStyle = '#f8f8f5'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#181b20'
      c.lineWidth = Math.max(6, w * 0.08)
      c.strokeRect(w * 0.06, h * 0.06, w * 0.88, h * 0.88)
      label(c, String(cars), w * 0.5, h * 0.45, h * 0.56, '#14161a', 850, 'center')
      label(c, '両', w * 0.5, h * 0.8, h * 0.22, '#c92a2a', 760, 'center')
    },
    {
      pxPerMeter: 360,
      maxW: 160,
      maxH: 160,
      name: `Track stop marker ${cars}`,
      theme: 'oscLight',
      texts: [`${cars}両`],
      role: 'jr-stop-marker',
    },
  )
}

function seatClassLabel(trackNumber: number, carIndex: number, isExpress: boolean) {
  if (!isExpress) return '乗車口'
  if (carIndex === 0) return 'グリーン車'
  if (trackNumber === 21 || trackNumber === 24) {
    return carIndex >= 4 && carIndex <= 5 ? '自由席' : '指定席'
  }
  return '指定席'
}

function reservations(t: Track) {
  const map = canvas(1920, 756, () => {})
  const c = map.image.getContext('2d')!
  const face = new T.MeshBasicMaterial({ map, toneMapped: false })
  const lamps = new T.MeshBasicMaterial({ toneMapped: false })
  face.name =
    t.number === 11
      ? 'Thunderbird boarding'
      : t.number === 3
        ? 'Track 3 express boarding'
        : `Umekita ${t.number} express boarding`
  let lastKey = ''
  function update(state: Stop, time: number) {
    lamps.color.set(state.phase === 'stopped' && state.doors > 0 ? 0x629dff : 0x272f3e)
    const upcoming = nextDepartures(t.number, time, 2)
    const key = upcoming.map((u) => u.trip.id + '@' + u.departure).join('|')
    if (lastKey === key) return
    lastKey = key
    c.clearRect(0, 0, 1920, 756)
    c.fillStyle = '#161b1c'
    c.fillRect(0, 0, 1920, 756)
    const headingJp = t.number === 3 ? '特急・新快速 乗車口案内' : '特急・急行列車の乗車口'
    const headingEn =
      t.number === 3 ? 'Limited Express / Special Rapid Boarding' : 'Limited Express / Express Train Car Number'
    for (let i = 0; i < t.cars; i++) {
      const x = (i % 3) * 640,
        y = Math.floor(i / 3) * 252
      label(c, headingJp, x + 320, y + 35, 35, '#f3ecdf', 650, 'center', 578)
      label(c, headingEn, x + 320, y + 68, 21, '#d4d6d2', 500, 'center')
      for (const [row, { trip, departure }] of upcoming.entries()) {
        const v = y + 123 + row * 66
        c.fillStyle = '#222721'
        c.fillRect(x + 15, v - 30, 610, 57)
        label(c, row ? '次発' : '先発', x + 47, v, 23, '#efdfc7', 600, 'center', 52)
        label(c, trip.trainName || trip.service, x + 85, v, 31, '#ffa464', 600, 'left', 174)
        label(c, clockText(departure), x + 318, v, 34, '#ff6b62', 660, 'center', 98)
        label(c, trip.destination, x + 407, v, 29, '#a2e676', 600, 'center', 68)
        const stopsHere = i < trip.cars
        label(c, stopsHere ? i + 1 + '号車' : '---', x + 489, v, 27, '#a2e676', 600, 'center', 84)
        label(
          c,
          stopsHere ? seatClassLabel(t.number, i, trip.kind === 'express') : '',
          x + 576,
          v,
          27,
          '#a2e676',
          600,
          'center',
          87,
        )
      }
    }
    map.needsUpdate = true
  }
  return { face, lamps, update }
}

export function boardingMarks(b: Batch, t: Track, numbers: T.Material) {
  const { side } = t
  const { mark, first } = boarding(t)
  boardingArt(b.parent, t, mark, first)
  const yaw = side > 0 ? 0 : Math.PI
  const fullSeatBoard = t.number === 11 || t.number === 3 || t.number === 24
  const screenSeatBoard = t.number === 21
  const seat = fullSeatBoard || screenSeatBoard ? reservations(t) : undefined
  const nx = fullSeatBoard ? 3 : 4,
    ny = fullSeatBoard ? 3 : 12
  const plates: T.BufferGeometry[] = []
  const screenSeatPlates: T.BufferGeometry[] = []
  function plate(
    k: number,
    s: number,
    h: number,
    z: number,
    width: number,
    height: number,
    rot: number,
    target = plates,
    gridX = nx,
    gridY = ny,
  ) {
    const g = new T.PlaneGeometry(width, height)
    const p = trackAt(t, s, z)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = (k % gridX) + 0.012 + uv.getX(i) * 0.976
      const v = gridY - 1 - Math.floor(k / gridX) + 0.016 + uv.getY(i) * 0.968
      uv.setXY(i, u / gridX, v / gridY)
    }
    target.push(g.rotateY(p.yaw + rot).translate(p.x, h, p.z))
  }
  if (fullSeatBoard && seat) {
    // Limited-express boarding LEDs run parallel to the platform, one above each
    // real vestibule (Tracks 3, 11 and underground Umekita Track 24).
    const underground = t.y < 0
    const boxY = underground ? 3.36 : 3.527
    const faceY = underground ? 3.376 : 3.543
    const boxH = underground ? 0.76 : 0.809
    const faceH = underground ? 0.695 : 0.741
    const rodTop = underground ? 4.44 : 4.527
    const rodLen = rodTop - (boxY + boxH / 2)
    for (const x of doorCenters(t)) {
      const car = carNumber(t, Math.floor(x / carLength + t.cars / 2))
      const z = side * 2.65
      b.block(x, boxY, z, 1.975, boxH, 0.184, ink)
      plate(car - 1, x, faceY, z + side * 0.096, 1.904, faceH, yaw)
      for (const d of [-1, 1]) {
        b.block(x + d * 0.725, boxY + boxH / 2 + rodLen / 2, z, 0.044, rodLen, 0.05, silver, steel)
        b.block(x + d * 0.725, rodTop, side * 2.896, 0.075, 0.063, 0.565, ink, steel)
        b.block(x + d * 0.473, boxY - boxH / 2 - 0.025, z + side * 0.061, 0.681, 0.058, 0.106, 0xffffff, seat.lamps)
      }
    }
  } else {
    const airport =
      t.barrier === 'screen'
        ? signMaterial(
            'umekita-screen-header-21',
            3.69,
            0.757,
            (c, w, h) => {
              c.fillStyle = JR.darkBg
              c.fillRect(0, 0, w, h)
              // Loop Red band + Kansai Airport blue accent matching Umekita Track 21
              c.fillStyle = JR_LINES.O.bg
              c.fillRect(0, h - Math.max(8, h * 0.1), w, Math.max(8, h * 0.1))
              const pad = h * 0.18
              const bsz = h * 0.56
              drawLineBadge(c, pad + bsz * 0.5, h * 0.45, bsz, 'S')
              drawPictogram(c, pad + bsz * 1.65, h * 0.45, bsz * 0.96, 'airplane', '#ffffff', JR.darkBg)
              const tx = pad + bsz * 2.4
              const avail = w - tx - pad
              label(c, '関西空港・和歌山方面　特急はるか・くろしお', tx, h * 0.34, h * 0.28, '#ffffff', 760, 'left', avail)
              label(c, 'for Kansai-airport / Wakayama  (Limited Express HARUKA / KUROSHIO)', tx, h * 0.68, h * 0.17, '#cfd5dd', 540, 'left', avail)
            },
            {
              pxPerMeter: 280,
              maxW: 1280,
              maxH: 320,
              name: 'Umekita Track 21 screen header',
              theme: 'jrDark',
              texts: ['関西空港・和歌山方面', 'Kansai-airport / Wakayama'],
              role: 'umekita-screen-fascia',
            },
          )
        : null
    // Real-world JR West all-day Women-Only Car: Loop Line Car 4 (Tracks 1/2), Kobe/Kyoto Local Car 5 (Tracks 6/7).
    const womenOnlyCar = t.number === 1 || t.number === 2 ? 4 : t.number === 6 || t.number === 7 ? 5 : 0
    const womenMat = womenOnlyCar ? womenOnlySign() : null
    for (let i = 0; i < t.cars; i++) {
      const x = (i - (t.cars - 1) / 2) * carLength
      const car = carNumber(t, i)
      const k = 12 * marks.indexOf(mark) + car + first - 2
      if (airport) {
        plate(k, x, 3.315, side * 1.985, 1.041, 0.521, yaw)
        b.wall(x + 2.71, 3.315, side * 1.985, 3.69, 0.757, yaw, airport)
        if (seat) {
          // Flush limited-express reservation LED panel on Track 21's full-height screen header
          b.block(x - 2.65, 3.315, side * 1.968, 1.94, 0.76, 0.036, ink)
          plate(car - 1, x - 2.65, 3.315, side * 1.99, 1.88, 0.71, yaw, screenSeatPlates, 3, 3)
          b.block(x - 2.65, 2.89, side * 1.982, 0.88, 0.044, 0.03, 0xffffff, seat.lamps)
        }
      } else {
        const z = side * 2.752
        b.block(x, 3.806, z, 0.093, 0.493, 0.904, ink)
        b.block(x, 3.601, z, 0.097, 0.072, 0.903, t.color)
        b.block(x, 4.242, z, 0.053, 0.433, 0.11, silver, steel)
        b.block(x, 4.481, side * 2.916, 0.098, 0.074, 0.532, ink)
        for (const d of [-1, 1]) plate(k, x + 0.051 * d, 3.831, z, 0.809, 0.405, (d * Math.PI) / 2)
        if (womenMat && car === womenOnlyCar) {
          // Pink JR West Women-Only Car plate suspended cleanly below the car-number plate
          b.block(x, 3.22, z, 0.074, 0.33, 0.89, 0xd83f6e)
          for (const d of [-1, 1]) {
            b.block(x, 3.47, z + d * 0.28, 0.028, 0.18, 0.028, silver, steel)
            b.wall(x + 0.042 * d, 3.22, z, 0.86, 0.3, (d * Math.PI) / 2, womenMat)
          }
        }
      }
    }
  }
  // Trackside stopping-position marker (停止位置目標) mounted in the ballast clearance
  // at the leading head of the consist, facing approaching drivers.
  const stopX = t.direction * ((t.cars * carLength) / 2 + 0.6)
  if (stopX > t.start + 3 && stopX < t.end - 3) {
    const mz = -side * 1.68
    const stopMat = stopMarkerSign(t.cars)
    b.block(stopX, -0.58, mz, 0.064, 1.56, 0.064, silver, steel)
    b.block(stopX, 0.22, mz, 0.048, 0.36, 0.36, ink)
    b.wall(stopX - t.direction * 0.03, 0.22, mz, 0.34, 0.34, (-t.direction * Math.PI) / 2, stopMat)
  }
  const mesh = new T.Mesh(mergeGeometries(plates), fullSeatBoard && seat ? seat.face : numbers)
  mesh.name = 'Boarding positions'
  b.parent.add(mesh)
  if (screenSeatPlates.length && seat) {
    const screenMesh = new T.Mesh(mergeGeometries(screenSeatPlates), seat.face)
    screenMesh.name = 'Express reservations'
    b.parent.add(screenMesh)
  }
  return seat?.update
}
