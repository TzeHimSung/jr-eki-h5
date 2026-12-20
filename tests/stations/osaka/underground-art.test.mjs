import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Raycaster, Vector3 } from 'three'
import { stations, underground, foodStands } from '../../../src/stations/osaka/districts/underground/undergroundLayout.ts'
import { places } from '../../../src/stations/osaka/world.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { arcades } = await import('../../../src/stations/osaka/districts/underground/underground.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { ramps } = await import('../../../src/stations/osaka/layout.ts')
const scene = new Scene()
const update = arcades(scene)
scene.updateMatrixWorld(true)
const get = (name) => scene.getObjectByName(name)
test('The Water Tree has a sculptural trunk, spreading metal canopy and animated light pool, not a fountain', () => {
  const tree = get('Water Tree')
  assert.ok(tree)
  const box = new Box3().setFromObject(tree)
  assert.ok(box.min.x < 443 && box.max.x > 455 && box.min.y <= -5.9 && box.max.y > -2.2)
  const p = places.find((a) => a.id === 'izumi')
  update(12, p)
  const pool = get('Izumi light pool')
  const t = pool.material.uniforms.time.value
  update(16, p)
  assert.ok(pool.material.uniforms.time.value > t)
  const hits = new Raycaster(new Vector3(445, -4.3, 319), new Vector3(1, 0, 0), 0, 5).intersectObject(tree)
  assert.ok(hits.length)
})
test('Metro and railway public concourses have unique entrance assemblies', () => {
  for (const s of stations) {
    const g = get(s.code + ' ' + s.exit)
    assert.ok(g, s.code)
    const size = new Box3().setFromObject(g).getSize(new Vector3())
    assert.ok(Math.max(size.x, size.z) > 12 && size.y > 3)
  }
})
test('Food counters and underground ornaments occupy the collision volumes, not the stairs', () => {
  assert.ok(get('Diamor rotunda'))
  assert.ok(get('Garden Avenue'))
  assert.ok(get('NOMOKA'))
  for (const [x, z] of foodStands) {
    const hit = new Raycaster(new Vector3(x, -3.7, z), new Vector3(0, -1, 0), 0, 1.8).intersectObject(scene)
    assert.ok(hit.length, 'empty food counter ' + x + ',' + z)
  }
  for (const r of ramps.filter((r) => r.from.y === -6 && r.to.y === 0)) {
    const dir = new Vector3(r.to.x - r.from.x, r.to.y - r.from.y, r.to.z - r.from.z)
    const length = dir.length()
    const hit = new Raycaster(
      new Vector3(r.from.x, r.from.y + 1.57, r.from.z),
      dir.normalize(),
      0,
      length,
    ).intersectObject(scene)[0]
    assert.ok(!hit, JSON.stringify([r.from, r.to, hit?.point]))
  }
})
test('Retail batches never draw a different underground district across the city', () => {
  const n = () => {
    let count = 0
    scene.traverseVisible((m) => {
      if (m.isMesh) count++
    })
    return count
  }
  update(
    20,
    places.find((a) => a.id === 'izumi'),
  )
  assert.ok(n() > 10 && n() < 245, n())
  update(
    21,
    places.find((a) => a.id === 'skyBuilding'),
  )
  assert.equal(n(), 0)
})
test('Ceilings and edge protection have cutouts above every public stairway', () => {
  const shell = new Scene()
  wayfinding(shell)
  shell.updateMatrixWorld(true)
  for (const r of ramps.filter((a) => a.from.y === -6 && a.to.y === 0)) {
    const dir = new Vector3(r.to.x - r.from.x, r.to.y - r.from.y, r.to.z - r.from.z)
    const length = dir.length()
    const hit = new Raycaster(
      new Vector3(r.from.x, r.from.y + 1.57, r.from.z),
      dir.normalize(),
      0,
      length,
    ).intersectObject(shell)[0]
    assert.ok(!hit, JSON.stringify([r.from, r.to, hit?.point]))
  }
})
test('Exposed edges of public B1 galleries end at a wall', () => {
  const shell = new Scene()
  wayfinding(shell)
  shell.updateMatrixWorld(true)
  for (const [x, z, dx] of [
    [157, 208, 1],
    [124, 280, -1],
    [8, 218, 1],
  ]) {
    const hit = new Raycaster(new Vector3(x, -4.43, z), new Vector3(dx, 0, 0), 0, 5.3).intersectObject(shell)
    assert.ok(hit.length, x + ',' + z)
  }
})
