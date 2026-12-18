import type { BufferGeometry, Color, Material, Matrix4 } from 'three'

type Instances = { geo: BufferGeometry; mat: Material; matrices: Matrix4[]; colors: Color[] }

// Work in the batch's own frame so a complete shop or platform can be rotated.
// The flat side of a box may be a wall, a jamb end or the bottom of a beam.
type Panel = {
  matrix: Matrix4
  size: number[]
}

function pruneRepeatedBoxes(group: Instances) {
  const { matrices, colors } = group
  const seen = new Map<number, number>()
  let kept = 0
  for (let i = 0; i < matrices.length; i++) {
    const m = matrices[i],
      e = m.elements
    const key = e[12] * 37 + e[13] * 127 + e[14] + e[0] * 7 + e[5] * 17 + e[10]
    const other = seen.get(key)
    // The hash only narrows the search. Keep every distinct transform or paint.
    if (other !== undefined && m.equals(matrices[other]) && colors[i].equals(colors[other])) continue
    seen.set(key, kept)
    matrices[kept] = m
    colors[kept++] = colors[i]
  }
  matrices.length = colors.length = kept
}

function separate(panels: Panel[], axis: number, sign: number) {
  const u = (axis + 1) % 3,
    v = (axis + 2) % 3
  const planes = new Map<number, Panel[]>()
  for (const p of panels) {
    const depth = p.matrix.elements[12 + axis] + (sign * p.size[axis]) / 2
    const plane = Math.round(depth * 10000)
    const list = planes.get(plane)
    if (list) list.push(p)
    else planes.set(plane, [p])
  }
  const left = (p: Panel) => p.matrix.elements[12 + u] - p.size[u] / 2
  const area = (p: Panel) => p.size[u] * p.size[v]
  for (const row of planes.values()) {
    if (row.length < 2) continue
    row.sort((a, b) => left(a) - left(b))
    let conflicts: Map<Panel, Panel[]> | undefined
    for (let i = 0; i < row.length - 1; i++) {
      const a = row[i],
        right = left(a) + a.size[u]
      for (let j = i + 1; j < row.length; j++) {
        const b = row[j]
        if (right - left(b) < 0.0002) break
        if (
          Math.abs(a.matrix.elements[12 + v] - b.matrix.elements[12 + v]) >=
          (a.size[v] + b.size[v]) / 2 - 0.0002
        )
          continue
        // Identically painted parts can still have different UVs and normals.
        conflicts ??= new Map()
        if (!conflicts.has(a)) conflicts.set(a, [])
        if (!conflicts.has(b)) conflicts.set(b, [])
        conflicts.get(a)!.push(b)
        conflicts.get(b)!.push(a)
      }
    }
    if (!conflicts) continue
    // Keep the smaller trim flush and recess the backing face into its own
    // solid. Never grow a box into a path, doorway or neighbouring lease.
    const layers = new Map<Panel, number>()
    for (const p of [...conflicts.keys()].sort((a, b) => area(a) - area(b))) {
      const used = new Set<number>()
      for (const neighbor of conflicts.get(p)!) {
        const level = layers.get(neighbor)
        if (level !== undefined) used.add(level)
      }
      let layer = 0
      while (used.has(layer)) layer++
      layers.set(p, layer)
    }
    // Never recess more than a quarter of a panel, even for nested trim.
    let step = 0.00125
    for (const [p, layer] of layers) {
      if (layer) step = Math.min(step, (p.size[axis] * 0.25) / layer)
    }
    for (const [p, layer] of layers) {
      if (layer === 0) continue
      const offset = -layer * step
      const e = p.matrix.elements
      const scale = 1 + offset / p.size[axis]
      for (let i = axis; i < 12; i += 4) e[i] *= scale
      e[12 + axis] += (sign * offset) / 2
      p.size[axis] += offset
    }
  }
}

export function finishBoxFaces(groups: Iterable<Instances>, cube: BufferGeometry) {
  const panels: Panel[] = []
  for (const group of groups) {
    if (group.geo !== cube) continue
    pruneRepeatedBoxes(group)
    if (group.mat.transparent || !group.mat.depthWrite || !group.mat.depthTest) continue
    for (let i = 0; i < group.matrices.length; i++) {
      const matrix = group.matrices[i],
        e = matrix.elements
      // Never reshape a tilted surface, a pipe or a curved custom mesh.
      if (Math.abs(e[1]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[9]) > 1e-9) continue
      if (Math.min(Math.abs(e[0]) + Math.abs(e[10]), Math.abs(e[2]) + Math.abs(e[8])) > 1e-9) continue
      const x = Math.abs(e[0]) + Math.abs(e[8]),
        y = Math.abs(e[5]),
        z = Math.abs(e[2]) + Math.abs(e[10])
      if (Math.max(x, y, z) < 0.2 || Math.min(x, y, z) < 0.003) continue
      panels.push({ matrix, size: [x, y, z] })
    }
  }
  if (panels.length < 2) return
  for (let axis = 0; axis < 3; axis++) {
    separate(panels, axis, -1)
    separate(panels, axis, 1)
  }
}
