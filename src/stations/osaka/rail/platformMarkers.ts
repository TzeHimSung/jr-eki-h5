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

function reservations(t: Track) {
  const map = canvas(1920, 756, () => {})
  const c = map.image.getContext('2d')!
  const face = new T.MeshBasicMaterial({ map, toneMapped: false })
  const lamps = new T.MeshBasicMaterial({ toneMapped: false })
  face.name = 'Thunderbird boarding'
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
    for (let i = 0; i < t.cars; i++) {
      const x = (i % 3) * 640,
        y = Math.floor(i / 3) * 252
      label(c, '特急・急行列車の乗車口', x + 320, y + 35, 35, '#f3ecdf', 650, 'center', 578)
      label(c, 'Limited Express / Express Train Car Number', x + 320, y + 68, 21, '#d4d6d2', 500, 'center')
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
          stopsHere ? (i === 0 ? 'グリーン車' : '指定席') : '',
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
  const seat = t.number === 11 ? reservations(t) : undefined
  const nx = seat ? 3 : 4,
    ny = seat ? 3 : 12
  const plates: T.BufferGeometry[] = []
  function plate(k: number, s: number, h: number, z: number, width: number, height: number, rot: number) {
    const g = new T.PlaneGeometry(width, height)
    const p = trackAt(t, s, z)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = (k % nx) + 0.012 + uv.getX(i) * 0.976
      const v = ny - 1 - Math.floor(k / nx) + 0.016 + uv.getY(i) * 0.968
      uv.setXY(i, u / nx, v / ny)
    }
    plates.push(g.rotateY(p.yaw + rot).translate(p.x, h, p.z))
  }
  if (seat) {
    // The limited-express boarding screens run parallel to the platform,
    // one above each real vestibule, including both doors on cars 3 and 4.
    for (const x of doorCenters(t)) {
      const car = carNumber(t, Math.floor(x / carLength + t.cars / 2))
      const z = side * 2.65
      b.block(x, 3.527, z, 1.975, 0.809, 0.184, ink)
      plate(car - 1, x, 3.543, z + side * 0.096, 1.904, 0.741, yaw)
      for (const d of [-1, 1]) {
        b.block(x + d * 0.725, 4.227, z, 0.044, 0.647, 0.05, silver, steel)
        b.block(x + d * 0.725, 4.527, side * 2.896, 0.075, 0.063, 0.565, ink, steel)
        b.block(x + d * 0.473, 3.098, z + side * 0.061, 0.681, 0.058, 0.106, 0xffffff, seat.lamps)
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
    for (let i = 0; i < t.cars; i++) {
      const x = (i - (t.cars - 1) / 2) * carLength
      const k = 12 * marks.indexOf(mark) + carNumber(t, i) + first - 2
      if (airport) {
        plate(k, x, 3.315, side * 1.985, 1.041, 0.521, yaw)
        b.wall(x + 2.71, 3.315, side * 1.985, 3.69, 0.757, yaw, airport)
      } else {
        const z = side * 2.752
        b.block(x, 3.806, z, 0.093, 0.493, 0.904, ink)
        b.block(x, 3.601, z, 0.097, 0.072, 0.903, t.color)
        b.block(x, 4.242, z, 0.053, 0.433, 0.11, silver, steel)
        b.block(x, 4.481, side * 2.916, 0.098, 0.074, 0.532, ink)
        for (const d of [-1, 1]) plate(k, x + 0.051 * d, 3.831, z, 0.809, 0.405, (d * Math.PI) / 2)
      }
    }
  }
  const mesh = new T.Mesh(mergeGeometries(plates), seat?.face ?? numbers)
  mesh.name = 'Boarding positions'
  b.parent.add(mesh)
  return seat?.update
}
