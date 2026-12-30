import * as T from 'three'
import { moduleCanvas, contact, glow, label, random, steel } from '../../../../core/art.ts'
import { capIsland, capWall } from './diamorCaps.ts'
import { capFronts, capIslands } from './diamorNorthLayout.ts'
import {
  downlight,
  glaze,
  pi,
  plaque,
  print,
  Shop,
  side,
  terminal,
  windowGlass,
  wood,
} from '../interiors/interiorArt.ts'

const porcelain = 0xeeeae0,
  silver = 0xbfbeb6,
  ash = 0x9f9688,
  ink = 0x1c1c20
const name = plaque('NEW ERA', 'UMEDA SOUTH', '', '#fcfefa', 762, 208)
const cashier = plaque('CASHIER', 'お会計', '#2d3036', '#ffffff', 344, 113)
const terminalFace = plaque('NEW ERA', 'UMEDA SOUTH', '#292b29', '#f4f5f4', 182, 93)
const opening = print(496, 630, (c, w, h) => {
  c.fillStyle = '#f2f0eb'
  c.fillRect(0, 0, w, h)
  label(c, 'NEW ERA', w * 0.5, 74, 71, '#141518', 830, 'center')
  label(c, 'UMEDA SOUTH', w * 0.5, 135, 31, '#363b40', 660, 'center')
  const colors = ['#d9d1c0', '#8e9496']
  for (const [i, x] of [164, 331].entries()) {
    c.save()
    c.translate(x, 294 + i * 54)
    c.rotate(i ? 0.153 : -0.221)
    c.fillStyle = 'rgba(36,35,31,.17)'
    c.beginPath()
    c.ellipse(0, 45, 126, 61, 0, 0, pi * 2)
    c.fill()
    c.fillStyle = colors[i]
    c.beginPath()
    c.moveTo(-93, 0)
    c.bezierCurveTo(-98, -158, 101, -145, 96, 0)
    c.fill()
    c.fillRect(-93, -7, 189, 17)
    c.beginPath()
    c.ellipse(26, 21, 112, 35, -0.037, 0, 2 * pi)
    c.fill()
    c.strokeStyle = '#565550'
    c.lineWidth = 2
    c.stroke()
    c.beginPath()
    c.arc(71, 16, 17, 0, pi * 2)
    c.fillStyle = '#e2c274'
    c.fill()
    label(c, 'NEW ERA', 0, -39, 33, i ? '#f1f1ef' : '#33373b', 740, 'center')
    c.restore()
  }
  label(c, '9FORTY   /   9THIRTY', w * 0.5, 491, 34, '#191d20', 720, 'center')
  label(c, '大阪梅田サウス', w * 0.5, 560, 32, '#343331', 680, 'center')
})
const terrazzo = new T.MeshStandardMaterial({
  roughness: 0.366,
  metalness: 0.108,
  map: moduleCanvas(768, 384, (c) => {
    const r = random(245)
    c.fillStyle = '#99988f'
    c.fillRect(0, 0, 768, 384)
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 16; i++) {
        c.fillStyle = ['#e4e1d7', '#ede9e2', '#dddacf', '#dddcd5'][Math.floor(4 * r())]
        c.fillRect(i * 48 + 0.27, j * 48 + 0.27, 47.44, 47.44)
      }
    for (let i = 0; i < 19000; i++) {
      c.fillStyle = i % 2 ? '#55504822' : '#fafaf557'
      c.fillRect(r() * 768, r() * 384, 1.6, 1.38)
    }
  }),
})
function exterior(b: Shop) {
  // Two clear bays, the southern arcade return, and a narrow dark display
  // in the central pier. Both openings lead into the same shop.
  b.block(0, 3.343, -0.111, 13.704, 0.954, 0.316, porcelain)
  b.block(0, 2.867, 0.043, 13.694, 0.021, 0.06, silver, steel)
  for (const [a, c] of capFronts) {
    const mid = (a + c) * 0.5
    b.block(mid, 1.47, -0.128, c - a, 2.904, 0.221, 0xe7ddcb)
    b.block(mid, 0.085, -0.107, c - a, 0.151, 0.246, 0x827968, steel)
    for (let i = 0; i < 4; i++) b.block(mid, 0.513 + i * 0.686, -0.012, c - a, 0.013, 0.022, 0xbeb6a4)
    for (const x of [a + 0.029, c - 0.029]) b.block(x, 1.454, -0.098, 0.056, 2.913, 0.296, silver, steel)
  }
  const panel = b.at({ x: -0.843, z: 0.047, yaw: 0 })
  panel.block(0, 1.612, -0.025, 2.724, 2.203, 0.113, ink)
  panel.stamp(name, 0, 1.748, 0.037, 2.419, 0.68)
  panel.block(0, 0.812, 0.043, 2.591, 0.055, 0.112, 0xf8f7f2, glow)
  panel.block(0, 1.61, 0.116, 2.731, 2.187, 0.014, 0xbac4c2, windowGlass)
  for (const k of [-1, 1]) panel.block(k * 1.352, 1.598, 0.052, 0.034, 2.194, 0.162, silver, steel)
  for (const [x, width] of [
    [-4.049, 2.91],
    [3.199, 4.214],
  ]) {
    b.block(x, 0.026, -0.026, width, 0.022, 0.365, 0x9b9b91, steel)
    b.block(x, 2.87, -0.137, width, 0.084, 0.458, 0x9e9e97, steel)
    b.block(x, 2.824, -0.017, width - 0.08, 0.022, 0.136, 0xf9fdff, glow)
    for (const k of [-1, 1]) {
      b.block(x + k * (width / 2 - 0.065), 1.42, -0.043, 0.105, 2.866, 0.169, porcelain, glow)
      b.block(x + k * (width / 2 - 0.087), 0.1, -0.053, 0.145, 0.212, 0.196, ash, steel)
    }
    b.block(x, 3.374, 0.071, width - 0.042, 0.62, 0.057, 0x414449)
    b.stamp(
      plaque('NEW ERA', '', '', '#fcfcf8', 585, 128),
      x,
      3.368,
      0.104,
      Math.min(2.684, width - 0.086),
      0.579,
    )
    const blade = x + Math.sign(x) * (width * 0.5 + 0.214)
    b.pipe(blade, 3.743, 0.032, blade, 3.743, 0.843, 0.048, ink, steel)
    b.block(blade, 3.489, 0.563, 0.129, 0.471, 0.568, ink, steel)
    for (const k of [-1, 1]) b.stamp(name, blade + k * 0.069, 3.479, 0.563, 0.54, 0.206, k * side)
  }
  b.stamp(opening, -6.162, 1.53, 0.025, 0.984, 1.302)
}
function checkout(b: Shop) {
  const q = b.at({ x: 4.618, z: -4.691, yaw: 0 })
  q.block(0, 0.457, 0, 2.512, 0.846, 0.548, 0xc59863, wood)
  q.block(0, 0.932, 0, 2.613, 0.106, 0.614, 0xefefeb, glaze)
  q.block(0, 0.106, 0.268, 2.536, 0.179, 0.044, ash, steel)
  q.block(0, 0.807, 0.286, 2.482, 0.042, 0.038, 0xffdfaa, glow)
  q.stamp(cashier, 0, 0.507, 0.286, 0.935, 0.304)
  terminal(q, -0.473, 0.992, 0.017, terminalFace)
  q.block(0.71, 1.011, 0.107, 0.419, 0.053, 0.219, ink)
  q.block(0.711, 1.044, 0.111, 0.349, 0.023, 0.184, 0x72afbf)
  q.block(0.542, 1.597, -1.022, 1.556, 1.689, 0.158, 0x242323)
  q.stamp(name, 0.542, 1.615, -0.94, 1.423, 0.432)
  for (let i = 0; i < 5; i++) {
    q.block(-1.817, 0.286 + i * 0.486, -0.954, 1.203, 0.031, 0.409, 0xe1b782, wood)
    for (let j = 0; j < 3; j++) {
      const x = -2.183 + j * 0.372
      q.block(x, 0.486 + i * 0.486, -0.969, 0.33, 0.326, 0.307, j % 2 ? 0x343338 : 0xede7dd)
      q.block(x, 0.643 + i * 0.486, -0.965, 0.341, 0.061, 0.324, 0x96938e)
      q.block(x, 0.489 + i * 0.486, -0.809, 0.192, 0.107, 0.015, 0xf3eee4)
    }
  }
}
export function southCaps(g: T.Group) {
  const b = new Shop(g)
  b.block(0, 0.011, -2.958, 13.622, 5.916, 1, 0xf5f4ef, terrazzo, 0, -side, 0, new T.PlaneGeometry())
  b.block(0, 1.944, -5.935, 13.694, 3.861, 0.064, porcelain)
  b.block(0, 3.842, -2.967, 13.694, 0.174, 5.919, 0xf6f6ed)
  for (const k of [-1, 1]) {
    b.block(k * 6.769, 1.889, -2.993, 0.067, 3.772, 5.984, 0xe4dccd)
    b.block(k * 6.695, 0.114, -2.992, 0.098, 0.209, 5.886, silver, steel)
    b.block(k * 6.543, 3.18, -3.063, 0.441, 0.823, 5.719, porcelain)
    b.block(k * 6.311, 2.995, -3.17, 0.04, 0.068, 4.75, 0xf6f2ed, glow)
  }
  b.block(0, 3.224, -5.738, 13.41, 0.862, 0.406, porcelain)
  for (const v of [-1.186, -2.946, -4.987]) {
    b.block(0, 3.68, v, 12.257, 0.077, 0.064, 0x6e6f6a, steel)
    for (let i = -5; i <= 5; i++) {
      downlight(b, i * 1.146, 3.567, v, 0.163)
      b.round(i * 1.146, 3.638, v, 0.122, 0.102, 0xddd9d0)
    }
  }
  b.block(0, 2.937, -5.536, 12.233, 0.067, 0.074, 0xfdf6e9, glow)
  capWall(b.at({ x: -1.441, z: -5.388, yaw: 0 }), 6)
  capWall(b.at({ x: -6.198, z: -2.926, yaw: side }), 3)
  capWall(b.at({ x: 6.198, z: -2.28, yaw: -side }), 3)
  for (const [x, z] of capIslands) {
    capIsland(b.at({ x, z, yaw: 0 }))
    contact(b, x, 0.024, z, 2.608, 1.651)
  }
  checkout(b)
  exterior(b)
  return b.compile()
}
