import * as T from 'three'
import { type Batch, glass, solid, steel } from '../../../../core/art.ts'
import { localPoint } from '../../../../core/world.ts'
import { marubiruFence } from './westLayout.ts'

type XYZ = [number, number, number]
const yellow = 0xffc51a,
  ochre = 0xd68b12,
  green = 0x27915f
const iron = 0x333838,
  rubber = 0x242626,
  silver = 0xa4abad
const grade = 0.06

// Local +Z points out along the boom. The carrier and the slew deck are common
// to the large lifting rigs and the two smaller hydraulic machines.
function crawler(b: Batch, x: number, z: number, yaw: number, scale: number, paint: number) {
  function at([u, y, v]: XYZ): XYZ {
    const [a, c] = localPoint(x, z, yaw, u * scale, v * scale)
    return [a, grade + (0.05 + y) * scale, c]
  }
  function box(
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mat: T.Material = solid,
    pitch = 0,
  ) {
    b.block(...at([u, y, v]), w * scale, h * scale, d * scale, color, mat, yaw, pitch)
  }
  function bar(a: XYZ, c: XYZ, width: number, color: number, rect = false) {
    b.pipe(...at(a), ...at(c), width * scale, color, color === iron || color === silver ? steel : solid, rect)
  }

  // Steel bearing plates under the shoes.
  for (let i = -2; i <= 2; i++) box(0, -0.025, 1.82 * i, 7.3, 0.05, 1.79, i % 2 ? 0x847e70 : 0x908b80, steel)
  for (const s of [-1, 1]) {
    const u = s * 1.88
    box(u, 0.55, 0, 0.85, 0.79, 6.04, iron)
    for (let j = -4; j <= 4; j++) {
      bar([u - 0.5, 0.54, j * 0.75], [u + 0.5, 0.54, j * 0.75], Math.abs(j) === 4 ? 0.9 : 0.68, rubber)
      bar([u + s * 0.49, 0.54, j * 0.75], [u + s * 0.525, 0.54, j * 0.75], 0.37, 0x665e50)
    }
    for (const y of [0.063, 1.017]) {
      box(u, y, 0, 1.04, 0.114, 6.43, rubber)
      for (let j = -10; j <= 10; j++) box(u, y, j * 0.31, 1.13, 0.126, 0.26, 0x484643, steel)
    }
    for (const end of [-1, 1])
      for (let j = -2; j <= 2; j++)
        box(
          u,
          0.54 + 0.47 * Math.sin(j * 0.55),
          end * (3 + 0.47 * Math.cos(j * 0.55)),
          1.13,
          0.125,
          0.23,
          0x484643,
          steel,
          end * (Math.PI / 2 - j * 0.55),
        )
  }
  box(0, 0.8, 0, 3.16, 0.62, 3.9, iron)
  bar([0, 1.09, 0], [0, 1.38, 0], 3.07, rubber)
  box(0, 1.55, -0.23, 4.61, 0.39, 6.3, iron, steel)
  box(0, 1.91, 1.45, 1.72, 0.41, 0.84, iron, steel)
  box(0, 2.37, -1.25, 4.18, 1.3, 3.67, paint)
  for (let j = 0; j < 3; j++) box(0, 1.95 + j * 0.43, -3.57, 4.63, 0.412, 1.02, paint)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) box(s * 2.1, 2.5, i * 0.18 - 2.71, 0.045, 0.72, 0.08, iron)
    for (let i = 0; i < 3; i++)
      bar([s * (1.15 + i * 0.35), 1.8, -4.095], [s * (1.43 + i * 0.35), 2.91, -4.095], 0.16, rubber, true)
  }

  // Offset operator cab with a seat, split side lights and an overhanging visor.
  box(1.68, 1.96, 1.74, 1.32, 0.44, 2.32, paint)
  box(1.68, 2.58, 1.33, 0.74, 0.84, 0.24, rubber)
  box(1.68, 2.32, 1.63, 0.74, 0.22, 0.74, rubber)
  box(1.68, 3.04, 1.74, 1.29, 1.74, 2.28, 0x77b2be, glass)
  for (const u of [1.04, 2.32])
    for (const v of [0.61, 1.45, 2.87]) box(u, 3.04, v, 0.078, 1.77, 0.092, rubber)
  box(1.68, 3.98, 1.82, 1.48, 0.16, 2.55, paint)
  box(1.68, 3.84, 3.01, 1.38, 0.12, 0.12, iron)
  return { bar, box, at }
}

function crane(
  b: Batch,
  x: number,
  z: number,
  yaw: number,
  scale: number,
  height: number,
  reach: number,
  hook: number,
) {
  const { bar, box, at } = crawler(b, x, z, yaw, scale, yellow)
  box(0, 3.32, -1.58, 4.27, 0.63, 3.11, green)
  box(0, 3.68, -1.58, 4.04, 0.12, 2.91, 0x57aa71)
  bar([-1.03, 2.13, 1.45], [1.03, 2.13, 1.45], 0.67, ochre)

  // Four chords and a zigzag on each face. Offset the section normal to
  // the inclined centreline, narrowing into the heel pin and nose sheaves.
  const rise = height - 2.13,
    run = reach - 2.47
  const length = Math.hypot(run, rise),
    n = Math.round(length / 1.32)
  function node(i: number, corner: number): XYZ {
    const taper = Math.min(i / 2, (n - i) / 2, 1)
    const u = (corner % 4 < 2 ? -1 : 1) * (0.51 + 0.4 * taper)
    const h = (corner % 4 === 1 || corner % 4 === 2 ? 1 : -1) * (0.16 + 0.68 * taper)
    return [u, 2.13 + (rise * i) / n + (h * run) / length, 1.45 + (run * i) / n - (h * rise) / length]
  }
  for (let side = 0; side < 4; side++) {
    for (const [a, c] of [
      [0, 2],
      [2, n - 2],
      [n - 2, n],
    ])
      bar(node(a, side), node(c, side), 0.164, yellow)
    for (let i = 0; i < n; i++) {
      bar(node(i, side + (i % 2)), node(i + 1, side + 1 - (i % 2)), 0.084, yellow)
      if (i % 4 === 2) {
        bar(node(i, side), node(i, side + 1), 0.112, yellow)
        const [u, y, v] = node(i, side)
        box(u, y, v, 0.22, 0.25, 0.22, ochre)
      }
    }
    bar(node(n, side), [side < 2 ? -0.5 : 0.5, height, reach], 0.18, yellow)
  }

  // The backstay, twin pendants and vertical falls all terminate at pins.
  bar([-1.03, 7.36, -2.77], [1.03, 7.36, -2.77], 0.47, iron)
  for (const s of [-1, 1]) {
    const apex: XYZ = [s * 0.84, 7.36, -2.77]
    bar([s * 0.81, 2.18, 1.45], apex, 0.23, yellow, true)
    bar([s * 1.34, 2.97, -3.7], apex, 0.12, iron)
    bar([s * 1.15, 2.97, -3.7], apex, 0.08, iron)
    bar(apex, node(n - 1, s > 0 ? 2 : 1), 0.075, iron)
    bar([s * 0.51, height, reach - 1.11], [s * 0.51, height, reach + 0.04], 0.55, yellow, true)
    for (const offset of [-0.3, 0.3])
      bar([s * 0.2, hook, reach + offset], [s * 0.2, height, reach + offset], 0.05, iron)
    box(s * 0.38, hook - 0.09, reach, 0.1, 0.97, 0.71, yellow)
    box(s * 0.38, hook - 0.23, reach, 0.114, 0.16, 0.72, rubber)
  }
  bar([-0.59, height, reach], [0.59, height, reach], 0.86, iron)
  bar([-0.4, hook, reach], [0.4, hook, reach], 0.66, iron)
  box(0, hook - 0.49, reach, 0.72, 0.19, 0.63, ochre)
  const crook: XYZ[] = [
    [0, hook - 0.5, reach],
    [0, hook - 0.81, reach],
    [0, hook - 1, reach - 0.18],
    [0, hook - 1.2, reach - 0.12],
    [0, hook - 1.22, reach + 0.12],
    [0, hook - 1.03, reach + 0.27],
  ]
  for (let i = 1; i < crook.length; i++) bar(crook[i - 1], crook[i], 0.135, iron)
  const [a, , c] = at([0, 0, reach])
  casing(b, a, c, 2.45 * scale, false)
}

function excavator(b: Batch, x: number, z: number, yaw: number, paint: number) {
  const { box, bar } = crawler(b, x, z, yaw, 0.65, paint)
  box(0, 3.24, -1.23, 3.84, 0.44, 3.28, paint)
  const knuckle: XYZ = [0, 7.81, 6.41]
  bar([0, 2.14, 1.32], [0, 6.15, 3.93], 0.99, paint, true)
  bar([0, 6.02, 3.78], knuckle, 0.86, paint, true)
  bar(knuckle, [0, 1.52, 8.33], 0.73, paint, true)
  for (const s of [-1, 1]) {
    const u = s * 0.61
    bar([u, 1.88, 2.87], [u, 4.43, 3.87], 0.29, paint)
    bar([u, 4.37, 3.84], [u, 5.96, 4.47], 0.18, silver)
    bar([u, 7.82, 6.46], [u, 4.52, 7.47], 0.27, iron)
    bar([u, 4.52, 7.47], [u, 1.42, 7.84], 0.16, silver)
  }
  for (const [, y, v] of [knuckle, [0, 5.96, 4.47], [0, 1.42, 7.84]])
    bar([-0.8, y, v], [0.8, y, v], 0.41, iron)
  bar([0, 1.42, 7.84], [0, 1.52, 8.33], 0.38, iron, true)
  box(0, 1.11, 8.28, 2.06, 1.81, 0.33, iron, steel, 0.36)
  for (const s of [-1, 1]) box(s * 0.96, 0.73, 7.76, 0.14, 0.87, 1.14, iron, steel, -0.19)
  box(0, 0.24, 7.34, 2.06, 0.27, 1.79, iron, steel)
  for (let i = -2; i <= 2; i++) box(i * 0.45, 0.15, 6.29, 0.22, 0.19, 0.68, 0x787369, steel, -0.14)
}

// Open throughout: from an upper floor the leading edges and inner faces of
// the stacked sleeves are visible, not the flat tops of solid cylinders.
const sleeve = new T.LatheGeometry(
  [
    [0.45, 0],
    [0.5, 0],
    [0.5, 1],
    [0.45, 1],
    [0.45, 0],
  ].map(([r, y]) => new T.Vector2(r, y)),
  28,
)
function casing(b: Batch, x: number, z: number, height: number, wrapped: boolean) {
  function band(bottom: number, h: number, diameter: number, color: number) {
    b.block(x, grade + bottom, z, diameter, h, diameter, color, steel, 0, 0, 0, sleeve)
  }
  band(0, height, 2.34, 0x826650)
  band(0.04, 0.22, 2.43, iron)
  band(height - 0.25, 0.29, 2.46, 0xb09074)
  if (wrapped) {
    band(0.65, height - 1.09, 2.4, green)
    for (const y of [0.74, height - 0.62]) band(y, 0.083, 2.43, 0x6bc07b)
  } else {
    for (const s of [-1, 1]) {
      b.block(x + s * 1.7, grade + 0.54, z, 0.97, 1.08, 3.74, ochre)
      for (const end of [-1, 1])
        b.pipe(x + s * 1.73, grade, z + end * 1.51, x + s * 1.73, 1.42, z + end * 1.51, 0.45, iron, steel)
    }
  }
}

export function marubiruPlant(b: Batch): void {
  const outline = new T.Shape(marubiruFence.map(([x, z]) => new T.Vector2(x + 68, 289 - z)))
  b.block(-68, grade, 289, 0.885, 0.885, 1, 0xab9f8d, solid, 0, -Math.PI / 2, 0, new T.ShapeGeometry(outline))
  crane(b, -67, 284, 1.16, 1, 31.1, 13.6, 10.7)
  crane(b, -82, 302, -2, 0.93, 26, 12.6, 7.81)
  crane(b, -77.8, 276.5, 0.16, 0.74, 24.8, 11.6, 11.3)
  excavator(b, -65, 270, -1.8, 0x168ccd)
  excavator(b, -83, 286, -1.18, yellow)
  for (const [x, z, h] of [
    [-55, 268, 4.85],
    [-58, 268, 4.85],
    [-52, 268, 4.85],
    [-52, 271, 3.1],
    [-55, 271, 3.1],
  ])
    casing(b, x, z, h, true)

  const yaw = -0.577
  for (let j = 0; j < 5; j++) {
    const [x, z] = localPoint(-66, 306, yaw, 0, j * 0.63)
    for (const y of [0.25, 0.63, 1.01]) {
      b.block(x, y, z, 8.46, 0.38, 0.09, 0x65493a, steel, yaw)
      for (const offset of [-0.16, 0.16]) b.block(x, y + offset, z, 8.5, 0.06, 0.56, 0x845943, steel, yaw)
    }
  }
  // A pitched blue tarpaulin tied down over the rear bundle.
  const stock = (u: number, v: number) => localPoint(-75, 311, yaw, u, v)
  for (const v of [-1.32, 0, 1.32]) {
    const [x, z] = stock(-3.9, v),
      [X, Z] = stock(3.9, v)
    b.pipe(x, grade + 0.65, z, X, grade + 0.65, Z, 1.3, 0x755744, steel)
    const [a, c] = stock(0, v)
    b.block(a, 1.58, c, 7.73, 0.44, 1.23, 0x62584b, solid, yaw)
  }
  b.block(-75, 1.995, 311, 7.8, 0.41, 0.56, 0x62584b, solid, yaw)
  for (const s of [-1, 1]) {
    const [x, z] = stock(0, s * 1.03),
      [a, c] = stock(0, s * 2.04)
    b.block(x, 2.03, z, 8, 0.074, 2.13, 0x2876af, solid, yaw, s * 0.18)
    b.block(a, 1.32, c, 7.99, 1.06, 0.064, 0x235f96, solid, yaw)
    for (const u of [-3, -1, 1, 3]) {
      const [X, Z] = stock(u, 0),
        [U, V] = stock(u, s * 2.09)
      b.pipe(X, 2.275, Z, U, 1.889, V, 0.051, silver)
      b.pipe(U, 1.889, V, U, grade, V, 0.051, silver)
    }
  }
}
