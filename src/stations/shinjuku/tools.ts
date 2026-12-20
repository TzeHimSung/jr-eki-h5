import type { StationToolsAdapter } from '../../core/station.ts'
import { shinjukuWorld } from './world.ts'

export const stationTools: StationToolsAdapter = {
  id: 'shinjuku',
  assetsDir: 'public/stations/shinjuku',
  world: shinjukuWorld,
  surveySpots: [],
  async bake() {
    throw new Error('Station "shinjuku" is a skeleton and not yet implemented for baking.')
  },
  async buildOfflineScene() {
    throw new Error('Station "shinjuku" is a skeleton and not yet implemented for offline verification.')
  },
}
