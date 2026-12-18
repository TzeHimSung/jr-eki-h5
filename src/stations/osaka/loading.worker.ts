import { fetchMesh } from '../../core/navigationData.ts'
import { atlasNames, type CitySource } from './citySource.ts'
import { urbanData } from './urbanData.ts'
import { bodies, type LoaderBoot, type VisualAssets } from './messages.ts'

// One short-lived loader per visit. The city survey goes straight to the
// render worker. Only simulation-owned roads and nav meshes reach the page.
async function load({ base, render, device, workerDevice }: LoaderBoot) {
  async function read(name: string) {
    const response = await fetch(base + name)
    if (!response.ok) throw Error(name + ' ' + response.status)
    return response
  }
  async function survey() {
    const [city, far] = await Promise.all(
      ['umeda.json', 'osaka.json'].map(async (name) => (await read(name)).json()),
    )
    const source: CitySource = { city, far }
    const names = atlasNames(source)
    render.postMessage(source)
    render.close()
    const maps = new Map<string, ImageBitmap>()
    await Promise.all(
      [...names].map(async (name) => {
        const blob = await (await read('city/' + name)).blob()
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
    return maps
  }
  async function resources() {
    const files = new Map<string, Blob>()
    const names = ['traveller', ...bodies, 'fixtures', 'shrubs'].map((file) => file + '.glb')
    for (const surface of ['stone', 'road', 'concrete', 'steel'])
      for (const layer of ['diff', 'nor_gl', 'arm']) names.push('surfaces/' + surface + '-' + layer + '.ktx2')
    await Promise.all(names.map(async (name) => files.set('./' + name, await (await read(name)).blob())))
    return files
  }
  const roads = urbanData(base)
  const navigation = Promise.all([roads, fetchMesh('station.nav', base), fetchMesh('public.nav', base)]).then(
    ([streets, full, publicOnly]) => {
      self.postMessage(
        { streets, nav: { 'station.nav': full, 'public.nav': publicOnly } },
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
  device.postMessage({ streets, maps } satisfies VisualAssets, [...maps.values()])
  device.close()
  self.postMessage({ done: true })
}

self.onmessage = (event: MessageEvent<LoaderBoot>) => {
  load(event.data).catch((error) => self.postMessage({ error: String(error) }))
}
