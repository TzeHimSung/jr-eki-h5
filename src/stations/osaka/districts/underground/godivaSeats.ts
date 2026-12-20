import * as T from 'three'
import { contact, glow, steel } from '../../../../core/art.ts'
import { leftWall, pairs, powerBar, settings, sofa } from './godivaLayout.ts'
import { glaze, pi, plaque, Shop, wood } from '../interiors/interiorArt.ts'
import { cup, waterGlass } from '../interiors/interiorDining.ts'

const maple = 0xe3b075,
  seat = 0xa68879,
  brass = 0xaa7a3c,
  cocoa = 0x452824
const fabric = new T.MeshStandardMaterial({ roughness: 0.81 })
function chair(b: Shop) {
  for (const k of [-1, 1]) {
    for (const d of [-1, 1]) {
      b.pipe(k * 0.205, 0.023, d * 0.191, k * 0.163, 0.437, d * 0.152, 0.041, maple, wood, true)
    }
    b.pipe(k * 0.178, 0.366, -0.17, k * 0.198, 0.826, -0.209, 0.037, maple, wood, true)
    b.pipe(k * 0.174, 0.321, -0.172, k * 0.174, 0.321, 0.16, 0.034, maple, wood, true)
  }
  b.soft(0, 0.409, 0, 0.443, 0.06, 0.39, maple, wood)
  b.soft(0, 0.456, 0, 0.445, 0.064, 0.393, 0xe6d7bb, fabric)
  b.soft(0, 0.802, -0.21, 0.476, 0.116, 0.041, maple, wood, 0, 0.114)
  b.soft(0, 0.683, -0.201, 0.436, 0.031, 0.034, maple, wood)
  b.block(0, 0.742, -0.205, 0.054, 0.074, 0.032, maple, wood)
  contact(b, 0, 0.006, 0, 0.945, 0.951)
}

function banquet(b: Shop, w: number, n: number) {
  b.block(0, 0.164, 0.341, w - 0.067, 0.282, 0.434, 0x704533, wood)
  b.block(0, 0.319, 0.365, w, 0.048, 0.564, maple, wood)
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5)
    b.soft(x, 0.399, 0.381, w / n - 0.008, 0.151, 0.551, seat, fabric)
    b.soft(x, 0.703, 0.169, w / n - 0.008, 0.689, 0.132, 0xb3998b, fabric, 0, -0.093)
    b.block(x, 0.326, 0.641, w / n - 0.012, 0.016, 0.023, 0xf6d2a7, wood)
    b.pipe(
      x - w / (2 * n) + 0.012,
      1.022,
      0.187,
      x + w / (2 * n) - 0.012,
      1.022,
      0.187,
      0.014,
      0xd7b8a6,
      fabric,
    )
  }
  b.block(0, 0.062, 0.539, w - 0.171, 0.019, 0.043, 0xf4c193, glow)
}
const plate = new T.CylinderGeometry(0.5, 0.423, 1, 18)
const cake = new T.CylinderGeometry(0.472, 0.472, 1, 16)
function coffee(b: Shop, i: number) {
  const y = 0.747
  b.soft(0, y + 0.014, 0.026, 0.542, 0.023, 0.371, 0xb98349, wood)
  b.round(-0.146, y + 0.033, 0.138, 0.18, 0.014, 0xf9efde, glaze)
  cup(b, -0.146, y + 0.045, 0.138, 0xfdf5e7)
  b.block(0.113, y + 0.042, 0.03, 0.256, 0.026, 0.256, 0xfff4eb, glaze, 0, 0, 0, plate)
  if (i % 2) {
    for (const [j, color] of [cocoa, 0xdaaf81, 0xfff1d5, 0x7f3c25].entries()) {
      b.block(0.113, y + 0.066 + j * 0.025, 0.029, 0.15, 0.025, 0.141, color, glaze, 0, 0, 0, cake)
    }
    b.round(0.113, y + 0.159, 0.029, 0.144, 0.012, 0x6b3f28)
    b.oval(0.121, y + 0.176, 0.025, 0.064, 0.029, 0.056, 0xf7ebe2)
    b.round(0.097, y + 0.184, 0.018, 0.033, 0.047, cocoa)
  } else {
    for (let j = -1; j < 2; j++) {
      b.oval(0.098 + 0.027 * j, y + 0.091, 0.033 - 0.014 * j, 0.137, 0.074, 0.106, 0xd8974a)
      b.oval(0.145 + 0.03 * j, y + 0.139, 0.037 - 0.014 * j, 0.051, 0.064, 0.053, 0xba2d1f, glaze)
    }
  }
  b.pipe(-0.043, 0.78, 0.166, -0.043, 0.774, -0.039, 0.012, brass, steel)
  b.oval(-0.043, 0.772, -0.061, 0.035, 0.017, 0.05, brass, steel)
}
const power = plaque('AC 100V', '', '#45352e', '#f8edd3', 112, 40)
function barEnds(b: Shop) {
  const q = b.at({ x: 5.265, z: -14.504, yaw: 0 })
  q.block(0, 0.469, 0, 0.977, 0.881, 0.981, 0xad7544, wood)
  q.soft(0, 0.934, 0, 1.009, 0.066, 1.051, 0xe0c7ae, glaze)
  for (const k of [-1, 1]) {
    q.block(k * 0.24, 0.484, 0.497, 0.471, 0.768, 0.031, maple, wood)
    q.block(k * 0.128, 0.786, 0.525, 0.177, 0.026, 0.036, brass, steel)
    q.round(k * 0.219, 0.971, 0.194, 0.259, 0.014, brass, steel)
    q.round(k * 0.219, 0.981, 0.194, 0.213, 0.011, 0x231f1b)
  }
  q.block(0, 1.054, -0.132, 0.871, 0.252, 0.067, cocoa)
  q.stamp(plaque('返却口', 'TRAY RETURN', '#473222', '#fff7e7', 287, 84), 0, 1.056, -0.095, 0.804, 0.223)
  const end = b.at({ x: -4.739, z: -14.471, yaw: 0 })
  end.block(0, 0.432, 0, 0.51, 0.798, 0.937, maple, wood)
  end.block(0, 0.849, 0, 0.542, 0.052, 0.97, 0xfff5df, glaze)
  for (const x of [-0.12, 0.12]) {
    end.block(x, 0.949, 0.198, 0.202, 0.144, 0.186, 0xbc925f, wood)
    end.block(x, 1.044, 0.198, 0.164, 0.061, 0.098, 0xfef6e4)
  }
  end.round(0, 0.915, -0.131, 0.276, 0.075, brass, steel)
  for (let i = 0; i < 5; i++) end.round(0, 0.981 + i * 0.036, -0.131, 0.183, 0.04, 0xfff5df, glaze)
}
function charge(b: Shop) {
  const { x, z, w } = powerBar
  b.block(x, 0.717, z, w, 0.064, 0.612, maple, wood)
  b.block(x, 0.753, z, w - 0.027, 0.019, 0.594, 0xfaf4ed, glaze)
  b.block(x, 0.365, z - 0.219, w, 0.662, 0.081, 0xb0743f, wood)
  b.block(x, 0.842, z - 0.257, w, 0.174, 0.066, 0xcb9054, wood)
  b.block(x, 0.27, z + 0.031, w, 0.036, 0.046, brass, steel)
  for (let j = 0; j < 7; j++) {
    b.block(x - w / 2 + 0.075 + (j * (w - 0.15)) / 6, 0.363, z, 0.044, 0.661, 0.471, maple, wood)
  }
  for (let i = 0; i < 12; i++) {
    const u = x + (i - 5.5) * 0.745
    b.block(u, 0.855, z - 0.214, 0.199, 0.089, 0.029, cocoa)
    for (const a of [-0.033, 0.033]) {
      b.block(u + a, 0.855, z - 0.194, 0.053, 0.061, 0.015, 0xe8e2d8)
      for (const k of [-0.011, 0.011]) b.block(u + a + k, 0.855, z - 0.184, 0.006, 0.019, 0.005, 0x201e1a)
    }
    b.stamp(power, u + 0.16, 0.857, z - 0.22, 0.105, 0.042)
    if (i === 3 || i === 8) {
      b.soft(u, 0.781, z + 0.1, 0.414, 0.027, 0.261, 0x534e4d, steel)
      b.block(u, 0.901, z - 0.031, 0.411, 0.244, 0.014, 0x646a69, steel, 0, -0.124)
      b.block(u, 0.902, z - 0.021, 0.386, 0.218, 0.011, 0x83a7c7, glow, 0, -0.124)
      for (let j = -2; j <= 2; j++) b.block(u, 0.797, z + 0.098 + j * 0.029, 0.339, 0.008, 0.016, 0x292b2a)
      waterGlass(b, u + 0.263, 0.762, z + 0.11)
    }
    if (i === 0 || i === 6 || i === 10) cup(b, u - 0.022, 0.763, z + 0.031, 0xe5d3b2)
  }
}

export function godivaSeats(b: Shop) {
  banquet(b.at(leftWall).at({ x: (sofa.from + sofa.to) / 2, z: 0, yaw: 0 }), sofa.to - sofa.from, 10)
  banquet(b.at({ x: 3.842, z: -10.78, yaw: pi }), 3.851, 3)
  for (const p of settings) if (p.kind !== 'bench') chair(b.at(p))
  for (const [i, site] of pairs.entries()) {
    const p = b.at(site)
    p.round(0, 0.045, 0, 0.429, 0.057, 0x73635c, steel)
    p.round(0, 0.386, 0, 0.069, 0.65, 0x82674a, steel)
    p.round(0, 0.688, 0, 0.286, 0.018, brass, steel)
    p.soft(0, 0.709, 0, 0.664, 0.048, 0.585, maple, wood)
    p.soft(0, 0.737, 0, 0.659, 0.017, 0.581, 0xfbf2e5, glaze)
    if (i % 3 === 1 || i === 6 || i === 14) coffee(p, i)
  }
  charge(b)
  barEnds(b)
}
