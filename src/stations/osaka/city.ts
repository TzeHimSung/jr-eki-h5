import * as T from 'three'
import { skylineLod } from './skylineLod.ts'
import { onDiamorStair } from './diamorLayout.ts'
import { residences } from './residences.ts'
import { facade } from './elevation.ts'
import { loadTogether } from '../../core/lifecycle.ts'
import type { Pos } from '../../core/world.ts'
import { atlasNames, type CitySource } from './citySource.ts'
import { bakeCity, type CityPart, type BakedCity } from './cityBake.ts'

export type CityAssets = { geometry: BakedCity; maps: Map<string, ImageBitmap> }

// The offline camera survey uses the same geometry producer without workers.
async function localCity() {
  async function get(file: string) {
    const response = await fetch('./' + file)
    if (!response.ok) throw Error(file + ': ' + response.status)
    return response.json()
  }
  const [city, far] = await loadTogether([get('umeda.json'), get('osaka.json')])
  const source: CitySource = { city, far }
  const loader = new T.TextureLoader()
  const maps = new Map<string, T.Texture>()
  await loadTogether(
    [...atlasNames(source)].map(async (name) => {
      maps.set(name, await loader.loadAsync('./city/' + name))
    }),
  )
  return { geometry: await bakeCity(source), maps }
}

export async function skyline(
  scene: T.Scene,
  road: T.MeshStandardMaterial,
  signal: AbortSignal,
  prepared?: CityAssets,
) {
  const { geometry, maps } = prepared ?? (await localCity())
  const towers = residences(scene)
  road.color.set(0x666971)
  road.side = T.DoubleSide
  const materials = new Map<string, T.Material>([
    ['road', road],
    ['soil', new T.MeshStandardMaterial({ color: 0x424349, side: T.DoubleSide })],
    ['walls', facade(null)],
    ['roof', new T.MeshStandardMaterial({ color: 0x575966, side: T.DoubleSide })],
  ])
  const images: T.Texture[] = []
  for (const [name, image] of maps) {
    const texture = image instanceof T.Texture ? image : new T.Texture(image)
    texture.colorSpace = T.SRGBColorSpace
    texture.anisotropy = 8
    texture.needsUpdate = true
    images.push(texture)
    materials.set(name, facade(texture))
  }
  signal.addEventListener(
    'abort',
    () => {
      for (const texture of images) {
        texture.dispose()
      }
      for (const [name, img] of maps) {
        if (!(img instanceof T.Texture)) img.close()
        materials.get(name)?.dispose()
      }
    },
    { once: true },
  )

  function mesh(part: CityPart) {
    const geo = new T.BufferGeometry()
    for (const key of ['position', 'normal', 'front', 'uv'] as const)
      geo.setAttribute(key, new T.BufferAttribute(part[key], key === 'uv' ? 2 : 3))
    geo.setIndex(new T.BufferAttribute(part.index, 1))
    geo.boundingSphere = new T.Sphere(new T.Vector3().fromArray(part.sphere), part.sphere[3])
    const object = new T.Mesh(geo, materials.get(part.material)!)
    object.receiveShadow = true
    return object
  }
  const [streets, soil] = geometry.roads.map(mesh)
  scene.add(streets, soil)
  function group(parts: CityPart[]) {
    const g = new T.Group()
    g.userData.cameraIgnore = true
    for (const part of parts) g.add(mesh(part))
    return g
  }
  const blocks = skylineLod(scene, geometry.tiles.keys(), (key) => {
    const g = group(geometry.proxies.get(key)!)
    g.name = 'skyline-proxy'
    return g
  })
  // Attach ready buffers once. WebGL still uploads a mesh only when visible.
  for (const [key, parts] of geometry.tiles) {
    const [x, z] = key.split(':').map(Number)
    const g = group(parts)
    g.userData.x = x * 115 + 57
    g.userData.z = z * 115 + 57
    g.visible = false
    blocks.add(key, g)
  }
  return (p: Pos) => {
    towers(p)
    const above = p.y > -2.45 || onDiamorStair(p) || (p.y >= -6 && Math.hypot(p.x + 82, p.z + 145) < 30)
    streets.visible = above
    blocks.update(p, above)
  }
}
