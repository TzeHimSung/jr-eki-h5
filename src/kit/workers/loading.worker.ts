import { SHARED_MODELS_DIR, SHARED_SURFACES_DIR } from '../../core/assets.ts'
import { fetchMesh } from '../../core/navigationData.ts'
import { bodies, type LoaderBoot, type VisualAssets } from '../../core/runtime/messages.ts'
import { atlasNames } from '../city/geometry.ts'
import type { CityFilter, CitySource, UrbanData } from '../city/types.ts'
import { urbanData } from '../city/urbanData.ts'

// One short-lived loader per visit. The city survey goes straight to the
// render worker. Only simulation-owned roads and nav meshes reach the page.
async function load({ base, render, device, workerDevice, assets, cityFilter }: LoaderBoot<CityFilter>) {
  async function read(name: string) {
    const response = await fetch(base + name)
    if (!response.ok) throw Error(name + ' ' + response.status)
    return response
  }
  async function survey() {
    if (!assets.cityDetail || !assets.cityFar) {
      render.postMessage(null)
      render.close()
      return new Map<string, ImageBitmap>()
    }
    const [city, far] = await Promise.all(
      [assets.cityDetail, assets.cityFar].map(async (name) => (await read(name)).json()),
    )
    const source: CitySource = { city, far }
    const names = cityFilter ? atlasNames(source, cityFilter) : new Set<string>()
    render.postMessage(source)
    render.close()
    const maps = new Map<string, ImageBitmap>()
    if (assets.cityAtlasDir) {
      await Promise.all(
        [...names].map(async (name) => {
          const blob = await (await read(assets.cityAtlasDir! + name)).blob()
          maps.set(
            name,
            await createImageBitmap(blob, {
              imageOrientation: 'flipY',
              premultiplyAlpha: 'none',
              colorSpaceConversion: 'none',
            }),
          )
        }),
      )
    }
    return maps
  }
  async function resources() {
    const files = new Map<string, Blob>()
    const names = ['traveller', ...bodies, 'fixtures', 'shrubs'].map((file) => SHARED_MODELS_DIR + file + '.glb')
    for (const surface of ['stone', 'road', 'concrete', 'steel'])
      for (const layer of ['diff', 'nor_gl', 'arm'])
        names.push(SHARED_SURFACES_DIR + surface + '-' + layer + '.ktx2')
    await Promise.all(names.map(async (name) => files.set('./' + name, await (await read(name)).blob())))
    return files
  }
  const roads: Promise<UrbanData | undefined> = assets.streets
    ? urbanData(base, assets.streets)
    : Promise.resolve(undefined)
  const navigation = Promise.all([roads, fetchMesh(assets.navFull, base), fetchMesh(assets.navPublic, base)]).then(
    ([streets, full, publicOnly]) => {
      self.postMessage(
        { streets, nav: { [assets.navFull]: full, [assets.navPublic]: publicOnly } },
        { transfer: [full.buffer, publicOnly.buffer] },
      )
    },
  )
  // Let the device turn GLBs and KTX2s into GPU resources while the render
  // worker builds city meshes and this worker finishes decoding the atlases.
  const models = (workerDevice ? resources() : Promise.resolve(new Map())).then((files) =>
    device.postMessage(files),
  )
  const [streets, maps] = await Promise.all([roads, survey(), navigation, models])
  device.postMessage({ streets, maps } satisfies VisualAssets<UrbanData>, [...maps.values()])
  device.close()
  self.postMessage({ done: true })
}

self.onmessage = (event: MessageEvent<LoaderBoot<CityFilter>>) => {
  load(event.data).catch((error) => self.postMessage({ error: String(error) }))
}
