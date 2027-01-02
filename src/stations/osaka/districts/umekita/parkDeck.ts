import * as T from 'three'
import { Batch, canvas, contact, glow, random, steel, warm } from '../../../../core/art.ts'
import { tessellate } from '../../../../core/surface.ts'
import { localPoint, type Point } from '../../../../core/world.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { satinCeilingBacksideMat } from '../../station/plenumKit.ts'
import { gateLantern, hirameki, onHirameki, piers } from './greenLayout.ts'
import { project } from '../../city/traffic.ts'
import { surfaces } from '../../world.ts'

const brass = new T.MeshStandardMaterial({ metalness: 0.42, roughness: 0.38, emissive: 0x64411e })
const frame = 0x454644
const bronze = 0x956c47

// Keep the caller's finish distance and shared box/material, but give each
// 60 m cell its own bounds for the camera and shadow frustums.
function tileBrass(b: Batch, section: Batch) {
  const size = 60
  for (const { geo, mat, matrices, colors } of section.batches.values()) {
    for (const [i, matrix] of matrices.entries()) {
      const e = matrix.elements
      const key = 'hirameki/' + Math.floor(e[12] / size) + '/' + Math.floor(e[14] / size)
      let tile = b.batches.get(key)
      if (!tile) {
        tile = { geo, mat, matrices: [], colors: [] }
        b.batches.set(key, tile)
      }
      tile.matrices.push(matrix)
      tile.colors.push(colors[i])
    }
  }
}

// The strips run past the deck edge and down across the fascia. Their
// outward cant switches sides as the balustrade rounds the landings.
export function hiramekiRail(b: Batch, x: number, z: number, yaw: number, len: number) {
  const p = project(hirameki, x, z)
  const side = Math.sign((x - p.x) * Math.cos(yaw) - (z - p.z) * Math.sin(yaw)) || 1
  const at = (u: number, v = 0) => localPoint(x, z, yaw, side * u, v)
  function bar(u: number, y: number, w: number, h: number, color: number, m: T.Material, target = b) {
    const [a, c] = at(u)
    target.block(a, y, c, w, h, len + 0.015, color, m, yaw)
  }
  bar(-0.034, 5.752, 0.23, 0.535, frame, jrPbr().paintedSteel)
  bar(-0.045, 6.012, 0.19, 0.042, 0xc9b09a, steel)
  const section = new Batch(b.parent)
  bar(0.022, 6.075, 0.11, 0.048, bronze, brass, section)
  const n = Math.max(1, Math.round(len / 0.117))
  for (let j = 0; j < n; j++) {
    const [a, c] = at(0.143, len * ((j + 0.5) / n - 0.5))
    section.block(a, 6.376, c, 0.064, 1.819, 0.017, j % 3 ? 0xeaba75 : 0xf5cb8f, brass, yaw, 0, -side * 0.108)
  }
  tileBrass(b, section)
  const [X, Z] = at(-0.064, -len / 2),
    [U, V] = at(-0.064, len / 2)
  b.pipe(X, 6.958, Z, U, 6.958, V, 0.063, 0xf4f5f2, steel)
  bar(-0.058, 6.926, 0.039, 0.012, 0xffd190, glow)
  const [a, c] = at(0.068)
  b.block(a, 6.94, c, 0.32, 0.044, 0.036, bronze, steel, yaw)
}

function timber() {
  const rand = random(2711)
  const map = canvas(1024, 1024, (c) => {
    c.fillStyle = '#332218'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 32; i++) {
      const y = i * 32
      c.fillStyle = ['#956a47', '#a47550', '#9d745a', '#916745', '#ad805e'][Math.floor(rand() * 5)]
      c.fillRect(0, y, 1024, 30)
      for (let j = 0; j < 124; j++) {
        c.fillStyle = j % 3 ? '#472b1d30' : '#f1be8938'
        c.fillRect(rand() * 1072 - 48, y + rand() * 29, rand() * 117, rand() * 1.8)
      }
      c.fillStyle = '#f3d3ab96'
      c.fillRect(0, y, 1024, 1)
      c.fillStyle = '#50331e'
      for (let x = 64; x < 1024; x += 128) {
        if (x === 192 + 256 * (i % 3)) c.fillRect(x, y, 1, 30)
        for (const v of [7, 22]) {
          c.fillRect(x + 5, y + v, 3, 3)
          c.fillStyle = '#ccae91'
          c.fillRect(x + 5, y + v, 2, 1)
          c.fillStyle = '#50331e'
        }
      }
    }
    // Spill from the light under the handrail.
    const light = c.createLinearGradient(0, 0, 1024, 0)
    for (const t of [0, 0.06, 0.23, 0.77, 0.94, 1])
      light.addColorStop(
        t,
        t === 0 || t === 1 ? '#ffce789c' : t === 0.06 || t === 0.94 ? '#ffcf8266' : '#ffc07000',
      )
    c.fillStyle = light
    c.fillRect(0, 0, 1024, 1024)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.63, emissive: 0x695847, emissiveMap: map })
}

// Mitre the boards on the bisector at every turn. A nearest-segment
// projection would suddenly jump between two different stations there.
const spine = hirameki.map(([x, z]) => new T.Vector2(x, -z))
const axes = spine.slice(1).map((p, i) => p.clone().sub(spine[i]).normalize())
const mitres = spine.map((_, i) =>
  (axes[i - 1] ?? axes[0])
    .clone()
    .add(axes[i] ?? axes.at(-1)!)
    .normalize(),
)
function grain(p: T.Vector2) {
  let s = 0
  for (const [i, dir] of axes.entries()) {
    const start = spine[i],
      end = spine[i + 1],
      len = end.distanceTo(start)
    const q = p.clone().sub(end)
    const v = q.dot(mitres[i + 1]) / dir.dot(mitres[i + 1])
    if (v <= 0 || i === axes.length - 1) {
      q.subVectors(p, start)
      const u = q.dot(mitres[i]) / dir.dot(mitres[i])
      return [0.5 + dir.cross(q) / 4, (s + (len * u) / (u - v)) / 4.48]
    }
    s += len
  }
  throw Error('Missing walk centreline')
}

// Subdivide long, oblique cut faces before interpolating the grain. Use
// the baked triangles so that every opening for stairs is preserved.
function boards(parent: T.Object3D) {
  const positions: number[] = [],
    uv: number[] = []
  const coords = new Map<T.Vector2, number[]>()
  function triangle(a: T.Vector2, b: T.Vector2, c: T.Vector2) {
    const ab = a.distanceToSquared(b),
      bc = b.distanceToSquared(c),
      ca = c.distanceToSquared(a)
    const max = Math.max(ab, bc, ca)
    if (max > 4) {
      const [u, v, w] = max === ab ? [a, b, c] : max === bc ? [b, c, a] : [c, a, b]
      const mid = u.clone().lerp(v, 0.5)
      triangle(u, mid, w)
      triangle(mid, v, w)
      return
    }
    for (const p of [a, b, c]) {
      if (!coords.has(p)) coords.set(p, grain(p))
      positions.push(p.x, 6.018, -p.y)
      uv.push(...coords.get(p)!)
    }
  }
  for (const s of surfaces) {
    if (s.y !== 6 || s.style !== 'footbridge' || s.x1 < -236 || s.x0 > -75 || s.z1 < -497 || s.z0 > -181)
      continue
    const { points, faces } = tessellate(s)
    for (const [a, b, c] of faces) {
      const x = (points[a].x + points[b].x + points[c].x) / 3
      const z = -(points[a].y + points[b].y + points[c].y) / 3
      if (onHirameki(x, z)) triangle(points[a], points[b], points[c])
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, timber())
  m.receiveShadow = true
  parent.add(m)
  const under = new T.Mesh(geo, satinCeilingBacksideMat('Hirameki Deck Soffit', 0x76604d, 1.8, 4.2, 0.72, 0.06))
  under.position.y = -0.49
  parent.add(under)
}

function arch(b: Batch, from: Point, to: Point) {
  const [x, z] = from,
    [X, Z] = to
  const yaw = Math.atan2(X - x, Z - z)
  const len = Math.hypot(X - x, Z - z)
  const height = (t: number) => 2.71 + 2.4 * Math.sin(t * Math.PI)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 32; i++) {
      const t = i / 32,
        u = (i + 1) / 32
      const [a, c] = localPoint(x, z, yaw, side * 1.28, t * len)
      const [A, C] = localPoint(x, z, yaw, side * 1.28, u * len)
      b.pipe(a, height(t), c, A, height(u), C, 0.51, 0x73808a, steel)
      b.pipe(a, height(t), c, a, 5.6, c, 0.18, frame, steel)
      if (i % 4 === 0) {
        const [U, V] = localPoint(x, z, yaw, 0, t * len)
        b.pipe(a, height(t), c, U, height(t), V, 0.173, frame, steel)
      }
    }
  }
}

function lantern(b: Batch) {
  const pbr = oscRetailPbr()
  const [x, z] = gateLantern
  b.pipe(x, 0, z, x, 5.43, z, 1.28, 0xebe4d6, pbr.champagneLimestone)
  contact(b, x, 0, z, 4, 4)
  // Fluted underside of the circular arrival canopy by the South Building.
  for (let j = 0; j < 154; j++) {
    const yaw = -1.74 + (3.53 * j) / 153
    const [a, c] = localPoint(x, z, yaw, 0, -5.07)
    b.block(a, 5.53, c, 0.254, 0.22, 9.6, 0xf4e4d0, pbr.walnut, yaw)
    b.block(a, 5.375, c, 0.044, 0.134, 9.6, 0xc0965d, brass, yaw)
    const [u, v] = localPoint(x, z, yaw, 0, -9.87)
    b.block(u, 5.79, v, 0.247, 0.57, 0.098, 0xce9c61, brass, yaw)
    b.block(u, 5.515, v, 0.247, 0.038, 0.122, warm, glow, yaw)
  }
}

export function parkDeck(parent: T.Object3D) {
  boards(parent)
  const b = new Batch(parent)
  for (const [x, z] of piers) {
    const { dx, dz } = project(hirameki, x, z)
    const yaw = Math.atan2(dx, dz)
    b.pipe(x, -0.08, z, x, 5.43, z, 0.59, 0x536064, steel)
    b.pipe(x, 0.02, z, x, 0.24, z, 0.72, 0xb8b2a6, jrPbr().flamedGranite)
    b.block(x, 5.31, z, 3.47, 0.36, 0.67, frame, steel, yaw)
    b.block(x, 5.126, z, 3.06, 0.024, 0.073, warm, glow, yaw)
    for (const side of [-1, 1]) {
      const [a, c] = localPoint(x, z, yaw, side * 1.5, 0)
      b.pipe(x, 4.08, z, a, 5.27, c, 0.195, frame, steel)
    }
    contact(b, x, 0.02, z, 3.8, 3.8)
  }
  arch(b, piers[11], piers[12])
  for (let i = 1; i < hirameki.length; i++) {
    const [x, z] = hirameki[i - 1],
      [X, Z] = hirameki[i]
    const length = Math.hypot(X - x, Z - z),
      yaw = Math.atan2(X - x, Z - z)
    const n = Math.ceil(length / 0.44)
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n
      const u = x + t * (X - x),
        v = z + t * (Z - z)
      b.block(u, 5.485, v, 3.91, 0.12, 0.055, bronze, steel, yaw)
      if (j % 12 === 0) b.block(u, 5.411, v, 0.36, 0.044, 0.154, warm, glow, yaw)
    }
  }
  lantern(b)
  b.finish(165)
}
