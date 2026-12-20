// npm run bake [-- --station <id>]: geometry shared by the renderer, collision probes and Detour.
import { createBakeIO, loadStationTools, parseStationArgs } from './stations.mjs'

const { stationId } = parseStationArgs()
const adapter = await loadStationTools(stationId)
await adapter.bake(createBakeIO(stationId))
