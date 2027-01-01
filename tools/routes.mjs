// Walk every directed pair in the shipped Detour meshes. Cache repeated
// directed sections only after checking every substep against the live floors.
import { readFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../src/core/route.ts'
import { liftStep, LiftRide } from '../src/core/lift.ts'
import { loadStationTools, parseStationArgs } from './stations.mjs'
import {
  createClearance,
  gridClearance,
  inclineClearance,
  marginClearance,
  reportClearance,
} from './clearance.mjs'

const segKey = (p) => [p.x, p.y, p.z].map((x) => Math.round(x * 1000)).join('/')

async function scanShard(adapter, start, end, collectSegments) {
  const w = adapter.world
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync(`${adapter.assetsDir}/${url}`)))
  const checked = new Set(),
    gaps = new Map(),
    bad = [],
    segments = []
  const anchors = [{ id: 'start', ...w.start }, ...w.places]
  let n = 0,
    steps = 0,
    rides = 0
  try {
    for (let ia = start; ia < end; ia++) {
      const a = anchors[ia]
      for (let ib = 0; ib < anchors.length; ib++) {
        if (ia === ib) continue
        const b = anchors[ib]
        n++
        const path = guide(b)(a)
        if (!path.length) {
          bad.push([a.id, b.id])
          continue
        }
        let paid = w.paid(a),
          crossings = 0
        for (let i = 1; i < path.length; i++) {
          const u = path[i - 1],
            v = path[i],
            right = w.paid(v)
          if (right !== paid) {
            paid = right
            crossings++
          }
          const id = segKey(u) + '>' + segKey(v)
          if (checked.has(id)) continue
          checked.add(id)
          if (Math.abs(v.y - u.y) > 0.45) {
            const change = liftStep(w, u, v)
            if (!change) {
              bad.push([a.id, b.id, 'floor jump', segKey(u), segKey(v)])
              continue
            }
            const ride = new LiftRide(change.lift, u, change.to)
            for (let j = 0; j < 1200 && !ride.finished; j++) {
              ride.advance(1 / 60)
              if (ride.moving && ride.open !== 0) throw Error('Moving lift with open doors')
            }
            if (
              !ride.finished ||
              Math.hypot(v.x - ride.x, v.z - ride.z, v.y - ride.y) > 0.08 ||
              w.walkY(u.x, u.y, u.z) !== u.y ||
              w.walkY(v.x, v.y, v.z) !== v.y
            )
              bad.push([a.id, b.id, 'lift', id])
            rides++
            continue
          }
          if (collectSegments) segments.push([id, u.x, u.y, u.z, v.x, v.y, v.z, a.id + '>' + b.id])
          const dx = v.x - u.x,
            dz = v.z - u.z
          const count = Math.ceil(Math.hypot(dx, dz) / 0.085)
          let y = u.y
          for (let j = 1; j <= count; j++) {
            steps++
            const x = u.x + (dx * j) / count,
              z = u.z + (dz * j) / count,
              h = w.walkY(x, y, z, 0.3)
            if (h == null || (j === count && Math.abs(h - v.y) > 0.04)) {
              const hole = [Math.round(x), Math.round(y), Math.round(z)].join(':')
              if (!gaps.has(hole))
                gaps.set(hole, [a.id, b.id, i, +x.toFixed(4), +y.toFixed(4), +z.toFixed(4)])
              break
            }
            y = h
          }
        }
        if (crossings !== Number(w.paid(a) !== w.paid(b))) bad.push([a.id, b.id, 'gates', crossings])
      }
    }
  } finally {
    guide.dispose()
  }
  return {
    legs: n,
    steps,
    rides,
    bad,
    gaps: [...gaps.entries()],
    checked: [...checked],
    segments,
  }
}

if (!isMainThread) {
  const adapter = await loadStationTools(workerData.stationId)
  const result = await scanShard(adapter, workerData.start, workerData.end, workerData.useGeometry)
  parentPort.postMessage(result)
} else {
  const { stationId } = parseStationArgs()
  const adapter = await loadStationTools(stationId)
  const w = adapter.world
  const free = process.argv.includes('--grid')
  const useGeometry = process.argv.includes('--geometry')
  if (free) {
    const audit = await createClearance({ station: stationId })
    console.table(gridClearance(w, audit))
    console.log(inclineClearance(w, audit))
    console.log(marginClearance(w, audit))
    reportClearance(audit)
  } else {
    const anchorsCount = w.places.length + 1
    const workers = Math.max(1, Math.min(12, availableParallelism()))
    const chunk = Math.ceil(anchorsCount / workers)
    const auditPromise = useGeometry ? createClearance({ station: stationId }) : Promise.resolve(null)
    const shardPromises = Array.from({ length: workers }, (_, idx) => {
      const start = idx * chunk,
        end = Math.min(anchorsCount, start + chunk)
      if (start >= end) return Promise.resolve(null)
      return new Promise((resolve, reject) => {
        const worker = new Worker(new URL(import.meta.url), {
          workerData: { stationId, start, end, useGeometry },
          execArgv: ['--experimental-strip-types'],
        })
        worker.once('message', resolve)
        worker.once('error', reject)
        worker.once('exit', (code) => {
          if (code !== 0) reject(new Error(`routes worker exited with code ${code}`))
        })
      })
    })
    const [audit, ...shards] = await Promise.all([auditPromise, ...shardPromises])
    const checked = new Set(),
      gaps = new Map(),
      bad = []
    let n = 0,
      steps = 0,
      rides = 0
    for (const s of shards) {
      if (!s) continue
      n += s.legs
      steps += s.steps
      rides += s.rides
      for (const item of s.bad) bad.push(item)
      for (const [k, v] of s.gaps) if (!gaps.has(k)) gaps.set(k, v)
      if (audit) {
        for (const [id, ux, uy, uz, vx, vy, vz, label] of s.segments) {
          if (checked.has(id)) continue
          checked.add(id)
          audit.scan({ x: ux, y: uy, z: uz }, { x: vx, y: vy, z: vz }, label)
        }
      }
      for (const id of s.checked) checked.add(id)
    }
    console.log({
      stops: anchorsCount,
      legs: n,
      segments: checked.size,
      steps,
      rides,
      failures: bad.length,
      gaps: gaps.size,
    })
    if (audit) reportClearance(audit)
    if (bad.length || gaps.size) {
      const pairs = new Set()
      for (const [a, b] of bad) {
        if (pairs.has(a) || pairs.has(b)) continue
        pairs.add(a)
        pairs.add(b)
        console.error('Example failure', a, b)
      }
      console.error(
        'Incomplete or fare mismatch',
        bad.slice(0, 16),
        'Narrow gaps',
        [...gaps.values()].slice(0, 24),
      )
      process.exitCode = 1
    }
  }
}
