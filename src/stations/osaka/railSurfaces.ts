import * as T from 'three'
import { trackAt, tracks, type Track } from './rail.ts'

// Two vertices per cross section avoid the cracks and stretched tactile tiles
// that a row of rotated rectangles would leave on the outside of a curve.
export function ribbon(
  t: Track,
  start: number,
  end: number,
  a: number,
  b: number,
  height: number,
  repeat: number,
) {
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const n = Math.ceil((end - start) / 3)
  for (let i = 0; i <= n; i++) {
    const s = ((end - start) * i) / n
    for (const side of [a, b]) {
      const p = trackAt(t, start + s, side)
      vertices.push(p.x, height, p.z)
      uv.push(s / repeat, side === a ? 1 : 0)
    }
    if (i === 0) continue
    const j = i * 2
    if (a < b) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
    else indices.push(j - 2, j, j - 1, j, j + 1, j - 1)
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

export function sectionAtX(t: Track, x: number) {
  const samples = t.samples
  let lo = 0,
    hi = samples.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (samples[m].x <= x) lo = m
    else hi = m
  }
  const a = samples[lo],
    b = samples[hi]
  const f = (x - a.x) / (b.x - a.x)
  return { z: a.z + (b.z - a.z) * f, along: a.s + (b.s - a.s) * f }
}

export function viaductWidth(x: number, first = 1, last = 11) {
  return { north: sectionAtX(tracks[last - 1], x).z - 2.16, south: sectionAtX(tracks[first - 1], x).z + 2.16 }
}

// Outside the detailed approaches, a single solid silhouette per branch
// supports the last visible car. No piers, sleepers or wiring out here.
export function distantDecks() {
  const points: number[] = [],
    faces: number[] = []
  for (const [first, last] of [
    [1, 2],
    [3, 11],
  ]) {
    for (const [start, end] of [
      [-1560, -600],
      [600, first === 1 ? 1560 : 1200],
    ]) {
      for (let x = start; x <= end; x += 15) {
        const { north, south } = viaductWidth(x, first, last)
        const base = points.length / 3
        points.push(x, 4.86, north, x, 4.86, south, x, 4.03, south, x, 4.03, north)
        if (x === start) continue
        for (let j = 0; j < 4; j++) {
          const a = base + j,
            b = base + ((j + 1) % 4)
          faces.push(a - 4, b - 4, a, b - 4, b, a)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// The service trough varies in width at the old platform ends. It must lie
// between the ballast beds, never across the stairwell of a walkable island.
export function betweenRails(south: Track, north: Track) {
  const from = Math.floor(Math.min(south.path[0][0], north.path[0][0])) - 15
  const to = Math.ceil(Math.max(south.path.at(-1)![0], north.path.at(-1)![0])) + 15
  const vertices: number[] = [],
    indices: number[] = []
  for (let x = from; x < to + 3; x += 3) {
    const i = vertices.length / 3
    vertices.push(x, -1.448, sectionAtX(south, x).z - 1, x, -1.448, sectionAtX(north, x).z + 1)
    if (i) indices.push(i - 2, i, i - 1, i, i + 1, i - 1)
  }
  const g = new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.computeVertexNormals()
  return g
}
