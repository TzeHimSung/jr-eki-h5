import * as T from 'three'
import { moduleCanvas, glow, label, random, steel } from '../../../../core/art.ts'
import { downlight, pi, plaque, print, Shop, side, wood } from '../interiors/interiorArt.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import {
  cafeDepth,
  cafeShape,
  doorHalf,
  frontSigns,
  leftAt,
  leftWall,
  rightAt,
  sofa,
} from './godivaLayout.ts'
import { godivaKitchen } from './godivaKitchen.ts'
import { godivaSeats } from './godivaSeats.ts'

const parchment = 0xeddcc5,
  brass = 0xc09453,
  milk = 0xffedcf
const brand = print(934, 167, (c, w) => {
  c.fillStyle = '#fffbeb'
  c.textBaseline = 'alphabetic'
  c.textAlign = 'right'
  c.font = '500 145px Georgia, serif'
  c.fillText('GODIVA', w * 0.648, 129, 582)
  c.textAlign = 'left'
  c.font = '500 116px Georgia, serif'
  c.fillText('café', w * 0.681, 129, 242)
})
const inset = print(295, 174, (c, w, h) => {
  c.fillStyle = '#33261b'
  c.fillRect(0, 0, w, h)
  label(c, 'GODIVA', w / 2, 47, 52, '#fffae9', 570, 'center')
  label(c, 'café', w / 2, 96, 31, '#ffebd2', 520, 'center')
  label(c, 'DIAMOR OSAKA', w / 2, 146, 21, '#e5b36f', 580, 'center')
})
const signature = print(806, 183, (c, w, h) => {
  c.fillStyle = '#fffdee'
  c.font = 'italic 107px Georgia, serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.shadowColor = '#fcedcf'
  c.shadowBlur = 18
  c.fillText('Chocolate & Coffee', w * 0.5, h * 0.54, w - 40)
})
// A 4:1 herringbone course repeats every eight cells. Include the
// crossing boards at the edges using the same seed on both sides.
export function* parquet() {
  for (let z = -3; z < 16; z++)
    for (let x = z - 16; x <= 16; x += 8) {
      if (x >= -3 && x < 16 && z >= 0) yield { x, z, turn: false }
      if (x > 0) yield { x, z, turn: true }
    }
}
const oak = moduleCanvas(1024, 1024, (c) => {
  c.fillStyle = '#906847'
  c.fillRect(0, 0, 1024, 1024)
  const tones = ['#dba36e', '#e1ad7c', '#d59d67', '#edbc88', '#e7b883', '#c8935b']
  for (const { x, z, turn } of parquet()) {
    const r = random(3141 + (x & 15) * 871 + (z & 15) * 3847 + Number(turn) * 1727)
    c.save()
    c.translate(x * 64, z * 64)
    if (turn) c.rotate(side)
    c.fillStyle = tones[Math.floor(r() * tones.length)]
    c.fillRect(0.426, 0.461, 255.148, 63.129)
    for (let t = 0; t < 41; t++) {
      c.fillStyle = t % 2 ? '#fff5df29' : '#72412318'
      c.fillRect(r() * 91, 1 + r() * 60, 112 + r() * 47, 0.869 + r() * 1.23)
    }
    c.restore()
  }
})
oak.wrapT = oak.wrapS = T.RepeatWrapping
oak.repeat.set(0.482, 0.482)
oak.anisotropy = 12
const floorMaterial = new T.MeshStandardMaterial({ map: oak, roughness: 0.382, metalness: 0.086 })
const tiles = new T.MeshStandardMaterial({
  roughness: 0.325,
  metalness: 0.095,
  map: moduleCanvas(1536, 512, (c) => {
    const r = random(60)
    c.fillStyle = '#896452'
    c.fillRect(0, 0, 1536, 512)
    for (let j = 0; j < 26; j++)
      for (let i = 0; i < 84; i++) {
        const y = j * 19.693,
          x = i * 18.286
        c.fillStyle = (j < 15 ? ['#f0c696', '#e8bf93', '#efd0a6'] : ['#b87c64', '#a8735c', '#bc876c'])[
          Math.floor(3 * r())
        ]
        c.fillRect(x + 0.43, y + 0.42, 17.43, 18.87)
        c.fillStyle = '#fae4c89a'
        c.fillRect(x + 0.43, y + 0.42, 17.46, 0.723)
      }
  }),
})
function entrance(b: Shop) {
  const { champagneLimestone } = oscRetailPbr()
  const { honedMarble, paintedSteel } = jrPbr()
  const lowIron = archGlass()
  b.block(0, 3.457, 0, 4.413, 1.418, 0.158, 0xffffff, champagneLimestone)
  b.block(0, 2.767, 0, 3.584, 0.074, 0.233, 0xae8052, steel)
  b.block(0, 2.727, -0.062, 3.007, 0.028, 0.073, 0xfff6de, glow)
  b.stamp(brand, 0, 3.163, 0.097, 3.976, 0.658)
  for (const [a, c] of frontSigns) {
    const d = (a + c) * 0.5
    b.block(d, 1.379, 0, c - a, 2.774, 0.139, 0xffffff, honedMarble)
    b.block(d, 1.352, 0.081, c - a - 0.033, 2.639, 0.028, 0x527477, steel)
    for (let j = 0; j <= 9; j++)
      b.block(d, 0.057 + j * 0.288, 0.104, c - a - 0.028, 0.023, 0.024, 0xfcf8e5, glow)
    for (const k of [-1, 0, 1])
      b.block(d + k * ((c - a) * 0.5 - 0.027), 1.353, 0.104, 0.02, 2.619, 0.017, 0xfff8ee, glow)
    b.block(d, 1.545, 0.123, c - a - 0.043, 0.527, 0.036, 0x374742, paintedSteel)
    b.stamp(inset, d, 1.558, 0.146, c - a - 0.074, 0.299)
    b.block(d, 1.353, 0.164, c - a - 0.018, 2.651, 0.012, ARCH_GLASS_COLOR, lowIron)
  }
  for (const k of [-1, 1]) {
    b.block(k * (doorHalf + 0.012), 1.387, -0.05, 0.073, 2.806, 0.202, brass, steel)
    b.block(k * (doorHalf + 0.01), 1.421, -0.156, 0.027, 2.618, 0.034, milk, glow)
  }
  b.block(0, 0.022, 0.038, 2 * doorHalf, 0.023, 0.293, 0xa38965, steel)
  const blade = b.at({ x: 1.85, z: 0.085, yaw: 0 })
  blade.block(0, 3.193, 0, 0.116, 0.633, 0.152, 0x32241d, steel)
  blade.pipe(0, 3.418, 0.045, 0, 3.497, 1.013, 0.054, 0x45372b, steel)
  for (const z of [0.404, 0.922]) blade.pipe(0, 3.439, z, 0, 3.323, z, 0.027, brass, steel)
  blade.soft(0, 3.095, 0.677, 0.111, 0.493, 0.775, 0x312921, steel)
  for (const k of [-1, 1]) blade.stamp(inset, k * 0.058, 3.1, 0.677, 0.721, 0.438, k * side)
  const curl = new T.TorusGeometry(0.148, 0.019, 6, 18, pi * 1.66)
  blade.block(0, 3.22, 0.155, 1, 1, 1, 0x4d392a, steel, side, 0, 0.157, curl)
  blade.block(0, 3.559, 0.723, 0.089, 0.152, 0.134, brass, steel)
  blade.block(0, 3.49, 0.736, 0.081, 0.022, 0.12, milk, glow)
}
function amberWall(b: Shop, width: number) {
  const plaster = archPlasterMat()
  b.block(0, 1.831, 0, width + 0.041, 3.672, 0.137, 0xe5ae7c, wood)
  b.block(0, 1.752, 0.069, width - 0.032, 3.43, 0.026, 0xf4e4ce, tiles)
  b.block(0, 0.076, 0.081, width, 0.116, 0.032, 0x816455, steel)
  b.block(0, 3.141, 0.203, width, 0.22, 0.33, 0xe0aa75, wood)
  b.block(0, 3.018, 0.183, width - 0.102, 0.041, 0.156, 0xffd091, glow)
  b.block(0, 3.418, 0.208, width, 0.363, 0.333, 0xf7e8d0, plaster)
  b.block(0, 3.595, 0.36, width - 0.08, 0.026, 0.04, 0xffe8bf, glow)
  for (let i = 0; i < 8; i++) b.light(width * ((i + 0.5) / 8 - 0.5), 2.071, 0.099, width / 6.07, 2.95)
}
function interior(b: Shop) {
  const plaster = archPlasterMat()
  const shape = new T.Shape(cafeShape.map(([x, z]) => new T.Vector2(x, -z)))
  const floor = new T.ShapeGeometry(shape)
  b.block(0, 0.016, 0, 1, 1, 1, 0xe0d8c5, floorMaterial, 0, -side, 0, floor)
  b.block(
    0,
    3.62,
    0,
    1,
    1,
    1,
    0xf8efe0,
    plaster,
    0,
    -side,
    0,
    new T.ExtrudeGeometry(shape, { depth: 0.154, bevelEnabled: false }),
  )
  const length = Math.hypot(cafeDepth, 0.211 * cafeDepth)
  const q = b.at(leftWall)
  amberWall(q.at({ x: length / 2, z: 0, yaw: 0 }), length)
  const s = (sofa.to - sofa.from) / 3
  for (let i = 0; i < 3; i++) {
    const x = sofa.from + s * (i + 0.5)
    q.stamp(i === 1 ? brand : signature, x, 1.758, 0.11, 2.26, i === 1 ? 0.372 : 0.564)
  }
  for (let i = 0; i <= 3; i++) {
    const x = sofa.from + s * i
    q.block(x, 1.883, 0.135, 0.074, 0.313, 0.103, brass, steel)
    q.oval(x, 2.102, 0.212, 0.182, 0.181, 0.182, 0xffdfa2, glow)
  }
  const s0 = leftAt(cafeDepth),
    s1 = rightAt(cafeDepth)
  amberWall(b.at({ x: (s0 + s1) * 0.5, z: -cafeDepth, yaw: 0 }), s1 - s0)
  b.stamp(brand, 0.144, 2.13, -cafeDepth + 0.097, 2.592, 0.428)
  amberWall(b.at({ x: s1, z: -(cafeDepth + 8) / 2, yaw: -side }), cafeDepth - 8)
  // The counter frame and ceiling are independent of the tiled window heads.
  for (let i = 0; i < 8; i++) {
    const d = 1.007 + 1.842 * i
    for (const x of [0.723, leftAt(d) + 1.134]) downlight(b, x, 3.593, -d, 0.161)
    if (d > 4.6) downlight(b, rightAt(d) - 1.09, 3.59, -d, 0.178)
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.882
    b.pipe(x, 3.622, -14.491, x, 2.321, -14.491, 0.021, brass, steel)
    b.round(x, 2.347, -14.491, 0.105, 0.148, brass, steel)
    b.oval(x, 2.203, -14.491, 0.227, 0.253, 0.227, 0xffecc8, glow)
  }
  const sign = q.at({ x: 1.368, z: 0.133, yaw: 0 })
  sign.stamp(plaque('Chocolate', 'GODIVA café', '#795347', '#ffe9c1', 356, 447), 0, 1.819, 0, 1.009, 1.314)
}
export function godivaCafe(g: T.Group) {
  const b = new Shop(g)
  interior(b)
  entrance(b)
  godivaKitchen(b)
  godivaSeats(b)
  return b.compile()
}
