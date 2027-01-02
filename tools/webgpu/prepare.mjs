import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseStationArgs, loadStationTools } from '../stations.mjs'

const { stationId, rest } = parseStationArgs()
if (rest.length) throw Error('Usage: npm run webgpu:prepare -- --station <id>')
const adapter = await loadStationTools(stationId)
if (!adapter.turnTarget || !adapter.lightBake) throw Error('Station needs a lighting rig and a navigation target')
// Separate processes release scene and browser resources before packing frames.
for (const stage of ['capture', 'pack']) {
  execFileSync(
    process.execPath,
    [fileURLToPath(new URL('./' + stage + '.mjs', import.meta.url)), '--station', stationId],
    { stdio: 'inherit' },
  )
}
