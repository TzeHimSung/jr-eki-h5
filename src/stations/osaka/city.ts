import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { skylineLod } from './skylineLod.ts'
import subgrade from './subgrade.json' with { type: 'json' }
import { onDiamorStair } from './diamorLayout.ts'
import { residences } from './residences.ts'
import { facade, frontage } from './elevation.ts'
import { random } from '../../core/art.ts'
import { loadTogether } from '../../core/lifecycle.ts'
import type { Pos, Point } from '../../core/world.ts'
import { type Building, cityBuildings, podiumHeight, surveyExterior, triangulate } from './cityGeometry.ts'

type Geometry = { pos: number[]; uv: number[]; style: number[]; indices: number[] }
function data(): Geometry {
  return { pos: [], uv: [], style: [], indices: [] }
}
function mesh(buffer: Geometry, material: T.Material) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(buffer.pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(buffer.uv, 2))
  geo.setAttribute('front', new T.Float32BufferAttribute(buffer.style, 3))
  geo.setIndex(buffer.indices)
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, material)
  m.receiveShadow = true
  return m
}

async function get<T>(file: string): Promise<T> {
  const res = await fetch('./' + file)
  if (!res.ok) throw Error(file + ': ' + res.status)
  return res.json()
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

function addBuilding(
  cell: Map<T.Material, Geometry>,
  b: Building,
  walls: T.Material,
  roof: T.Material,
  photo?: T.Material,
) {
  const base = podiumHeight(b)
  const [x, z] = b.center
  const seed = random((x * 7411 + z * 3841) | 0)()
  for (const [i, poly] of b.faces.entries()) {
    const high = Math.max(...poly.map((p) => p[1]))
    if (high <= base + 0.01) continue
    const captured = !!photo && !!b.uv?.[i]
    const face = triangulate(poly, b.holes?.[i], captured ? b.uv?.[i] : undefined, base)
    const material = captured ? photo! : face.flat ? roof : walls
    if (!cell.has(material)) cell.set(material, data())
    const midZ = poly.reduce((sum, v) => sum + v[2], 0) / poly.length
    append(cell.get(material)!, face, seed, 1, frontage(b.id.slice(5, 13), high, midZ))
  }
}

export async function skyline(scene: T.Scene, road: T.MeshStandardMaterial, signal: AbortSignal) {
  const [city, far] = await loadTogether([
    get<{ buildings: Building[]; roads: Point[][] }>('umeda.json'),
    get<[number, Point[]][]>('osaka.json'),
  ])
  const towers = residences(scene)
  const photos = new Map<string, T.Material>()
  const loader = new T.TextureLoader()
  // At most one material per atlas, even for buildings with hundreds of faces.
  const atlases = new Set(
    city.buildings.filter(surveyExterior).flatMap((b) => (b.texture ? [b.texture] : [])),
  )
  const maps = loadTogether(
    [...atlases].map(async (name) => {
      const map = await loader.loadAsync('./city/' + name)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 8
      photos.set(name, facade(map))
    }),
  )
  signal.addEventListener(
    'abort',
    () => {
      for (const material of photos.values()) {
        const texture = (material as T.ShaderMaterial).uniforms.atlas.value
        texture.dispose()
        material.dispose()
      }
      photos.clear()
    },
    { once: true },
  )
  const walls = facade(null),
    tops = new T.MeshStandardMaterial({ color: 0x575966, side: T.DoubleSide })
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
  road.color.set(0x666971)
  road.side = T.DoubleSide
  const streets = mesh(asphalt, road)
  const soil = mesh(bottom, new T.MeshStandardMaterial({ color: 0x424349, side: T.DoubleSide }))
  scene.add(streets, soil)
  await Promise.all([maps, MeshoptSimplifier.ready])
  const pending = new Set(cells.keys())
  const blocks = skylineLod(scene, pending)
  return (p: Pos) => {
    towers(p)
    const above = p.y > -2.45 || onDiamorStair(p) || (p.y >= -6 && Math.hypot(p.x + 82, p.z + 145) < 30)
    // The underside closes the sky between tunnel shells. Its openings
    // are already cut around real stairwells and the sunken plazas.
    streets.visible = above
    blocks.update(p, above)
    if (!above || !pending.size) return
    const dist = (key: string) => {
      const [x, z] = key.split(':').map(Number)
      return Math.hypot(p.x - x * 115 - 57, p.z - z * 115 - 57)
    }
    let left = 3
    for (const key of Array.from(pending).sort((a, b) => dist(a) - dist(b))) {
      if (dist(key) > 1020 || (dist(key) > 295 && left-- <= 0)) break
      pending.delete(key)
      const [x, z] = key.split(':').map(Number)
      const g = new T.Group()
      // Streamed towers use their surveyed collision outlines in Rapier.
      g.userData = { x: x * 115 + 57, z: z * 115 + 57, cameraIgnore: true }
      const buffer = new Map<T.Material, Geometry>()
      for (const b of cells.get(key)!) addBuilding(buffer, b, walls, tops, photos.get(b.texture ?? ''))
      for (const [m, buf] of buffer) if (buf.indices.length) g.add(mesh(buf, m))
      blocks.add(key, g)
      cells.delete(key)
    }
  }
}
