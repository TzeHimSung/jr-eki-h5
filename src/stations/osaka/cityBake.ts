import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { parentKey, mergeSkyline } from './skylineLod.ts'
import subgrade from './subgrade.json' with { type: 'json' }
import { frontage } from './elevation.ts'
import { random } from '../../core/random.ts'
import { type Building, cityBuildings, podiumHeight, surveyExterior, triangulate } from './cityGeometry.ts'

import type { CitySource } from './citySource.ts'

type Geometry = { pos: number[]; uv: number[]; style: number[]; indices: number[] }
function data(): Geometry {
  return { pos: [], uv: [], style: [], indices: [] }
}
function geometry(buffer: Geometry) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(buffer.pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(buffer.uv, 2))
  geo.setAttribute('front', new T.Float32BufferAttribute(buffer.style, 3))
  geo.setIndex(buffer.indices)
  geo.computeVertexNormals()
  return geo
}

function append(out: Geometry, face: ReturnType<typeof triangulate>, seed = 0, meters = 1, style = 0) {
  const first = out.pos.length / 3
  for (const p of face.points) {
    out.pos.push(p.x, p.y, p.z)
    out.uv.push(p.u / meters, p.v / meters)
    out.style.push(p.distance, seed, style)
  }
  for (const i of face.indices) out.indices.push(first + i)
}

function addBuilding(cell: Map<string, Geometry>, b: Building, photo?: string) {
  const base = podiumHeight(b)
  const [x, z] = b.center
  const seed = random((x * 7411 + z * 3841) | 0)()
  for (const [i, poly] of b.faces.entries()) {
    const high = Math.max(...poly.map((p) => p[1]))
    if (high <= base + 0.01) continue
    const captured = !!photo && !!b.uv?.[i]
    const face = triangulate(poly, b.holes?.[i], captured ? b.uv?.[i] : undefined, base)
    const material = captured ? photo! : face.flat ? 'roof' : 'walls'
    if (!cell.has(material)) cell.set(material, data())
    const midZ = poly.reduce((sum, v) => sum + v[2], 0) / poly.length
    append(cell.get(material)!, face, seed, 1, frontage(b.id.slice(5, 13), high, midZ))
  }
}

function pack(material: string, geo: T.BufferGeometry) {
  geo.computeBoundingSphere()
  const floats = (name: string) => geo.getAttribute(name).array as Float32Array
  return {
    material,
    position: floats('position'),
    normal: floats('normal'),
    front: floats('front'),
    uv: floats('uv'),
    index: geo.index!.array as Uint16Array | Uint32Array,
    sphere: [...geo.boundingSphere!.center.toArray(), geo.boundingSphere!.radius],
  }
}
export type CityPart = ReturnType<typeof pack>
export type BakedCity = Awaited<ReturnType<typeof bakeCity>>

// Triangulation, normal generation and simplification are independent of
// WebGL. No vertex work or distance sorting remains on a movement frame.
export async function bakeCity({ city, far }: CitySource) {
  await MeshoptSimplifier.ready
  const cells = new Map<string, Building[]>()
  function queue(b: Building) {
    const key = b.center.map((v) => Math.floor(v / 115)).join(':')
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key)!.push(b)
  }
  for (const b of cityBuildings(city.buildings, far)) if (surveyExterior(b)) queue(b)
  const asphalt = data()
  const bottom = data()
  const patch = (buf: Geometry, rings: number[][][], h: number) => {
    const edge = (ring: number[][]) => ring.map(([x, z]): [number, number, number] => [x, h, z])
    append(buf, triangulate(edge(rings[0]), rings.slice(1).map(edge)), 0, 6)
  }
  const clipped: Record<number, number[][][][]> = subgrade.clipped
  for (const [i, outline] of city.roads.entries()) {
    for (const rings of clipped[i] ?? [[outline]]) patch(asphalt, rings, -0.105)
  }
  for (const rings of subgrade.ground) patch(bottom, rings, -0.18)
  const tiles = new Map<string, CityPart[]>()
  const clusters = new Map<string, Map<string, T.BufferGeometry[]>>()
  const proxies = new Map<string, CityPart[]>()
  for (const [key, buildings] of cells) {
    const buffers = new Map<string, Geometry>()
    for (const b of buildings) addBuilding(buffers, b, b.texture)
    const parent = parentKey(key)
    if (!clusters.has(parent)) clusters.set(parent, new Map())
    const group = clusters.get(parent)!
    const parts: CityPart[] = []
    for (const [material, buffer] of buffers) {
      if (!buffer.indices.length) continue
      const geo = geometry(buffer)
      parts.push(pack(material, geo))
      if (!group.has(material)) group.set(material, [])
      group.get(material)!.push(geo)
    }
    tiles.set(key, parts)
  }
  for (const [key, group] of clusters) {
    const parts = []
    for (const [material, geometries] of group) parts.push(pack(material, mergeSkyline(geometries)))
    proxies.set(key, parts)
  }
  return { tiles, proxies, roads: [pack('road', geometry(asphalt)), pack('soil', geometry(bottom))] }
}

export function cityTransfers(city: BakedCity) {
  // A one-material cluster may share the original cell's vertex buffers.
  const buffers = new Set<ArrayBuffer>()
  for (const parts of [city.roads, ...city.tiles.values(), ...city.proxies.values()]) {
    for (const part of parts) {
      for (const value of Object.values(part))
        if (ArrayBuffer.isView(value)) buffers.add(value.buffer as ArrayBuffer)
    }
  }
  return [...buffers]
}
