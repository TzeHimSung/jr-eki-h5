// Offline audit of the emitted instance matrices, including pairs from
// separate batches. Hidden/internal faces count too. This is not a pixel test.
import { Color, Matrix4 } from 'three'
import { createClearance } from './clearance.mjs'

let scene
await createClearance({
  prepareScene: (root) => {
    scene = root
  },
})
const { cube } = await import('../src/core/art.ts')
const matrix = new Matrix4(),
  paint = new Color()
const panels = []
scene.traverse((mesh) => {
  if (!mesh.isInstancedMesh || mesh.material.transparent) return
  const flat = mesh.geometry.type === 'PlaneGeometry'
  if (!flat && mesh.geometry !== cube) return
  for (let o = mesh; o; o = o.parent) {
    if (o.name.startsWith('train-') || o.userData.slideReach) return
  }
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix)
    const m = matrix.premultiply(mesh.matrixWorld).elements
    if (![0, 4, 8].every((k) => [k, k + 1, k + 2].filter((j) => Math.abs(m[j]) > 1e-5).length === 1)) continue
    const size = [0, 1, 2].map((k) => Math.abs(m[k]) + Math.abs(m[k + 4]) + (flat ? 0 : Math.abs(m[k + 8])))
    const [w, h, d] = size
    if (Math.max(w * h, w * d, h * d) < 0.0008) continue
    if (mesh.instanceColor) mesh.getColorAt(i, paint)
    panels.push({
      center: m.slice(12, 15),
      size,
      normal: flat ? m.slice(8, 11) : null,
      color: mesh.instanceColor ? paint.getHex() : 0xffffff,
      material: mesh.material.id,
    })
  }
})

let samePaint = 0,
  differentPaint = 0,
  largeDifferent = 0
const largest = []
function scan(axis, sign) {
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3
  const groups = new Map()
  const left = (a) => a.center[u] - a.size[u] / 2
  for (const panel of panels) {
    if (panel.normal && sign * panel.normal[axis] < 0.99) continue
    const key = Math.round((panel.center[axis] + (sign * panel.size[axis]) / 2) * 10000)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(panel)
  }
  for (const row of groups.values()) {
    if (row.length < 2) continue
    row.sort((a, b) => left(a) - left(b))
    for (let i = 0; i < row.length; i++) {
      const a = row[i],
        end = left(a) + a.size[u]
      for (let j = i + 1; j < row.length; j++) {
        const b = row[j],
          overlap = end - left(b)
        if (overlap < 0.0001) break
        const breadth = Math.min(
          a.size[v],
          b.size[v],
          (a.size[v] + b.size[v]) / 2 - Math.abs(a.center[v] - b.center[v]),
        )
        const area = breadth * Math.min(overlap, b.size[u], a.size[u])
        if (breadth < 0.0001 || area < 0.0001) continue
        if (a.color === b.color && a.material === b.material) {
          samePaint++
          continue
        }
        differentPaint++
        if (area > 0.012) largeDifferent++
        if (largest.length < 10 || area > largest.at(-1).area) {
          largest.push({ area, face: 'XYZ'[axis] + (sign > 0 ? '+' : '-'), a: a.center, b: b.center })
          largest.sort((l, r) => r.area - l.area)
          if (largest.length > 10) largest.pop()
        }
      }
    }
  }
}
for (const axis of [0, 1, 2]) for (const sign of [-1, 1]) scan(axis, sign)
console.log({
  instances: panels.length,
  pairs: samePaint + differentPaint,
  samePaint,
  differentPaint,
  largeDifferent,
})
if (process.argv.includes('--details'))
  console.table(
    largest.map(({ area, face, a, b }) => ({
      area: area.toFixed(4),
      face,
      first: a.map((x) => x.toFixed(3)).join(', '),
      second: b.map((x) => x.toFixed(3)).join(', '),
    })),
  )
