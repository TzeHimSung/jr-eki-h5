import * as T from 'three'
import { canvas, label, shadow, steel } from '../../core/art.ts'
import { loopSoffitY, type Bay } from './platformRoof.ts'
import { localMinutes, stationSign, type Track } from './rail.ts'

type Ink = CanvasRenderingContext2D
const black = 0x2e2e35
const graphite = 0x4d4c53
const blue = '#173b84'
const cap = new T.SphereGeometry(0.5, 16, 6, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2)
const panelFace = new T.PlaneGeometry()
const indirect = shadow.clone()
indirect.opacity = 0.21

function ceilingContact(b: Bay, x: number, z: number) {
  b.block(x, loopSoffitY - 0.004, z, 0.46, 0.41, 1, 0xffffff, shadow, 0, Math.PI / 2, 0, panelFace)
}

// The J and R share one upright on the lightbox and on the clock dial.
function monogram(c: Ink, x: number, y: number, scale: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.beginPath()
  c.moveTo(0, 18)
  c.lineTo(11, 18)
  c.lineTo(11, 32)
  c.bezierCurveTo(11, 39, 34, 39, 34, 32)
  c.lineTo(34, 0)
  c.lineTo(74, 0)
  c.bezierCurveTo(91, 0, 91, 29, 74, 29)
  c.lineTo(88, 47)
  c.lineTo(74, 47)
  c.lineTo(51, 19)
  c.lineTo(71, 19)
  c.bezierCurveTo(77, 19, 77, 10, 71, 10)
  c.lineTo(45, 10)
  c.lineTo(45, 32)
  c.bezierCurveTo(45, 53, 0, 53, 0, 32)
  c.closePath()
  c.fillStyle = color
  c.fill()
  c.restore()
}

export function loopPlate(t: Track, opposite: Track) {
  const next = stationSign(t)
  const previous = stationSign(opposite)
  const map = canvas(1536, 496, (c) => {
    const panel = c.createLinearGradient(0, 0, 0, 496)
    panel.addColorStop(0, '#fffde2')
    panel.addColorStop(0.72, '#f7ecd5')
    panel.addColorStop(0.72, '#ce3320')
    panel.addColorStop(1, '#bb2919')
    c.fillStyle = panel
    c.fillRect(0, 0, 1536, 496)
    monogram(c, 280, 48, 1.31, blue)
    c.fillStyle = blue
    c.fillRect(1412, 37, 87, 87)
    label(c, '阪', 1455, 80, 75, '#fffced', 670, 'center')
    label(c, '大　阪', 768, 124, 177, '#101015', 850, 'center')
    label(c, 'おおさか', 601, 277, 69, '#101015', 780, 'center')
    label(c, 'Ōsaka', 954, 277, 78, '#101015', 720, 'center', 253)
    const white = '#fff8e9'
    const neighbour = (stop: typeof next, x: number) => {
      label(c, stop.reading, x, 405, 49, white, 680)
      label(c, stop.english, x, 454, 41, white, 500, 'left', 213)
    }
    neighbour(next, next.right ? 1147 : 175)
    neighbour(previous, next.right ? 54 : 1288)
    // Only the departing neighbour gets the full-height white arrow.
    c.translate(next.right ? 1496 : 40, 427)
    c.scale(next.right ? -1 : 1, 1)
    c.beginPath()
    c.moveTo(0, 0)
    for (const [x, y] of [
      [42, -42],
      [61, -42],
      [27, -8],
      [99, -8],
      [99, 8],
      [27, 8],
      [61, 42],
      [42, 42],
    ])
      c.lineTo(x, y)
    c.closePath()
    c.fillStyle = white
    c.fill()
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false, name: 'Loop nameplate ' + t.number })
}

export function hangLoopPlate(b: Bay, sides: { side: number; material: T.Material }[], free: boolean) {
  // Under the bridge the two faces share one box. At the seats two
  // shallow cabinets straddle the existing post, below its diagonal ties.
  const y = free ? 2.92 : 3.046
  const top = y + 0.42
  const roof = free ? loopSoffitY : 4.495
  if (free) b.block(0, y, 0, 2.4, 0.84, 0.114, graphite, steel)
  if (free) b.block(0, roof - 0.002, 0, 4.1, 1.26, 1, 0xffffff, indirect, 0, Math.PI / 2, 0, panelFace)
  for (const { side, material } of sides) {
    if (!free) b.block(0, y, side * 0.297, 2.4, 0.84, 0.108, graphite, steel)
    const z = side * (free ? 0.061 : 0.355)
    b.wall(0, y, z, 2.288, 0.736, side > 0 ? 0 : Math.PI, material)
    for (const s of [-1, 1]) {
      b.block(0, y + s * 0.393, z, 2.4, 0.054, 0.022, black)
      b.block(s * 1.171, y, z, 0.058, 0.734, 0.022, black)
    }
    b.block(0, y - 0.421, z - side * 0.037, 2.36, 0.006, 0.046, 0xbbbab2, steel)
  }
  for (const x of [-0.706, 0.706]) {
    if (free) ceilingContact(b, x, 0)
    b.block(x, roof + 0.002, 0, 0.181, 0.222, 0.181, black, steel, 0, 0, 0, cap)
    b.pipe(x, roof - 0.094, 0, x, roof - 0.133, 0, 0.052, graphite, steel)
    b.pipe(x, roof - 0.122, 0, x, top + 0.142, 0, 0.035, black)
    b.pipe(x, top + 0.216, 0, x, top + 0.124, 0, 0.046, graphite, steel)
    b.block(x, top + 0.014, 0, 0.082, 0.035, free ? 0.086 : 0.653, black, steel)
    for (const s of [-1, 1]) {
      b.pipe(x + s * 0.029, top + 0.142, 0, x + s * 0.016, top + 0.027, 0, 0.016, graphite, steel)
      b.pipe(x - 0.044, top + 0.094 + s * 0.048, 0, x + 0.044, top + 0.094 + s * 0.048, 0, 0.02, black)
    }
  }
}

export function loopClock() {
  const map = canvas(512, 512, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false })
  let last = -1
  function update(time: number) {
    const minute = localMinutes(time)
    if (last === minute) return
    last = minute
    c.clearRect(0, 0, 512, 512)
    c.save()
    c.beginPath()
    c.roundRect(0, 0, 512, 512, 66)
    c.clip()
    const enamel = c.createRadialGradient(290, 206, 0, 255, 255, 340)
    enamel.addColorStop(0, '#135537')
    enamel.addColorStop(0.77, '#09402c')
    enamel.addColorStop(1, '#052217')
    c.fillStyle = enamel
    c.fillRect(0, 0, 512, 512)
    monogram(c, 218, 143, 0.87, '#9cbe71')
    monogram(c, 221, 145, 0.81, '#206573')
    c.translate(256, 256)
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30
      const major = i % 5 === 0
      c.save()
      c.rotate(a)
      c.fillStyle = major ? '#c4ed5c' : '#bcda77'
      c.fillRect(major ? -7 : -2, -244, major ? 14 : 4, major ? 17 : 13)
      c.restore()
      if (major) {
        const hour = i / 5 || 12
        const r = hour >= 10 ? 181 : 190
        label(c, String(hour), r * Math.sin(a), -r * Math.cos(a), 72, '#c5ec56', 720, 'center')
      }
    }
    for (const [period, length, tail, width] of [
      [720, 139, 53, 21],
      [60, 211, 74, 13],
    ]) {
      c.save()
      c.rotate(((minute % period) * 2 * Math.PI) / period)
      c.fillStyle = '#0b291dc9'
      c.fillRect(4 - width / 2, 6 - length, width, length + tail)
      c.fillStyle = '#e1f55b'
      c.fillRect(-width / 2, -length, width, length + tail)
      c.restore()
    }
    c.fillStyle = '#797e2c'
    c.beginPath()
    c.arc(0, 0, 5, 0, Math.PI * 2)
    c.fill()
    // Slight reflections in the glass, not a separate transparent mesh.
    const reflection = c.createLinearGradient(-150, -250, -80, 30)
    reflection.addColorStop(0, '#edfaff13')
    reflection.addColorStop(0.41, '#edfaff05')
    reflection.addColorStop(0.43, '#edfaff29')
    reflection.addColorStop(0.45, '#edfaff09')
    reflection.addColorStop(0.56, '#edfaff13')
    reflection.addColorStop(0.59, '#edfaff03')
    reflection.addColorStop(1, '#edfaff00')
    c.fillStyle = reflection
    c.fillRect(-256, -256, 512, 512)
    c.restore()
    map.needsUpdate = true
  }
  update(0)
  return { material, update }
}

const panelY = 3.14
const width = 2.56
const height = 1.14
const pitch = 0.073
const rim = 0x303038
const plate = 0xd3dbe0
type DisplayFace = { d: number; material: T.Material }

function cabinet(b: Bay, z: number, roof: number, faces: DisplayFace[]) {
  const top = panelY + height / 2
  b.block(0, panelY, z, 0.29, height, width - 0.041, black)
  b.block(0, top + 0.012, z, 0.41, 0.037, width - 0.232, rim, steel)
  for (const s of [-1, 1]) {
    const post = z + s * 0.865
    if (roof === loopSoffitY) ceilingContact(b, 0, post)
    b.block(0, roof - 0.006, post, 0.223, 0.022, 0.209, plate)
    b.block(0, (roof + top) / 2, post, 0.098, roof - top, 0.102, black)
    b.block(0, top + 0.038, post, 0.175, 0.033, 0.261, graphite, steel)
    for (const u of [-1, 1]) {
      b.pipe(0, top + 0.045, post + u * 0.109, 0, top + 0.18, post + u * 0.035, 0.027, rim, steel, true)
      b.block(u * 0.063, top + 0.057, post + s * 0.101, 0.018, 0.019, 0.019, graphite, steel)
    }
  }
  // Two doors incline outwards at the head, leaving a dark V at each end.
  for (const { d, material } of faces) {
    const yaw = (d * Math.PI) / 2
    b.block(d * 0.146, panelY, z, width, height, 0.094, rim, steel, yaw, pitch)
    b.block(d * 0.196, panelY - 0.004, z, 2.513, 1.11, 1, 0xffffff, material, yaw, pitch, 0, panelFace)
    for (const s of [-1, 1])
      b.block(d * 0.193, panelY, z + s * 1.266, 0.026, 1.135, 0.028, black, undefined, yaw, pitch)
  }
  for (const u of [-1, 0, 1]) {
    b.block(0, panelY - 0.576, z + u * 1.036, 0.237, 0.031, 0.085, graphite, steel)
    b.block(0, panelY - 0.595, z + u * 1.036, 0.084, 0.023, 0.056, black)
  }
}

export function loopRack(
  b: Bay,
  bridge: boolean,
  boards: { track: Track; faces: DisplayFace[] }[],
  clock: T.Material,
) {
  // Only the exposed bays need a transom: under the bridge the four
  // square posts and the round clock tube bolt directly to the liner.
  const roof = bridge ? loopSoffitY : 4.54
  if (bridge) ceilingContact(b, 0, 0)
  else b.block(0, roof + 0.066, 0, 0.231, 0.134, 6.043, 0x53595d, steel)
  for (const { track, faces } of boards) {
    const z = -track.side * 1.743
    cabinet(b, z, roof, faces)
    if (bridge) b.block(0, roof - 0.002, z, 1.87, 3.92, 1, 0xffffff, indirect, 0, Math.PI / 2, 0, panelFace)
  }
  b.block(0, roof - 0.006, 0, 0.206, 0.019, 0.176, plate)
  b.pipe(0, panelY + 0.394, 0, 0, roof, 0, 0.068, plate)
  b.block(0, panelY + 0.406, 0, 0.107, 0.038, 0.182, graphite, steel)
  b.block(0, panelY, 0, 0.259, 0.804, 0.806, plate, steel)
  for (const s of [-1, 1]) {
    b.block(s * 0.132, panelY, 0, 0.018, 0.792, 0.791, 0xadb4b8)
    b.wall(s * 0.144, panelY, 0, 0.709, 0.709, (s * Math.PI) / 2, clock)
    for (const z of [-0.378, 0.378])
      b.pipe(s * 0.138, panelY - 0.3, z, s * 0.149, panelY - 0.3, z, 0.016, graphite, steel)
  }
}
