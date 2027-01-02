import * as T from 'three'
import { Batch, canvas, contact, glow, label, random, steel, warm } from '../../../../core/art.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { greeneryKit } from '../umekita/parkFlora.ts'
import { furniture } from './sunLayout.ts'

const pi = Math.PI,
  silver = 0xc9c8c1,
  brass = 0xc59852,
  chestnut = 0x713823
const octagon = new T.CylinderGeometry(0.5, 0.5, 1, 8, 1, false, pi / 8)
const circle = new T.CylinderGeometry(0.5, 0.5, 1, 24)
const lamp = new T.MeshBasicMaterial({ color: new T.Color(1.42, 1.26, 1.057) })

function plantedSeat(b: Batch, x: number, z: number, r: number, tree: boolean, id: number, mat: T.Material) {
  const rng = random(807 + id)
  const { trees, shrubbery, grass } = greeneryKit(b.parent)
  const pbr = oscRetailPbr()
  const wood = pbr.warmOak
  const soilMat = jrPbr().flamedGranite
  const tier = (size: number, h: number, H: number, c: number, m: T.Material = wood) => {
    b.block(x, h, z, size, H, size, c, m, 0, 0, 0, octagon)
  }
  const diameter = r * 2
  tier(diameter - 0.23, 0.149, 0.26, 0x553a34)
  tier(diameter - 0.201, 0.292, 0.104, 0xfbbb78, glow)
  for (let i = 0; i < 4; i++) tier(diameter, 0.353 + i * 0.051, 0.047, i % 2 ? 0x8a4225 : 0xa15b32)
  const width = diameter - 1.07
  for (let i = 0; i < 6; i++) tier(width + i * 0.011, 0.584 + i * 0.098, 0.092, i % 3 ? 0x813e25 : 0x91512a)
  tier(width + 0.103, 1.14, 0.058, 0xc18c60)
  tier(width - 0.095, 1.176, 0.023, 0x35281b, soilMat)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4,
      dx = Math.sin(a),
      dz = Math.cos(a)
    for (let k = 0; k < 4; k++) {
      const v = r - 0.097 - k * 0.116
      b.block(x + dx * v * 0.9239, 0.54, z + dz * v * 0.9239, v * 0.766, 0.027, 0.1, 0xa56845, wood, a)
    }
    const d = width / 2 - 0.306
    const s = 0.64 + 0.227 * rng()
    b.block(
      x + dx * d,
      1.192,
      z + dz * d,
      s,
      s * 0.82,
      s,
      i % 2 ? 0xe3bd64 : 0xcdc568,
      mat,
      a,
      0,
      0,
      i % 4 ? shrubbery : grass,
    )
    if (i % 2) continue
    b.block(x + dx * (d - 0.18), 1.209, z + dz * (d - 0.18), 0.164, 0.05, 0.164, warm, glow, 0, 0, 0, circle)
  }
  if (tree) {
    const scale = 0.537 + 0.172 * rng()
    b.block(x, 1.183, z, scale, scale, scale, 0xfffaa8, mat, id * 2.16, 0, 0, trees[id % 3 === 1 ? 3 : 0])
    for (const side of [-1, 1]) {
      b.pipe(x + side * 0.36, 1.185, z, x, 2.169, z, 0.04, 0xce9c63, pbr.walnut)
      b.pipe(x, 1.183, z, x + side * 0.449, 2.91, z + side * 0.184, 0.056, 0x875c32, pbr.walnut)
    }
    // Twilight Fantasy 2026 champagne-gold LED crown sparkles inside each Sun Plaza planter tree
    for (let k = 0; k < 18; k++) {
      const a = k * 2.39996 + id * 0.7
      const hFrac = (k + 0.5) / 18
      const rad = (0.45 + 0.65 * Math.sin(hFrac * pi)) * scale * 1.65
      const ly = 1.95 + hFrac * scale * 3.85
      b.dot(
        x + Math.cos(a) * rad,
        ly,
        z + Math.sin(a) * rad,
        0.072,
        0.072,
        0.072,
        k % 3 === 0 ? 0xfff6dc : 0xffcb6d,
        glow,
      )
    }
  }
  contact(b, x, 0.006, z, diameter * 1.44, diameter * 1.44)
}

function terraceTable(b: Batch, x: number, z: number, angle: number) {
  const ivory = 0xe7e4d9,
    metal = 0x777875
  const surface = archPlasterMat()
  b.pipe(x, 0, z, x, 0.723, z, 0.081, silver, steel)
  b.block(x, 0.041, z, 0.422, 0.072, 0.422, metal, steel, 0, 0, 0, circle)
  b.block(x, 0.711, z, 0.867, 0.049, 0.867, ivory, surface, angle)
  b.block(x, 0.681, z, 0.838, 0.038, 0.838, metal, steel, angle)
  for (let i = 0; i < 3; i++) {
    const a = angle + (i * 2 * pi) / 3
    const v = (u: number, w: number) => [
      x + Math.sin(a) * w + Math.cos(a) * u,
      z + Math.cos(a) * w - Math.sin(a) * u,
    ]
    const [p, q] = v(0, 0.714),
      [X, Z] = v(0, 0.935)
    b.block(p, 0.443, q, 0.424, 0.05, 0.401, i === 1 ? 0x34524b : 0x515351, surface, a)
    for (const sign of [-1, 1]) {
      for (const k of [-1, 1]) {
        const [u, w] = v(sign * 0.181, 0.71 + k * 0.169),
          [U, W] = v(sign * 0.2, 0.71 + k * 0.22)
        b.pipe(u, 0.429, w, U, 0.016, W, 0.023, silver, steel)
      }
      const [u, w] = v(sign * 0.191, 0.895),
        [U, W] = v(sign * 0.185, 0.974)
      b.pipe(u, 0.41, w, U, 0.864, W, 0.025, silver, steel)
    }
    for (let j = 0; j < 4; j++)
      b.block(X, 0.571 + j * 0.077, Z, 0.411, 0.066, 0.032, i === 1 ? 0x344b45 : 0x676664, surface, a)
  }
  contact(b, x, 0.006, z, 2.38, 2.38)
}

function emblem(big: boolean) {
  const map = canvas(338, 697, (c) => {
    c.fillStyle = '#f9f9ed'
    c.fillRect(0, 0, 338, 697)
    const r = big ? 227 : 86
    c.fillStyle = '#143e6a'
    c.beginPath()
    c.arc(big ? -5 : 169, big ? 38 : 189, r * 1.21, 0, 2 * pi)
    c.fill()
    c.fillStyle = '#ffc923'
    c.beginPath()
    c.arc(big ? 18 : 179, big ? 19 : 180, r, 0, 2 * pi)
    c.fill()
    if (!big)
      for (const [i, name] of ['OSAKA', 'STATION', 'CITY'].entries()) {
        label(c, name, 169, 487 + i * 48, 31, '#14293b', 600, 'center', 271)
      }
  })
  return new T.MeshBasicMaterial({ map })
}

function pennant(b: Batch, x: number, z: number, marks: T.Material[]) {
  b.block(x, 0.096, z, 0.663, 0.191, 0.663, 0xe4ded0, jrPbr().flamedGranite, 0, 0, 0, circle)
  b.block(x, 0.198, z, 0.578, 0.021, 0.578, 0xffd096, lamp, 0, 0, 0, circle)
  b.pipe(x, 0.2, z, x, 4.347, z, 0.155, silver, steel)
  b.block(x, 3.49, z, 0.24, 0.075, 0.24, 0xffd27a, glow, 0, 0, 0, circle)
  b.pipe(x - 0.732, 3.49, z, x + 0.732, 3.49, z, 0.044, silver, steel)
  for (const side of [-1, 1]) {
    for (const face of [-1, 1]) {
      b.wall(
        x + side * 0.408,
        2.861,
        z + face * 0.006,
        0.566,
        1.192,
        face < 0 ? pi : 0,
        marks[side === face ? 1 : 0],
      )
    }
    b.pipe(x + 0.065 * side, 3.751, z, x + 0.257 * side, 3.744, z, 0.048, silver, steel)
    b.block(x + side * 0.269, 3.701, z, 0.139, 0.18, 0.139, 0x665846, steel, 0, 0, side * 0.285, circle)
    b.block(x + side * 0.297, 3.617, z, 0.115, 0.034, 0.115, 0xfff5ce, glow, 0, 0, side * 0.285, circle)
    let X = x,
      Y = 4.335
    for (let k = 1; k <= 4; k++) {
      const u = x + side * k * 0.079,
        h = 4.335 + 0.009 * k * k
      b.pipe(X, Y, z, u, h, z, 0.034, brass, steel, true)
      X = u
      Y = h
    }
  }
  contact(b, x, 0.004, z, 1.087, 1.087)
}

export function patio(g: T.Group, y: number) {
  const b = new Batch(g)
  const lit = greeneryKit(g).mat.clone()
  // Small uplights sit in the soil, below the branches. Fade to the
  // night sky toward the top rather than lighting the whole crown equally.
  lit.emissive.setRGB(1.33, 0.798, 0.262)
  lit.customProgramCacheKey = () => 'taiyo uplight'
  lit.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float pool;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pool=(.81+.19*sin(position.x*4.3+position.z*2.))*
        (1.-.94*smoothstep(.1,7.1,position.y+.587*length(position.xz)));
    `,
      )
    shader.fragmentShader =
      'varying float pool;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=pool;
    `,
      )
  }
  const flags = y === 60 ? [emblem(true), emblem(false)] : []
  for (const [i, f] of furniture.entries()) {
    if (f.y !== y) continue
    if (f.kind === 'table') terraceTable(b, f.x, f.z, pi * 0.5 + i * 0.069)
    else if (f.kind === 'banner') pennant(b, f.x, f.z, flags)
    else plantedSeat(b, f.x, f.z, f.size, f.kind === 'tree', i, lit)
  }
  // The patio's grooved timber deck boards, illuminated stair nosings and drainage grate
  // stay cleanly flush with the deck floor. The upper lookout follows the curved bay.
  const pbr = oscRetailPbr()
  const wood = pbr.warmOak
  if (y === 60) {
    // Grooved timber deck plank bands spanning the 15F Taiyo Patio seating terrace
    for (let p = 0; p < 12; p++) {
      const pz = 110.94 + p * 0.256
      b.block(-3.38, 0.011, pz, 26.6, 0.018, 0.218, p % 2 ? 0x9c673f : 0x8d5b36, wood)
    }
    for (const z of [110.67, 114.03]) {
      b.block(-3.38, 0.014, z, 26.69, 0.026, 0.24, chestnut, pbr.walnut)
      for (let i = 0; i < 32; i++) b.block(-16.34 + i * 0.832, 0.033, z, 0.083, 0.018, 0.04, 0xffcb79, glow)
    }
    for (let i = 0; i < 3; i++) {
      b.block(-0.239, 0.016, 105.68 + i * 0.053, 35.026, 0.027, 0.031, 0x706b63, steel)
    }
  }
  if (y === 65) {
    for (let j = 0; j < 18; j++)
      for (let i = 0; i < 5; i++) {
        const a = ((j + 0.5) * pi) / 36,
          r = 8.76 + i * 0.239
        b.block(
          44.72 + Math.sin(a) * r,
          0.022,
          103.423 + Math.cos(a) * r,
          r * 0.086,
          0.038,
          0.205,
          i % 2 ? 0xa97751 : 0x986945,
          wood,
          a,
        )
        if (j % 3 === 0 && i === 4)
          b.block(
            44.72 + Math.sin(a) * r,
            0.046,
            103.423 + Math.cos(a) * r,
            0.113,
            0.012,
            0.064,
            warm,
            glow,
            a,
          )
      }
  }
  b.finish(159)
}
