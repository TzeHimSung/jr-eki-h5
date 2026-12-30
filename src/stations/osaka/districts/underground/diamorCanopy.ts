import * as T from 'three'
import { moduleCanvas, glow, label, random, solid, steel } from '../../../../core/art.ts'
import { print, side, type Shop } from '../interiors/interiorArt.ts'

const enamel = 0xeee9dc,
  nickel = 0xa6a29a
const opal = new T.MeshStandardMaterial({ roughness: 0.56, emissive: 0x29271f })
const grain = moduleCanvas(256, 256, (c) => {
  const rng = random(33017)
  c.fillStyle = '#e1dfdc'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 14300; i++) {
    const size = 0.46 + 1.9 * rng()
    c.fillStyle = i % 3 ? '#fffdf795' : '#463e394a'
    c.fillRect(rng() * 256, rng() * 256, size, size)
  }
})
const granite = new T.MeshStandardMaterial({ map: grain, roughness: 0.47, bumpMap: grain, bumpScale: 0.003 })
const marker = (ref: string) =>
  print(664, 118, (c, w, h) => {
    c.fillStyle = '#343734'
    c.fillRect(0, 0, w, h)
    label(c, ref, 107, 60, 70, '#f8e1a7', 710, 'center', 178)
    c.fillStyle = '#af9c71'
    c.fillRect(216, 19, 3, 80)
    label(c, 'ディアモール大阪', 440, 39, 45, '#fbfbef', 650, 'center', 398)
    label(c, 'DIAMOR OSAKA', 440, 89, 28, '#f2dfbe', 580, 'center', 398)
  })

const rise = 0.44
// Bend a closed sheet along the stair, preserving the separate normals on
// its cut edges. The ribs and skin spring from the same circular profile.
function arch(span: number, thickness: number) {
  const radius = (0.25 * span * span + rise * rise) / (2 * rise)
  const g = new T.BoxGeometry(1, thickness, span, 1, 1, 24)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i)
    p.setY(i, p.getY(i) + rise + Math.sqrt(radius * radius - z * z) - radius)
  }
  g.computeVertexNormals()
  return g
}

function parapet(b: Shop, run: number, rear = false) {
  // Butt each course of the return against the two long walls.
  const width = (depth: number) => (rear ? run - depth : run)
  b.block(0, 0.044, 0, width(0.15), 0.128, 0.15, 0x625c56)
  b.block(0, 0.45, 0, width(0.126), 0.69, 0.126, 0x544e4a)
  b.block(0, 0.82, 0, width(0.156), 0.06, 0.156, 0xb2a999)
  const panels = Math.ceil(run / 0.82),
    step = width(0.14) / panels
  for (let i = 0; i < panels; i++) {
    const x = (i + 0.5 - panels / 2) * step
    const stone = [0x998d83, 0x948a81, 0xa19589, 0x9a8f83][i % 4]
    b.block(x, 0.45, 0, step - 0.009, 0.688, 0.14, stone, granite)
    b.block(x, 0.859, 0, 0.092, 0.022, 0.086, 0x69645d, steel)
    b.block(x, 0.95, 0, 0.041, 0.196, 0.04, nickel, steel)
  }
  b.pipe(-run / 2, 1.05, 0, run / 2, 1.05, 0, 0.064, nickel, steel)
}

const glassBlocks = moduleCanvas(256, 256, (c) => {
  const shade = c.createLinearGradient(0, 0, 256, 256)
  shade.addColorStop(0, '#6a797b')
  shade.addColorStop(0.4, '#93a9a7')
  shade.addColorStop(0.9, '#617975')
  shade.addColorStop(1, '#8f9891')
  c.fillStyle = shade
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const x = i * 32,
        y = j * 32
      c.strokeStyle = '#eeeae2'
      c.lineWidth = 2.15
      c.strokeRect(x, y, 32, 32)
      c.strokeStyle = '#303e3fbe'
      c.lineWidth = 0.92
      c.strokeRect(x + 2, y + 2, 28, 28)
      c.fillStyle = '#c2d5d3'
      c.fillRect(x + 5, y + 4, 20, 2)
      c.fillRect(x + 5, y + 6, 2, 13)
      c.fillStyle = '#566967'
      c.fillRect(x + 7, y + 26, 20, 2)
    }
})
const translucent = new T.MeshStandardMaterial({
  map: glassBlocks,
  emissive: 0x1d2523,
  roughness: 0.24,
  metalness: 0.079,
})
export function diamorCanopy(b: Shop, half: number, length: number, ref = 'D-33'): void {
  const axis = half - 0.018,
    rim = length - 0.355,
    width = 2 * (half + 0.205)
  parapet(b.at({ x: 0, z: 0.04, yaw: 0 }), 2 * axis, true)
  for (const x of [-axis, axis]) parapet(b.at({ x, z: rim / 2, yaw: -side }), rim)

  const inset = 0.088,
    count = ref === 'D-27' ? 3 : 4,
    pitch = (rim - 2 * inset) / count
  const sheet = arch(pitch - 0.028, 0.048),
    rib = arch(pitch - 0.028, 0.142)
  for (let i = 0; i <= count; i++) {
    const z = inset + i * pitch
    // The valleys are transverse gutters carried on paired enamel columns.
    b.block(0, 2.593, z, width, 0.178, 0.178, enamel)
    b.block(0, 2.709, z, width + 0.014, 0.072, 0.149, 0xc7c1b2, steel)
    for (const x of [-axis, axis]) {
      b.block(x, 0.878, z, 0.164, 0.058, 0.164, nickel, steel)
      b.round(x, 0.974, z, 0.145, 0.156, 0x968978)
      b.round(x, 1.766, z, 0.116, 1.516, enamel)
      b.round(x, 2.46, z, 0.151, 0.102, 0xd6d0bf)
      b.block(x, 2.5, z, 0.172, 0.065, 0.231, enamel)
    }
    if (i === count) break
    const mid = z + pitch / 2
    b.block(0, 2.694, mid, width - 0.09, 1, 1, 0xfff9e5, opal, 0, 0, 0, sheet)
    for (const s of [-1, 1]) {
      const x = s * axis
      b.block(s * (half + 0.163), 2.679, mid, 0.084, 1, 1, enamel, solid, 0, 0, 0, rib)
      b.block(x, 2.658, mid, 0.09, 1, 1, 0xded8c9, solid, 0, 0, 0, rib)
      b.block(s * half * 0.36, 2.681, mid, 0.038, 1, 1, enamel, solid, 0, 0, 0, rib)
      b.pipe(x, 2.23, z, x, 2.86, z + 0.33, 0.052, enamel, solid, true)
      b.pipe(x, 2.23, z + pitch, x, 2.86, z + pitch - 0.33, 0.052, enamel, solid, true)
    }
    b.block(0, 3.025, mid, 2 * axis, 0.09, 0.145, 0xd2cdbf)
    b.block(0, 2.976, mid, 1.436, 0.028, 0.103, 0xfff2cf, glow)
  }

  if (ref === 'D-27') {
    for (const k of [-1, 1]) {
      b.block(k * axis, 1.551, 1.119, 0.09, 1.371, 2.171, 0xf5fbf6, translucent)
      b.block(k * axis, 2.267, 1.119, 0.121, 0.061, 2.171, nickel, steel)
    }
    b.block(0, 1.551, 0.04, 2 * axis - 0.09, 1.371, 0.089, 0xf0faf5, translucent)
    b.block(0, 2.267, 0.04, 2 * axis, 0.061, 0.136, nickel, steel)
  }
  // The long north canopies project over the warning strip, not into the
  // through footway. Keep the extra support bars above head height.
  const end = ref === 'D-23' || ref === 'D-24' ? 10.465 : length
  const d = end - length + 0.414
  b.block(0, 2.666, end - d / 2, width, 0.112, d, enamel)
  if (end > length) {
    for (const k of [-1, 1]) {
      b.block(k * axis, 2.582, end - d / 2, 0.082, 0.069, d, nickel, steel)
      b.pipe(k * axis, 2.247, rim - 0.086, k * axis, 2.568, end - 0.298, 0.082, enamel, solid, true)
    }
    b.block(0, 2.601, length + 0.647, 1.405, 0.057, 0.122, 0xfff6d7, glow)
  }
  b.block(0, 2.66, end - 0.018, width + 0.012, 0.134, 0.052, 0xbdb5a6, steel)
  b.block(0, 2.566, end - 0.005, 1.318, 0.245, 0.069, 0x605950, steel)
  b.stamp(marker(ref), 0, 2.566, end + 0.033, 1.283, 0.218)
}
