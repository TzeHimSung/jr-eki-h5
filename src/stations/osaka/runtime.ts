import { createCityStationRuntime } from '../../kit/workers/runtime.ts'
import { osakaCityProfile } from './city/cityProfile.ts'
import { osakaManifest } from './manifest.ts'
import { trafficModel, advanceTraffic } from './city/traffic.ts'
import * as world from './world.ts'

export const openGraphics = createCityStationRuntime({
  world,
  assets: osakaManifest.assets,
  cityProfile: osakaCityProfile,
  createDeviceWorker: () =>
    new Worker(new URL('./workers/device.worker.ts', import.meta.url), { type: 'module', name: 'device' }),
  createBoardsWorker: () =>
    new Worker(new URL('./workers/boards.worker.ts', import.meta.url), {
      type: 'module',
      name: 'platform-boards',
    }),
  createFallbackDevice: async (setup, signal, receive) => {
    const [{ createDevice }, { osakaDeviceHooks }] = await Promise.all([
      import('../../core/runtime/device.ts'),
      import('./scene.ts'),
    ])
    return createDevice(setup, osakaDeviceHooks, signal, receive)
  },
  createTraffic(streets, streetMap) {
    if (!streets) return { carCount: 0, advance() {} }
    const traffic = trafficModel(streets)
    return {
      carCount: traffic.cars.length,
      advance: (carState, time, p) => advanceTraffic(traffic, streetMap, carState, time, p),
    }
  },
})
