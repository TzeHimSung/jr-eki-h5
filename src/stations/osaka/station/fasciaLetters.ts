import * as T from 'three'
import { Batch, glow, steel } from '../../../core/art.ts'

// Original channel profiles for the station fascias, in ten-unit capitals.
// Each outline starts with a point; four coordinates describe a quadratic.
type Point = [number, number] | [number, number, number, number]
type Word = 'DAIMARU' | 'LUCUA' | 'SOUTH' | 'LUCUA SOUTH' | '1100' | 'LUCUA 1100' | 'OSAKA STATION CITY'
const oval: Point[][] = [
  [[4, 0], [0, 0, 0, 5], [0, 10, 4, 10], [8, 10, 8, 5], [8, 0, 4, 0]],
  [[4, 1.5], [6.25, 1.5, 6.25, 5], [6.25, 8.5, 4, 8.5], [1.75, 8.5, 1.75, 5], [1.75, 1.5, 4, 1.5]],
]
const outlines: Record<string, Point[][]> = {
  A: [[[0, 0], [3.2, 10], [5.1, 10], [8.3, 0], [6.5, 0], [5.8, 2.3], [2.5, 2.3], [1.8, 0]],
    [[2.9, 3.8], [5.4, 3.8], [4.15, 8.1]]],
  C: [[[7.7, 2.8], [7, 0, 4, 0], [0, 0, 0, 5], [0, 10, 4, 10], [7, 10, 7.7, 7.2],
    [6, 6.8], [5.6, 8.5, 4, 8.5], [1.75, 8.5, 1.75, 5], [1.75, 1.5, 4, 1.5], [5.6, 1.5, 6, 3.2]]],
  D: [[[0, 0], [0, 10], [3.3, 10], [8, 10, 8, 5], [8, 0, 3.3, 0]],
    [[1.7, 1.5], [3.3, 1.5], [6.2, 1.5, 6.2, 5], [6.2, 8.5, 3.3, 8.5], [1.7, 8.5]]],
  H: [[[0, 0], [0, 10], [1.7, 10], [1.7, 6], [6, 6], [6, 10], [7.7, 10], [7.7, 0],
    [6, 0], [6, 4.5], [1.7, 4.5], [1.7, 0]]],
  I: [[[0, 0], [0, 10], [1.7, 10], [1.7, 0]]],
  K: [[[0, 0], [0, 10], [1.7, 10], [1.7, 5.4], [5.7, 10], [7.9, 10], [4.1, 5.7],
    [8.1, 0], [6, 0], [2.9, 4.4], [1.7, 3.1], [1.7, 0]]],
  L: [[[0, 0], [0, 10], [1.7, 10], [1.7, 1.55], [6.7, 1.55], [6.7, 0]]],
  M: [[[0, 0], [0, 10], [2.2, 10], [4.65, 3.3], [7.1, 10], [9.3, 10], [9.3, 0],
    [7.7, 0], [7.7, 7.1], [5.2, 0.5], [4.1, 0.5], [1.6, 7.1], [1.6, 0]]],
  N: [[[0, 0], [0, 10], [1.8, 10], [6.2, 3], [6.2, 10], [7.9, 10], [7.9, 0], [6.1, 0], [1.7, 7], [1.7, 0]]],
  O: oval,
  R: [[[0, 0], [0, 10], [4.1, 10], [7.4, 10, 7.4, 7], [7.4, 4.8, 5.3, 4.1],
    [8, 0], [6, 0], [3.5, 3.9], [1.7, 3.9], [1.7, 0]],
    [[1.7, 5.4], [4, 5.4], [5.7, 5.4, 5.7, 7], [5.7, 8.5, 4, 8.5], [1.7, 8.5]]],
  S: [[[0, 2.7], [1.6, 3.1], [2, 1.5, 4, 1.5], [6, 1.5, 6, 2.8], [6, 3.9, 3.5, 4.35],
    [0.3, 4.95, 0.3, 7.1], [0.3, 10, 3.9, 10], [7, 10, 7.4, 7.45], [5.8, 7.1], [5.5, 8.5, 3.9, 8.5],
    [2, 8.5, 2, 7.2], [2, 6.3, 4.3, 5.85], [7.7, 5.2, 7.7, 2.9], [7.7, 0, 4, 0], [0.6, 0, 0, 2.7]]],
  T: [[[0, 8.45], [0, 10], [7.7, 10], [7.7, 8.45], [4.7, 8.45], [4.7, 0], [3, 0], [3, 8.45]]],
  U: [[[0, 10], [1.75, 10], [1.75, 3.7], [1.75, 1.5, 4, 1.5], [6.25, 1.5, 6.25, 3.7],
    [6.25, 10], [8, 10], [8, 3.7], [8, 0, 4, 0], [0, 0, 0, 3.7]]],
  Y: [[[0, 10], [2, 10], [4.2, 5.8], [6.4, 10], [8.4, 10], [5.05, 4.1], [5.05, 0], [3.35, 0], [3.35, 4.1]]],
  0: oval,
  1: [[[0, 7.9], [2.5, 10], [3.9, 10], [3.9, 0], [2.2, 0], [2.2, 7.8], [0.9, 6.7]]],
}

// One mesh per layer of a complete word, shared by all sizes and visits.
function form(word: Word) {
  const shapes: T.Shape[] = []
  let x = 0
  for (const char of word) {
    if (char === ' ') {
      x += 3.8
      continue
    }
    const glyph = new T.Shape()
    for (const [i, [start, ...segments]] of outlines[char].entries()) {
      const path = i ? new T.Path() : glyph
      path.moveTo(x + start[0], start[1])
      for (const p of segments) {
        if (p.length === 2) path.lineTo(x + p[0], p[1])
        else path.quadraticCurveTo(x + p[0], p[1], x + p[2], p[3])
      }
      path.closePath()
      if (i) glyph.holes.push(path)
    }
    shapes.push(glyph)
    x += Math.max(...outlines[char][0].map(p => p[0])) + 1.6
  }
  const w = x - 1.6
  const extrude = (bevelSize: number) => new T.ExtrudeGeometry(shapes, {
    depth: 1, bevelThickness: 0.08, bevelSize, bevelSegments: 1, curveSegments: 6,
  })
  // Widen each opal gasket independently so the halo also follows counters
  // and inner strokes. Scaling a whole word would shift the end letters.
  const gasket = extrude(0.35)
  const shell = extrude(0.12)
  const face = new T.ShapeGeometry(shapes, 6)
  for (const g of [gasket, shell, face]) g.translate(-w / 2, -5, 0).scale(1 / w, 0.1, 1)
  gasket.name = word + ' backlight'
  shell.name = word + ' returns'
  face.name = word + ' channel letters'
  return { gasket, shell, face }
}
const forms = new Map<Word, ReturnType<typeof form>>()

// Origin is the finished backing face; Z points toward the reader.
export function channelLetters(
  b: Batch, word: Word, x: number, y: number, z: number, w: number, h: number,
  yaw: number, color: number, tilt = 0, halo = color,
) {
  const shape = forms.get(word) ?? form(word)
  forms.set(word, shape)
  const depth = Math.min(0.107, h * 0.19)
  const part = (v: number, d: number, width: number, height: number, thickness: number,
    tint: number, mat: T.Material, geo?: T.BufferGeometry) => {
    const advance = v * Math.sin(tilt) + d * Math.cos(tilt)
    b.block(x + Math.sin(yaw) * advance, y + v * Math.cos(tilt) - d * Math.sin(tilt),
      z + Math.cos(yaw) * advance, width, height, thickness, tint, mat, yaw, tilt, 0, geo)
  }
  for (const side of [-1, 1]) {
    part(h * side * 0.33, depth * 0.04, w + 0.035, h * 0.073, depth * 0.18, 0x514f50, steel)
    part(h * side * 0.58, depth * 0.08, w + 0.082, h * 0.025, depth * 0.23, halo, glow)
  }
  part(0, depth * 0.08, w, h, depth * 0.12, halo, glow, shape.gasket)
  part(0, depth * 0.24, w, h, depth, 0x87878a, steel, shape.shell)
  part(0, depth * 1.32 + 0.003, w, h, 1, color, glow, shape.face)
}
