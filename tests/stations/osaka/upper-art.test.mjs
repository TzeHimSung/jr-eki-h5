import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Vector3, Raycaster } from 'three'
import { rampPoint, beltCenter } from '../../../src/core/world.ts'
import { northRoof } from '../../../src/stations/osaka/districts/north/northRoofLayout.ts'
import { ramps } from '../../../src/stations/osaka/world.ts'
import { lucua } from '../../../src/stations/osaka/districts/north/lucuaLayout.ts'
const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const scene = new Scene()
station(scene)
const showRail = transport(scene)
scene.updateMatrixWorld(true)
const trace = (scene, a, b) => {
  const start = new Vector3(...a),
    v = new Vector3(...b).sub(start),
    length = v.length()
  const meshes = []
  scene.traverseVisible((o) => {
    if (o.isMesh) meshes.push(o)
  })
  return new Raycaster(start, v.normalize(), 0, length).intersectObjects(meshes, false)[0]
}
test('The north Toki Plaza rail is interrupted at both apron arms, not at the oval', () => {
  for (const d of [-1, 1]) {
    for (const u of [12.11, 13.69, 15.99, 17.3]) {
      const panel = trace(scene, [u * d, 18.88, -39.4], [u * d, 18.88, -44])
      assert.ok(!panel, JSON.stringify(panel?.point))
    }
    assert.ok(trace(scene, [7.6 * d, 18.83, -39.4], [7.6 * d, 18.83, -44]))
  }
})
test('The paired belts north of JR include North Gate, both LUCUA banks and the M16 east atrium', () => {
  const paired = scene.children.filter((g) => g.name === 'Paired escalators' && g.position.z < 0)
  const banks = ramps.filter((r) => r.paired && r.from.z < 0)
  for (const r of [...northRoof.ramps, ...lucua.ramps]) assert.ok(banks.includes(r))
  assert.equal(paired.length, banks.length)
  for (const r of banks) {
    assert.ok(paired.some((g) => g.position.distanceTo(r.from) < 0.001))
    for (const dir of [-1, 1])
      for (const h of [0.56, 1.56, 1.97]) {
        const eyes = (t) => {
          const p = rampPoint(r, t, beltCenter(r, dir))
          return [p.x, Math.max(r.from.y, Math.min(r.to.y, p.y)) + h, p.z]
        }
        for (const [a, b] of [
          [-0.95, 0],
          [0, r.length],
          [r.length, r.length + 0.95],
        ]) {
          // Exercise the scene as seen on this flight, not train beds
          // culled by the solid mezzanine ceiling one storey below.
          const [x, eye, z] = eyes((a + b) / 2)
          showRail(0, { x, y: eye - h, z })
          scene.updateMatrixWorld(true)
          const hit = trace(scene, eyes(a), eyes(b))
          assert.ok(!hit, JSON.stringify([r.from, h, hit?.point]))
        }
      }
  }
})
test('The 7F return bends around the lift, with an open entrance to each shopping wing', () => {
  for (const [x, z, X, Z] of [
    [-22, -73.65, -30, -73.65],
    [-23, -71.9, -29, -71.9],
    [10, -68.16, 29, -68.16],
    [10, -73.77, 10, -66.72],
  ]) {
    const hit = trace(scene, [x, 27.22, z], [X, 27.22, Z])
    assert.ok(!hit, JSON.stringify(hit?.point))
  }
})
test('The roof terraces have stonework, a timber pergola and real glass edges, not a route into the closed farm', async () => {
  const { upperDistrict } = await import('../../../src/stations/osaka/districts/north/northRoof.ts')
  const { places } = await import('../../../src/stations/osaka/world.ts')
  const shell = new Scene()
  const tick = upperDistrict(shell)
  const wind = shell.getObjectByName('Wind Plaza')
  const garden = shell.getObjectByName('Yawaragi Garden')
  shell.updateMatrixWorld(true)
  assert.ok(wind && garden)
  const stop = (id) => places.find((p) => p.id === id)
  tick(0, stop('kaze'))
  assert.ok(wind.visible && garden.visible)
  for (const [x, y, z] of [
    [-71, 45, -116.45],
    [0, 39, -114.71],
    [-24, 45, -102.15],
  ]) {
    const hit = trace(shell, [x, y + 1.15, z + 0.8], [x, y + 1.15, z - 0.45])
    assert.ok(hit?.object.material.transparent, JSON.stringify([x, y, z]))
  }
  assert.ok(trace(shell, [-83.7, 46, -103], [-87, 46, -103]), 'farm opening closed')
  assert.ok(trace(wind, [-74.35, 46.8, -112.73], [-74.35, 49.8, -112.73]), 'pergola roof')
  const vane = shell.getObjectByName('Wind vane')
  const before = vane.rotation.y
  tick(8, stop('kaze'))
  assert.notEqual(before, vane.rotation.y)
  tick(12, stop('mixJuice'))
  assert.ok(!wind.visible && !garden.visible)
})
test('Restaurant menus, three-dimensional display dishes and hosting desks remain inside their leases', async () => {
  const { restaurants } = await import('../../../src/stations/osaka/districts/north/northDiningLayout.ts')
  const { diningBays } = await import('../../../src/stations/osaka/districts/north/northDining.ts')
  const { localPoint } = await import('../../../src/core/world.ts')
  const hall = new Scene()
  diningBays(hall)
  hall.updateMatrixWorld(true)
  for (const { x, z, yaw, name, width } of restaurants) {
    const p = (u, d, h) => {
      const [X, Z] = localPoint(x, z, yaw, u, d)
      return [X, 39 + h, Z]
    }
    for (const u of [-0.142, 0.24]) {
      const hit = trace(hall, p(width * u, 1.03, 0.87), p(width * u, -1.37, 0.87))
      assert.ok(hit, name + ' missing counter')
    }
    const hit = trace(hall, p(0, 1, 3.22), p(0, -1, 3.22))
    assert.ok(hit?.object.material.map, name + ' sign')
    for (const h of [0.55, 1.61])
      assert.ok(!trace(hall, p(-width * 0.31, 0.45, h), p(width * 0.31, 0.45, h)), name + ' passage')
    for (const d of [-0.22, 0, 0.22])
      assert.ok(
        !trace(hall, p(-width * 0.142 + d, -1.62, 0.065), p(-width * 0.142 + d, -1.62, 1.846)),
        name + ' staff',
      )
  }
})
test('The office core follows the long north-south PLATEAU footprint outside the terrace, with a recessed truss level', async () => {
  const { northElevation } = await import('../../../src/stations/osaka/station/northElevation.ts')
  const outside = new Scene()
  northElevation(outside)
  outside.updateMatrixWorld(true)
  const office = outside.getObjectByName('North Gate office')
  assert.ok(office)
  const box = new Box3().setFromObject(office)
  assert.ok(box.min.x < -123 && box.max.x < -85.1 && box.max.x > -87)
  assert.ok(box.min.z < -111.7 && box.max.z > -54.18)
  assert.ok(box.max.y >= 153 && box.max.y < 154)
  const amount = trace(office, [-48, 95, -78], [-126, 95, -78])
  assert.ok(amount && amount.point.x < -85)
  assert.ok(!trace(office, [-107, 63, -123], [-107, 63, -104.1]))
  const screen = trace(outside, [-75, 24, -133], [-75, 24, -103])
  assert.ok(screen && Math.abs(screen.point.z + 116.5) < 0.92)
  assert.ok(!trace(outside, [4.7, 7.78, -124], [4.7, 7.78, -102]), 'arrival apron is open under the frame')
})
