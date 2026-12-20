import * as T from 'three'
import { loadTogether } from '../../core/lifecycle.ts'
import type { StationAssetPaths } from '../../core/station.ts'
import type { Pos } from '../../core/world.ts'
import { bakeCity } from './bake.ts'
import { facade } from './facade.ts'
import { atlasNames } from './geometry.ts'
import { skylineLod } from './skylineLod.ts'
import type { CityAssets, CityPart, CityProfile, CitySource } from './types.ts'

export interface SkylineOptions {
  readonly assets: StationAssetPaths
  readonly profile: CityProfile
  readonly prepared?: CityAssets
  readonly aboveGround?: (p: Pos) => boolean
  readonly extraTowers?: (scene: T.Scene) => (p: Pos) => void
}

async function localCity(assets: StationAssetPaths, profile: CityProfile) {
  async function get(file: string) {
    const response = await fetch('./' + file)
    if (!response.ok) throw Error(file + ': ' + response.status)
    return response.json()
  }
  const [city, far] = await loadTogether([get(assets.cityDetail!), get(assets.cityFar!)])
  const source: CitySource = { city, far }
  const loader = new T.TextureLoader()
  const maps = new Map<string, T.Texture>()
  await loadTogether(
    [...atlasNames(source, profile)].map(async (name) => {
      maps.set(name, await loader.loadAsync('./' + assets.cityAtlasDir! + name))
    }),
  )
  return { geometry: await bakeCity(source, profile), maps }
}

export async function createSkyline(
  scene: T.Scene,
  road: T.MeshStandardMaterial,
  signal: AbortSignal,
  options: SkylineOptions,
) {
  const { geometry, maps } = options.prepared ?? (await localCity(options.assets, options.profile))
  const towers = options.extraTowers?.(scene)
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
      for (const texture of images) texture.dispose()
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
  const isAbove = options.aboveGround ?? ((p: Pos) => p.y > -2.45)
  return (p: Pos) => {
    towers?.(p)
    const above = isAbove(p)
    streets.visible = above
    blocks.update(p, above)
  }
}
