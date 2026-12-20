import { createCityStationRuntime } from '../../kit/workers/runtime.ts'
import { shinjukuManifest } from './manifest.ts'
import { shinjukuWorld } from './world.ts'

export const openGraphics = createCityStationRuntime({
  world: shinjukuWorld,
  assets: shinjukuManifest.assets,
  createDeviceWorker: () =>
    new Worker(new URL('./workers/device.worker.ts', import.meta.url), { type: 'module', name: 'device' }),
  createFallbackDevice: async (setup, signal, receive) => {
    const [{ createDevice }, { shinjukuDeviceHooks }] = await Promise.all([
      import('../../core/runtime/device.ts'),
      import('./scene.ts'),
    ])
    return createDevice(setup, shinjukuDeviceHooks, signal, receive)
  },
})
