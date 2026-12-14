import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, steel } from '../../core/art.ts'
import { onRamp, within, type Pos } from '../../core/world.ts'
import { carriages } from './carriages.ts'
import { areas, ramps } from './layout.ts'
import {
  barrierExtent,
  clockText,
  doorCenters,
  headlightEnd,
  ropePosts,
  trackFrame,
  tracks,
  trainState,
  type Track,
} from './rail.ts'

const plane = new T.PlaneGeometry()
const dark = 0x212b33
const aluminum = 0xb3c0c4
const porcelain = 0xe1e4df
const yellow = 0xffbc2f

function ballast() {
  const rand = random(733)
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#524e4d'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 21600; i++) {
      const x = rand() * 512
      const y = rand() * 512
      const w = rand() * 7 + 2
      c.fillStyle = ['#716e66', '#4f4845', '#7b7871', '#3b3936', '#5e5652'][i % 5]
      c.beginPath()
      c.moveTo(x - w / 2, y)
      c.lineTo(x, y - 0.7 * w)
      c.lineTo(x + w, y - 2)
      c.lineTo(x + 0.5 * w, y + 0.5 * w)
      c.fill()
      c.fillStyle = '#24262a'
      c.fillRect(x, y + 0.4 * w, w / 2, 1)
    }
  })
  map.wrapS = T.RepeatWrapping
  map.repeat.x = 200
  return new T.MeshStandardMaterial({ map, roughness: 0.98 })
}

function platformStrip() {
  const rand = random(103)
  const map = canvas(1024, 512, (c) => {
    c.fillStyle = '#838483'
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#c6c5bc' : '#c9cbc5'
      c.fillRect(i * 256 + 2, 0, 252, 512)
    }
    c.fillStyle = '#ecebe3'
    c.fillRect(0, 16, 1024, 29)
    c.fillStyle = '#a34a38'
    c.fillRect(0, 49, 1024, 46)
    for (let i = 0; i < 14500; i++) {
      c.fillStyle = i % 2 ? '#29252227' : '#ffffff40'
      c.fillRect(rand() * 1024, rand() * 512, rand() * 4, 2)
    }
    c.fillStyle = '#ede9d6'
    c.fillRect(0, 279, 1024, 34)
    for (let i = 0; i < 6; i++) {
      const x = (i * 1024) / 6
      c.fillStyle = '#ffbd26'
      c.fillRect(x + 1, 321, 168, 187)
      for (let j = 0; j < 20; j++) {
        const X = x + 18 + (j % 5) * 34
        const Y = 342 + Math.floor(j / 5) * 35
        for (const [dy, color] of [
          [3, '#b87618'],
          [-2, '#ffe184'],
          [0, '#ffd44d'],
        ] as const) {
          c.fillStyle = color
          c.beginPath()
          c.arc(X, Y + dy, 8.5, 0, 2 * Math.PI)
          c.fill()
        }
      }
      c.fillStyle = '#af721e'
      c.fillRect(x + 6, 481, 158, 13)
      c.fillStyle = '#ffe07b'
      c.fillRect(x + 6, 478, 158, 11)
    }
  })
  map.wrapS = T.RepeatWrapping
  map.repeat.x = 150
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.79 })
}

function trackBed(b: Batch, t: Track, side: number, gravel: T.Material, strip: T.Material) {
  const underground = t.y < 0
  const limit = underground ? 215 : 400
  const length = t.halfLength * 2
  const yaw = side > 0 ? 0 : Math.PI
  b.block(0, -1.517, -side * 0.2, 2 * limit, 0.264, 3.6, 0x4d5054)
  b.block(0, -1.381, -side * 0.2, 2 * limit, 3.6, 1, 0xffffff, gravel, 0, -Math.PI / 2, 0, plane)
  b.block(0, 0.017, side * 2.123, length, 1.046, 1, 0xffffff, strip, yaw, -Math.PI / 2, 0, plane)
  b.block(0, -0.151, side * 1.609, length, 0.32, 0.056, 0xadada4)
  b.block(0, -0.288, side * 1.617, length, 0.039, 0.11, dark)
  for (const z of [-0.55, 0.55]) {
    b.block(0, -1.166, z, limit * 2, 0.147, 0.055, 0x70503e, steel)
    b.block(0, -1.227, z, limit * 2, 0.03, 0.154, 0x634b40)
    b.block(0, -1.097, z, limit * 2, 0.043, 0.079, 0xaba8a3, steel)
  }
  for (let x = -t.halfLength - 20; x <= t.halfLength + 20; x += 0.64) {
    b.block(x, -1.317, 0, 0.225, 0.151, 2.126, underground ? 0x696c70 : 0x817c73)
    for (const z of [-0.55, 0.55]) b.block(x, -1.221, z, 0.154, 0.067, 0.324, 0x554b41, steel)
  }
  b.block(0, 3.965, 0, limit * 2, 0.027, 0.024, 0x473e3d)
  for (let x = -t.halfLength; x <= t.halfLength; x += 10) {
    b.block(x, -0.171, 1.574 * side, 0.046, 0.29, 0.061, dark)
    b.block(x + 1, -0.358, side * 1.562, 0.716, 0.043, 0.112, 0xffdf9e, glow)
    b.block(x, 4.168, 0, 0.037, 0.412, 0.036, 0x414552)
    b.block(x, 4.309, -side * 0.819, 0.095, 0.087, 1.83, 0x586069)
  }
  b.block(0, 4.375, 0, limit * 2, 0.029, 0.03, 0x404048)
  for (const s of [-1, 1]) {
    const start = underground ? t.halfLength : 323
    const span = limit - start
    const mid = s * (start + span / 2)
    const shade = underground ? 0x272d32 : 0x46505a
    b.block(mid, 4.511, 0, span, 0.211, 3.77, shade)
    b.block(s * limit, 1.576, 0, 0.27, 5.942, 3.68, 0x090e15)
    for (const z of [-1.85, 1.85]) {
      b.block(mid, 1.56, z, span, 5.99, 0.207, shade)
      for (let i = 1; i < span; i += 8) {
        b.block(s * (start + i), 1.54, z * 0.925, 0.38, 5.77, 0.11, 0x41464a)
        b.block(s * (start + i), 2.715, z * 0.895, 0.493, 0.068, 0.094, 0xd6e8e8, glow)
      }
    }
    if (underground) continue
    const run = start - t.halfLength
    for (const z of [-1.89, 1.89])
      b.block(s * (t.halfLength + run / 2), -0.972, z, run, 1.03, 0.178, 0x787f82)
    for (let x = 158; x <= start; x += 22) {
      b.block(s * x, 1.624, -side * 1.798, 0.139, 5.96, 0.155, 0x657178)
      b.block(s * x, 4.402, -side * 0.648, 0.137, 0.133, 2.317, 0x647179)
    }
  }
}

function boardingMarks(b: Batch, t: Track, side: number) {
  const ink = '#' + new T.Color(t.color).getHexString()
  const map = canvas(512, 192, (c) => {
    c.fillStyle = '#f5efe4'
    c.fillRect(0, 0, 512, 192)
    c.fillStyle = ink
    c.fillRect(7, 7, 498, 178)
    label(c, '↑', 73, 98, 121, '#fff', 800, 'center')
    label(c, t.line, 142, 57, 61, '#fff', 700, 'left', 336)
    label(c, t.cars + '両   乗車位置', 142, 132, 44, '#fff', 650, 'left', 325)
  })
  const mat = new T.MeshStandardMaterial({ map })
  const yaw = side > 0 ? 0 : Math.PI
  for (const x of doorCenters(t)) {
    b.block(x, 0.024, side * 2.879, 0.866, 0.326, 1, 0xffffff, mat, yaw, -Math.PI / 2, 0, plane)
    for (const d of [-1, 1]) {
      b.block(x + d * 0.578, 0.019, side * 3.169, 0.035, 0.008, 0.885, 0xf9f6e8)
      b.block(x + d * 0.483, 0.019, side * 3.593, 0.172, 0.008, 0.035, t.color)
    }
  }
}

function barriers(parent: T.Group, b: Batch, t: Track, side: number) {
  const z = side * 1.804
  const full = t.barrier === 'screen'
  const extent = barrierExtent(t)
  if (t.barrier === 'paint') return
  if (!full) {
    for (const s of [-1, 1]) {
      const span = t.halfLength - extent
      for (const h of [0.268, 0.627, 1.128])
        b.block(s * (extent + span / 2), h, z, span, 0.075, 0.069, aluminum, steel)
      for (let x = extent; x <= t.halfLength; x += 2.5)
        b.block(s * x, 0.566, z, 0.079, 1.13, 0.089, aluminum, steel)
    }
  }
  if (t.barrier === 'rope') {
    const lift = new T.Group()
    const sleeve = new T.Group()
    parent.add(lift, sleeve)
    const moving = new Batch(lift)
    const supports = new Batch(sleeve)
    for (const x of ropePosts(t)) {
      b.block(x, 0.724, z, 0.437, 1.449, 0.25, aluminum, steel)
      b.block(x, 0.722, z + side * 0.133, 0.287, 1.313, 0.032, porcelain)
      b.block(x, 1.434, z, 0.457, 0.1, 0.27, dark)
      b.block(x, 1.118, z + side * 0.165, 0.134, 0.06, 0.025, 0x4cffb8, glow)
      supports.block(x, 0.726, z - side * 0.078, 0.2, 1.447, 0.123, aluminum, steel)
      moving.block(x, 0.766, z - side * 0.131, 0.101, 1.162, 0.084, yellow)
    }
    for (let i = 0; i < 5; i++)
      moving.block(0, 0.29 + i * 0.238, z - side * 0.123, extent * 2, 0.021, 0.021, i % 2 ? dark : yellow)
    moving.finish()
    supports.finish()
    return (open: number) => {
      lift.position.y = open * 1.953
      sleeve.position.y = lift.position.y / 2
    }
  }
  const gates = [-1, 1].map((dir) => {
    const group = new T.Group()
    parent.add(group)
    return { group, dir, batch: new Batch(group) }
  })
  const half = full ? 0.818 : 0.941
  const height = full ? 2.522 : 1.284
  const doors = doorCenters(t)
  let start = -extent
  for (const x of [...doors, extent + half]) {
    const width = x - half - start
    const mid = start + width / 2
    if (full) {
      b.block(mid, 1.271, z, width, 2.509, 0.037, 0x90b1bd, glass)
      b.block(mid, 0.115, z, width, 0.223, 0.197, dark)
      const posts = Math.ceil(width / 1.61)
      for (let i = 0; i <= posts; i++)
        b.block(start + (width * i) / posts, 1.262, z, 0.065, 2.52, 0.148, aluminum, steel)
    } else {
      b.block(mid, 0.638, z, width, 1.276, 0.243, porcelain)
      b.block(mid, 1.265, z, width, 0.041, 0.253, aluminum, steel)
      b.block(mid, 0.083, z, width, 0.164, 0.254, dark)
      for (const d of [-1, 1]) {
        const edge = mid + d * (width / 2 - 0.145)
        b.block(edge, 1.229, z, 0.29, 0.091, 0.267, yellow)
        b.block(edge, 1.068, z + side * 0.125, 0.155, 0.145, 0.024, dark)
        b.block(edge, 1.091, z + side * 0.144, 0.076, 0.041, 0.021, 0x57e4ae, glow)
        b.block(edge - d * 0.852, 0.669, z + side * 0.126, 0.027, 1.173, 0.023, 0x808a89)
      }
    }
    b.block(mid, 0.824, z + 0.13 * side, width, 0.121, 0.021, t.color)
    start = x + half
    if (x >= extent) break
    for (const { batch, dir } of gates) {
      const X = x + (dir * half) / 2
      batch.block(X, height / 2, z, half, height - 0.076, 0.039, 0x87b7bf, glass)
      batch.block(X, 0.184, z, half, 0.266, 0.082, porcelain)
      batch.block(X, height - 0.088, z, half, 0.103, 0.086, aluminum, steel)
      batch.block(X, 0.824, z, half, 0.122, 0.059, t.color)
      batch.block(x + dir * 0.032, height / 2, z, 0.057, height - 0.077, 0.086, full ? dark : yellow)
    }
  }
  if (full) {
    b.block(0, 3.282, z, extent * 2, 1.537, 0.292, dark)
    b.block(0, 2.584, z + side * 0.148, extent * 2, 0.061, 0.043, 0x63c9ec, glow)
    for (const x of doors) b.block(x, 2.766, z + side * 0.152, 1.668, 0.079, 0.044, 0xc4ffee, glow)
  }
  for (const g of gates) g.batch.finish()
  return (open: number) => {
    for (const g of gates) g.group.position.x = open * half * g.dir
  }
}

function departures(b: Batch, t: Track, side: number) {
  const map = canvas(1024, 288, () => {})
  const c = (map.image as HTMLCanvasElement).getContext('2d')!
  const display = new T.MeshBasicMaterial({ map, toneMapped: false })
  const accent = '#' + new T.Color(t.color).getHexString()
  const z = side * 3.04
  for (const x of [-84, -28, 28, 84]) {
    b.block(x, 3.029, z, 0.21, 0.76, 2.584, dark)
    for (const s of [-1, 1]) {
      b.wall(x + s * 0.112, 3.034, z, 2.467, 0.689, (s * Math.PI) / 2, display)
      b.block(x, 3.921, z + s * 0.832, 0.056, 1.106, 0.061, aluminum, steel)
    }
  }
  let last = ''
  return (state: ReturnType<typeof trainState>) => {
    const eta = clockText(state.departure)
    const status =
      state.phase === 'stopped'
        ? state.doors === 1
          ? '停車中'
          : 'ドア注意'
        : state.phase === 'approach'
          ? '電車がまいります'
          : '次の電車'
    if (status + eta === last) return
    last = status + eta
    c.fillStyle = '#131a21'
    c.fillRect(0, 0, 1024, 288)
    c.fillStyle = accent
    c.fillRect(0, 0, 169, 288)
    c.fillRect(169, 84, 855, 6)
    label(c, String(t.number), 84, 119, 137, '#fff', 750, 'center', 153)
    label(c, 'のりば', 84, 237, 42, '#fff', 650, 'center')
    label(c, t.line, 201, 45, 51, '#f4f5ec', 700, 'left', 402)
    label(c, status, 993, 45, 42, state.phase === 'approach' ? '#ff7251' : '#aaeab9', 700, 'right', 343)
    label(c, t.service, 199, 149, 65, '#70dcff', 700, 'left', 252)
    label(c, eta, 478, 149, 69, '#ffb747', 650)
    label(c, t.destination, 994, 147, 73, '#ffe689', 650, 'right', 288)
    label(c, t.cars + ' 両', 201, 239, 50, '#f7eed7')
    label(c, t.english, 992, 237, 51, '#f7eed7', 600, 'right', 574)
    map.needsUpdate = true
  }
}

export function trains(scene: T.Scene) {
  const concourses = areas.filter((a) => a.y === 0 && ['hall', 'paid', 'mall'].includes(a.style))
  const islands = areas.filter((a) => a.y < 0 && a.style === 'platform')
  const stairs = ramps.filter((r) => islands.some((a) => a.y === r.from.y && within(a, r.from.x, r.from.z)))
  const gravel = ballast()
  const strip = platformStrip()
  const units = tracks.map((t) => {
    const { side, yaw } = trackFrame(t)
    const group = new T.Group()
    group.name = 'track-' + t.number
    group.position.set(t.x, t.y, t.z)
    group.rotation.y = yaw
    scene.add(group)
    const base = new Batch(group)
    trackBed(base, t, side, gravel, strip)
    base.finish()
    const platform = new T.Group()
    group.add(platform)
    const edge = new Batch(platform)
    boardingMarks(edge, t, side)
    const gates = barriers(platform, edge, t, side)
    const updates = departures(edge, t, side)
    edge.finish()
    const move = carriages(group, t)
    return { group, platform, t, move, gates, updates }
  })
  return (time: number, p: Pos) => {
    // Warm up a level on its stairway, while the slab still obscures the platform.
    const elevated = p.y > 0 || (p.y === 0 && !concourses.some((a) => within(a, p.x, p.z)))
    const underground =
      p.y <= -6 &&
      ((p.y < -6 && islands.some((a) => within(a, p.x, p.z))) || stairs.some((r) => onRamp(r, p.x, p.z, 2)))
    for (const { group, platform, t, move, gates, updates } of units) {
      group.visible = t.y < 0 ? underground : elevated
      if (!group.visible) continue
      const along = p[t.axis] - t[t.axis]
      const cross = t.axis === 'x' ? p.z - t.z : p.x - t.x
      const lateral = Math.hypot(cross, p.y - t.y)
      group.visible = lateral < (t.y < 0 ? 65 : 235)
      if (!group.visible) continue
      platform.visible = lateral < 110 && Math.abs(along) < t.halfLength + 94
      const state = trainState(t, time)
      if (platform.visible) {
        gates?.(state.doors)
        updates(state)
      }
      move(state, headlightEnd(t, time), along, lateral, Math.abs(p.y - t.y) < 3.5)
    }
  }
}
