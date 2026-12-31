import { createCityStationRuntime } from '../../kit/workers/runtime.ts'
import { tokyoStreetMap } from './city/cityMapData.ts'
import { tokyoManifest } from './manifest.ts'
import { tokyoWorld } from './world.ts'

export const openGraphics = createCityStationRuntime({
  world: tokyoWorld,
  assets: tokyoManifest.assets,
  applyStreets: (_streets, streetMap) => {
    streetMap.roads = [...tokyoStreetMap.roads]
    streetMap.parks = [...tokyoStreetMap.parks]
  },
  createDeviceWorker: () =>
    new Worker(new URL('./workers/device.worker.ts', import.meta.url), { type: 'module', name: 'device' }),
  createBoardsWorker: () =>
    new Worker(new URL('./workers/boards.worker.ts', import.meta.url), {
      type: 'module',
      name: 'platform-boards',
    }),
  createFallbackDevice: async (setup, signal, receive) => {
    const [{ createDevice }, { tokyoDeviceHooks }] = await Promise.all([
      import('../../core/runtime/device.ts'),
      import('./scene.ts'),
    ])
    return createDevice(setup, tokyoDeviceHooks, signal, receive)
  },
})
