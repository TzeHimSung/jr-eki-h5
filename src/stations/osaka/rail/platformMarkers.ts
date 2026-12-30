import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, canvas, label, steel } from '../../../core/art.ts'
import { boardingArt } from './boardingArt.ts'
import { boarding } from './platformDepartures.ts'
import {
  berthCenter,
  berthOffset,
  carLength,
  carNumber,
  clockText,
  doorCenters,
  formationDoors,
  seatClass,
  jrVariants,
  nextDepartures,
  trackAt,
  type Track,
  type TrainState,
} from './rail.ts'
import { JR, signMaterial } from '../signage/index.ts'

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

function reservations(t: Track) {
  const map = canvas(1920, 756, () => {})
  const c = map.image.getContext('2d')!
  const face = new T.MeshBasicMaterial({ map, toneMapped: false })
  face.userData.reactive = 0.8
  const positions = doorCenters(t)
  const grid = Math.ceil(Math.sqrt(positions.length))
  face.name =
    t.number === 11
      ? 'Thunderbird boarding'
      : t.number === 3
        ? 'Track 3 express boarding'
        : `Umekita ${t.number} express boarding`
  let lastKey = ''
  function update(state: Stop, time: number) {
    const boarding = state.phase === 'stopped' && state.doors > 0
    const key = state.nextTrip.id + ':' + state.departure + ':' + boarding
    if (lastKey === key) return
    lastKey = key
    const upcoming = nextDepartures(t.number, time, 2).map((row) =>
      ({ ...row, doors: formationDoors(t, row.trip) }))
    c.clearRect(0, 0, 1920, 756)
    c.fillStyle = '#161b1c'
    c.fillRect(0, 0, 1920, 756)
    const headingJp = t.number === 3 ? '特急・新快速 乗車口案内' : '特急・急行列車の乗車口'
    const headingEn =
      t.number === 3 ? 'Limited Express / Special Rapid Boarding' : 'Limited Express / Express Train Car Number'
    c.save()
    c.scale(3 / grid,3 / grid)
    for (const [i, s] of positions.entries()) {
      const x = (i % grid) * 640, y = Math.floor(i / grid) * 252
      label(c, headingJp, x + 320, y + 35, 35, '#f3ecdf', 650, 'center', 578)
      label(c, headingEn, x + 320, y + 68, 21, '#d4d6d2', 500, 'center')
      for (const [row, { trip, departure, doors }] of upcoming.entries()) {
        const v = y + 123 + row * 66
        c.fillStyle = '#222721'
        c.fillRect(x + 15, v - 30, 610, 57)
        label(c, row ? '次発' : '先発', x + 47, v, 23, '#efdfc7', 600, 'center', 52)
        label(c, trip.trainName || trip.service, x + 85, v, 31, '#ffa464', 600, 'left', 174)
        label(c, clockText(departure), x + 318, v, 34, '#ff6b62', 660, 'center', 98)
        label(c, trip.destination, x + 407, v, 29, '#a2e676', 600, 'center', 68)
        const nearest = doors.reduce((a, b) => Math.abs(a.s-s) <= Math.abs(b.s-s) ? a : b)
        const delta = (nearest.s - s) * t.side
        const here = Math.abs(delta) < 1
        const note = here ? seatClass(trip.stock, nearest.car) :
          (delta > 0 ? '→ ' : '← ') + Math.round(Math.abs(delta)) + 'm'
        label(c, nearest.car + '号車', x + 489, v, 27, '#a2e676', 600, 'center', 84)
        label(c, note, x + 576, v, 27, here ? '#a2e676' : '#ffce5a', 600, 'center', 87)
        if (row === 0 && here && boarding) {
          c.fillStyle = '#629dff'
          c.fillRect(x + 20, y + 226, 600, 22)
        }
      }
    }
    c.restore()
    map.needsUpdate = true
  }
  return { face, positions, grid, update }
}

export function boardingMarks(b: Batch, t: Track, numbers: T.Material) {
  const { side } = t
  const { mark, first } = boarding(t)
  boardingArt(b.parent, t, mark, first)
  for (const cars of new Set(jrVariants.get(t.number)!.map((v) => v.cars))) {
    // Trackside stopping-position marker (停止位置目標) mounted in the ballast clearance
    // at the leading head of the consist, facing approaching drivers.
    const stopX = berthOffset(t,cars) + t.direction * ((cars * carLength) / 2 + 0.6)
    if (stopX > t.start + 3 && stopX < t.end - 3) {
      const mz = -side * 1.68
      const stopMat = stopMarkerSign(cars)
      b.block(stopX, -0.58, mz, 0.064, 1.56, 0.064, silver, steel)
      b.block(stopX, 0.22, mz, 0.048, 0.36, 0.36, ink)
      b.wall(stopX - t.direction * 0.03, 0.22, mz, 0.34, 0.34, (-t.direction * Math.PI) / 2, stopMat)
    }
  }
  // On track 21 the moving screen supplies position-specific LEDs.
  if (t.barrier === 'screen') return
  const yaw = side > 0 ? 0 : Math.PI
  const fullSeatBoard = t.number === 11 || t.number === 3 || t.number === 24
  const seat = fullSeatBoard ? reservations(t) : undefined
  const gridX = seat?.grid ?? 4, gridY = seat?.grid ?? 12
  const plates: T.BufferGeometry[] = []
  function plate(
    k: number,
    s: number,
    h: number,
    z: number,
    width: number,
    height: number,
    rot: number,
  ) {
    const g = new T.PlaneGeometry(width, height)
    const p = trackAt(t, s, z)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = (k % gridX) + 0.012 + uv.getX(i) * 0.976
      const v = gridY - 1 - Math.floor(k / gridX) + 0.016 + uv.getY(i) * 0.968
      uv.setXY(i, u / gridX, v / gridY)
    }
    plates.push(g.rotateY(p.yaw + rot).translate(p.x, h, p.z))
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
    for (const [i, x] of seat.positions.entries()) {
      const z = side * 2.65
      b.block(x, boxY, z, 1.975, boxH, 0.184, ink)
      plate(i, x, faceY, z + side * 0.096, 1.904, faceH, yaw)
      for (const d of [-1, 1]) {
        b.block(x + d * 0.725, boxY + boxH / 2 + rodLen / 2, z, 0.044, rodLen, 0.05, silver, steel)
        b.block(x + d * 0.725, rodTop, side * 2.896, 0.075, 0.063, 0.565, ink, steel)
        b.block(x + d * 0.473, boxY - boxH / 2 - 0.025, z + side * 0.061, 0.681, 0.058, 0.106, 0x454b51, steel)
      }
    }
  } else {
    // Real-world JR West all-day Women-Only Car: Loop Line Car 4 (Tracks 1/2), Kobe/Kyoto Local Car 5 (Tracks 6/7).
    const womenOnlyCar = t.number === 1 || t.number === 2 ? 4 : t.number === 6 || t.number === 7 ? 5 : 0
    const womenMat = womenOnlyCar ? womenOnlySign() : null
    for (let i = 0; i < t.cars; i++) {
      const x = berthCenter(t, t.cars, i)
      const car = carNumber(t, i)
      const k = 12 * marks.indexOf(mark) + car + first - 2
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
  const mesh = new T.Mesh(mergeGeometries(plates), fullSeatBoard && seat ? seat.face : numbers)
  mesh.name = 'Boarding positions'
  b.parent.add(mesh)
  return seat?.update
}
