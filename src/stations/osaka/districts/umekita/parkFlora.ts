import * as T from 'three'
import { Batch, canvas, contact, random } from '../../../../core/art.ts'
import { footprint, inRing, type Point } from '../../../../core/world.ts'
import { beds } from '../north/northFixtures.ts'
import { parkTrees, parkWays } from './parkSurvey.ts'
import { project } from '../../city/traffic.ts'
import type { UrbanData } from '../../../../kit/city/types.ts'

// A common atlas for evergreen sprays, two colours of residual autumn
// foliage, almost bare winter twigs, reed plumes, and the bark itself.
function atlas() {
  const rand = random(3361)
  const map = canvas(1536, 1024, (c) => {
    const tones = [
      ['#779a5d', '#506d40', '#abc575', '#96ac60', '#6a8d41'],
      ['#ad512b', '#b16a38', '#934126', '#c87f4e', '#df9857'],
      ['#d2a64b', '#a4823b', '#f4c85a', '#d69333', '#bfa051'],
      ['#8f573b', '#986647', '#a77144', '#b17b45', '#9f7452'],
    ]
    for (let kind = 0; kind < 4; kind++) {
      c.save()
      c.translate(512 * (kind % 3), kind === 3 ? 512 : 0)
      c.beginPath()
      c.rect(12, 10, 488, 498)
      c.clip()
      function twig(x: number, y: number, a: number, len: number, depth: number) {
        const u = x + Math.sin(a) * len,
          v = y - Math.cos(a) * len
        c.strokeStyle = depth > 2 ? '#72503b' : '#99705a'
        c.lineWidth = depth * 1.32 + 1
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo((u + x) / 2 + rand() * 12 - 6, (v + y) / 2 + rand() * 9 - 4, u, v)
        c.stroke()
        if (depth > 0) {
          for (const s of [-1, 0, 1]) {
            const t = s === 0 ? 1 : 0.57 + rand() * 0.41
            twig(
              x + (u - x) * t,
              y + (v - y) * t,
              a * 0.85 + s * (0.36 + rand() * 0.61),
              len * (0.58 + rand() * 0.21),
              depth - 1,
            )
          }
        }
        if (depth > 1) return
        const n = [16, 5, 8, 0.42][kind]
        for (let j = 0; j < Math.floor(n * rand() * 2); j++) {
          const q = u + rand() * 57 - 28,
            r = v + rand() * 41 - 20
          c.fillStyle = tones[kind][Math.floor(rand() * 5)]
          c.beginPath()
          c.ellipse(q, r, 2 + rand() * 4.6, 6 + rand() * 8, a + rand() * 2.5 - 1.25, 0, Math.PI * 2)
          c.fill()
        }
      }
      for (const s of [-1, 0, 1]) twig(256, 505, s * 0.59, 129, 4)
      c.restore()
    }
    c.save()
    c.translate(512, 512)
    for (let j = 0; j < 196; j++) {
      const u = rand() * 2 - 1,
        x = 255 + u * 223
      const tall = j < 23,
        y = (tall ? 53 : 156) + rand() * 127 + Math.abs(u) * 68
      c.strokeStyle = ['#c7ad6a', '#94884b', '#9f974e', '#727548', '#e8cf89'][j % 5]
      c.lineWidth = tall ? 2.7 : 4.6
      c.beginPath()
      c.moveTo(167 + rand() * 183, 508)
      c.quadraticCurveTo(x + u * 16, y - (tall ? 0 : 97), x, y)
      c.stroke()
      if (tall) {
        c.fillStyle = '#e8d2a5'
        c.beginPath()
        c.ellipse(x, y, 5, 38, u * 0.6, 0, Math.PI * 2)
        c.fill()
      }
    }
    c.restore()
    c.fillStyle = '#c8b5a2'
    c.fillRect(1024, 512, 512, 512)
    for (let i = 0; i < 6200; i++) {
      c.fillStyle = i % 3 ? '#61443465' : '#f1ddc991'
      c.fillRect(1028 + rand() * 505, 512 + rand() * 512, 1 + rand() * 6, 3 + rand() * 57)
    }
  })
  return new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: 0.94,
    side: T.DoubleSide,
    alphaTest: 0.29,
    emissive: 0x312318,
    emissiveMap: map,
    envMapIntensity: 0.19,
  })
}

// Build an entire specimen once per variant. Even the tapering branch
// forks and individual sprays share one draw per grove, with no sprites.
// Tree variants (kind 0..3) also build a matching champagne-gold winter
// fairy-light garland geometry along the exact same trunk & bough skeleton.
function specimenWithLights(kind: number) {
  const rand = random(3115 + kind * 314),
    pos: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    ix: number[] = []
  const lPos: number[] = [],
    lRgb: number[] = [],
    lIx: number[] = []
  const hues = [
    new T.Color(0xffe79e),
    new T.Color(0xffd46a),
    new T.Color(0xfff3cc),
    new T.Color(0xf5c256),
  ]
  const lRand = random(9041 + kind * 137)
  function bead(p: T.Vector3, r: number) {
    const k = lPos.length / 3
    const c = hues[Math.floor(lRand() * hues.length)]
    // 4-vertex regular tetrahedron (4 tris) keeps 342-tree park GPU load tiny.
    const a = r,
      b = r * 0.866
    lPos.push(
      p.x,
      p.y + a,
      p.z,
      p.x + b,
      p.y - a * 0.5,
      p.z + a * 0.5,
      p.x - b,
      p.y - a * 0.5,
      p.z + a * 0.5,
      p.x,
      p.y - a * 0.5,
      p.z - a,
    )
    for (let i = 0; i < 4; i++) lRgb.push(c.r, c.g, c.b)
    lIx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 3, k + 1, k + 1, k + 3, k + 2)
  }
  function strand(a: T.Vector3, b: T.Vector3, count: number, jitter: number, r: number) {
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 0.5)
      const p = a.clone().lerp(b, t)
      p.x += (lRand() - 0.5) * jitter
      p.y += (lRand() - 0.5) * jitter
      p.z += (lRand() - 0.5) * jitter
      bead(p, r * (0.82 + lRand() * 0.42))
    }
  }
  function vertex(p: T.Vector3, cell: number, u: number, v: number, hex: number) {
    const color = new T.Color(hex)
    pos.push(p.x, p.y, p.z)
    uv.push(((cell % 3) + 0.015 + u * 0.97) / 3, 1 - (Math.floor(cell / 3) + 0.987 - v * 0.974) / 2)
    rgb.push(color.r, color.g, color.b)
  }
  const up = new T.Vector3(0, 1, 0)
  function stem(a: T.Vector3, b: T.Vector3, base: number, tip: number) {
    const axis = b.clone().sub(a).normalize()
    const u = new T.Vector3(1, 0, 0).cross(axis).normalize()
    const v = axis.clone().cross(u)
    const sides = base > 0.08 ? 7 : 4
    for (let j = 0; j <= sides; j++) {
      const t = j / sides,
        angle = 2 * Math.PI * t
      const r = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle))
      const k = pos.length / 3
      vertex(a.clone().addScaledVector(r, base), 5, t, 0, 0x9c795c)
      vertex(b.clone().addScaledVector(r, tip), 5, t, 1, 0xc6a88b)
      if (j) ix.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  const radial = (angle: number) => new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
  function spray(p: T.Vector3, angle: number, w: number, h: number, lean: number) {
    const r = radial(angle).multiplyScalar(w * 0.5)
    const top = p
      .clone()
      .addScaledVector(up, h)
      .addScaledVector(radial(angle + Math.PI / 2), lean)
    const k = pos.length / 3
    const cell = kind === 5 ? 0 : kind
    vertex(p.clone().sub(r), cell, 0, 0, 0xaca084)
    vertex(p.clone().add(r), cell, 1, 0, 0xd9d0a7)
    vertex(top.clone().sub(r), cell, 0, 1, 0xe8e3c4)
    vertex(top.clone().add(r), cell, 1, 1, 0xfff9df)
    ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  if (kind >= 4) {
    for (let i = 0; i < 5; i++) {
      const p = radial(i * 2.4).multiplyScalar(0.11)
      p.y = -0.046
      spray(p, i * 2.4, kind === 4 ? 0.87 : 1.3, 0.79 + rand() * 0.34, 0.33)
    }
  } else {
    const foot = new T.Vector3(0, -0.06, 0)
    const collar = new T.Vector3(0.018, 0.28, -0.026)
    let trunk = new T.Vector3(0.104, 2.53, -0.097)
    stem(foot, collar, 0.202, 0.135)
    stem(collar, trunk, 0.135, 0.102)
    // Spiral champagne-gold fairy lights wrapping the lower trunk (0.68..2.52 m)
    for (let s = 0; s < 44; s++) {
      const t = s / 43
      const p = collar.clone().lerp(trunk, 0.18 + t * 0.82)
      const ang = t * Math.PI * 12 + kind * 1.1
      const rad = 0.142 - t * 0.025
      p.x += Math.cos(ang) * rad
      p.z += Math.sin(ang) * rad
      bead(p, 0.024)
    }
    for (let j = 0; j < 10; j++) {
      const yaw = 2.4 * j + rand() * 0.83
      const reach = (2.04 + rand() * 0.74) * (1 - 0.068 * j)
      const shoulder = trunk.clone().addScaledVector(radial(yaw), reach * 0.4)
      shoulder.y += 0.58 + rand() * 0.54
      stem(trunk, shoulder, 0.063 - j * 0.003, 0.037 - j * 0.002)
      strand(trunk, shoulder, 5, 0.14, 0.026)
      for (const s of [-1, 1]) {
        const angle = yaw + s * (0.25 + rand() * 0.51)
        const tip = shoulder.clone().addScaledVector(radial(angle), reach * 0.49)
        tip.y += 0.29 + rand() * 0.73
        stem(shoulder, tip, 0.032, 0.012)
        strand(shoulder, tip, 6, 0.28, 0.028)
        const size = 1.62 + rand() * 0.84
        spray(tip, angle - Math.PI / 2, size, size * 0.84, size * 0.33)
        spray(tip, angle - 0.23, size * 0.87, size * 0.72, s * 0.68)
      }
      const next = trunk.clone().addScaledVector(radial(yaw + 1.54), 0.075 + rand() * 0.17)
      next.y += 0.294
      stem(trunk, next, 0.107 - j * 0.009, 0.098 - j * 0.009)
      strand(trunk, next, 3, 0.12, 0.025)
      trunk = next
    }
    for (let i = 0; i < 4; i++) spray(trunk, i * 1.9, 2.1, 2.63, 0.42)
    // Crown apex shimmer cluster
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      bead(
        new T.Vector3(trunk.x + Math.cos(a) * (0.35 + lRand() * 0.6), trunk.y + 0.3 + lRand() * 1.1, trunk.z + Math.sin(a) * (0.35 + lRand() * 0.6)),
        0.029,
      )
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.setIndex(ix)
  geometry.computeVertexNormals()
  const lights = new T.BufferGeometry()
  lights.setAttribute('position', new T.Float32BufferAttribute(lPos, 3))
  lights.setAttribute('color', new T.Float32BufferAttribute(lRgb, 3))
  lights.setIndex(lIx)
  return { geometry, lights }
}

function patches(data: UrbanData) {
  const rand = random(632)
  const trails = Object.values(parkWays).map((points) => ({ ...footprint(0, points), points }))
  const clear = (x: number, z: number) =>
    !trails.some(
      (a) =>
        x > a.x0 - 2 &&
        x < a.x1 + 2 &&
        z > a.z0 - 2 &&
        z < a.z1 + 2 &&
        project(a.points, x, z).distance < 1.85,
    )
  const patches: Point[] = []
  for (const a of data.landscape) {
    if (a.x < -270 || a.x > -12 || a.z < -516 || a.z > -225) continue
    if (a.type !== 'forest' && a.type !== 'shrubbery') continue
    const { x0, x1, z0, z1 } = footprint(0, a.points)
    for (let u = x0; u < x1; u += 1.34)
      for (let v = z0; v < z1; v += 1.34) {
        const x = u + rand() * 1.23,
          z = v + rand() * 1.23
        if (inRing(a.points, x, z) && clear(x, z)) patches.push([x, z])
      }
  }
  return patches
}

function fallenLeaves() {
  const rand = random(1924)
  const map = canvas(384, 384, (c) => {
    for (let i = 0; i < 114; i++) {
      const d = rand() * 153 + 18,
        a = rand() * Math.PI * 2
      const x = 192 + d * Math.cos(a),
        y = 192 + d * Math.sin(a)
      c.fillStyle = ['#da9839', '#bf5e33', '#e4ab5a', '#986043'][i % 4]
      c.beginPath()
      c.ellipse(x, y, 1 + rand() * 2, 2 + rand() * 4.5, rand() * Math.PI, 0, Math.PI * 2)
      c.fill()
    }
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.29 })
}

function palette() {
  const built = [0, 1, 2, 3].map(specimenWithLights)
  const lightMat = new T.MeshBasicMaterial({
    color: new T.Color(1.22, 1.08, 0.78),
    vertexColors: true,
    toneMapped: false,
    name: 'Umekita champagne illumination',
  })
  return {
    mat: atlas(),
    trees: built.map((b) => b.geometry),
    lights: built.map((b) => b.lights),
    lightMat,
    grass: specimenWithLights(4).geometry,
    shrubbery: specimenWithLights(5).geometry,
  }
}

const palettes = new WeakMap<T.Object3D, ReturnType<typeof palette>>()
export function greeneryKit(scene: T.Object3D) {
  while (scene.parent) scene = scene.parent
  let kit = palettes.get(scene)
  if (!kit) {
    kit = palette()
    palettes.set(scene, kit)
  }
  return kit
}

export function parkFlora(parent: T.Object3D, data: UrbanData, plants: T.Mesh[]) {
  const rand = random(5211)
  const { mat, trees, lights, lightMat, grass, shrubbery } = greeneryKit(parent)
  const details = plants.map(({ geometry, material }) => {
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    return { geometry, material: material as T.Material, min: min.y, height: max.y - min.y }
  })
  function shrub(b: Batch, index: number, x: number, y: number, z: number, h: number) {
    const p = details[index % details.length],
      s = h / p.height
    b.block(x, y - p.min * s, z, s, s, s, 0xe6e2c3, p.material, rand() * Math.PI * 2, 0, 0, p.geometry)
  }
  const litter = fallenLeaves(),
    quad = new T.PlaneGeometry()
  const groves = new Map<string, { tall: Batch; low: Batch; near: Batch; variant: number }>()
  function grove(x: number, z: number) {
    const key = Math.floor(x / 74) + ':' + Math.floor(z / 74)
    if (!groves.has(key))
      groves.set(key, {
        tall: new Batch(parent),
        low: new Batch(parent),
        near: new Batch(parent),
        variant: groves.size % details.length,
      })
    return groves.get(key)!
  }
  for (const [i, [x, z]] of parkTrees.entries()) {
    const { tall, near } = grove(x, z)
    const k = [0, 1, 2, 3, 3, 0, 3, 1, 2, 0][i % 10],
      s = 0.76 + rand() * 0.43
    const w = s * (0.67 + rand() * 0.45)
    const yaw = rand() * 6.28
    tall.block(x, 0, z, w, s, w, i % 3 ? 0xfff4df : 0xd7e8c8, mat, yaw, 0, 0, trees[k])
    // Champagne Gold Illumination in UMEKITA (2026-11-04 – 2027-02-28, 17:00–24:00):
    // wrap Keyaki-namiki / Grand Front edge, South Park gateway & promenade trees.
    if (x > -135 || z > -305 || i % 2 === 0) {
      tall.block(x, 0, z, w, s, w, 0xfff4d6, lightMat, yaw, 0, 0, lights[k])
    }
    contact(tall, x, 0.016, z, 3.8 * w, 3.8 * w)
    if (k === 1 || k === 2)
      near.block(x, 0.03, z, 3.9 * w, 3.1 * w, 1, 0xad977b, litter, i, -Math.PI / 2, 0, quad)
    // Reed wrapping and stakes are most noticeable on the younger trees.
    if (i % 4 === 0) {
      near.pipe(x, 0.09, z, x, 0.89, z, 0.32 * w, 0x9d8055)
      for (const h of [0.15, 0.81]) near.pipe(x, h, z, x, h + 0.034, z, 0.341 * w, 0x5c4935)
      for (let j = 0; j < 3; j++) {
        const a = 2.094 * j + i
        near.pipe(x + 0.48 * Math.cos(a), 0, z + 0.48 * Math.sin(a), x, 1.18, z, 0.053, 0x8a704b)
      }
    }
  }
  for (const [i, [x, z]] of patches(data).entries()) {
    const { low, near, variant } = grove(x, z),
      s = 0.51 + rand() * 0.47
    if (i % 29 === 0) shrub(near, variant, x, 0.013, z, s)
    if (i % 4 === 0) low.block(x, 0, z, s, s, s, 0xe3bf74, mat, rand() * 6.28, 0, 0, grass)
    else low.block(x, 0, z, 1.36 * s, s, 1.35 * s, 0xb0c382, mat, rand() * 6.28, 0, 0, shrubbery)
  }
  for (const pond of data.landscape.filter((a) => a.id === 'w1576682310' || a.id === 'w1576682327')) {
    for (let i = 1; i < pond.points.length; i++) {
      const [x, z] = pond.points[i - 1],
        [X, Z] = pond.points[i]
      const len = Math.hypot(X - x, Z - z)
      if (Math.hypot(x + 109, z + 428) < 7.5 || x > -73 || i % 5 === 0) continue
      for (let j = 0; j < len; j += 0.34 + rand() * 0.49) {
        const a = x + (j * (X - x)) / len + rand() * 0.65 - 0.325,
          c = z + (j * (Z - z)) / len + rand() * 0.65 - 0.325
        const h = 0.27 + rand() * 0.69
        grove(a, c).low.block(
          a,
          0,
          c,
          0.77,
          h,
          0.77,
          i % 2 ? 0xe4d99a : 0xf7eebb,
          mat,
          rand() * 6.28,
          0,
          0,
          grass,
        )
      }
    }
  }
  // Champagne-gold illuminated zelkova trees planted inside the 4 surveyed Umekita Plaza & Park raised beds.
  const bedTrees: readonly (readonly [x: number, z: number, k: number, s: number])[] = [
    [-132.2, -132.1, 3, 0.96],
    [-128.4, -132.3, 1, 0.88],
    [-106.2, -136.8, 3, 0.94],
    [-244.0, -260.0, 2, 0.98],
    [-244.0, -255.0, 3, 1.04],
    [-244.0, -250.0, 1, 0.92],
    [-217.2, -248.0, 3, 0.95],
    [-212.8, -248.0, 2, 0.89],
  ]
  for (const [bx, bz, k, s] of bedTrees) {
    const { tall } = grove(bx, bz)
    const w = s * 0.84
    const yaw = rand() * 6.28
    tall.block(bx, 0, bz, w, s, w, 0xfff4df, mat, yaw, 0, 0, trees[k])
    tall.block(bx, 0, bz, w, s, w, 0xfff4d6, lightMat, yaw, 0, 0, lights[k])
  }
  for (const g of groves.values()) {
    g.tall.finish(155)
    g.low.finish(63)
    g.near.finish(22)
  }
  for (const [i, [x, z, w, d]] of beds.entries()) {
    const b = new Batch(parent)
    for (let j = 0; j < Math.min(13, Math.ceil((w * d) / 3)); j++)
      shrub(
        b,
        i,
        x + (rand() - 0.5) * (w - 0.84),
        0.49,
        z + (rand() - 0.5) * (d - 0.84),
        0.55 + rand() * 0.53,
      )
    b.finish(32)
  }
}
