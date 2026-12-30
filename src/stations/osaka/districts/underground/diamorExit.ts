import * as T from 'three'
import { moduleCanvas, glow, label, steel } from '../../../../core/art.ts'
import { type Ramp } from '../../../../core/world.ts'
import { pi, plaque, print, Shop, windowGlass } from '../interiors/interiorArt.ts'
import { diamorCanopy } from './diamorCanopy.ts'
import { d33, d39, d41, outerSill } from './diamorLayout.ts'
import { diamorNorth } from './diamorNorthLayout.ts'
import { d31 } from '../west/marubiruLayout.ts'
import { tactile } from './metroTactile.ts'
import { drawArrow } from '../../signage/index.ts'

const fascia = print(942, 252, (c, w, h) => {
  c.fillStyle = '#252930'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffd400'
  c.fillRect(14, 14, 248, h - 28)
  label(c, '出口', 138, 53, 44, '#14161a', 720, 'center')
  label(c, 'D-31', 138, 133, 94, '#14161a', 800, 'center', 236)
  label(c, 'Exit', 138, 208, 39, '#14161a', 600, 'center')
  label(c, '大阪（伊丹）空港バス', 601, 55, 61, '#fffdf5', 700, 'center', 606)
  label(c, 'Osaka (Itami) Airport Bus', 601, 109, 37, '#e5e4dd', 530, 'center', 596)
  c.fillStyle = '#908579'
  c.fillRect(292, 144, 608, 2)
  label(c, 'ヒルトン大阪', 514, 185, 41, '#fffdf7', 650, 'center')
  label(c, 'Hilton Osaka', 520, 225, 24, '#efebe5', 500, 'center')
  drawArrow(c, 815, 194, 68, 'up', '#faf8ed')
})
const inward = (ref: string) =>
  print(756, 184, (c, w, h) => {
    c.fillStyle = '#343734'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#bfa46d'
    c.fillRect(0, h - 9, w, 9)
    label(c, ref, 118, 92, 73, '#f8e1a7', 740, 'center', 194)
    label(c, 'ディアモール大阪', 473, 67, 56, '#fbfbef', 700, 'center')
    label(c, 'DIAMOR OSAKA', 473, 132, 37, '#edd8a7', 590, 'center')
  })
const exitPlate = (ref: string) =>
  print(852, 239, (c, w, h) => {
    c.fillStyle = '#2f2b26'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffd400'
    c.fillRect(0, 0, 14, h)
    label(c, ref, 258, 82, 84, '#fcfbef', 740, 'center')
    label(c, '出口', 446, 90, 47, '#fcfbef', 660, 'center')
    label(c, 'Exit', 553, 91, 38, '#fbfdff', 590, 'center')
    label(c, '地上出口', 275, 177, 37, '#fafbf9', 650, 'center')
    label(c, 'Street Level', 509, 178, 32, '#e5e4dc', 600, 'center')
    c.fillStyle = '#bfa46d'
    c.fillRect(656, 39, 3, 163)
    drawArrow(c, 748, 120, 86, 'up', '#ffd400')
  })
const fire = plaque('非常口', 'EXIT', '#138155', '#f6fffc', 187, 86)
const brick = moduleCanvas(682, 362, (c) => {
  c.fillStyle = '#625e59'
  c.fillRect(0, 0, 682, 362)
  for (let j = 0; j < 8; j++)
    for (let i = -1; i < 5; i++) {
      const x = (i + 0.5 * (j % 2)) * 136.4,
        y = j * 45.25
      c.fillStyle = ['#beb7ac', '#c0b5a7', '#bbb5aa', '#b4ab9d'][(i + j * 7 + 8) % 4]
      c.fillRect(x + 1.2, y + 1.1, 133.5, 42.57)
      c.fillStyle = '#f1e6d7'
      c.fillRect(x + 1.32, y + 1, 132.97, 1.16)
    }
})
brick.wrapS = brick.wrapT = T.RepeatWrapping
brick.repeat.set(5.1, 6.53)
brick.anisotropy = 8
const lining = new T.MeshStandardMaterial({ map: brick, roughness: 0.44, metalness: 0.072 })
const steelGrey = 0x9c9a94

export function diamorExit(g: T.Group, r: Ramp, ref: string) {
  const directory = inward(ref)
  const b = new Shop(g)
  const f = b.at({ ...r.from, yaw: Math.atan2(r.dx, r.dz) })
  const w = r.w,
    l = r.length
  for (const k of [-1, 1]) {
    const x = k * (w - 0.002)
    f.block(x, -3.048, l * 0.5, 0.067, 6.097, l + 0.005, 0xfefcf9, lining)
    f.block(x, -0.057, l * 0.5, 0.147, 0.187, l + 0.082, 0x777469, steel)
    f.block(x, -3.128, 0.021, 0.148, 5.944, 0.116, steelGrey, steel)
    f.pipe(k * (w - 0.064), -5.312, 0, k * (w - 0.064), 0.688, l, 0.048, steelGrey, steel)
    for (let i = 0; i < 8; i++) {
      const v = ((i + 0.5) * l) / 8
      f.pipe(
        k * (w - 0.064),
        -5.339 + (6 * v) / l,
        v,
        k * (w - 0.005),
        -5.362 + (6 * v) / l,
        v,
        0.042,
        steelGrey,
        steel,
      )
    }
    for (let i = 0.44; i < l - 0.4; i += 1.17) {
      f.block(k * (w - 0.049), -5.668 + (i * 6) / l, i, 0.054, 0.113, 0.221, 0x6b6664, steel)
      f.block(k * (w - 0.078), -5.676 + (i * 6) / l, i, 0.012, 0.052, 0.162, 0xffe6b2, glow)
    }
  }
  f.block(0, -1.164, 0.025, w * 2 + 0.081, 2.37, 0.158, 0xb8ad9c, lining)
  f.block(0, -2.827, -0.139, w * 2 + 0.085, 0.921, 0.272, 0x413e39, steel)
  f.block(0, -2.369, -0.135, w * 2 + 0.085, 0.069, 0.292, 0x8a877d, steel)
  f.stamp(r === d31 ? fascia : exitPlate(ref), 0, -2.831, -0.279, w * 2 - 0.012, 0.782, pi)
  f.stamp(directory, 0, -2.86, 0.004, w * 2 - 0.116, 0.624)
  f.block(0, -3.288, -0.156, w * 2 - 0.262, 0.033, 0.206, 0xfff4da, glow)
  for (const k of [-1, 1]) f.block(k * 0.855, -2.078, -0.107, 0.057, 0.72, 0.068, 0x58554f, steel)
  f.block(0, -1.963, -1.182, 2 * w, 0.105, 2.338, 0xdccdb5)
  for (const v of [-0.639, -1.817]) f.block(0, -2.024, v, 1.727, 0.047, 0.217, 0xfff6d9, glow)
  if (r === d31) tactile(f, 0, -0.696, 0, -8.456, -5.998)
  else {
    f.stamp(fire, -0.919, -2.204, -0.285, 0.474, 0.224, pi)
    f.block(-0.919, -2.204, -0.241, 0.511, 0.247, 0.076, 0x514d49, steel)
  }
  if (r === d39 || r === d41) {
    const cap = outerSill(r)
    f.block(cap.x, 0.147, cap.z, cap.width, 0.316, cap.depth, 0x978a7c)
    f.block(cap.x, 0.334, cap.z, cap.width + 0.016, 0.056, cap.depth + 0.033, 0xb6afa6)
    for (let i = 1; i < 9; i++) f.block(cap.x, 0.364, (l * i) / 9, cap.width - 0.015, 0.008, 0.013, 0x746f68)
    f.block(0, -3.879, l - 0.063, 2 * w, 4.264, 0.134, 0xe6deca)
    f.block(0, -5.828, l + 0.015, 2 * w, 0.327, 0.042, 0x867768, steel)
    f.block(0, -3.446, l + 0.032, w * 1.783, 0.512, 0.059, 0x393737, steel)
    const dir = r === d39 ? 'left' : 'right'
    const text = r === d39 ? 'D-39 出口' : 'D-41 出口'
    const plate = print(482, 118, (c, pw, ph) => {
      c.fillStyle = '#35312c'
      c.fillRect(0, 0, pw, ph)
      c.fillStyle = '#ffd400'
      c.fillRect(0, 0, pw, 8)
      drawArrow(c, dir === 'left' ? 52 : pw - 52, ph * 0.54, 56, dir, '#ffd400')
      label(c, text, pw * 0.5, ph * 0.39, 44, '#fffced', 740, 'center', pw - 140)
      label(c, 'Exit to street', pw * 0.5, ph * 0.78, 24, '#e5dcc6', 540, 'center', pw - 140)
    })
    f.stamp(plate, 0, -3.438, l + 0.065, w * 1.724, 0.47)
    f.block(0, -3.759, l + 0.041, w * 1.63, 0.036, 0.103, 0xffedcb, glow)
    for (const k of [-1, 1]) f.block(k * (w - 0.043), -3.91, l + 0.01, 0.069, 4.183, 0.04, steelGrey, steel)
  }
  if (r === d33) {
    // Represent the glazed push doors swung to the sides. The simulation
    // keeps the continuous grade rather than stopping at the half-landing.
    const v = l * 0.512,
      h = (6 * v) / l - 6
    f.block(0, h + 2.586, v, w * 2, 0.084, 0.097, steelGrey, steel)
    f.block(0, h + 2.618, v + 0.214, w * 2, 0.086, 0.442, 0xb4b0a9)
    f.block(0, h + 2.542, v, 0.887, 0.037, 0.128, 0xfcf8ee, glow)
    const push = plaque('PUSH', '', '#9c3331', '#fffefa', 268, 69)
    for (const k of [-1, 1]) {
      const wing = f.at({ x: k * (w - 0.063), z: v - 0.52, yaw: (-k * pi) / 2 })
      wing.block(0, h + 1.302, 0, 1.071, 2.444, 0.031, 0x9baeba, windowGlass)
      wing.block(0, h + 1.256, 0, 1.095, 0.211, 0.044, 0x962a32)
      wing.stamp(push, 0, h + 1.256, 0.025, 0.697, 0.191)
      for (const d of [-1, 1]) {
        wing.block(d * 0.526, h + 1.302, 0, 0.034, 2.461, 0.044, steelGrey, steel)
        wing.block(0, h + 1.302 + d * 1.227, 0, 1.097, 0.038, 0.043, steelGrey, steel)
      }
    }
  }
  if (r === d33 || diamorNorth.ramps.includes(r)) {
    diamorCanopy(f, w, l, ref)
    b.compile()
    return
  }
  const rail = (b: Shop, length: number) => {
    const n = Math.ceil(length / 0.143)
    b.block(0, 0.231, 0, length + 0.046, 0.481, 0.116, 0x878177)
    b.block(0, 0.461, 0, length + 0.098, 0.033, 0.158, 0xc4bcae, steel)
    for (let i = 0; i <= n; i++) {
      b.block(length * (i / n - 0.5), 0.76, 0, i % 9 === 0 ? 0.059 : 0.027, 0.624, 0.034, 0x77766e, steel)
    }
    for (const h of [0.564, 1.059])
      b.pipe(-length * 0.5, h, 0, length * 0.5, h, 0, h > 1 ? 0.072 : 0.043, steelGrey, steel)
  }
  rail(f.at({ x: 0, z: 0.044, yaw: 0 }), 2 * (w - 0.018))
  for (const k of [-1, 1]) rail(f.at({ x: k * (w - 0.018), z: (l - 0.354) / 2, yaw: pi / 2 }), l - 0.36)
  f.block(0, 0.857, 0.082, 2.147, 0.518, 0.111, 0x645c53, steel)
  f.stamp(directory, 0, 0.861, 0.143, 2.091, 0.491)
  b.compile()
}
