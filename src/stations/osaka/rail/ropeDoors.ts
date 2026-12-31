import { Group, MeshBasicMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glow, label, rod16, steel, type Batch } from '../../../core/art.ts'
import { signMaterial } from '../signage/index.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { carLength, ropeCabinets, trackAt, type Track, type TrainState } from './rail.ts'
import { TrackBatch } from './trackBatch.ts'

const bonnet = new RoundedBoxGeometry(0.305, 0.103, 0.146, 1, 0.034)

function warning() {
  return signMaterial('rope-cautions', 0.485, 0.247, (c, w, h) => {
    c.fillStyle = '#f9f8f5'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 3; ++i) {
      const x = w * (i + 0.5) / 3
      c.strokeStyle = '#c5272f'
      c.lineWidth = h * 0.045
      c.beginPath()
      c.arc(x, h * 0.29, h * 0.21, 0, Math.PI * 2)
      c.moveTo(x - h * 0.16, h * 0.14)
      c.lineTo(x + h * 0.16, h * 0.44)
      c.stroke()
      c.fillStyle = '#1d2123'
      c.fillRect(x - h * 0.046, h * 0.2, h * 0.092, h * 0.187)
    }
    label(c, 'ロープにご注意', w / 2, h * 0.68, h * 0.19, '#22252a', 750, 'center', w * 0.9)
    label(c, 'Keep clear', w / 2, h * 0.879, h * 0.141, '#36393d', 600, 'center', w * 0.84)
  }, { name: 'Rising rope caution', theme: 'oscLight', texts: ['ロープにご注意', 'Keep clear'], role: 'jr-rope' })
}

function cables(b: TrackBatch, t: Track, from: number, to: number, z: number) {
  // A tensioned span is a chord, not a tangent at its midpoint. Unlike
  // TrackBatch.block, the inherited pipe takes world X/Z endpoints.
  const a = trackAt(t, from, z), c = trackAt(t, to, z)
  const length = Math.hypot(c.x - a.x, c.z - a.z)
  const dx = (c.x - a.x) / length, dz = (c.z - a.z) / length
  const { paintedSteel } = jrPbr()
  for (let j = 0; j < 5; j++) {
    const y = 0.29 + j * 0.238
    b.pipe(a.x, y, a.z, c.x, y, c.z, 0.026, j === 0 || j === 4 ? 0xee3034 : 0xffdd27,
      paintedSteel, false, true)
    for (const end of [a, c]) {
      const dir = end === a ? 1 : -1
      const sleeve = (u: number, v: number, diameter: number, tint: number) =>
        b.pipe(end.x + dir * u * dx, y, end.z + dir * u * dz,
          end.x + dir * v * dx, y, end.z + dir * v * dz, diameter, tint, steel, false, true)
      sleeve(0.052, 0.23, 0.042, 0xbfc7ca)
      sleeve(0.103, 0.139, 0.062, 0x758187)
      sleeve(0.195, 0.217, 0.052, 0xe2e7e4)
    }
  }
}

// The two sleeves in a main case can serve different lengths of train.
// Batch equal strokes, not the whole platform: the outer four cars of a
// twelve-car berth stay closed for an eight-car service.
export function ropeDoors(parent: Group, b: Batch, t: Track) {
  const side = t.side
  const z = side * 1.811
  const posts = ropeCabinets(t)
  const blue = 0x266dcb, white = 0xe4e5e2, ink = 0x1e252e, cap = 0xffc70f
  const stroke = 1.953
  const notice = warning()
  const { paintedSteel, matteRubber } = jrPbr()
  const groups = new Map<number, {
    moving: TrackBatch; support: TrackBatch; rods: Group; sleeves: Group; lamp: MeshBasicMaterial
  }>()
  for (const [i, { x, width }] of posts.entries()) {
    b.block(x, 0.672, z, width, 1.344, 0.261, white, paintedSteel)
    b.block(x, 1.165, z, width + 0.006, 0.104, 0.27, blue, paintedSteel)
    b.block(x, 0.057, z, width + 0.025, 0.098, 0.278, 0xb0b9bd, steel)
    b.block(x, 1.35, z, width + 0.008, 0.036, 0.281, 0xc8ced0, steel)
    for (const d of [-1, 1]) {
      const edge = x + d * (width/2 - 0.165)
      const face = x + d * (width / 2 + 0.009)
      b.block(edge, 1.409, z + side * 0.061, 1, 1, 1, cap, paintedSteel, 0, 0, 0, bonnet)
      b.block(edge, 1.309, z + 0.131 * side, 0.14, 0.053, 0.015, ink, paintedSteel)
      b.block(edge, 1.31, z + 0.142 * side, 0.056, 0.022, 0.013, 0x73d9ef, glow)
      b.block(face, 0.778, z + side * 0.041, 0.027, 1.098, 0.056, 0xffffff, matteRubber)
      b.block(face + d * 0.015, 0.778, z + side * 0.041, 0.008, 1.058, 0.026, 0x182e41, steel)
      for (const y of [0.292, 0.758, 1.267]) {
        b.block(face + d * 0.02, y, z + side * 0.041, 0.036, 0.008, 0.036, 0x547493, steel, 0, 0, Math.PI / 2, rod16)
        b.block(face, y, z + side * 0.099, 0.027, 0.024, 0.027, ink, steel, 0, 0, Math.PI / 2, rod16)
      }
      if (width > 1) {
        b.block(x + d * 0.683, 0.481, z + side * 0.132, 0.012, 0.819, 0.01, 0x859093)
        b.block(x + d * 0.6, 0.828, z + side * 0.148, 0.085, 0.105, 0.033, 0xc1c8c3, steel)
      }
    }
    b.wall(x, 0.907, z + side * 0.144, 0.485, 0.247, side < 0 ? Math.PI : 0, notice)
    if (!i) continue
    const a = posts[i - 1]
    const from = a.x + a.width/2 - 0.102
    const to = x - width/2 + 0.102
    const cars = Math.abs((from + to) / 2) < 4 * carLength ? 8 : 12
    let g = groups.get(cars)
    if (!g) {
      const rods = new Group(), sleeves = new Group()
      rods.userData.liftOpenY = stroke
      sleeves.userData.liftOpenY = stroke / 2
      parent.add(rods, sleeves)
      const lamp = new MeshBasicMaterial({ name: 'Rope gate beacon', color: 0xe74732, toneMapped: false })
      lamp.userData.reactive = 0.8
      g = { moving: new TrackBatch(rods, t), support: new TrackBatch(sleeves, t), rods, sleeves, lamp }
      groups.set(cars, g)
    }
    for (const u of [from, to]) {
      g.support.block(u, 0.726, z - side * 0.079, 0.205, 1.447, 0.122, 0xb0b9bd, steel)
      g.moving.block(u, 0.766, z - side * 0.131, 0.121, 1.162, 0.084, white, paintedSteel)
      g.moving.block(u, 0.284, z - side * 0.131, 0.125, 0.178, 0.089, cap, paintedSteel)
      const pod = u + (u === from ? -1 : 1) * 0.063
      b.block(pod, 1.462, z + side * 0.061, 0.135, 0.022, 0.09, ink, paintedSteel)
      b.block(pod, 1.48, z + side * 0.061, 0.106, 0.023, 0.065, 0xffffff, g.lamp)
    }
    cables(g.moving, t, from, to, z - side * 0.123)
  }
  for (const g of groups.values()) {
    g.moving.finish()
    g.support.finish()
  }
  return (state: TrainState) => {
    for (const [cars, g] of groups) {
      g.rods.position.y = state.activeTrip.cars >= cars ? state.doors * stroke : 0
      g.sleeves.position.y = g.rods.position.y / 2
      g.lamp.color.setHex(g.rods.position.y === 0 ? 0xe74732 : g.rods.position.y === stroke ? 0x48e0a5 : 0xffb224)
    }
  }
}
