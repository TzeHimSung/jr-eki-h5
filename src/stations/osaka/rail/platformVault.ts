import * as T from 'three'
import { type Batch, steel } from '../../../core/art.ts'

const halfSpan = 2.6
const rise = 1.08
const radius = (halfSpan * halfSpan + rise * rise) / (2 * rise)
const angle = Math.asin(halfSpan / radius)
const center = 4.92 + rise - radius
const membrane = new T.MeshStandardMaterial({ roughness: 0.83, emissive: 0x302e24, emissiveIntensity: 0.04 })
const enamel = new T.MeshStandardMaterial({ roughness: 0.48, metalness: 0.29 })

// Sweep a rectangular section across the tracks. Only its X dimension is
// scaled per instance, so the shell and the rolled ribs keep a common radius.
function arch(kind: 'skin' | 'rib' | 'gable') {
  const panel = kind === 'gable'
  const steps = panel ? 30 : 10
  const outer = radius + (kind === 'rib' ? 0.024 : panel ? -0.045 : 0)
  const inner = radius - (kind === 'rib' ? 0.139 : 0.066)
  const rings = Array.from({ length: steps + 1 }, (_, i) => {
    const a = angle * ((2 * i) / steps - 1)
    const z = outer * Math.sin(a)
    const y = center + outer * Math.cos(a)
    const Z = panel ? z : inner * Math.sin(a)
    const Y = panel ? 4.8 : center + inner * Math.cos(a)
    const fold = panel ? (i % 2 ? 0.13 : -0.13) : 0
    return [
      [fold - 0.5, y, z],
      [fold + 0.5, y, z],
      [fold + 0.5, Y, Z],
      [fold - 0.5, Y, Z],
    ]
  })
  // Separate the four strips at the sharp edges, but share normals around
  // the curve. The gable alone needs a hard crease at every fold.
  const vertices: number[] = []
  const indices: number[] = []
  for (let side = 0; side < 4; side++) {
    for (const [i, ring] of rings.entries()) {
      const j = vertices.length / 3
      vertices.push(...ring[side], ...ring[(side + 1) % 4])
      if (i) indices.push(j - 2, j, j - 1, j - 1, j, j + 1)
    }
  }
  for (const ring of [rings[0], rings[steps].slice().reverse()]) {
    const j = vertices.length / 3
    vertices.push(...ring.flat())
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  const geometry = panel ? g.toNonIndexed() : g
  geometry.computeVertexNormals()
  return geometry
}

const skin = arch('skin')
const rib = arch('rib')
const gable = arch('gable')

// On 7/8 the first pair of bays diverge by 0.019 radians: a 14 cm
// opening at the gutter. Flare only the joining rafter, leaving the
// thin roof sheets at their ordinary stagger. Its end caps the gutter.
const sleeve = new T.BoxGeometry()
const corners = sleeve.attributes.position
for (let i = 0; i < corners.count; i++) {
  const out = corners.getZ(i) > 0
  const top = corners.getY(i) > 0
  corners.setX(i, corners.getX(i) * (out ? 0.344 : 0.118))
  corners.setY(i, out ? (top ? 5.04 : 4.65) : top ? 4.89 : 4.778)
}
sleeve.computeVertexNormals()

export function platformVault(b: Batch, length: number, cover: number, end: -1 | 0 | 1): void {
  // Each west rib sleeves the preceding sheet. At a bend the two sheets
  // can meet at an angle without a slit or an exposed coplanar overlap.
  const half = length / 2
  const west = -half + (end === -1 ? 0.058 : 0.008)
  const east = half - 0.058
  const left = west + 0.027
  const right = end === 1 ? east : half + 0.045
  const mid = (left + right) / 2
  const width = right - left
  b.block(mid, 0, 0, width, 1, 1, 0xfff9e9, membrane, 0, 0, 0, skin)
  const frames = end === 1 ? [west, 0, east] : [west, 0]
  for (const x of frames) {
    b.block(x, 0, 0, 0.116, 1, 1, 0xf2f2ec, enamel, 0, 0, 0, rib)
  }
  b.block(0, 4.791, 0, 0.046, 0.046, 2 * halfSpan, 0xc5cdcf, enamel)

  // Carry the wing under the arch, not just to the spring beam. The beam
  // ends can separate by a few centimetres where the platform bends.
  const wing = cover - halfSpan
  const pitch = Math.atan2(0.14, wing)
  const depth = Math.hypot(wing, 0.14)
  for (const s of [-1, 1]) {
    const z = s * (halfSpan + wing / 2 - 0.06)
    b.block(mid, 4.89, z, width, 0.08, depth, 0xd1d5d4, enamel, 0, -s * pitch)
    for (const x of frames) {
      if (x === west && end !== -1) {
        const lap = Math.max(0.66, cover / 7.5)
        b.block(x, 0, z + s * 0.03, lap, 1, wing + 0.06, 0xc6ced0, enamel, s < 0 ? Math.PI : 0, 0, 0, sleeve)
      } else {
        b.block(x, 4.864, z, 0.11, 0.176, depth, 0xc6ced0, enamel, 0, -s * pitch)
      }
    }
    b.block(0, 5.683, s * 1.2, length - 0.04, 0.044, 0.045, 0xe4e7e4, enamel)
    b.block(0, 4.81, s * halfSpan, length, 0.296, 0.196, 0xb5bfc1, enamel)
    b.block(0, 4.824, s * (cover - 0.104), length, 0.328, 0.178, 0x9aa5a9, enamel)
    b.block(0, 5, s * (cover - 0.115), length, 0.045, 0.224, 0xc0c9cf, steel)
  }
  if (end) {
    b.block(end * (half - 0.049), 0, 0, 0.044, 1, 1, 0xb4bdc0, enamel, 0, 0, 0, gable)
    b.block(end * (half - 0.079), 4.82, 0, 0.146, 0.087, 5.28, 0xcfd5d7, steel)
  }
}
