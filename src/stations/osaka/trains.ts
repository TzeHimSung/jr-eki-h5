import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, board, canvas, glass, glow, label, random, steel, type Color } from '../../core/art.ts'
import { contains, onRamp, type Pos } from '../../core/world.ts'
import { carriages } from './carriages.ts'
import { areas, ramps } from './layout.ts'
import { bindGates } from './railMotion.ts'
import { betweenRails, distantDecks, ribbon, viaductWidth } from './railSurfaces.ts'
import {
  barrierExtent,
  carLength,
  carNumber,
  clockText,
  doorCenters,
  headlightEnd,
  ropePosts,
  nearestOnTrack,
  trackAt,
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
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.79 })
}

// Author in track coordinates, but batch in world X/Z. Stretch long rails
// between adjacent samples instead of rotating the whole railway around zero.
class TrackBatch extends Batch {
  track: Track
  constructor(parent: T.Group, track: Track) {
    super(parent)
    this.track = track
  }

  override block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Color,
    m?: T.Material,
    ry = 0,
    rx = 0,
    rz = 0,
    geo?: T.BufferGeometry,
  ) {
    if (w > 2 && !ry && !rx && !rz && !geo) {
      const end = x + w / 2
      let start = x - w / 2
      let a = trackAt(this.track, start, z)
      while (start < end - 0.0001) {
        let step = Math.min(end - start, this.track.y < 0 ? 6 : 28)
        let b = trackAt(this.track, start + step, z)
        // Straight approaches need only a handful of members. On curves
        // shorten the chord until its midpoint is within 18 mm of the arc.
        while (step > 3) {
          const mid = trackAt(this.track, start + step / 2, z)
          if (Math.hypot(mid.x - (a.x + b.x) / 2, mid.z - (a.z + b.z) / 2) < 0.018) break
          step /= 2
          b = mid
        }
        const yaw = Math.atan2(a.z - b.z, b.x - a.x)
        const length = Math.hypot(b.x - a.x, a.z - b.z)
        const overlap = 0.002 + d * Math.abs(b.yaw - a.yaw)
        super.block((a.x + b.x) / 2, y, (a.z + b.z) / 2, length + overlap, h, d, color, m, yaw)
        start += step
        a = b
      }
    } else {
      const p = trackAt(this.track, x, z)
      super.block(p.x, y, p.z, w, h, d, color, m, p.yaw + ry, rx, rz, geo)
    }
  }
}

// The linked girders carry the line outside the station envelope. No opaque
// tube on the open-air approaches, no slab across the station's stair wells.
function viaduct(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'jr-viaduct'
  scene.add(group)
  const detail = new T.Group()
  group.add(
    detail,
    new T.Mesh(distantDecks(), new T.MeshStandardMaterial({ color: 0x525c62, flatShading: true })),
  )
  const b = new Batch(detail)
  for (const [start, end] of [
    [-600, -196],
    [116, 600],
  ]) {
    for (let x = start; x < end; x += 4) {
      const a = viaductWidth(x),
        c = viaductWidth(x + 4)
      const z = (a.north + a.south + c.north + c.south) * 0.25
      const span = (a.south + c.south - a.north - c.north) * 0.5
      b.block(x + 2, 4.28, z, 4, 0.15, span, 0x555f63)
      if ((x - start) % 8 === 0) {
        b.block(x + 2, 4.12, z, 0.24, 0.25, span, 0x374349, steel)
        b.block(x + 2, 3.98, z, 0.64, 0.06, span, 0x718084, steel)
        for (let u = -span / 2 + 4; u < span / 2 - 2; u += 7.5) {
          b.block(x + 2.42, 4.062, z + u, 0.29, 0.136, 2.44, 0x202c33)
          b.block(x + 2.42, 3.99, z + u, 0.23, 0.03, 2.26, 0xffebcd, glow)
        }
      }
      for (const side of ['north', 'south'] as const) {
        const sign = side === 'south' ? 1 : -1
        const center = (a[side] + c[side]) / 2
        const length = Math.hypot(4, a[side] - c[side])
        const yaw = Math.atan2(a[side] - c[side], 4)
        b.block(x + 2, 4.68, center, length + 0.012, 1.43, 0.35, 0x757f82, steel, yaw)
        for (const y of [4, 4.93, 5.4]) {
          b.block(x + 2, y, center, length + 0.012, 0.093, 0.55, 0xa6afb0, steel, yaw)
        }
        b.block(x + 2, 4.61, center + sign * 0.19, 0.152, 1.33, 0.18, 0x44535a, steel, yaw)
        b.block(x + 2, 5.814, center, 0.102, 0.93, 0.091, 0x879194, steel, yaw)
        for (const y of [5.7, 6.23]) b.block(x + 2, y, center, length, 0.053, 0.063, aluminum, steel, yaw)
        for (const y of [4.22, 4.37])
          b.block(x + 2, y, center + sign * 0.267, length, 0.061, 0.051, 0x303c42, steel, yaw)
      }
    }
  }
  b.finish()
  return { group, detail }
}

function trackBed(b: TrackBatch, ties: TrackBatch, t: Track, gravel: T.Material, strip: T.Material) {
  const { side, start, end } = t
  const underground = t.y < 0
  const from = underground ? start - 92 : -595
  const to = underground ? end + 92 : 630
  const bed = (from + to) / 2
  const mid = (start + end) / 2
  const length = end - start
  b.block(bed, -1.52, 0, to - from, 0.265, 3.64, 0x4d5054)
  b.parent.add(new T.Mesh(ribbon(t, from, to, -1.625, 1.625, -1.381, 3.4), gravel))
  b.parent.add(new T.Mesh(ribbon(t, start, end, side * 1.596, side * 2.642, 0.017, 2), strip))
  b.block(mid, -0.151, side * 1.609, length, 0.32, 0.056, 0xadada4)
  b.block(mid, -0.288, side * 1.617, length, 0.039, 0.11, dark)
  b.block(mid, -0.907, side * 1.767, length, 1.261, 0.239, 0x5c5b59)
  if (t.number === 24) {
    // Guide channels were in construction on the Kyoto side in autumn 2026.
    for (const z of [1.825, 1.919]) b.block(mid, 0.022, z, length - 8, 0.012, 0.046, 0x747c7d, steel)
  }
  for (const z of [-0.566, 0.566]) {
    b.block(bed, -1.166, z, to - from, 0.147, 0.055, 0x70503e, steel)
    b.block(bed, -1.227, z, to - from, 0.03, 0.154, 0x634b40)
    b.block(bed, -1.097, z, to - from, 0.043, 0.079, 0xbabbb7, steel)
  }
  for (let x = start - 24; x < end + 24; x += 0.64) {
    ties.block(x, -1.317, 0, 0.225, 0.151, 2.126, underground ? 0x696c70 : 0x817c73)
    for (const z of [-0.566, 0.566]) ties.block(x, -1.221, z, 0.154, 0.067, 0.324, 0x554b41, steel)
  }
  b.block(bed, 3.965, 0, to - from, 0.027, 0.024, 0x473e3d)
  for (let x = start; x < end - 1; x += 10) {
    b.block(x, -0.171, 1.574 * side, 0.046, 0.29, 0.061, dark)
    b.block(x + 1, -0.358, side * 1.562, 0.716, 0.043, 0.112, 0xffdf9e, glow)
    b.block(x, 4.168, 0, 0.037, 0.412, 0.036, 0x414552)
    b.block(x, 4.309, -side * 0.819, 0.095, 0.087, 1.83, 0x586069)
  }
  b.block(bed, 4.375, 0, to - from, 0.029, 0.03, 0x404048)
  if (underground) {
    // Only the two outside walls bound the cavern. Tracks 22 and 23 share
    // the central void, giving sight lines to the opposite island.
    if (t.number === 21 || t.number === 24) {
      const wall = -side * 2.59
      b.block(mid, 1.56, wall, length, 6.28, 0.28, 0x3b444d)
      for (const y of [0.15, 1.11, 3.18]) b.block(mid, y, wall + side * 0.18, length, 0.098, 0.129, 0x6e787f)
      for (let x = start; x < end; x += 6) b.block(x, 1.59, wall + side * 0.13, 0.216, 6.09, 0.25, 0x5d6b75)
    }
    for (const [a, c] of [
      [from, start],
      [end, to],
    ]) {
      const center = (a + c) / 2,
        span = c - a
      b.block(center, 4.511, 0, span, 0.211, 4.04, 0x272d32)
      b.block(a === from ? a : c, 1.576, 0, 0.27, 5.942, 3.91, 0x090e15)
      for (const z of [-1.94, 1.94]) {
        b.block(center, 1.56, z, span, 5.99, 0.207, 0x272d32)
        for (let x = a; x < c; x += 8) {
          b.block(x, 1.54, z * 0.925, 0.38, 5.77, 0.11, 0x41464a)
          b.block(x, 2.715, z * 0.895, 0.493, 0.068, 0.094, 0xd6e8e8, glow)
        }
      }
    }
  } else {
    for (const [a, c] of [
      [from, start],
      [end, to],
    ]) {
      for (let x = a + 8; x < c - 4; x += 26) {
        b.block(x, 1.624, -side * 1.743, 0.139, 5.96, 0.155, 0x657178)
        b.block(x, 4.402, -side * 0.648, 0.137, 0.133, 2.317, 0x647179)
        b.block(x, 4.155, 0, 0.071, 0.496, 0.07, dark)
      }
    }
  }
}

function numberAtlas() {
  const map = canvas(1024, 384, (c) => {
    c.fillStyle = '#0c243a'
    c.fillRect(0, 0, 1024, 384)
    for (let i = 0; i < 12; i++) {
      const x = (i % 4) * 256,
        y = Math.floor(i / 4) * 128
      label(c, String(i + 1), x + 77, y + 65, 94, '#fff', 740, 'center', 121)
      label(c, '号車', x + 185, y + 43, 43, '#fff', 670, 'center')
      label(c, 'Car', x + 185, y + 90, 38, '#cddae3', 570, 'center')
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function boardingMarks(b: Batch, t: Track, numbers: T.Material) {
  const { side } = t
  const ink = '#' + new T.Color(t.color).getHexString()
  const map = canvas(512, 192, (c) => {
    c.fillStyle = '#f5efe4'
    c.fillRect(0, 0, 512, 192)
    c.fillStyle = ink
    c.fillRect(7, 7, 498, 178)
    label(c, '↑', 73, 98, 121, '#fff', 800, 'center')
    label(c, t.line, 142, 57, 61, '#fff', 700, 'left', 336)
    label(c, t.cars + '両   乗車位置', 142, 116, 39, '#fff', 650, 'left', 325)
    label(c, 'Boarding point', 142, 156, 27, '#fff', 600, 'left', 330)
  })
  const mat = new T.MeshStandardMaterial({ map })
  const yaw = side > 0 ? 0 : Math.PI
  const plates: T.BufferGeometry[] = []
  function plate(car: number, s: number, h: number, z: number, w: number, rot: number, flat = false) {
    const g = plane.clone()
    const p = trackAt(t, s, z)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = (car % 4) + 0.02 + uv.getX(i) * 0.96
      const v = 2 - Math.floor(car / 4) + 0.02 + uv.getY(i) * 0.96
      uv.setXY(i, u / 4, v / 3)
    }
    g.scale(w, w / 2, 1)
    if (flat) g.rotateX(-Math.PI / 2)
    plates.push(g.rotateY(p.yaw + rot).translate(p.x, h, p.z))
  }
  for (const x of doorCenters(t)) {
    b.block(x, 0.024, side * 2.879, 0.866, 0.326, 1, 0xffffff, mat, yaw, -Math.PI / 2, 0, plane)
    const car = carNumber(t, Math.floor(x / carLength + t.cars / 2)) - 1
    plate(car, x, 0.023, side * 3.279, 0.523, yaw, true)
    for (const d of [-1, 1]) {
      b.block(x + d * 0.578, 0.019, side * 3.169, 0.035, 0.008, 0.885, 0xf9f6e8)
      b.block(x + d * 0.483, 0.019, side * 3.593, 0.172, 0.008, 0.035, t.color)
    }
  }
  const full = t.barrier === 'screen'
  const airport = full ? board('関西空港・和歌山方面', 'Kansai-airport / Wakayama', '#15304a') : null
  for (let i = 0; i < t.cars; i++) {
    const x = (i - (t.cars - 1) / 2) * carLength
    const car = carNumber(t, i) - 1
    if (full && airport) {
      plate(car, x, 3.315, side * 1.985, 1.041, yaw)
      b.wall(x + 2.71, 3.315, side * 1.985, 3.69, 0.757, yaw, airport)
    } else {
      const z = side * 2.752
      b.block(x, 3.806, z, 0.093, 0.493, 0.904, dark)
      b.block(x, 3.601, z, 0.097, 0.072, 0.903, t.color)
      for (const d of [-1, 1]) {
        b.block(x, 4.226, z + 0.285 * d, 0.029, 0.409, 0.046, aluminum, steel)
        plate(car, x + 0.05 * d, 3.831, z, 0.796, (d * Math.PI) / 2)
      }
    }
  }
  b.parent.add(new T.Mesh(mergeGeometries(plates), numbers))
}

function barriers(parent: T.Group, b: Batch, t: Track, side: number) {
  const z = side * 1.804
  const full = t.barrier === 'screen'
  const extent = barrierExtent(t)
  if (t.barrier === 'paint') return
  if (!full) {
    for (const s of [-1, 1]) {
      const limit = s < 0 ? -t.start : t.end
      const span = limit - extent
      for (const h of [0.268, 0.627, 1.128])
        b.block(s * (extent + span / 2), h, z, span, 0.075, 0.069, aluminum, steel)
      for (let x = extent; x <= limit; x += 2.5) b.block(s * x, 0.566, z, 0.079, 1.13, 0.089, aluminum, steel)
    }
  }
  if (t.barrier === 'rope') {
    const lift = new T.Group()
    const sleeve = new T.Group()
    const stroke = 1.953
    lift.userData.liftOpenY = stroke
    sleeve.userData.liftOpenY = stroke / 2
    parent.add(lift, sleeve)
    const moving = new TrackBatch(lift, t)
    const supports = new TrackBatch(sleeve, t)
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
      lift.position.y = open * stroke
      sleeve.position.y = lift.position.y / 2
    }
  }
  const gates = [-1, 1].map((dir) => {
    const group = new T.Group()
    parent.add(group)
    return { group, dir, batch: new TrackBatch(group, t) }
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
    b.block(mid, 0.824, z + 0.13 * side, width, 0.121, 0.021, full ? 0x425b6d : t.color)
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
    for (const x of doors) {
      b.block(x, 2.766, z + side * 0.152, 1.668, 0.079, 0.044, 0xc4ffee, glow)
      for (const d of [-1, 1]) b.block(x + d * half, 1.76, z + side * 0.063, 0.041, 1.377, 0.045, dark)
    }
    for (let x = -extent; x < extent; x += 2.1)
      b.block(x, 3.36, z + side * 0.157, 0.019, 1.297, 0.031, 0x61717c)
  }
  const leaves = gates.map((g) => {
    g.batch.finish()
    return { dir: g.dir, move: bindGates(g.group, half) }
  })
  return (open: number) => {
    for (const leaf of leaves) leaf.move(open * half * leaf.dir)
  }
}

function departures(b: Batch, t: Track, side: number) {
  const map = canvas(1024, 288, () => {})
  const c = (map.image as HTMLCanvasElement).getContext('2d')!
  const display = new T.MeshBasicMaterial({ map, toneMapped: false })
  const accent = '#' + new T.Color(t.color).getHexString()
  const z = side * 3.04
  const boards = t.y < 0 ? [-83, -42, 12, 78] : [-130, -59, 13, 67, 104]
  for (const x of boards) {
    b.block(x, 3.029, z, 0.21, 0.76, 2.584, dark)
    for (const s of [-1, 1]) {
      b.wall(x + s * 0.112, 3.034, z, 2.467, 0.689, (s * Math.PI) / 2, display)
      b.block(x, 3.921, z + s * 0.832, 0.056, 1.106, 0.061, aluminum, steel)
    }
  }
  let last = ''
  return (state: ReturnType<typeof trainState>) => {
    const eta = clockText(state.departure)
    const arriving = state.phase === 'approach' && Math.abs(state.offset) < 480
    const status =
      state.phase === 'stopped'
        ? state.doors === 1
          ? '停車中'
          : 'ドア注意'
        : arriving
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
    label(c, 'のりば', 84, 212, 39, '#fff', 650, 'center')
    label(c, 'Platform', 84, 253, 28, '#fff', 650, 'center')
    label(c, t.line, 201, 45, 51, '#f4f5ec', 700, 'left', 402)
    label(c, status, 993, 45, 42, arriving ? '#ff7251' : '#aaeab9', 700, 'right', 343)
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
  const mezzanines = areas.filter((a) => a.y === 3)
  const lowerFlights = ramps.filter((r) => r.to.y === 3)
  const islands = areas.filter((a) => a.y < 0 && a.style === 'platform')
  const stairs = ramps.filter((r) => islands.some((a) => a.y === r.from.y && contains(a, r.from.x, r.from.z)))
  const bridge = viaduct(scene)
  const gravel = ballast()
  const strip = platformStrip()
  const numbers = numberAtlas()
  const drainage = new T.MeshStandardMaterial({ color: 0x494c50, roughness: 0.87 })
  const units = tracks.map((t, index) => {
    const group = new T.Group()
    group.name = 'track-' + t.number
    group.position.y = t.y
    scene.add(group)
    const bed = new T.Group(),
      sleepers = new T.Group()
    group.add(bed)
    bed.add(sleepers)
    const base = new TrackBatch(bed, t)
    const ties = new TrackBatch(sleepers, t)
    trackBed(base, ties, t, gravel, strip)
    if (t.side === 1 && t.number !== 24) {
      bed.add(new T.Mesh(betweenRails(t, tracks[index + 1]), drainage))
      for (const z of [-1.745, -1.858])
        base.block((t.end + t.start) / 2, -1.354, z, t.end - t.start, 0.078, 0.076, 0x444d4f, steel)
    }
    ties.finish()
    base.finish()
    bed.traverse((m) => {
      m.castShadow = false
    })
    const platform = new T.Group()
    group.add(platform)
    const edge = new TrackBatch(platform, t)
    boardingMarks(edge, t, numbers)
    const gates = barriers(platform, edge, t, t.side)
    const updates = departures(edge, t, t.side)
    edge.finish()
    const move = carriages(group, t)
    return { group, bed, sleepers, platform, t, move, gates, updates }
  })
  return (time: number, p: Pos) => {
    // Warm up a level on its stairway, while the slab still obscures the platform.
    const indoor =
      p.y === 0 && Math.abs(p.x) < 177 && Math.abs(p.z) < 66 && concourses.some((a) => contains(a, p.x, p.z))
    const mezzanine =
      p.y <= 3 &&
      (mezzanines.some((a) => contains(a, p.x, p.z, 0.2)) ||
        lowerFlights.some((r) => onRamp(r, p.x, p.z, 0.2)))
    const elevated = p.y >= 0 && !indoor && !mezzanine
    bridge.group.visible = p.y >= -1 && !indoor && !mezzanine
    bridge.detail.visible = Math.abs(p.z) < 340 && (p.x < -118 || p.x > 62 || Math.abs(p.z) > 65)
    const underground =
      p.y <= -6 &&
      ((p.y < -6 && islands.some((a) => contains(a, p.x, p.z, 1))) ||
        stairs.some((r) => onRamp(r, p.x, p.z, 2)))
    for (const { group, bed, sleepers, platform, t, move, gates, updates } of units) {
      group.visible = t.y < 0 ? underground : elevated
      if (!group.visible) continue
      const { along, cross } = nearestOnTrack(t, p.x, p.z)
      const lateral = Math.hypot(cross, p.y - t.y)
      group.visible = lateral < (t.y < 0 ? 65 : 235)
      if (!group.visible) continue
      bed.visible = lateral < (p.y === 6 ? 39 : 130)
      sleepers.visible = p.y !== 0 && lateral < 28 && along > t.start - 40 && along < t.end + 40
      platform.visible = lateral < 51 && along > t.start - 65 && along < t.end + 65
      const state = trainState(t, time)
      if (platform.visible) {
        gates?.(state.doors)
        updates(state)
      }
      move(state, headlightEnd(t, time), along, lateral, Math.abs(p.y - t.y) < 3.5)
    }
  }
}
