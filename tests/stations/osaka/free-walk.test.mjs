import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { controller } from '../../../src/core/controller.ts'
import { rampPoint, railMargin, underpassHeight } from '../../../src/core/world.ts'
import { trackAt, platforms, platformAt } from '../../../src/stations/osaka/rail/rail.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('The backs of the underground walls and the bridge railings stop an unguided visitor', () => {
  for (const [x, y, z] of [
    [-298.08, -6, 140.76],
    [-349.83, 6, -169.74],
    [-83, 3, -475],
    [-26.56, 6, -459.24],
  ]) {
    assert.equal(w.walkY(x, y, z), undefined, [x, y, z].join())
  }
})

test('Stair side stringers are not walkable at knee or waist height', () => {
  let stations = 0
  for (const r of w.ramps) {
    for (const a of [0.21, 0.47])
      for (const d of [-1, 1]) {
        const q = rampPoint(r, r.length * a, (r.w + 0.044) * d)
        if (q.y > r.from.y + 1.952 || !w.surfaceAt(q.x, r.from.y, q.z)) continue
        stations++
        assert.equal(w.walkY(q.x, r.from.y, q.z), undefined, JSON.stringify([r.from, q]))
      }
  }
  assert.ok(stations > 200)
})

test('A visitor can approach either upper rail but cannot stand inside it', () => {
  let walked = 0
  for (const r of w.ramps)
    for (const d of [-1, 1]) {
      for (const t of [0.237, 0.56, 0.708]) {
        const x = r.length * t
        const q = rampPoint(r, x, (r.w + 0.017) * d)
        const p = rampPoint(r, x, (r.w + 0.78) * d)
        if (w.walkY(p.x, r.to.y, p.z) !== r.to.y || !w.surfaceAt(q.x, r.to.y, q.z)) continue
        walked++
        assert.equal(w.walkY(q.x, r.to.y, q.z), undefined, JSON.stringify([r.from, q]))
      }
    }
  assert.ok(walked > 480, walked)
})

test('The camera can follow an open B1 passage but cannot look back through its perimeter', async (t) => {
  const camera = new PerspectiveCamera()
  const c = await controller({ root: new Group(), animate() {} }, camera, w)
  t.after(() => c.dispose())
  const line = w.exposed.find(
    (e) => e.y === -6 && Math.hypot(e.X - e.x, e.Z - e.z) > 9 && e.x < -285 && e.z > 120 && e.z < 165,
  )
  assert.ok(line)
  const yaw = Math.atan2(line.Z - line.z, line.X - line.x)
  const origin = new Vector3((line.x + line.X) / 2, line.y, (line.z + line.Z) / 2)
  const axis = new Vector3(-Math.sin(yaw), 0, Math.cos(yaw))
  for (const dir of [-1, 1]) {
    const start = origin.clone().addScaledVector(axis, dir * 1.941)
    if (w.walkY(start.x, start.y, start.z) === undefined) continue
    c.warp(start.x, start.y, start.z, yaw + (dir > 0 ? Math.PI : 0))
    for (let i = 0; i < 48; i++) c.frame(1 / 60, i / 60)
    assert.ok(camera.position.clone().sub(origin).dot(axis) * dir > 0.04)
    assert.ok(Math.abs(camera.position.clone().sub(origin).dot(axis)) < 1)
    return
  }
  assert.fail('No inside point at selected gallery edge')
})

test('Staff-end fences and the local normal of every curved platform stay solid along the entire edge', () => {
  for (const platform of platforms)
    for (const u of [platform.from, platform.to]) {
      const q = platformAt(platform, u)
      assert.equal(w.walkY(q.x, platform.y, q.z), undefined, 'end ' + platform.number + ' at ' + u)
    }
  for (const t of w.tracks) {
    for (let i = Math.ceil(t.start); i < t.end; i += 2) {
      const q = trackAt(t, i, t.side * 1.804)
      assert.equal(w.walkY(q.x, t.y, q.z), undefined, t.number + ' at ' + i)
    }
  }
})

test('The actual walls of the mezzanines, bridge over the tracks and underground transfer end the walk', () => {
  for (const [x, y, z] of [
    [-165.5, -6, -208],
    [-191, -12, -122],
    [-113, 3, -42],
    [-120, 6, -104],
    [-26, 12, -70],
    [-18, 18, -72],
    [-26.91, 26, -76.59],
    [-26, 26, -76],
    [278.07, 0, -24.84],
  ])
    assert.equal(w.walkY(x, y, z), undefined, [x, y, z].join())
})

test('The first and last stair bays stay inside the paid concourse and meet the mezzanine across their width', () => {
  for (const p of platforms.filter((p) => p.y === 6)) {
    const west = w.ramps.filter((r) => r.from.y === 0 && r.platform === p.number && r.from.x < -145)
    assert.equal(west.length, p.number === 11 ? 1 : p.number === 1 ? 3 : 2)
    for (const r of west) {
      assert.ok(r.to.x < -166 && r.to.x > (p.number === 1 ? -190 : p.from + 1))
      assert.ok(w.paid(r.from) && w.paid(r.to))
    }
    for (const r of w.ramps.filter((r) => r.platform === p.number && r.to.y === 3 && r.to.x > 53)) {
      // Sample the capsule up to the actual usable edge of a narrow
      // lane; the remainder is the post itself, not an open landing.
      const outer = r.w - (r.moving ? 0.39 : 0.36)
      for (const offset of [-outer, outer]) {
        const u = rampPoint(r, r.length + 0.001, offset)
        assert.equal(w.walkY(u.x, 3, u.z), 3, p.number)
      }
    }
  }
})
test('The east-west M2 connection and the foot of the Sakurabashi approach are unobstructed', async () => {
  const { Scene } = await import('three')
  const { visualProbe } = await import('../../../tools/clearance.mjs')
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const scene = new Scene(),
    view = halls(scene)
  const probe = visualProbe(scene, (p) => view(0, p))
  for (let x = -111.5; x <= -100; x += 0.25) {
    probe.scan({ x, y: 3, z: 11.2 }, { x, y: 3, z: 11.6 }, 'Sakurabashi')
    assert.equal(w.walkY(x, 3, 37.4), undefined, 'no former M2 deck over the gates')
  }
  assert.deepEqual([...probe.hits.values()].slice(0, 4), [])
})

test('Turnstile offices, Hankyu glazing and the Chayamachi retail returns protect their full depth', async () => {
  const { east, hankyu, nu } = await import('../../../src/stations/osaka/districts/east/eastLayout.ts')
  const k = east.at(hankyu),
    n = east.at(nu)
  const step = (site, u, y, v) => {
    const [x, z] = site.point(u, v)
    return w.walkY(x, y, z)
  }
  for (const [y, z, d] of [
    [6, -107.2, 1],
    [6, -172.8, -1],
    [12, -62.2, 1],
  ]) {
    for (const u of [-18.52, 18.52]) {
      assert.equal(step(k, u, y, z + d * 1.29), undefined)
      assert.equal(step(k, u, y, z + d * 2.51), y)
    }
  }
  for (const u of [-27, -12, 0, 24, 44]) assert.equal(step(k, u, 6, 0), undefined)
  assert.equal(step(k, -45.3, 6, 0), 6)
  assert.equal(step(k, -49, 6, -5.3), undefined)
  for (const u of [2.5, 23, 47]) {
    assert.equal(step(n, u, 0, -7.3), undefined)
    assert.equal(step(n, u, 0, 0), 0)
  }
  assert.equal(step(n, 11, 0, -7.3), 0)
  assert.equal(step(n, 0.19, 0, -19.13), undefined)
})

test('The coach windshield, pedestrian bridge supports and public ticket counters have occupied footprints', () => {
  for (const [x, z] of [
    [105.1, -102.5],
    [114.1, -102.5],
    [146, -83],
    [176, -74.8],
    [216, -61.4],
    [245, -50.3],
  ]) {
    assert.equal(w.walkY(x, 0, z), undefined, [x, z].join())
  }
  for (const gate of w.gates) {
    const x = gate.x + Math.cos(gate.yaw) * gate.sign * 0.534 + Math.sin(gate.yaw) * (gate.counterV - 1.84)
    const z = gate.z - Math.sin(gate.yaw) * gate.sign * 0.534 + Math.cos(gate.yaw) * (gate.counterV - 1.84)
    assert.equal(w.walkY(x, gate.y, z), undefined, gate.name)
  }
})

test('Hoardings match the perimeter of the old Marubiru lot, not only the empty centre', async () => {
  const { marubiruFence } = await import('../../../src/stations/osaka/districts/west/westLayout.ts')
  for (const [i, [x, z]] of marubiruFence.entries()) {
    const [X, Z] = marubiruFence[(i + 1) % marubiruFence.length]
    for (const t of [0.18, 0.5, 0.71]) assert.equal(w.walkY(x + t * (X - x), 0, z + t * (Z - z)), undefined)
  }
  const { x, z } = w.places.find((p) => p.id === 'marubiru')
  assert.equal(w.walkY(x, 0, z, 0.47), 0)
})

test('HEP exterior windows, Sky Building glass and the four waterfall beds block people but not the narrow bridges', async () => {
  const { five, navio, sky, sitePoint } = await import('../../../src/stations/osaka/districts/umekita/landmarkLayout.ts')
  const step = (site, u, v) => {
    const [x, z] = sitePoint(site, u, v)
    return w.walkY(x, 0, z)
  }
  for (const site of [five, navio]) {
    for (const u of [-6, 6]) assert.equal(step(site, u, 0.14), undefined)
    for (const u of [-3.92, 0, 3.92]) assert.equal(step(site, u, 0), 0)
  }
  for (const x of [-25.3, 24.7, 35.81]) assert.equal(step(sky, x, 28.17), undefined)
  for (const z of [46.5, 62.7]) {
    for (const x of [-6, 7]) assert.equal(step(sky, x, z), undefined)
    for (const x of [-1.8, 0, 1.8]) assert.equal(step(sky, x, z), 0)
  }
  for (const [x, z] of [
    [411, 31.05],
    [429, 66.62],
    [-328.29, -500.1],
  ]) {
    assert.equal(w.walkY(x, 0, z), undefined, [x, z].join())
  }
})

test('The Water Tree columns clear the full M-14 entrance, not just the centre of the steps', async (t) => {
  const c = await controller({ root: new Group(), animate() {} }, new PerspectiveCamera(), w)
  t.after(() => c.dispose())
  const r = w.ramps.find((r) => r.from.x === 454.6)
  assert.ok(r)
  for (const direction of [-1, 1])
    for (const offset of [-1.29, -0.68, 0, 0.68, 1.29]) {
      const start = rampPoint(r, direction === 1 ? -0.75 : r.length + 0.75, offset)
      c.warp(start.x, direction === 1 ? -6 : 0, start.z)
      const steps = Math.ceil((r.length + 1.5) / 0.068)
      for (let i = 0; i < steps; i++) {
        const d = (direction * (r.length + 1.5)) / steps
        assert.ok(c.step(d * r.dx, d * r.dz), JSON.stringify([direction, offset, c.p]))
      }
      assert.equal(c.p.y, direction === 1 ? 0 : -6)
    }
})

test('West Gate signs between 9/10 and 11 leave the entire inclined entrance open', async () => {
  const { Scene } = await import('three')
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const { inclineClearance, visualProbe } = await import('../../../tools/clearance.mjs')
  const scene = new Scene(),
    view = wayfinding(scene)
  const probe = visualProbe(scene, view)
  const ramps = w.ramps.filter((r) => r.platform === 9 && r.from.x < -145)
  assert.equal(ramps.length, 2)
  inclineClearance({ ...w, ramps }, probe)
  assert.deepEqual([...probe.hits.values()], [])
})

test('Every city bus timetable blocks its backboard out to the two ends, not just the stop pole', async () => {
  const { forecourt, cityBays } = await import('../../../src/stations/osaka/city/forecourtLayout.ts')
  for (const p of cityBays) {
    const s = forecourt.at(p)
    for (const v of [-0.479, 0, 0.479]) {
      const [x, z] = s.point(1.47, 2.31 + v)
      assert.equal(w.walkY(x, 0, z, 0.015), undefined, 'city stop ' + p.number)
    }
  }
  assert.equal(w.walkY(46.5, 56, 119.590563), undefined, 'curved southeast cladding')
})

test('The last tread reserves the same fixed handrail clearance as the lower landing', () => {
  for (const r of w.ramps.filter((r) => !r.moving))
    for (const d of [-1, 1]) {
      const q = rampPoint(r, r.length * 0.4, d * (r.w - 0.331))
      assert.equal(w.walkY(q.x, q.y, q.z), undefined, JSON.stringify([r.from, d]))
      const inboard = rampPoint(r, r.length * 0.4, d * (r.w - 0.364))
      assert.ok(Math.abs(w.walkY(inboard.x, inboard.y, inboard.z) - inboard.y) < 0.001)
    }
})

test('The projecting entrance frames are solid even beyond the surveyed wall line', () => {
  for (const [x, z] of [
    [-136.127, 219.22122],
    [-295.3452, 168.3923], // ENT west of the recessed bus frontage
    [-256.9476, 162.25353], // left and right waiting room sidelights
    [-254.58176, 161.99377],
    [77.68507, 417.89127],
    [12.80347, 477.53178],
  ]) {
    assert.equal(w.walkY(x, 0, z), undefined, [x, z].join())
  }
})

test('The former street jamb is inside the open HERBIS bus concourse', () => {
  assert.equal(w.walkY(-246.84223, 0, 158.16914, 0.59), 0)
})

test('The champagne cladding of the north bank leaves full headroom beneath the first passable tread', async () => {
  const { Scene, Raycaster } = await import('three')
  const { station } = await import('../../../src/stations/osaka/station/station.ts')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new Scene(),
    building = station(scene),
    stairs = transport(scene)
  scene.updateMatrixWorld(true)
  let seen = 0
  for (const r of w.ramps.filter((r) => r.to.z === -82.4 || r.to.z === -70)) {
    // Keep all five samples inside the player clearance even under a single belt.
    const span = Math.min(0.7 * r.w, r.w - railMargin(r) - 0.31)
    for (const s of [-1, -0.73, 0, 0.73, 1]) {
      const q = rampPoint(r, ((underpassHeight + 0.001) * r.length) / (r.to.y - r.from.y), s * span)
      q.y = r.from.y
      if (w.walkY(q.x, q.y, q.z) !== q.y) continue
      seen++
      building(0, q)
      stairs(0, q)
      const meshes = []
      scene.traverseVisible((o) => {
        if (o.isMesh) meshes.push(o)
      })
      const ray = new Raycaster(new Vector3(q.x, q.y + 0.4, q.z), new Vector3(0, 1, 0), 0, 1.517)
      const hit = ray.intersectObjects(meshes, false)[0]
      assert.ok(!hit, JSON.stringify([r.from, s, hit?.point]))
    }
  }
  assert.equal(seen, 25)
})
