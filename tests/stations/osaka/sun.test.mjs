import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Raycaster, Scene, Vector3 } from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { landing } from '../../../src/core/lift.ts'
import * as sun from '../../../src/stations/osaka/districts/south/sunLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const point = (id) => w.places.find((p) => p.id === id)

test('LUCUA South uses the operating dining floor rosters including the unfinished units on 14F', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  const { lower, upper, unoccupied } = sun
  assert.equal(lower.restaurants.length, 11)
  assert.equal(upper.restaurants.length, 17)
  assert.ok(unoccupied.length >= 3)
  for (const s of unoccupied) assert.equal(w.walkY(s.x, 56, s.z), undefined)
  for (const [list, y, expected] of [
    [lower, 56, ['築地寿司清', '青冥', '与太呂']],
    [upper, 65, ['中国料理ロドス', '大阪竹葉亭', 'PIER30GRILL']],
  ]) {
    for (const name of expected)
      assert.ok(
        list.restaurants.some((r) => r.name === name),
        name,
      )
    for (const r of list.restaurants) {
      const { x, z, yaw, name } = r
      const [a, b] = localPoint(x, z, yaw, 0, -1.34)
      assert.equal(w.walkY(a, y, b), undefined, name)
      const [X, Z] = localPoint(x, z, yaw, 0, 1.29)
      assert.equal(w.walkY(X, y, Z, 0.36), y, name + ' entrance')
      const path = guide(landing(sun.southExpress, y))({ x: X, y, z: Z })
      assert.ok(path.length && path.every((p) => p.y === y), name)
    }
  }
})

test('The public rooftop steps cover the central lower patio, curved east deck and west deck above it', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  const plaza = point('sunPlaza')
  for (const [id, y] of [
    ['sunPlaza', 60],
    ['sunEast', 65],
    ['sunWest', 70],
    ['capsules', 60],
  ]) {
    const p = point(id)
    assert.equal(p?.y, y, id)
    assert.equal(w.walkY(p.x, p.y, p.z), p.y, id)
    for (const d of [1, -1]) {
      const path = d === 1 ? guide(p)(plaza) : guide(plaza)(p)
      assert.ok(path.length && path.every((q) => q.y >= 60), id)
    }
  }
  assert.ok(point('sunEast').x > 20 && point('sunWest').x < -31)
  assert.equal(w.walkY(-15.2, 60, 82.6), undefined, 'no access to worksite')
  assert.equal(w.walkY(-25, 70, 113), undefined, 'plant block')
})

test('No floor cuts across a stair, no office slab covers the terrace and the illuminated clock is visible', async () => {
  const { southTerraces } = await import('../../../src/stations/osaka/districts/south/sun.ts')
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const { station } = await import('../../../src/stations/osaka/station/station.ts')
  const scene = new Scene()
  southGate(scene)
  station(scene)
  southTerraces(scene)
  scene.updateMatrixWorld(true)
  const meshes = []
  scene.traverse((o) => {
    if (o.isMesh) meshes.push(o)
  })
  const check = (origin, target) => {
    const a = new Vector3(...origin),
      delta = new Vector3(...target).sub(a),
      len = delta.length()
    return new Raycaster(a, delta.normalize(), 0, len).intersectObjects(meshes, false)[0]
  }
  for (const r of sun.sunDecks.ramps)
    for (const lane of r.moving ? [-0.5, 0.5] : [-0.72, 0, 0.72]) {
      const a = rampPoint(r, 0, lane * r.w),
        b = rampPoint(r, r.length, lane * r.w)
      for (const h of [0.62, 1.57, 1.84]) {
        const hit = check([a.x, a.y + h, a.z], [b.x, b.y + h, b.z])
        assert.ok(!hit, JSON.stringify([r.from, lane, h, hit?.point]))
      }
    }
  const { x, y, z } = point('sunClock')
  const clock = sun.sunDial
  const sight = check([x, y + 1.58, z], [clock.x + 0.22, clock.y, clock.z])
  assert.ok(
    sight && sight.point.distanceTo(new Vector3(clock.x, clock.y, clock.z)) < 0.38,
    JSON.stringify(sight?.point),
  )
  for (const id of ['sunEast', 'sunWest', 'sunPlaza']) {
    const p = point(id)
    const hit = check([p.x, p.y + 1.6, p.z], [p.x, p.y + 41, p.z])
    assert.ok(!hit, JSON.stringify([id, hit?.point]))
  }
})

test('Glass barriers and deck furniture stop walking, while the terrace portals stay open', () => {
  const { screens, furniture } = sun
  assert.ok(furniture?.length >= 23)
  for (const { x, y, z } of furniture) assert.equal(w.walkY(x, y, z), undefined, 'terrace ' + [x, y, z])
  const doors = screens.filter((s) => s.finish === 'door')
  assert.ok(doors.length >= 3)
  for (const { x, y, z, yaw, finish } of screens) {
    if (finish === 'door') {
      for (const t of [-0.66, 0, 0.66]) {
        const [a, b] = localPoint(x, z, yaw, 0, t)
        assert.equal(w.walkY(a, y, b, 0.32), y, 'door ' + [x, y, z])
      }
    } else if (finish === 'glass' || finish === 'rail')
      assert.equal(w.walkY(x, y, z), undefined, 'edge ' + [x, y, z])
  }
  for (const p of ['sunClock', 'sunPlaza', 'southDining16', 'southDining14']) {
    const { x, y, z } = point(p)
    assert.equal(w.walkY(x, y, z, 0.47), y, p)
  }
})

test('South Gate cladding never comes through the floor even away from a navigation pin', async () => {
  const { visualProbe } = await import('../../../tools/clearance.mjs')
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const { southTerraces } = await import('../../../src/stations/osaka/districts/south/sun.ts')
  const { southLiftArt } = await import('../../../src/stations/osaka/lifts/southLiftArt.ts')
  const scene = new Scene()
  const gate = southGate(scene),
    roof = southTerraces(scene),
    lift = southLiftArt(scene)
  const { scan, hits } = visualProbe(scene, (p) => {
    gate(p)
    roof(0, p)
    lift(0, p)
  })
  for (const y of [56, 60, 65, 70]) {
    for (let x = -62; x < 59; x += 0.5)
      for (let z = 60; z < 120; z += 0.5) {
        if (w.walkY(x, y, z, 0.33) !== y) continue
        const p = { x, y, z }
        scan(p, p, 'public floor')
      }
  }
  assert.deepEqual([...hits.values()].slice(0, 15), [])
})

test('The round seating island and planted alcoves east of the 16F escalator are solid', () => {
  const { x, z, r } = sun.restSeat
  assert.equal(w.walkY(x, 65, z), undefined)
  for (let i = 0; i < 10; i++) {
    const u = Math.cos(i * 0.2 * Math.PI),
      v = Math.sin(i * 0.2 * Math.PI)
    assert.equal(w.walkY(x + u * (r + 0.96), 65, z + v * (r + 0.96), 0.35), 65)
    assert.equal(w.walkY(x + u * (r - 0.16), 65, z + v * (r - 0.16)), undefined)
  }
  assert.equal(w.walkY(50.82, 65, 81.22), undefined)
})

test('The southwest local bank has a 15F patio front, separate from the three express stops', () => {
  for (const y of [56, 60, 65]) {
    const bank = sun.stations.find((s) => s.y === y && s.type === 'lift' && s.x < -22 && s.z > 110)
    assert.ok(bank, 'southwest local bank ' + y)
    assert.equal(w.walkY(bank.x, y, bank.z), undefined)
    const [x, z] = localPoint(bank.x, bank.z, bank.yaw, 0, bank.d / 2 + 1.23)
    assert.equal(w.walkY(x, y, z, 0.33), y)
    if (y !== 60) {
      const info = sun.stations.find((s) => s.y === y && s.type === 'info' && s.x < -15 && s.z > 95)
      assert.ok(info)
      assert.equal(w.walkY(info.x, y, info.z), undefined)
    }
  }
  assert.deepEqual(sun.southExpress.levels, [0, 56, 65])
})

test('Both elevator lobbies and all six dining directories have readable fronts outside the walls', async () => {
  const { southTerraces } = await import('../../../src/stations/osaka/districts/south/sun.ts')
  const { southLiftArt } = await import('../../../src/stations/osaka/lifts/southLiftArt.ts')
  const scene = new Scene()
  const tick = southTerraces(scene),
    lift = southLiftArt(scene)
  scene.updateMatrixWorld(true)
  for (const [y, positions] of [
    [56, sun.lowerDirectories],
    [65, sun.upperDirectories],
  ]) {
    assert.equal(positions.length, 3)
    for (const [x, z, a] of positions) {
      const [px, pz] = localPoint(x, z, a, 0, 2.42)
      assert.equal(w.walkY(px, y, pz, 0.35), y, [px, y, pz].join())
      const p = { x: px, y, z: pz }
      tick(0, p)
      lift(0, p)
      const meshes = []
      scene.traverseVisible((o) => {
        if (o.isMesh) meshes.push(o)
      })
      for (const u of [-1.47, 0, 1.47]) {
        const [U, V] = localPoint(x, z, a, u, 2.42)
        const ray = new Raycaster(
          new Vector3(U, y + 1.714, V),
          new Vector3(-Math.sin(a), 0, -Math.cos(a)),
          0,
          2.48,
        )
        const hit = ray.intersectObjects(meshes, false)[0]
        assert.ok(
          hit?.object.material.map && Math.abs(hit.distance - 2.349) < 0.01,
          JSON.stringify([x, y, z, hit?.point]),
        )
      }
    }
  }
})

test('Opaque dining slabs cull the other restaurant floor without erasing landings or the exterior', async () => {
  const { southTerraces } = await import('../../../src/stations/osaka/districts/south/sun.ts')
  const scene = new Scene(),
    tick = southTerraces(scene)
  for (const y of [0, 56, 58.43, 60, 62.56, 65]) {
    tick(0, { x: 25, y, z: 77.7 })
    const visible = new Set()
    scene.traverseVisible((g) => {
      if (g.name) visible.add(g.name)
    })
    assert.ok(visible.has('LUCUA South 16F'), 'external cladding')
    for (const level of [56, 65]) {
      const found = [...visible].some((k) => k.startsWith('LUCUA Dining ' + level + ':'))
      assert.equal(found, Math.abs(y - level) < 5.25, JSON.stringify({ y, level, found }))
    }
    if (y === 0) {
      assert.ok(!visible.has('Sun Plaza planting 65'))
      assert.ok(!visible.has('South 15F machines'))
    }
  }
  tick(0, point('sunPlaza'))
  assert.ok(scene.getObjectByName('Sun Plaza planting 65')?.visible, 'trees at the top of the stairs')
})
