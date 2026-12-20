import type { StationToolsAdapter } from '../../core/station.ts'
import { tokyoWorld } from './world.ts'

export const stationTools: StationToolsAdapter = {
  id: 'tokyo',
  assetsDir: 'public/stations/tokyo',
  world: tokyoWorld,
  surveySpots: [],
  async bake() {
    throw new Error('Station "tokyo" is a skeleton and not yet implemented for baking.')
  },
  async buildOfflineScene() {
    throw new Error('Station "tokyo" is a skeleton and not yet implemented for offline verification.')
  },
}
