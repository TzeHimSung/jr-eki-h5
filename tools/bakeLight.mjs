import { gzipSync } from 'node:zlib'
import { renameSync, writeFileSync } from 'node:fs'
import { parseStationArgs, loadStationTools } from './stations.mjs'
import { createOfflineScene } from './clearance.mjs'
import { bakeLight, encodeLight } from './lib/lightBake.mjs'

const { stationId, rest } = parseStationArgs()
if (rest.length) throw Error('Usage: npm run bake:gi -- --station <id>')
const adapter = await loadStationTools(stationId)
if (!adapter.lightBake) throw Error(`No static lighting rig for ${stationId}`)
const start = performance.now()
const report = details => console.log(`${((performance.now() - start) / 1000).toFixed(1)}s`, details)
report(`Loading ${stationId}`)
const { scene } = await createOfflineScene({ station: stationId, sight: true })
const result = bakeLight(scene, adapter.world, adapter.lightBake, report)
const { depth, bounce, stats, header } = result
if (!depth.some(Boolean) || !bounce.some((x, i) => x && i % 4 !== 3)) throw Error('Empty lighting bake')
const bytes = gzipSync(encodeLight(result), { level: 6 })
const path = `${adapter.assetsDir}/lighting.gi`
writeFileSync(path + '.tmp', bytes)
renameSync(path + '.tmp', path)
report({ path, ...stats, ...header, compressed: bytes.length })
