// Walk every directed pair in the shipped Detour meshes. Cache repeated
// directed sections only after checking every substep against the live floors.
import { readFileSync } from 'node:fs'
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

const { stationId } = parseStationArgs()
const adapter = await loadStationTools(stationId)
const w = adapter.world
const free = process.argv.includes('--grid')
const audit = free || process.argv.includes('--geometry') ? await createClearance({ station: stationId }) : null
if (free) {
  console.table(gridClearance(w, audit))
  console.log(inclineClearance(w, audit))
  console.log(marginClearance(w, audit))
  reportClearance(audit)
} else await checkRoutes()

async function checkRoutes() {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync(`${adapter.assetsDir}/${url}`)))
  const checked = new Set(),
    gaps = new Map(),
    bad = []
  const anchors = [{ id: 'start', ...w.start }, ...w.places]
  let n = 0,
    steps = 0,
    rides = 0
  const key = (p) => [p.x, p.y, p.z].map((x) => Math.round(x * 1000)).join('/')
  try {
    for (const a of anchors)
      for (const b of anchors) {
        if (a.id === b.id) continue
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
          const id = key(u) + '>' + key(v)
          if (checked.has(id)) continue
          checked.add(id)
          if (Math.abs(v.y - u.y) > 0.45) {
            const change = liftStep(w, u, v)
            if (!change) {
              bad.push([a.id, b.id, 'floor jump', key(u), key(v)])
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
          audit?.scan(u, v, a.id + '>' + b.id)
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
  } finally {
    guide.dispose()
  }
  console.log({
    stops: anchors.length,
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
