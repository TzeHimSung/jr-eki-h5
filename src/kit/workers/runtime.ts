import type { DeviceBoot, DeviceMessage } from '../../core/runtime/messages.ts'
import { createStationRuntime, type TrafficController } from '../../core/runtime/runtime.ts'
import type { StationAssetPaths } from '../../core/station.ts'
import type { StreetMap, WalkMap } from '../../core/world.ts'
import type { CityFilter, CityProfile, UrbanData } from '../city/types.ts'

export interface CityStationRuntimeOptions {
  readonly world: WalkMap
  readonly assets: StationAssetPaths
  readonly cityProfile?: CityProfile
  readonly createDeviceWorker: () => Worker
  readonly createBoardsWorker?: () => Worker
  readonly createFallbackDevice: (
    setup: DeviceBoot,
    signal: AbortSignal,
    receive: (message: DeviceMessage) => void,
  ) => Promise<void>
  readonly applyStreets?: (streets: UrbanData | undefined, streetMap: StreetMap) => void
  readonly createTraffic?: (streets: UrbanData | undefined, streetMap: StreetMap) => TrafficController
}

export function createCityStationRuntime(options: CityStationRuntimeOptions) {
  const cityFilter: CityFilter | undefined = options.cityProfile
    ? {
        replacement: options.cityProfile.replacement,
        excludeExteriorPrefixes: options.cityProfile.excludeExteriorPrefixes,
      }
    : undefined
  return createStationRuntime<UrbanData, CityFilter, CityProfile>({
    world: options.world,
    assets: options.assets,
    cityFilter,
    cityProfile: options.cityProfile,
    createLoadingWorker: () =>
      new Worker(new URL('./loading.worker.ts', import.meta.url), { type: 'module', name: 'loading' }),
    createRenderWorker: () =>
      new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module', name: 'render' }),
    createDeviceWorker: options.createDeviceWorker,
    createBoardsWorker: options.createBoardsWorker,
    createFallbackDevice: options.createFallbackDevice,
    applyStreets(streets, streetMap) {
      if (options.applyStreets) {
        options.applyStreets(streets, streetMap)
        return
      }
      if (!streets) return
      streetMap.roads = streets.street
      streetMap.parks = streets.landscape.filter((a) => ['water', 'park', 'grass', 'wood'].includes(a.type))
    },
    createTraffic: options.createTraffic,
  })
}
