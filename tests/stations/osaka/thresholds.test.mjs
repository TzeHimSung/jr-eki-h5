import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localPoint, onRamp, rampY } from '../../../src/core/world.ts'
import { surfaceAt, walkY, ramps } from '../../../src/stations/osaka/world.ts'
import { hanshinFronts } from '../../../src/stations/osaka/districts/south/hanshinLayout.ts'
import { flagshipEdges } from '../../../src/stations/osaka/districts/south/flagshipLayout.ts'
import { fronts } from '../../../src/stations/osaka/districts/umekita/ggoLayout.ts'
import { linksEdges } from '../../../src/stations/osaka/districts/east/linksLayout.ts'
import { southEdges } from '../../../src/stations/osaka/station/southGateLayout.ts'

test('The rounded cut between shop tiles and street paving cannot trap a foot on a signed threshold', () => {
  for (const { x, y, z } of hanshinFronts.filter((f) => f.open)) {
    assert.ok(surfaceAt(x, y, z), JSON.stringify({ x, y, z }))
    assert.equal(walkY(x, y, z), y)
  }
})

test('Every door in a surveyed curtain has a usable approach from both sides', () => {
  const doors = [...fronts, ...hanshinFronts, ...flagshipEdges, ...linksEdges, ...southEdges].filter(
    (f) => f.open,
  )
  const blocked = []
  for (const f of doors) {
    const { site, x, y, z, yaw } = f
    const [X, Z] = localPoint(site.x, site.z, site.yaw, x, z)
    // Some of the threshold lines meet an actual stair instead of a flat
    // vestibule (South Gate concourse and Time Out Market in particular).
    for (const t of [-1.2, 0, 1.2]) {
      const [tx, tz] = localPoint(X, Z, site.yaw + yaw, t, 0)
      if (ramps.some((r) => onRamp(r, tx, tz, 0.3) && Math.abs(rampY(r, tx, tz) - y) < 1)) continue
      for (let step = -8; step <= 8; step++) {
        const [a, b] = localPoint(X, Z, site.yaw + yaw, t, step * 0.25)
        if (walkY(a, y, b) !== y) {
          blocked.push([+X.toFixed(2), y, +Z.toFixed(2), t, step * 0.25])
          break
        }
      }
    }
  }
  assert.deepEqual(blocked, [])
})

test('Retracted KITTE glass panels occupy side pockets, not navigable floor', () => {
  for (const d of [-1, 1]) {
    for (const x of [2.86, 3.73, 4.93]) assert.equal(walkY(-216 + d * x, 0, 51), undefined)
    for (const z of [50, 50.8, 51, 51.3, 52.1]) assert.equal(walkY(-216 + d * 1.8, 0, z), 0)
  }
})

test('The moving figure cannot walk straight through street signals, lamps or bus timetables', async () => {
  const { readFileSync } = await import('node:fs')
  const { trafficModel, masts } = await import('../../../src/stations/osaka/city/traffic.ts')
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { lampHeight } = await import('../../../src/stations/osaka/city/roadside.ts')
  const { streetPosts, postBases } = await import('../../../src/stations/osaka/city/streetPosts.ts')
  const data = JSON.parse(readFileSync('public/stations/osaka/street.json', 'utf8'))
  const { lanes } = trafficModel(data)
  const plan = streetPosts(data, lanes)
  const { lights, busStops, signals } = plan
  assert.ok(busStops.length >= 25 && lights.length >= 100)
  assert.deepEqual(
    JSON.parse(readFileSync('src/stations/osaka/generated/postBases.json', 'utf8')),
    postBases(plan),
    'rebake after changing road furniture',
  )
  assert.ok(data.walkways.some((p) => p.id === 'n5359174879' && p.ref === 'D'))
  assert.ok(!busStops.some((p) => p.id === 'n5359174879'), 'Midosuji North already owns D')
  for (const { x, z, yaw } of lights) {
    for (const d of [0, -0.78, -1.56]) {
      const [a, b] = localPoint(x, z, yaw, d, 0)
      if (surfaceAt(a, 6, b)) assert.ok(lampHeight(x, z, yaw) < 5.48, 'lamp intersects deck at ' + [x, z])
    }
  }
  assert.equal(signals.length, masts(data, lanes).length)
  // UMEGLE ended 31 December 2025. The active Osaka City Bus pole by
  // Midosuji must no longer be deduplicated against the obsolete loop.
  for (const id of ['n1839329769', 'n4779167102', 'n4779167110', 'n11099142912', 'n11099142913'])
    assert.ok(!busStops.some((p) => p.id === id), id)
  for (const id of ['n5359174881', 'n9284646617', 'n2299296323'])
    assert.ok(
      busStops.some((p) => p.id === id),
      id,
    )
  for (const { x, z } of [...lights, ...busStops]) {
    assert.equal(walkY(x, 0, z), undefined, JSON.stringify([x, z]))
  }
  for (const { sx, sz } of signals) {
    assert.equal(walkY(sx, 0, sz), undefined, JSON.stringify([sx, sz]))
  }
})
