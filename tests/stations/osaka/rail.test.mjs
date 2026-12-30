import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Raycaster,
  Scene,
  Vector3,
} from 'three'
import * as rail from '../../../src/stations/osaka/rail/rail.ts'
import { contains, footprint, localPoint } from '../../../src/core/world.ts'
import {
  tracks,
  trainState,
  clockText,
  doorCenters,
  ropePosts,
  barrierExtent,
  headlightEnd,
  nextDepartures,
} from '../../../src/stations/osaka/rail/rail.ts'

const survey = JSON.parse(readFileSync(new URL('../../../public/stations/osaka/street.json', import.meta.url)))

// As in east-art.test, leave texture pixels to browser validation. This uses
// the renderer’s actual instance transforms and the live layout's ramp cuts.
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { ramps } = await import('../../../src/stations/osaka/layout.ts')
const scene = new Scene()
const renderRail = transport(scene)
delete globalThis.document
scene.updateMatrixWorld(true)

test('The upper flights of outdoor staircases are visible from the ground approach', () => {
  for (const [x, z] of [
    [-153.2, -392.8],
    [-77.7, -474.7],
    [-104.528, -243.296],
  ]) {
    const flight = scene.children.find(
      (g) => g.isGroup && Math.hypot(g.position.x - x, g.position.z - z) < 0.1,
    )
    assert.ok(flight)
    renderRail(1, { x: x - 7, y: 0, z: z - 0.3 })
    assert.ok(flight.visible, [x, z].join(','))
    renderRail(1, { x, y: -6, z })
    assert.ok(!flight.visible)
  }
})

test('The upper M2 flights still have a visible underside from the 1F aisles under their riders', () => {
  const stairs = ramps.filter(r => r.from.y === 3 && r.to.y === 6 && r.platform)
  assert.ok(stairs.length > 20)
  for (const r of stairs) {
    const { x, z } = r.from
    const flight = scene.children.find(g => g.isGroup && g.position.y === 3 &&
      Math.hypot(g.position.x-x, g.position.z-z) < .01)
    assert.ok(flight)
    renderRail(1, { x: x+3*r.dx, y: 0, z: z+3*r.dz })
    assert.ok(flight.visible, 'flight above the 1F approach ' + [x,z])
    for (const u of [0.8, 2.6, 4.4]) {
      const eye = new Vector3(x+u*r.dx, 1.72, z+u*r.dz)
      const roof = new Raycaster(eye, new Vector3(0,1,0), 0, 4.5).intersectObject(flight,true)[0]
      assert.ok(roof && roof.point.y < 3 + 3*u/r.length, 'missing underframe at '+[x,z,u])
    }
    renderRail(1, { x, y: -6, z })
    assert.equal(flight.visible, false)
  }
})

test('The slope at the north end of M2 stays below the platform, with no track bed through the headroom', async () => {
  const { mezzanineY } = await import('../../../src/stations/osaka/station/jrMezzanine.ts')
  for (const z of [-46, -48.19, -51.11, -53.26, -55]) {
    const x = -38
    const y = mezzanineY(x, z)
    renderRail(1, { x, y, z })
    const blockers = []
    scene.traverseVisible((o) => {
      if (o.isMesh) blockers.push(o)
    })
    const ray = new Raycaster(new Vector3(x, y + 1.52, z - 0.4), new Vector3(0, 0, 1), 0, 1.05)
    assert.equal(ray.intersectObjects(blockers, false).length, 0, 'track through M2 at ' + z)
  }
  // Route / camera samples can straddle either end of the rise.
  for (const [x, z] of [[-36.38, -46.72], [-34.14, -50.43]]) {
    const h = mezzanineY(x, z), H = mezzanineY(x, z - 0.5)
    for (let i = 0; i <= 20; i++) {
      renderRail(1, { x, y: h + (H - h) * i / 20, z: z - 0.5 * i / 20 })
      assert.ok(!scene.getObjectByName('track-11').visible, 'rail through the change of grade')
      assert.ok(!scene.getObjectByName('island-11').visible)
    }
  }
  renderRail(2, { x: -38, y: 6, z: -53 })
  assert.ok(scene.getObjectByName('track-11').visible && scene.getObjectByName('island-11').visible)
})

test('The crossing restaurant ramp stays under track 5 between guide samples, not just at the exact foot positions', async () => {
  const { mezzanineY, shiotsuruStep } = await import('../../../src/stations/osaka/station/jrMezzanine.ts')
  const z = shiotsuruStep.front + 0.14
  for (const x of [-63.98, -60.64]) {
    const rise = mezzanineY(x, z - 0.49) - 3
    for (let i = 0; i <= 20; i++) {
      renderRail(1, { x, z: z - i * 0.49 / 20, y: 3 + rise * i / 20 })
      assert.ok(!scene.getObjectByName('track-5').visible, 'track bed through the doorway at ' + i)
      assert.ok(!scene.getObjectByName('island-5').visible)
    }
    renderRail(1, { x, z, y: 6 })
    assert.ok(scene.getObjectByName('track-5').visible && scene.getObjectByName('island-5').visible)
  }
})

test('bridge lighting does not cross stair openings above the platform treads', () => {
  const flights = ramps.filter((r) => r.platform && r.from.y === 6 && r.to.y === 12)
  assert.equal(flights.length, 12)
  for (const r of flights) {
    const island = scene.getObjectByName('island-' + r.platform)
    for (const cross of [-1.35, -0.635, 0, 0.635, 1.35]) {
      const d = new Vector3(r.dx * r.length, r.to.y - r.from.y, r.dz * r.length)
      const length = d.length()
      for (const height of [0.08, 0.9, 1.7]) {
        const from = new Vector3(r.from.x + r.dz * cross, r.from.y + height, r.from.z - r.dx * cross)
        const hit = new Raycaster(from, d.normalize(), 0, length).intersectObject(island)[0]
        assert.ok(!hit, 'island ' + r.platform + ' obstruction at ' + JSON.stringify(hit?.point))
      }
    }
  }
})

test('departures keep moving past the former 35-second cutoff beside Chayamachi', () => {
  const t = tracks.find((t) => t.number === 11)
  const observer = { x: 394.3, y: 0, z: -43 }
  const train = scene.getObjectByName('train-11')
  const cutoff = t.firstDeparture + 35
  renderRail(cutoff - 0.01, observer)
  const before = train.position.clone()
  renderRail(cutoff + 0.01, observer)
  assert.ok(train.parent.visible && train.visible)
  const distance = before.distanceTo(train.position)
  assert.ok(distance > 0.5 && distance < 0.56, String(distance))
  assert.equal(trainState(t, cutoff + 0.01).phase, 'depart')
})

test('distant rolling stock remains on the two approach bundles and fades only beyond the district', () => {
  for (const t of tracks.filter((t) => t.y === 6)) {
    const train = scene.getObjectByName('train-' + t.number)
    for (const sign of [-1, 1]) {
      const offset = sign * t.direction
      const observer = rail.trackAt(t, offset * 600)
      for (const elapsed of [35, 49, 55, 62]) {
        const time = t.firstDeparture + sign * elapsed - (sign < 0 ? 32 : 0)
        renderRail(time, observer)
        assert.ok(train.visible && train.parent.visible, t.number + ' at ' + elapsed + ' s')
        const state = trainState(t, time)
        const center = rail.trackAt(t, state.offset)
        assert.ok(Math.hypot(center.x - train.position.x, center.z - train.position.z) < 0.01)
        const opacity = rail.consistOpacity(t, state.offset, state.activeTrip.cars) * state.fade
        let count = 0
        train.traverseVisible((m) => {
          if (m.isMesh) {
            count++
            if (elapsed === 62) assert.equal(m.material.opacity, opacity)
          }
        })
        assert.ok(count > 0)
      }
    }
  }
  const loop = tracks[1],
    main = tracks[2]
  assert.ok(rail.trackAt(loop, -880).z - rail.trackAt(main, -880).z > 35)
  assert.ok(rail.trackAt(loop, 875).z - rail.trackAt(main, 875).z > 200)
})

test('the distant silhouettes ride narrow separate decks rather than floating beyond the detailed piers', () => {
  const bridge = scene.getObjectByName('jr-viaduct')
  const deck = (x, z) =>
    new Raycaster(new Vector3(x, 6, z), new Vector3(0, -1, 0), 0, 2.5).intersectObject(bridge).length > 0
  for (const t of tracks.filter((t) => t.y > 0)) {
    for (const s of [-1210, -871, 811, 1230]) {
      const p = rail.trackAt(t, s)
      assert.ok(deck(p.x, p.z), 'unsupported track ' + t.number + ' at ' + s)
    }
  }
  assert.ok(!deck(725, -56))
  assert.ok(!deck(-930, 15))
})

test('the elevated signal block spans both ends of the walkable district and clears between runs', () => {
  for (const t of tracks.filter((t) => t.y > 0)) {
    const firstCars = trainState(t, t.firstDeparture - 1).activeTrip.cars
    const half = (firstCars * rail.carLength) / 2
    for (const sign of [-1, 1]) {
      const state = (sec) => trainState(t, t.firstDeparture + sign * sec - (sign < 0 ? 32 : 0))
      const first = state(35)
      const next = state(35.01)
      assert.equal(first.phase, next.phase)
      assert.ok(Math.abs(first.offset - next.offset) < 0.28)
      assert.ok(Math.abs(first.offset - next.offset) > 0.26)
      const outer = state(55)
      assert.ok(Math.abs(outer.offset) - half > 850)
      assert.equal(outer.speed, first.speed)
      assert.equal(rail.consistOpacity(t, outer.offset, outer.activeTrip.cars), 1)
      let previous = 1
      for (let sec = 55.1; sec <= 75; sec += 0.1) {
        const curr = state(sec)
        if (curr.phase === 'away') break
        assert.equal(curr.phase, first.phase, 'overlapping runs on ' + t.number)
        const opacity = rail.consistOpacity(t, curr.offset, curr.activeTrip.cars) * curr.fade
        assert.ok(opacity <= previous && previous - opacity < 0.03)
        previous = opacity
      }
      assert.equal(previous, 0)
    }
  }
})

function area(points) {
  return (
    Math.abs(
      points.reduce((sum, [x, z], i) => {
        const [X, Z] = points[(i + 1) % points.length]
        return sum + x * Z - X * z
      }, 0),
    ) / 2
  )
}

test('platforms follow the eight measured Osaka islands, including the Umekita curve', () => {
  assert.ok(Array.isArray(rail.platforms), 'shared platform rings')
  assert.deepEqual(
    rail.platforms.map((p) => p.number),
    [1, 3, 5, 7, 9, 11, 21, 23],
  )
  for (const p of rail.platforms) {
    const source = survey.platforms.find((w) => Number(w.ref?.split(';')[0]) === p.number)
    assert.ok(Math.abs(area(p.points) / area(source.points) - 1) < 0.12, source.id)
    const xs = source.points.map(([x]) => x)
    assert.ok(Math.abs(p.from - Math.min(...xs)) < 5)
    assert.ok(Math.abs(p.to - Math.max(...xs)) < 5)
    const mid = rail.platformAt(p, (p.from + p.to) / 2)
    assert.ok(mid.width > 8 && mid.width < 16, 'developed width ' + p.number)
    if (p.y < 0) {
      const a = rail.platformAt(p, p.from + 4),
        b = rail.platformAt(p, p.to - 4)
      assert.ok(a.z - b.z > 95 && b.yaw - a.yaw > 0.32)
    } else {
      assert.ok(rail.platformAt(p, -170).width > 8, 'west flight clearance ' + p.number)
    }
  }
  for (const f of rail.platformFixtures) {
    const clear = f.y < 0 ? [-212, -202, -153, -143] : [-170, 31, 46]
    for (const x of clear) assert.ok(Math.abs(f.x - x) > 14, 'stairway ' + f.number)
    if (f.y > 0) {
      // Check the actual stair mouths and newels rather than the old
      // nominal exclusion band shared by all six islands.
      for (const r of ramps.filter((r) => r.platform === f.number && r.to.y === 6)) {
        assert.ok(
          f.x + 2 < Math.min(r.from.x, r.to.x) - 1.45 || f.x - 2 > Math.max(r.from.x, r.to.x) + 1.38,
          JSON.stringify([r.from, f.x]),
        )
      }
    }
  }
})

test('Osaka has 11 elevated and 4 underground tracks, each facing its island', () => {
  assert.deepEqual(
    tracks.map((t) => t.number),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 21, 22, 23, 24],
  )
  for (const t of tracks) {
    const underground = t.number >= 21
    assert.equal(t.y, underground ? -12 : 6)
    assert.ok(t.path?.length >= 3, 'station line ' + t.number)
    const p = rail.platforms.find((p) => p.number === t.number - (1 - (t.number % 2)))
    const center = rail.platformAt(p, t.x)
    const { cross } = rail.nearestOnTrack(t, center.x, center.z)
    assert.ok(Math.abs(cross * t.side - center.width / 2 - 1.61) < 0.15, 'island side ' + t.number)
    const origin = rail.trackAt(t, 0)
    assert.ok(Math.hypot(origin.x - t.x, origin.z - t.z) < 1e-6)
    assert.ok(Math.abs((t.end - t.start) / 2 - t.halfLength) < 1e-6)
    assert.ok(underground ? t.direction === (t.number === 21 ? -1 : 1) : Math.abs(origin.yaw) < 0.05)
  }
})

test('approach lines converge into a viaduct north of HEP FIVE without intersecting', () => {
  const upper = tracks.filter((t) => t.y > 0)
  assert.ok(
    upper.every((t) => t.path),
    'approach model',
  )
  for (let s = -485; s <= 490; s += 5) {
    const row = upper.map((t) => rail.trackAt(t, s))
    for (let i = 0; i < row.length; i++) {
      const a = row[i]
      if (a.x >= 300 && a.x <= 445) assert.ok(a.z < 29 && a.z > -21)
      if (i) {
        const { cross } = rail.nearestOnTrack(upper[i - 1], a.x, a.z)
        assert.ok(cross < -3.28, 'track ' + (i + 1) + ' at ' + a.x)
      }
    }
  }
})

test('curved ballast and both edge strips are continuous, face up and tile by actual distance', async () => {
  const { ribbon, viaductWidth } = await import('../../../src/stations/osaka/rail/railSurfaces.ts')
  for (const t of tracks) {
    const g = ribbon(t, t.start, t.end, 1.6 * t.side, 2.65 * t.side, 0.02, 2)
    const { position, uv, normal } = g.attributes
    assert.ok(position.count > 90)
    for (let i = 0; i < position.count; i++) {
      const p = rail.nearestOnTrack(t, position.getX(i), position.getZ(i))
      assert.ok(Math.abs(p.cross * t.side - (i % 2 ? 2.65 : 1.6)) < 0.01)
      assert.ok(normal.getY(i) > 0.99)
    }
    assert.ok(Math.abs(uv.getX(position.count - 2) - (t.end - t.start) / 2) < 0.01)
    g.dispose()
  }
  for (let x = -585; x <= 585; x += 10) {
    const { north, south } = viaductWidth(x)
    assert.ok(north < south && south - north > 35)
    if (x >= 300 && x <= 450) assert.ok(south < 29)
    if (x >= -100 && x <= 100) assert.ok(north > -50 && south < 52)
  }
})

test('paired tracks have no opening down to the concourse or out of the tunnel', async () => {
  const { betweenRails } = await import('../../../src/stations/osaka/rail/railSurfaces.ts')
  assert.equal(typeof betweenRails, 'function')
  for (const [i, t] of tracks.entries()) {
    if (t.number % 2 || t.number === 24) continue
    const next = tracks[i + 1]
    const g = betweenRails(t, next)
    const { position, normal } = g.attributes
    assert.ok(position.getX(0) <= Math.min(t.path[0][0], next.path[0][0]))
    assert.ok(position.getX(position.count - 1) >= Math.max(t.path.at(-1)[0], next.path.at(-1)[0]))
    for (let j = 0; j < position.count; j++) {
      const { cross } = rail.nearestOnTrack(j % 2 ? next : t, position.getX(j), position.getZ(j))
      assert.ok(Math.abs(cross) < 1.4)
      assert.ok(normal.getY(j) > 0.99)
    }
  }
})

test('safety barriers and boarding positions match each train formation', () => {
  const numbers = (kind) => tracks.filter((t) => t.barrier === kind).map((t) => t.number)
  assert.deepEqual(numbers('sliding'), [1, 2, 6, 7])
  assert.deepEqual(numbers('rope'), [5, 8])
  assert.deepEqual(numbers('paint'), [3, 4, 9, 10, 11, 22, 23, 24])
  assert.deepEqual(numbers('screen'), [21])
  for (const t of tracks) {
    const centers = doorCenters(t)
    const limited = { 3: 9, 11: 11, 21: 16, 24: 16 }
    assert.equal(centers.length, limited[t.number] ?? t.cars * t.doors.length)
    if (t.barrier === 'sliding') assert.equal(t.doors.length, t.number <= 2 ? 3 : 4)
    for (const [i, x] of centers.entries()) {
      assert.ok(x > t.start + 1 && x < t.end - 1)
      if (i) assert.ok(x - centers[i - 1] > 3)
    }
  }
})

test('express vestibuled cars use the doorway order of the simulated formations', () => {
  assert.equal(typeof rail.carDoors, 'function')
  const formations = new Map([
    [3, [1, 2, 1, 1, 1, 2, 1]],
    [11, [1, 1, 1, 1, 1, 2, 2, 1, 1]],
    [21, [2, 2, 2, 1, 2, 2, 2, 2, 1]],
    [24, [2, 2, 2, 1, 2, 2, 2, 2, 1]],
  ])
  for (const [number, counts] of formations) {
    const t = tracks.find((t) => t.number === number)
    const actual = counts.map((_, i) => rail.carDoors(t, i))
    assert.deepEqual(
      actual.map((a) => a.length),
      counts,
    )
    const greenAtEast = number === 11 || number === 21 || number === 24
    assert.equal(rail.carNumber(t, 0), greenAtEast ? t.cars : 1)
    assert.equal(rail.carNumber(t, t.cars - 1), greenAtEast ? 1 : t.cars)
    // HARUKA No. 1 faces Kyoto, at the east end of both tracks, so its
    // only doorway is west of the saloon. No. 6 has a cab at the coupling.
    if (number >= 21) assert.ok(actual[8][0] < 0 && actual[3][0] > 0)
    assert.deepEqual(
      doorCenters(t),
      actual.flatMap((a, i) => a.map((u) => u + (i - (t.cars - 1) / 2) * rail.carLength)),
    )
  }
})

test('station signs point toward the next stop in the viewer’s local frame', () => {
  assert.equal(typeof rail.stationSign, 'function')
  for (const t of tracks) {
    const { code, next, english, right } = rail.stationSign(t)
    assert.ok(next && english)
    assert.equal(right, -t.side * t.direction > 0)
    if (t.number <= 2) assert.equal(code, 'JR-O11')
    if (t.number === 6) assert.equal(next, '塚本')
    if (t.number === 21) assert.equal(next, '西九条')
    if (t.number === 22 || t.number === 23) assert.equal(code, 'JR-F01')
    if (t.number === 24 || t.number === 11) assert.equal(english, 'Shin-Osaka')
  }
})

test('arc-length, signed lateral offsets and stopping aperture positions agree', () => {
  assert.equal(typeof rail.trackAt, 'function')
  for (const t of tracks) {
    for (const x of doorCenters(t)) {
      const train = rail.trackAt(t, x, t.side * 1.45)
      const gate = rail.trackAt(t, x, t.side * 1.8)
      const p = rail.nearestOnTrack(t, gate.x, gate.z)
      assert.ok(Math.abs(p.along - x) < 0.02 && Math.abs(p.cross - 1.8 * t.side) < 0.01)
      assert.ok(Math.abs(Math.hypot(train.x - gate.x, train.z - gate.z) - 0.35) < 1e-6)
      const a = rail.trackAt(t, x),
        b = rail.trackAt(t, x + 1)
      assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 1) < 0.001)
      assert.ok(Math.abs(Math.atan2(a.z - b.z, b.x - a.x) - a.yaw) < 0.01)
    }
  }
})

test('each car follows its own bogies on the curve, with doors opposite the stop marks', () => {
  assert.equal(typeof rail.carAt, 'function')
  for (const t of tracks) {
    const ends = []
    for (let i = 0; i < t.cars; i++) {
      const center = (i - (t.cars - 1) / 2) * rail.carLength
      const car = rail.carAt(t, center)
      ends.push(car.yaw)
      const c = Math.cos(car.yaw),
        s = Math.sin(car.yaw)
      for (const door of rail.carDoors(t, i)) {
        const x = car.x + c * door + t.side * 1.45 * s
        const z = car.z - s * door + t.side * 1.45 * c
        const gate = rail.trackAt(t, center + door, t.side * 1.8)
        const gap = Math.hypot(gate.x - x, gate.z - z)
        assert.ok(gap > 0.23 && gap < 0.47, 'door gap on ' + t.number)
        assert.ok(Math.abs((gate.x - x) * c - (gate.z - z) * s) < 0.08)
      }
      for (const offset of [-200, 0, 200]) {
        const p = rail.carAt(t, center + offset)
        for (const pivot of [-6.85, 6.85]) {
          const a = rail.trackAt(t, center + offset + pivot)
          const error = Math.hypot(a.x - p.x - Math.cos(p.yaw) * pivot, a.z - p.z + Math.sin(p.yaw) * pivot)
          assert.ok(error < 0.02, 'wheelset on ' + t.number)
        }
      }
    }
    if (t.y < 0) assert.ok(ends.at(-1) - ends[0] > 0.15)
  }
})

test('the leading floor corner clears the eastern taper on approach to track 6', () => {
  const t = tracks.find((t) => t.number === 6)
  const island = footprint(t.y, rail.platforms.find((p) => p.number === 5).points)
  // Sweep a full car through the transition, including the first approach at 11.71 s.
  for (let s = t.end - 24; s <= t.end + 24; s += 0.1) {
    const p = rail.carAt(t, s)
    for (const u of [-9.84, 9.84]) {
      const [x, z] = localPoint(p.x, p.z, p.yaw, u, t.side * 1.412)
      assert.ok(!contains(island, x, z, 0.07), 'track 6 floor clearance at ' + x + ', ' + z)
    }
  }
})

test('rigid car corners clear both Umekita tunnel mouths on approach and departure', () => {
  for (const t of tracks.filter((t) => t.y < 0)) {
    for (const sign of [-1, 1]) {
      const end = sign === 1 ? t.end : t.start
      for (let i = 0; i < 92; i++) {
        const p = rail.carAt(t, end + i * sign)
        for (const u of [-9.84, 0, 9.84]) {
          for (const z of [-1.47, 1.47]) {
            const x = p.x + u * Math.cos(p.yaw) + z * Math.sin(p.yaw)
            const Z = p.z - u * Math.sin(p.yaw) + z * Math.cos(p.yaw)
            const { cross } = rail.nearestOnTrack(t, x, Z)
            assert.ok(Math.abs(cross) < 1.72, 'tunnel wall clearance ' + t.number + ' at ' + x)
          }
        }
      }
    }
  }
})

test('a moving consist keeps instanced bodywork, sliding leaves and cab ends in their own car frames', async () => {
  const { bindCars, bindGates } = await import('../../../src/stations/osaka/rail/railMotion.ts')
  const t = tracks.find((t) => t.number === 21)
  const train = new Group(),
    gate = new Group()
  const parts = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), t.cars)
  const leaves = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), t.cars)
  train.add(parts)
  gate.add(leaves)
  const carCenters = Array.from({ length: t.cars }, (_, i) => (i - (t.cars - 1) / 2) * rail.carLength)
  const base = carCenters.map((x, i) => {
    parts.setMatrixAt(i, new Matrix4().makeTranslation(x + 7.3, 1, -1.45))
    const p = rail.trackAt(t, x + 7.3, -1.8)
    leaves.setMatrixAt(i, new Matrix4().makeRotationY(p.yaw).setPosition(p.x, 1, p.z))
    return p
  })
  const pose = bindCars(train, t.cars),
    slide = bindGates(gate)
  for (const [offset, step] of [
    [121, 0],
    [0, 0.52],
    [0, 0],
    [-26, 0],
  ]) {
    const frames = carCenters.map((x) => {
      const p = rail.carAt(t, x + offset)
      return new Matrix4().makeRotationY(p.yaw).setPosition(p.x, 0, p.z)
    })
    pose(frames, step)
    slide(step)
    for (const [i, frame] of frames.entries()) {
      const result = new Matrix4()
      parts.getMatrixAt(i, result)
      const expected = frame.clone().multiply(new Matrix4().makeTranslation(7.3 + step, 1, -1.45))
      assert.ok(result.elements.every((v, j) => Math.abs(v - expected.elements[j]) < 0.0001))
      leaves.getMatrixAt(i, result)
      assert.ok(Math.abs(result.elements[12] - base[i].x - Math.cos(base[i].yaw) * step) < 0.0001)
      assert.ok(Math.abs(result.elements[14] - base[i].z + Math.sin(base[i].yaw) * step) < 0.0001)
    }
  }
})

test('rope posts stay between boarding positions, and the glass wall covers all of track 21', () => {
  for (const t of tracks.filter((t) => t.barrier === 'rope')) {
    const posts = ropePosts(t)
    assert.equal(posts[0], -barrierExtent(t))
    assert.equal(posts.at(-1), barrierExtent(t))
    for (const x of doorCenters(t)) {
      const nearest = Math.min(...posts.map((p) => Math.abs(p - x)))
      assert.ok(nearest > 1.2 && nearest < 5, 'obstructed doorway on track ' + t.number + ' at ' + x)
    }
  }
  const screen = tracks.find((t) => t.number === 21)
  assert.equal(barrierExtent(screen), screen.halfLength)
})

test('turning trains switch headlights during dwell, never while arriving or departing', () => {
  for (const t of tracks) {
    const first = t.firstDeparture
    const incoming = t.stock === 'east' ? -t.direction : t.direction
    assert.equal(headlightEnd(t, first - 39), incoming)
    assert.equal(headlightEnd(t, first - 29), incoming)
    assert.equal(headlightEnd(t, first - 6), t.direction)
    assert.equal(headlightEnd(t, first + 2), t.direction)
  }
})

test('platform clock and next departure roll over on the same simulation clock', () => {
  assert.equal(clockText(0), '18:18')
  assert.equal(clockText(59.99), '18:18')
  assert.equal(clockText(60), '18:19')
  assert.equal(clockText(342 * 60), '00:00')
  for (const t of tracks) {
    const [first, second] = nextDepartures(t.number, 0, 2)
    const departure = trainState(t, 0).departure
    assert.equal(departure, first.departure)
    assert.ok(departure > 0)
    assert.equal(trainState(t, departure - 0.01).departure, departure)
    assert.equal(trainState(t, departure - 1).doors, 0)
    assert.equal(trainState(t, departure - 8).doors, 1)
    assert.equal(trainState(t, departure + 1).phase, 'depart')
    assert.equal(trainState(t, departure + 1).departure, second.departure)
  }
})

test('trains brake to the berth, open only when stopped, then accelerate away', () => {
  for (const t of tracks) {
    const phases = new Set()
    const start = t.firstDeparture - 115
    const end = t.firstDeparture + 85
    let previous = trainState(t, start)
    let opening = false
    let closing = false
    for (let time = start + 0.25; time <= end; time += 0.25) {
      const s = trainState(t, time)
      phases.add(s.phase)
      assert.ok(s.doors >= 0 && s.doors <= 1)
      if (s.doors > 0) {
        assert.equal(s.phase, 'stopped')
        assert.equal(s.offset, 0)
        assert.equal(s.speed, 0)
      }
      if (s.doors > 0 && s.doors < 1) {
        opening ||= s.doors > previous.doors
        closing ||= s.doors < previous.doors
      }
      if (s.phase === 'approach' && previous.phase === s.phase) {
        assert.ok(s.speed <= previous.speed && Math.abs(s.offset) < Math.abs(previous.offset))
        if (s.speed === previous.speed) assert.equal(s.speed, 27.3)
      }
      if (s.phase === 'depart' && previous.phase === s.phase) {
        assert.ok(s.speed >= previous.speed && t.direction * (s.offset - previous.offset) > 0)
        if (s.speed === previous.speed) assert.equal(s.speed, 27.3)
      }
      previous = s
    }
    assert.deepEqual(phases, new Set(['approach', 'stopped', 'depart', 'away']))
    assert.ok(opening && closing)
  }
})

test('The short western ends leave both access stairs open through the staff barrier', () => {
  const west = ramps.filter((r) => r.platform && r.from.y === 0 && r.to.y === 6 && r.from.x < -154)
  assert.equal(west.length, 12)
  for (const r of west) {
    const island = scene.getObjectByName('island-' + r.platform)
    const dir = new Vector3(r.to.x - r.from.x, r.to.y - r.from.y, r.to.z - r.from.z)
    const length = dir.length()
    dir.normalize()
    for (const h of [0.32, 1.01, 1.57, 1.59, 1.65, 1.709, 1.78, 1.956])
      for (const side of [-1, -0.724, 0, 0.724, 1].map((v) => v * Math.min(1, r.w - 0.18))) {
        const from = new Vector3(r.from.x + r.dz * side, r.from.y + h, r.from.z - r.dx * side)
        const hit = new Raycaster(from, dir, 0, length).intersectObject(island)[0]
        assert.ok(!hit, JSON.stringify([r.platform, h, side, hit?.point]))
      }
  }
})
