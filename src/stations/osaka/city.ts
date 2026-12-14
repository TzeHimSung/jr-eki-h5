import * as T from 'three'
import { random, canvas } from '../../core/art.ts'
import { loadTogether } from '../../core/lifecycle.ts'
import { areas, type Pos } from './world.ts'

type V3 = [number, number, number]
type Building = { center: [number, number]; faces: V3[][] }
type Geometry = { pos: number[]; uv: number[]; colors: number[]; indices: number[] }
function data(): Geometry {
  return { pos: [], uv: [], colors: [], indices: [] }
}
function mesh(buffer: Geometry, material: T.Material) {
  const geo = new T.BufferGeometry()
  for (const [name, values, n] of [
    ['position', buffer.pos, 3],
    ['color', buffer.colors, 3],
    ['uv', buffer.uv, 2],
  ] as const)
    geo.setAttribute(name, new T.Float32BufferAttribute(values, n))
  geo.setIndex(buffer.indices)
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, material)
  m.receiveShadow = true
  return m
}
function facade() {
  const rand = random(257)
  const tex = canvas(2048, 2048, (c) => {
    c.fillStyle = '#3c4752'
    c.fillRect(0, 0, 2048, 2048)
    for (let y = 0; y < 2048; y += 128) {
      const light = rand()
      for (let x = 0; x < 2048; x += 64) {
        const lit = light + rand() * 0.8 > 1.04
        c.fillStyle = lit
          ? ['#ffdcac', '#feebcf', '#cedcde'][Math.floor(rand() * 3)]
          : ['#4f667a', '#425976', '#526378'][Math.floor(rand() * 3)]
        c.fillRect(x + 2, y + 8, 60, 90)
        c.fillStyle = lit ? '#fff8d5' : '#8195ab'
        c.fillRect(x + 5, y + 16, 54, 6)
        c.fillStyle = '#21283766'
        c.fillRect(x + 2, y + 62 + rand() * 21, 60, 28)
        c.fillRect(x + 2, y + 8, 60, rand() * 48)
        c.fillStyle = '#8c9297'
        c.fillRect(x, y + 98, 64, 7)
        c.fillStyle = '#6b7783'
        c.fillRect(x, y + 105, 64, 22)
        if (rand() < 0.25) c.fillRect(x + 30, y + 8, 2, 90)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return new T.MeshBasicMaterial({ map: tex, vertexColors: true, side: T.DoubleSide })
}
// Project a CityGML surface onto its dominant plane before triangulating.
// The authored interiors replace municipal solids in the station core.
function face(buf: Geometry, verts: V3[], color: T.Color) {
  if (verts.length < 3) return
  const [x, y, z] = verts[0]
  let nx = 0,
    ny = 0,
    nz = 0
  for (let i = 1; i < verts.length - 1; i++) {
    const [a, b, c] = verts[i],
      [d, e, f] = verts[i + 1]
    nx += (b - y) * (f - z) - (c - z) * (e - y)
    ny += (c - z) * (d - x) - (a - x) * (f - z)
    nz += (a - x) * (e - y) - (b - y) * (d - x)
  }
  const len = Math.hypot(nx, ny, nz)
  if (len < 0.01) return
  const horizontal = Math.abs(ny) > 0.65 * len
  const points = verts.map(
    ([a, b, c]) => new T.Vector2(horizontal ? a : (a * nz - c * nx) / len, horizontal ? c : b),
  )
  const i = buf.pos.length / 3
  const tris = T.ShapeUtils.triangulateShape(points, [])
  points.forEach((p, j) => {
    buf.pos.push(...verts[j])
    buf.uv.push(p.x / 64, p.y / 62)
    buf.colors.push(color.r, color.g, color.b)
  })
  for (const [a, b, c] of tris) buf.indices.push(i + a, i + b, i + c)
}
async function get<T>(file: string): Promise<T> {
  const res = await fetch('./' + file)
  if (!res.ok) throw Error(file + ': ' + res.status)
  return res.json()
}
export async function skyline(scene: T.Scene, road: T.MeshStandardMaterial) {
  const [city, far] = await loadTogether([
    get<{ buildings: Building[]; roads: [number, number][][] }>('umeda.json'),
    get<[number, [number, number][]][]>('osaka.json'),
  ])
  const blocks = new Map<string, { x: number; z: number; walls: Geometry; roofs: Geometry }>()
  const walls = facade(),
    tops = new T.MeshStandardMaterial({ color: 0x868b90, side: T.DoubleSide })
  const rand = random(7523),
    white = new T.Color(0xffffff)
  function add({ center: [x, z], faces }: Building) {
    const key = Math.floor(x / 140) + ':' + Math.floor(z / 140)
    let cell = blocks.get(key)
    if (!cell) {
      cell = { x, z, walls: data(), roofs: data() }
      blocks.set(key, cell)
    }
    const color = new T.Color([0xd9e6ee, 0xd7cfbd, 0xc7c7ca, 0xc5dae2, 0xf3eeea][Math.floor(rand() * 5)])
    // Several railway shelters have their centroid outside the station
    // despite extending 150 m into it. Test the full footprint, not its pin.
    if (Math.abs(z) < 52 && x > -258 && x < 181) return
    let xmin = x,
      xmax = x,
      zmin = z,
      zmax = z
    for (const f of faces)
      for (const [X, , Z] of f) {
        xmin = Math.min(xmin, X)
        xmax = Math.max(xmax, X)
        zmin = Math.min(zmin, Z)
        zmax = Math.max(zmax, Z)
      }
    const authored = areas.some(
      (a) =>
        a.y >= 0 &&
        !a.ring &&
        Math.min(a.x1, xmax) - Math.max(a.x0, xmin) > 3 &&
        Math.min(a.z1, zmax) - Math.max(a.z0, zmin) > 3,
    )
    const base = authored ? ((z < -130 || z > 48) && x > -54 ? 31 : 14) : 0
    if ((Math.abs(x) < 30 && Math.abs(z) < 115) || (x < -55 && x > -270 && z < -127 && z > -343)) return
    for (const poly of faces) {
      const high = Math.max(...poly.map((p) => p[1]))
      if (high <= base) continue
      const min = Math.min(...poly.map((p) => p[1]))
      if (high - min < 0.65) face(cell.roofs, poly, white)
      else
        face(
          cell.walls,
          poly.map(([x, y, z]) => [x, Math.max(y, base), z]),
          color,
        )
    }
  }
  for (const [h, outline] of far) {
    const ring = outline.map(([a, b]) => [a * 0.853 - b * 0.523 + 12, a * 0.523 + b * 0.853 - 5])
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1])
    const x = (Math.min(...xs) + Math.max(...xs)) / 2,
      z = (Math.min(...zs) + Math.max(...zs)) / 2
    const d = Math.hypot(x, z)
    if (
      d > 1280 ||
      (d > 670 && h < d * 0.046) ||
      city.buildings.some((b) => Math.abs(b.center[0] - x) < 1 && Math.abs(b.center[1] - z) < 1)
    )
      continue
    const faces: V3[][] = ring.map(([a, b], i) => {
      const [u, v] = ring[(i + 1) % ring.length]
      return [
        [a, 0, b],
        [u, 0, v],
        [u, h, v],
        [a, h, b],
      ]
    })
    faces.push(ring.map(([a, b]) => [a, h, b]))
    add({ center: [x, z], faces })
  }
  const asphalt = data()
  for (const outline of city.roads)
    face(
      asphalt,
      outline.map(([x, z]) => [x, -0.14, z]),
      white,
    )
  road.color.set(0x525761)
  road.side = T.DoubleSide
  scene.add(mesh(asphalt, road))
  const soil = new T.Mesh(new T.PlaneGeometry(3000, 3000), new T.MeshStandardMaterial({ color: 0x565957 }))
  soil.rotation.x = -Math.PI / 2
  soil.position.y = -0.21
  soil.receiveShadow = true
  scene.add(soil)
  // Upload nearby sectors first. Only a few cells are compiled per frame.
  const detailed = new Map<string, Building[]>()
  for (const b of city.buildings) {
    const key = b.center.map((v) => Math.floor(v / 140)).join(':')
    if (!detailed.has(key)) detailed.set(key, [])
    detailed.get(key)!.push(b)
  }
  const pending = new Set([...detailed.keys(), ...blocks.keys()])
  const groups: T.Group[] = []
  return (p: Pos) => {
    const above = p.y > -1
    for (const g of groups) g.visible = above
    if (!above || !pending.size) return
    let left = 3
    for (const k of Array.from(pending).sort((a, b) => distance(a, p) - distance(b, p))) {
      if (distance(k, p) > 350 && !left--) break
      pending.delete(k)
      for (const b of detailed.get(k) ?? []) add(b)
      const cell = blocks.get(k)
      if (!cell) continue
      const g = new T.Group()
      g.add(mesh(cell.walls, walls), mesh(cell.roofs, tops))
      scene.add(g)
      groups.push(g)
      blocks.delete(k)
      detailed.delete(k)
    }
  }
}
function distance(key: string, p: Pos) {
  const [i, j] = key.split(':').map(Number)
  return Math.hypot(p.x - i * 140 - 70, p.z - j * 140 - 70)
}
