import { Group } from 'three'
import { glow, label, steel, type Batch } from '../../../core/art.ts'
import { signMaterial } from '../signage/index.ts'
import { carLength, ropeCabinets, type Track, type TrainState } from './rail.ts'
import { TrackBatch } from './trackBatch.ts'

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
  const groups = new Map<number, { moving: TrackBatch; support: TrackBatch; rods: Group; sleeves: Group }>()
  for (const [i, { x, width }] of posts.entries()) {
    b.block(x, 0.672, z, width, 1.344, 0.261, white, steel)
    b.block(x, 1.165, z, width + 0.006, 0.104, 0.27, blue)
    b.block(x, 0.057, z, width + 0.025, 0.098, 0.278, 0xb0b9bd, steel)
    b.block(x, 1.35, z, width + 0.008, 0.036, 0.281, 0xc8ced0, steel)
    for (const d of [-1, 1]) {
      const edge = x + d * (width/2 - 0.165)
      b.block(edge, 1.409, z, 0.305, 0.103, 0.264, cap)
      b.block(edge, 1.309, z + 0.131 * side, 0.14, 0.053, 0.015, ink)
      b.block(edge, 1.31, z + 0.142 * side, 0.056, 0.022, 0.013, 0x73d9ef, glow)
      for (const y of [0.292, 0.758, 1.267])
        b.block(x + d * (width/2 + 0.009), y, z, 0.033, 0.038, 0.045, ink)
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
      g = { moving: new TrackBatch(rods, t), support: new TrackBatch(sleeves, t), rods, sleeves }
      groups.set(cars, g)
    }
    for (const u of [from, to]) {
      g.support.block(u, 0.726, z - side * 0.079, 0.205, 1.447, 0.122, 0xb0b9bd, steel)
      g.moving.block(u, 0.766, z - side * 0.131, 0.121, 1.162, 0.084, white, steel)
      g.moving.block(u, 0.284, z - side * 0.131, 0.125, 0.178, 0.089, cap)
    }
    // The Osaka photo shows three yellow rods, bounded by red above and below.
    for (let j = 0; j < 5; ++j)
      g.moving.block((from + to)/2, 0.29 + j * 0.238, z - side * 0.123, to - from, 0.022, 0.022,
        j === 0 || j === 4 ? 0xee3034 : 0xffdd27)
  }
  for (const g of groups.values()) {
    g.moving.finish()
    g.support.finish()
  }
  return (state: TrainState) => {
    for (const [cars, g] of groups) {
      g.rods.position.y = state.activeTrip.cars >= cars ? state.doors * stroke : 0
      g.sleeves.position.y = g.rods.position.y / 2
    }
  }
}
