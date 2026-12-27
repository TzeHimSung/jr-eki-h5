// Check the real, post-collision shoulder camera against the rendered meshes.
// Run: node --experimental-strip-types tools/sightlines.mjs [--json]
import { Group, PerspectiveCamera } from 'three'
import { cameraClip } from '../src/core/cameraClip.ts'
import { controller } from '../src/core/controller.ts'
import { across, along, beltCenter, rampPoint } from '../src/core/world.ts'
import { createClearance } from './clearance.mjs'
import { loadStationTools, parseStationArgs } from './stations.mjs'

export async function surveySightlines({
  station = parseStationArgs().stationId,
  audit,
  world,
  onView,
  distance = 4.85,
  aspect = 16 / 9,
} = {}) {
  world ??= (await loadStationTools(station)).world
  // Walkers can reach any staircase without having touched the camera.
  const pitches = new Set([0.068, 0.58, 1.17])
  if (world.start.pitch !== undefined) pitches.add(world.start.pitch)
  let prepare
  audit ??= await createClearance({
    station,
    sight: true,
    prepareScene(scene, display) {
      const clip = cameraClip(scene)
      prepare = (c) => {
        display(c.p)
        c.constrainCamera(clip)
      }
    },
  })
  const camera = new PerspectiveCamera(aspect > 2 ? 53 : 56, aspect, 0.065, 1350)
  const root = new Group(),
    c = await controller({ root, animate() {} }, camera, world)
  c.zoom((distance - 4.85) / 0.005)
  const hits = [],
    missed = []
  const stops = [{ id: 'start', ...world.start }, ...world.places]
  let stopViews = 0,
    rideViews = 0,
    blocked = 0
  function sample(id) {
    prepare?.(c)
    const collisions = audit.sight(c.p, camera, root)
    onView?.(id, c, camera, root)
    if (!collisions.length) return
    blocked++
    const { x, y, z } = c.p
    for (const hit of collisions) {
      hits.push({
        id,
        x,
        y,
        z,
        yaw: c.yaw,
        pitch: +c.pitch.toFixed(6),
        camera: camera.position.toArray(),
        ...hit,
      })
    }
  }
  function settle(p, yaw, pitch) {
    c.warp(p.x, p.y, p.z, yaw)
    if (pitch !== undefined) c.turn(0, (pitch - c.pitch) / 0.0025)
    for (let i = 1; i <= 30; i++) c.frame(1 / 30, i / 30)
  }
  function ride(r, i, face, pitch) {
    // Look back for the reverse view of a one-way belt, keeping the
    // visitor on the permitted travel direction for both full rides.
    const d = r.direction ?? face
    const id = 'ramp:' + i + ':' + (d > 0 ? 'up' : 'down') + (face === d ? '' : ':back')
    const lane = r.moving ? beltCenter(r, d) : r.centerRail ? r.w * 0.5 * d : 0
    const start = rampPoint(r, d > 0 ? -1.03 : r.length + 1.03, lane)
    start.y = d > 0 ? r.from.y : r.to.y
    settle(start, Math.atan2(face * r.dx, -face * r.dz), pitch)
    c.keys.add(face === d ? 'KeyW' : 'KeyS')
    let last = -Infinity
    for (let frame = 0; frame < 600; frame++) {
      const { x, y, z } = c.p,
        t = along(r, x, z)
      const grade = rampPoint(r, Math.max(0, Math.min(t, r.length))).y
      if (Math.abs(across(r, x, z) - lane) > 0.04 || Math.abs(y - grade) > 0.04) {
        missed.push({ id, pitch, x, y, z, reason: 'off flight' })
        return
      }
      const progress = d > 0 ? t : r.length - t,
        arrived = progress >= r.length + 1.03
      if (progress - last >= 0.4 || arrived) {
        sample(id)
        rideViews++
        last = progress
      }
      if (arrived) return
      c.frame(1 / 30, 1 + (frame + 1) / 30)
    }
    missed.push({ id, pitch, ...c.p, reason: 'did not reach landing' })
  }
  try {
    for (const p of stops) {
      const { id, x, y, z } = p
      if (world.walkY(x, y, z) !== y) {
        missed.push({ id, x, y, z, reason: 'invalid stop' })
        continue
      }
      if (id === 'start') {
        // Warp uses a different initial tilt at the spawn point.
        settle(p, p.yaw)
        sample(id)
        stopViews++
      }
      for (let i = 0; i < 8; i++)
        for (const pitch of pitches) {
          settle(p, (i * Math.PI) / 4, pitch)
          sample(id)
          stopViews++
        }
    }
    for (const [i, r] of world.ramps.entries()) {
      for (const d of [1, -1]) for (const pitch of pitches) ride(r, i, d, pitch)
    }
  } finally {
    c.dispose()
  }
  const summary = {
    stops: stops.length,
    flights: world.ramps.length,
    stopViews,
    rideViews,
    blocked,
    hits: hits.length,
    missed: missed.length,
  }
  return { summary, hits, missed }
}

if (import.meta.main) {
  const report = await surveySightlines()
  const { summary, hits, missed } = report
  if (process.argv.includes('--json')) console.log(JSON.stringify(report))
  else {
    console.log(summary)
    for (const gap of missed.slice(0, 10)) console.error(gap)
    const seen = new Set()
    for (const h of hits) {
      const key = h.bounds.join(',')
      if (seen.has(key)) continue
      seen.add(key)
      const format = (values) => values.map((n) => +n.toFixed(3)).join(',')
      console.error(
        h.id,
        format([h.x, h.y, h.z]),
        'yaw,pitch',
        format([h.yaw, h.pitch]),
        h.owner,
        format(h.bounds),
      )
      if (seen.size >= 30) break
    }
  }
  if (hits.length || missed.length) process.exitCode = 1
}
