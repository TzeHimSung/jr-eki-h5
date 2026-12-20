// Multi-station CLI resolver. Defaults to 'osaka' so existing npm scripts remain compatible.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import * as navBake from './lib/navBake.mjs'

export function parseStationArgs(argv = process.argv.slice(2)) {
  let stationId = 'osaka'
  const rest = []
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--station' && argv[i + 1]) {
      stationId = argv[++i]
    } else if (arg.startsWith('--station=')) {
      stationId = arg.slice('--station='.length)
    } else {
      rest.push(arg)
    }
  }
  if (!/^[a-z0-9-]+$/.test(stationId)) throw Error('Invalid station id: ' + stationId)
  return { stationId, rest }
}

export async function loadStationTools(stationId = parseStationArgs().stationId) {
  const mod = await import(`../src/stations/${stationId}/tools.ts`)
  if (!mod.stationTools) throw Error(`Station '${stationId}' does not export stationTools`)
  return mod.stationTools
}

export function createBakeIO(stationId) {
  const assetsDir = `public/stations/${stationId}`
  const stationSrcDir = `src/stations/${stationId}`
  return {
    stationId,
    assetsDir,
    stationSrcDir,
    navBake,
    readAssetJson(file) {
      return JSON.parse(readFileSync(`${assetsDir}/${file}`, 'utf8'))
    },
    writeGeneratedJson(relPath, value) {
      const full = `${stationSrcDir}/${relPath}`
      mkdirSync(dirname(full), { recursive: true })
      writeFileSync(full, JSON.stringify(value))
    },
  }
}
