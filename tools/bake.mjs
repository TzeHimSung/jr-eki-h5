import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
// npm run bake [-- --station <id>]: geometry shared by the renderer, collision probes and Detour.
import { createBakeIO, loadStationTools, parseStationArgs } from './stations.mjs'

const { stationId } = parseStationArgs()
const adapter = await loadStationTools(stationId)
await adapter.bake(createBakeIO(stationId))

// Reload generated surfaces in a fresh module graph before baking the light atlas.
if (adapter.lightBake) {
  const tool = fileURLToPath(new URL('./bakeLight.mjs', import.meta.url))
  execFileSync(process.execPath, [tool, '--station', stationId], { stdio: 'inherit' })
}
