import * as T from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { cafeDoors, deliTitle, features, menus } from './deliDetails.ts'
import { downlight, ledge, plaque, print, Shop, side, terminal, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { chair, cup, espresso, iron, ivory, pastries, walnut } from '../districts/interiors/interiorDining.ts'
import { express, expressBar, expressDoor, expressGlass, expressSeats } from './jrStandsLayout.ts'

const frame = 0x302628,
  silver = 0xb8b7b0,
  sage = 0x9ca35b
const observation = windowGlass.clone()
// At eye level the point lamps are a metre behind the glazing. Keep
// their wide, faint reflection from obscuring the two nearest trains.
observation.opacity = 0.033
observation.metalness = 0.025
observation.roughness = 0.392
const sockets = print(198, 80, (c) => {
  c.fillStyle = '#353331'
  c.fillRect(0, 0, 198, 80)
  for (const x of [15, 44]) c.clearRect(x, 21, 12, 32)
  c.fillStyle = '#cecac2'
  c.fillRect(114, 22, 51, 18)
  label(c, 'USB', 139, 60, 21, '#fff', 660, 'center')
})

function shell(b: Shop) {
  const { depth: d, width: w, height: h } = express
  b.block(0, h - 0.071, -d / 2, w, 0.119, d, 0xeae7e0)
  b.block(0, h - 0.196, -d / 2, w - 0.143, 0.134, d - 0.142, 0x373235)
  // Tall clear glazing at the Kyoto end. No centre post or giveaway
  // opaque boarding across the shared view of the two railway lines.
  b.block(0, 1.994, -d + 0.079, w - 0.136, 3.971, 0.024, 0x78959d, observation)
  for (const u of [-5.265, -3.137, -1.021, 1.021, 3.137, 5.265]) {
    b.block(u, 1.989, -d + 0.095, 0.077, 3.955, 0.166, iron, steel)
    b.block(u, 1.993, -d + 0.018, 0.092, 3.972, 0.024, silver, steel)
  }
  for (const y of [0.203, 2.397, 3.728]) b.block(0, y, -d + 0.099, w - 0.203, 0.078, 0.173, iron, steel)
  b.block(0, 0.091, -d + 0.115, w - 0.12, 0.175, 0.153, silver, steel)

  // The waiting seats run along a high daylight strip facing platforms 7/8.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.114)
    const span = d - 0.082
    const wall = b.at({ x, z: -d + span / 2, yaw: -s * side })
    wall.block(0, 0.51, 0, span, 1.007, 0.19, walnut, wood)
    wall.block(0, 0.084, 0, span, 0.139, 0.204, iron, steel)
    wall.block(0, 2.449, 0, span, 2.821, 0.025, 0xbbd8dc, windowGlass)
    for (let i = -3; i <= 3; i++) wall.block(i * 2.053, 1.974, 0, 0.082, 3.92, 0.212, frame, steel)
    for (const y of [1.044, 2.927, 3.967]) wall.block(0, y, 0, span, 0.07, 0.194, frame, steel)
  }
  for (const [a, c] of expressGlass) {
    const w = c - a,
      mid = (a + c) / 2
    b.block(mid, 1.435, -0.118, w, 2.823, 0.039, 0xbad3d7, windowGlass)
    b.block(mid, 0.11, -0.113, w, 0.201, 0.18, frame, steel)
    for (const u of [a + 0.058, mid, c - 0.058]) {
      b.block(u, 1.336, -0.12, 0.091, 2.632, 0.186, frame, steel)
    }
  }
  b.block(0, 3.201, -0.146, w, 1.123, 0.186, frame)
  b.block(0, 3.91, -0.113, w, 0.357, 0.16, silver, steel)
  b.block(0, 2.663, -0.144, w, 0.091, 0.218, 0x443738, steel)
  b.stamp(deliTitle, expressDoor, 3.216, -0.047, 4.48, 0.928)
  for (const u of [-4.687, -3.432, 0.476, 1.609, 2.742, 3.875, 4.93]) {
    b.block(u, 0.742, -0.071, 1.029, 1.469, 0.111, iron, steel)
    b.stamp(features[Math.floor((u + 5) * 0.9) % 3], u, 0.742, -0.012, 0.964, 1.435)
  }
  for (const x of [-4.172, -1.613, 0.951, 3.61]) {
    for (let i = 0; i < 5; i++) downlight(b, x, 3.893, -1.77 - i * 2.377, 0.158)
  }
}

function bar(base: Shop) {
  const b = base.at(expressBar),
    { w } = expressBar
  b.block(0, 0.421, 0.763, w - 0.086, 0.776, 0.746, 0x403230, wood)
  b.block(0, 0.831, 0.777, w - 0.02, 0.057, 0.789, iron, steel)
  b.block(0, 0.747, 1.138, w - 0.158, 0.016, 0.016, 0xffdeac, glow)
  for (let i = -9; i <= 9; i++) {
    b.block(i * 0.375, 0.369, 1.145, 0.018, 0.682, 0.022, 0x624939, wood)
  }
  pastries(b, 0, 0.863, 0.766, 2.159)
  const cashier = plaque('お会計', 'CASHIER', '#222123', '#fff4dd', 144, 81)
  for (const s of [-1, 1]) {
    terminal(b, s * 1.684 - 0.065, 0.861, 0.838, cashier)
    for (let i = 0; i < 4; i++) {
      b.round(s * (2.48 + i * 0.212), 0.995, 0.749, 0.175, 0.254, i % 2 ? ivory : walnut)
      b.round(s * (2.48 + i * 0.212), 1.114, 0.749, 0.178, 0.013, ivory)
    }
  }
  b.block(0, 0.479, -0.86, w, 0.909, 0.699, silver, steel)
  b.block(0, 0.953, -0.866, w, 0.041, 0.692, iron)
  b.block(0, 2.042, -1.155, w, 2.244, 0.115, frame, wood)
  b.block(0, 2.588, -0.879, w - 0.083, 0.03, 0.275, 0xffd398, glow)
  for (const x of [-2.453, -0.314, 2.444]) espresso(b, x, 0.981, -0.85)
  for (const u of [-1, 1]) {
    const x = u * 1.834
    b.block(x, 2.241, 0.359, 3.517, 0.96, 0.162, iron, steel, 0, -0.174)
    for (const j of [-1, 1]) {
      b.stamp(
        menus[(u === 1 ? 2 : 0) + (j === 1 ? 1 : 0)],
        x + j * 0.872,
        2.228,
        0.445,
        1.682,
        0.887,
        0,
        -0.174,
      )
      b.block(x + j * 1.41, 2.94, 0.329, 0.041, 0.572, 0.048, iron, steel)
    }
  }
  b.block(0, 3.178, 0, w, 0.136, 2.428, frame, wood)
  for (const x of [-3.31, 3.31])
    for (const z of [-0.951, 0.915]) {
      b.block(x, 3.581, z, 0.032, 0.759, 0.038, 0xbcbab4, steel)
    }
  b.stamp(plaque('EXPRESS', '', '#372b29', '#fff3df', 300, 56), 0, 3.18, 1.219, 0.631, 0.112)
}

function seating(base: Shop) {
  for (const [i, f] of expressSeats.entries()) {
    const b = base.at({ ...f, yaw: 0 })
    if (f.window) {
      ledge(b, 0, 0.996, -0.325, f.w, 0.606, walnut)
      b.block(0, 0.482, -0.522, f.w - 0.089, 0.929, 0.117, frame, wood)
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.896
        chair(b, x, 0.362, 0, 0xb94734, true)
        b.block(x, 1.046, -0.546, 0.234, 0.107, 0.061, ivory, steel)
        b.stamp(sockets, x, 1.047, -0.509, 0.222, 0.098)
        if ((i + j) % 3 === 1) cup(b, x - 0.154, 0.997, -0.273, ivory)
      }
      continue
    }
    b.block(0, 0.717, 0, 0.811, 0.059, 0.829, 0xbd8655, wood)
    b.block(0, 0.041, 0, 0.661, 0.059, 0.464, iron, steel)
    b.block(0, 0.377, 0, 0.071, 0.659, 0.065, iron, steel)
    chair(b, -0.734, 0, -side, 0x634941)
    if (f.x > 3) {
      b.block(0.783, 0.227, 0, 0.49, 0.413, 0.973, walnut, wood)
      b.soft(0.761, 0.477, 0, 0.533, 0.104, 0.994, sage)
      for (const y of [0.69, 0.969]) b.soft(0.981, y, 0, 0.142, 0.273, 0.988, sage)
    } else chair(b, 0.734, 0, side, 0x667151)
    if (i % 3 === 1) cup(b, -0.179, 0.749, 0.159, ivory)
    if (i % 3 === 0) b.block(0.134, 0.757, -0.129, 0.141, 0.019, 0.232, 0xb3946e)
  }
}

export function bridgeCafe(scene: T.Scene) {
  const group = new T.Group()
  group.name = 'DELI CAFE Express Osaka'
  group.position.set(express.x, express.y, express.z)
  group.rotation.y = express.yaw
  scene.add(group)
  const b = new Shop(group)
  shell(b)
  bar(b)
  seating(b)
  const props = b.compile()
  const doors = cafeDoors(group, expressDoor, 1.284)
  return (p: Pos) => {
    const u = p.z - express.z,
      v = express.x - p.x
    group.visible = p.y >= 3.55 && p.y < 26 && Math.hypot(u, v + 6.2) < 171
    if (!group.visible) return
    doors(u, v, p.y - express.y)
    props.visible = Math.hypot(u, v + 6.2) < 48
  }
}
