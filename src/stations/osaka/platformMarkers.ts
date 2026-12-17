import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, board, canvas, label, steel } from '../../core/art.ts'
import { boardingArt } from './boardingArt.ts'
import { boarding } from './platformDepartures.ts'
import { carLength, carNumber, clockText, doorCenters, trackAt, type Track, type trainState } from './rail.ts'

const marks = ['', '○', '△', '↑']
const ink = 0x151d26,
  silver = 0x9faaaa
type Stop = ReturnType<typeof trainState>

export function numberAtlas() {
  const map = canvas(1024, 1536, (c) => {
    c.fillStyle = '#112231'
    c.fillRect(0, 0, 1024, 1536)
    for (const [k, symbol] of marks.entries()) {
      for (let i = 0; i < 12; i++) {
        const x = (i % 4) * 256,
          y = 384 * k + Math.floor(i / 4) * 128
        if (symbol) {
          label(c, symbol, x + 56, y + 61, 77, k === 3 ? '#6be78e' : '#ffffff', 760, 'center', 78)
          label(c, String(i + 1), x + 174, y + 62, 93, '#fff', 750, 'center', 126)
        } else {
          label(c, String(i + 1), x + 77, y + 65, 94, '#fff', 740, 'center', 121)
          label(c, '号車', x + 185, y + 43, 43, '#fff', 670, 'center')
          label(c, 'Car', x + 185, y + 90, 38, '#cddae3', 570, 'center')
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
  let last = -1
  function update(state: Stop) {
    lamps.color.set(state.phase === 'stopped' && state.doors > 0 ? 0x629dff : 0x272f3e)
    if (last === state.departure) return
    last = state.departure
    c.clearRect(0, 0, 1920, 756)
    c.fillStyle = '#161b1c'
    c.fillRect(0, 0, 1920, 756)
    for (let i = 0; i < t.cars; i++) {
      const x = (i % 3) * 640,
        y = Math.floor(i / 3) * 252
      label(c, '特急・急行列車の乗車口', x + 320, y + 35, 35, '#f3ecdf', 650, 'center', 578)
      label(c, 'Limited Express / Express Train Car Number', x + 320, y + 68, 21, '#d4d6d2', 500, 'center')
      for (const row of [0, 1]) {
        const v = y + 123 + row * 66
        c.fillStyle = '#222721'
        c.fillRect(x + 15, v - 30, 610, 57)
        label(c, row ? '次発' : '先発', x + 47, v, 23, '#efdfc7', 600, 'center', 52)
        label(c, 'サンダーバード', x + 85, v, 31, '#ffa464', 600, 'left', 174)
        label(c, clockText(last + row * t.period), x + 318, v, 34, '#ff6b62', 660, 'center', 98)
        label(c, '敦賀', x + 407, v, 29, '#a2e676', 600, 'center', 68)
        label(c, i + 1 + '号車', x + 489, v, 27, '#a2e676', 600, 'center', 84)
        label(c, i === 0 ? 'グリーン車' : '指定席', x + 576, v, 27, '#a2e676', 600, 'center', 87)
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
      t.barrier === 'screen' ? board('関西空港・和歌山方面', 'Kansai-airport / Wakayama', '#15304a') : null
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
