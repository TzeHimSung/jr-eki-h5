import * as T from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { loadTogether } from '../../core/lifecycle.ts'
import type { StationAssetPaths } from '../../core/station.ts'
import type { Pos } from '../../core/world.ts'
import { bakeCity } from './bake.ts'
import { facade } from './facade.ts'
import { atlasNames } from './geometry.ts'
import { skylineLod } from './skylineLod.ts'
import { fetchCityAtlas, type CityAssets, type CityPart, type CityProfile, type CitySource } from './types.ts'

export interface SkylineOptions {
  readonly assets: StationAssetPaths
  readonly profile: CityProfile
  readonly prepared?: CityAssets
  readonly textures?: KTX2Loader
  readonly aboveGround?: (p: Pos) => boolean
  readonly extraTowers?: (scene: T.Scene) => (p: Pos) => void
}

async function localCity(assets: StationAssetPaths, profile: CityProfile, signal: AbortSignal) {
  async function get(file: string) {
    const response = await fetch('./' + file, { signal })
    if (!response.ok) throw Error(file + ': ' + response.status)
    return response.json()
  }
  const [city, far] = await loadTogether([get(assets.cityDetail!), get(assets.cityFar!)])
  const source: CitySource = { city, far }
  const maps = new Map<string, string>()
  for (const name of atlasNames(source, profile)) maps.set(name, './' + assets.cityAtlasDir! + name)
  return { geometry: await bakeCity(source, profile), maps }
}

// Standalone callers have no device renderer. Probe once, not once per atlas.
function standaloneLoader() {
  const canvas = typeof OffscreenCanvas === 'undefined' ? undefined : new OffscreenCanvas(1, 1)
  const probe = new T.WebGLRenderer({ canvas })
  try {
    return new KTX2Loader().setTranscoderPath('').detectSupport(probe).setWorkerLimit(4)
  } finally {
    probe.dispose()
    probe.forceContextLoss()
  }
}

async function atlasMaterials(
  maps: ReadonlyMap<string, string | ImageBitmap | ArrayBuffer>,
  signal: AbortSignal,
  textures?: KTX2Loader,
) {
  const materials = new Map<string, T.Material>()
  const images: T.Texture[] = []
  const bitmaps: ImageBitmap[] = []
  const urls = new Set<string>()
  let temporary: KTX2Loader | undefined
  // Disposing a KTX2 worker pool terminates jobs without settling their promises.
  let cancel: ((reason: unknown) => void) | undefined
  const cancelled = new Promise<never>((_, reject) => {
    cancel = reject
  })
  function dispose() {
    cancel?.(signal.reason)
    for (const url of urls) URL.revokeObjectURL(url)
    urls.clear()
    for (const bitmap of bitmaps.splice(0)) bitmap.close()
    for (const texture of images.splice(0)) texture.dispose()
    for (const material of materials.values()) material.dispose()
    materials.clear()
  }
  async function decode(image: string | ImageBitmap | ArrayBuffer): Promise<T.Texture> {
    if (typeof image === 'string') {
      // The offline geometry audit supplies a TextureLoader, but no WebGL or Workers.
      if (!textures && typeof Worker === 'undefined') return new T.TextureLoader().loadAsync(image)
      image = await fetchCityAtlas(image, signal)
    }
    if (image instanceof ArrayBuffer) {
      signal.throwIfAborted()
      const loader = textures ?? (temporary ??= standaloneLoader())
      const url = URL.createObjectURL(new Blob([image], { type: 'image/ktx2' }))
      urls.add(url)
      try {
        return await loader.loadAsync(url)
      } finally {
        if (urls.delete(url)) URL.revokeObjectURL(url)
      }
    }
    if (signal.aborted) {
      image.close()
      signal.throwIfAborted()
    }
    bitmaps.push(image)
    const texture = new T.Texture(image)
    texture.flipY = false // createImageBitmap already flipped the fallback.
    texture.needsUpdate = true
    return texture
  }
  signal.addEventListener('abort', dispose, { once: true })
  try {
    const jobs = [...maps].map(async ([name, image]) => {
      const texture = await decode(image)
      if (signal.aborted) return texture.dispose()
      images.push(texture)
      texture.colorSpace = T.SRGBColorSpace
      texture.anisotropy = 8
      materials.set(name, facade(texture))
    })
    await Promise.race([loadTogether(jobs), cancelled])
    signal.throwIfAborted()
    return materials
  } catch (error) {
    signal.removeEventListener('abort', dispose)
    dispose()
    throw error
  } finally {
    cancel = undefined
    temporary?.dispose()
    temporary = undefined
  }
}

export async function createSkyline(
  scene: T.Scene,
  road: T.MeshStandardMaterial,
  signal: AbortSignal,
  options: SkylineOptions,
) {
  const { geometry, maps } = options.prepared ?? (await localCity(options.assets, options.profile, signal))
  const atlases = await atlasMaterials(maps, signal, options.textures)
  signal.throwIfAborted()
  const towers = options.extraTowers?.(scene)
  road.color.set(0x666971)
  road.side = T.DoubleSide
  const materials = new Map<string, T.Material>([
    ['road', road],
    ['soil', new T.MeshStandardMaterial({ color: 0x424349, side: T.DoubleSide })],
    ['walls', facade(null)],
    ['roof', new T.MeshStandardMaterial({ color: 0x575966, side: T.DoubleSide })],
    ...atlases,
  ])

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
