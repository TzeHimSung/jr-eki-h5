import * as T from 'three'
import { canvas, label } from '../../../core/art.ts'
import { context2D } from '../../../core/canvas.ts'
import type { Pos } from '../../../core/world.ts'
import { clockText } from '../rail/rail.ts'
import { nextDepartures } from '../rail/timetable.ts'
import { drawArrow } from '../signage/index.ts'
import { umekitaCareApproach, umekitaStallCounts } from './umekitaCareLayout.ts'
import { b1CentralVariableSignSpec, umekitaLaboFrame as frame, UMEKITA_B1_Y } from './umekitaLaboLayout.ts'

type Kind = keyof typeof umekitaStallCounts
const colors = { women: '#d94478', men: '#1971cb', accessible: '#18874e' }
const names = { women: ['女性', 'Women'], men: ['男性', 'Men'], accessible: ['多機能', 'Accessible'] }
function lcd(name: string, w: number, h: number, texts: string[], role: string, arrows?: string[]) {
  const map = canvas(w, h, () => {})
  map.generateMipmaps = false
  map.anisotropy = 1
  map.minFilter = T.LinearFilter
  const mat = new T.MeshBasicMaterial({ map, name, toneMapped: false })
  mat.userData.reactive = 0.8
  mat.userData.signMeta = { role, texts, arrows }
  return { mat, map, c: context2D(map.image) }
}

function directions(left: boolean) {
  const from = left ? 21 : 23
  const numbers = from + '・' + (from + 1)
  const line = '特急 ・ おおさか東線'
  const arrow = left ? 'left' : 'right'
  const { c, mat, map } = lcd(
    'Umekita central variable digital ' + (left ? 'left21' : 'right24'),
    912,
    180,
    [numbers, line],
    'umekita-variable-digital',
    [arrow],
  )
  let last = -1,
    next = 0
  function draw(time: number) {
    // A language swap or a departure can change the two rows, but the
    // approach arrow and the track numbers remain fixed on both cycles.
    if (time >= last && time < next) return
    last = time
    const cycle = Math.floor(time / 10)
    next = (cycle + 1) * 10
    const en = cycle % 2 === 1
    c.clearRect(0, 0, 912, 180)
    c.fillStyle = '#eef4f4'
    c.fillRect(0, 0, 912, 180)
    const ink = '#14191f'
    drawArrow(c, left ? 49 : 861, 89, 72, arrow, ink)
    label(c, numbers, left ? 188 : 723, 91, 71, ink, 790, 'center', 184)
    const x = left ? 314 : 10
    c.fillStyle = left ? '#c33324' : '#28568b'
    c.fillRect(left ? 297 : 609, 13, 5, 154)
    c.fillStyle = '#1b2531'
    c.fillRect(x, 9, 588, 49)
    const english = 'Limited Express / Osaka Higashi Line'
    label(c, en ? english : line, x + 294, 34, 29, '#ffffff', 690, 'center', 557)
    for (let j = 0; j < 2; j++) {
      const n = from + j
      const { trip, departure } = nextDepartures(n, time, 1)[0]
      next = Math.min(next, departure)
      const y = 86 + j * 57
      c.fillStyle = trip.kind === 'express' ? '#253248' : '#136379'
      c.fillRect(x, y - 20, 62, 40)
      label(c, String(n), x + 31, y, 29, '#ffffff', 760, 'center')
      label(c, clockText(departure), x + 132, y, 37, ink, 740, 'center', 119)
      label(
        c,
        en ? trip.trainNameEn || trip.serviceEn : trip.trainName || trip.service,
        x + 295,
        y,
        30,
        '#1e547f',
        700,
        'center',
        184,
      )
      label(c, en ? trip.english : trip.destination, x + 578, y, 34, ink, 710, 'right', 176)
    }
    map.needsUpdate = true
  }
  draw(0)
  return { mat, draw }
}

// A local, deterministic occupancy cycle, never live sensor information.
// The exterior LCD and the indicators over the doors use the very same state.
function vacancies(kind: Kind) {
  const count = umekitaStallCounts[kind]
  const { mat, map, c } = lcd(
    'Umekita restroom occupancy LCD ' + kind,
    288,
    118,
    ['空きあり', names[kind][1]],
    'umekita-restroom-occ',
  )
  const lights = Array.from(
    { length: count },
    (_, i) =>
      new T.MeshBasicMaterial({
        name: 'Cubicle ' + kind + ' ' + i,
        toneMapped: false,
      }),
  )
  let previous = ''
  function draw(time: number) {
    const step = Math.floor(time / 19),
      en = Math.floor(time / 8) % 2 === 1
    const key = step + ':' + en
    if (key === previous) return
    previous = key
    let free = 0
    for (const [i, light] of lights.entries()) {
      const vacant = (step + 3 * i + (kind === 'women' ? 2 : 0)) % 7 >= (kind === 'accessible' ? 2 : 3)
      light.color.setHex(vacant ? 0x72ebae : 0xf04a34)
      if (vacant) free++
    }
    c.clearRect(0, 0, 288, 118)
    c.fillStyle = '#f4f8fb'
    c.fillRect(0, 0, 288, 118)
    c.fillStyle = colors[kind]
    c.fillRect(0, 0, 288, 31)
    label(c, names[kind][Number(en)], 144, 16, 22, '#fff', 710, 'center')
    const caption = free ? (en ? 'Vacant' : '空きあり') : en ? 'In use' : '満室'
    label(c, caption, 144, 62, 39, free ? '#125f92' : '#af381b', 780, 'center', 269)
    label(c, (en ? 'Available ' : '空き個室 ') + free + '/' + count, 144, 99, 23, '#243843', 640, 'center', 258)
    map.needsUpdate = true
  }
  draw(0)
  return { mat, lights, draw }
}

export function umekitaIndicators() {
  const east = [directions(true), directions(false)]
  const care = { women: vacancies('women'), men: vacancies('men'), accessible: vacancies('accessible') }
  const rows = Object.values(care)
  const { u, v } = b1CentralVariableSignSpec
  const [x, z] = umekitaCareApproach
  const c = Math.cos(frame.yaw),
    s = Math.sin(frame.yaw)
  function update(time: number, p: Pos) {
    if (Math.abs(p.y - UMEKITA_B1_Y) > 2.45) return
    const a = p.x - frame.x,
      b = p.z - frame.z,
      U = a * c - b * s,
      V = a * s + b * c
    if (Math.abs(u - U) < 32 && Math.abs(v - V) < 18) for (const display of east) display.draw(time)
    if (Math.abs(x - U) < 23 && Math.abs(z - V) < 22) for (const row of rows) row.draw(time)
  }
  return { update, east, care }
}
