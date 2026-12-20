import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3 } from 'three'
import { arcade, east } from '../../../src/stations/osaka/districts/east/eastLayout.ts'
import { foodPlan, foodPiers, entries } from '../../../src/stations/osaka/districts/east/depachikaLayout.ts'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { places } from '../../../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { point } = east.at(arcade)
const at = (u, v, h) => {
  const [x, z] = point(u, v)
  return new Vector3(x, h - 6, z)
}
test('The escalator above stays visible through each open shaft, not the sky behind it', async () => {
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const { flagshipDistrict } = await import('../../../src/stations/osaka/districts/south/flagship.ts')
  const scene = new Scene(),
    vehicles = transport(scene),
    hankyu = flagshipDistrict(scene)
  scene.updateMatrixWorld(true)
  for (const r of foodPlan.ramps.filter((r) => r.from.y === -6)) {
    const p = rampPoint(r, -3)
    p.y = -6
    vehicles(0, p)
    hankyu(p)
    const q = rampPoint(r, r.length * 0.46)
    const ray = new Raycaster(new Vector3(q.x, q.y + 1.5, q.z), new Vector3(0, 1, 0), 0, 5)
    const hits = ray.intersectObjects(scene.children.filter((o) => o.visible))
    assert.ok(
      hits.some((h) => Math.abs(h.point.y - q.y - 5.5) < 0.25),
      JSON.stringify(q),
    )
    assert.ok(scene.getObjectByName('Hankyu retail facade').visible)
    assert.ok(scene.getObjectByName('Umeda 1F').visible)
  }
})
function cast(scene, a, b) {
  const d = b.clone().sub(a),
    length = d.length()
  return new Raycaster(a, d.normalize(), 0, length).intersectObject(scene)[0]
}
test('Hankyu food hall has two-sided numbered lintels, lit piers and a clear view through the five entrances', async () => {
  const { depachika } = await import('../../../src/stations/osaka/districts/east/depachika.ts')
  const scene = new Scene(),
    tick = depachika(scene)
  tick(places.find((p) => p.id === 'hankyuFood'))
  scene.updateMatrixWorld(true)
  for (const { x, z, yaw, number } of entries) {
    const here = (d, h) => at(...localPoint(x, z, yaw, 0, d), h)
    for (const side of [-1, 1]) {
      const hit = cast(scene, here(1.93 * side, 3.15), here(0, 3.15))
      assert.ok(hit?.object.material.map, 'Entry ' + number)
      for (const h of [0.63, 1.7, 2.04])
        assert.equal(cast(scene, here(2.33 * side, h), here(-2.33 * side, h)), undefined, 'entry ' + number)
    }
  }
  for (const [x, z] of foodPiers) assert.ok(cast(scene, at(x + 1, z, 1.46), at(x, z, 1.46)))
  for (const r of foodPlan.ramps) {
    for (const d of [-1, 1]) {
      const a = rampPoint(r, r.length * 0.42, (r.w - 0.24) * d)
      const b = rampPoint(r, r.length * 0.42, (r.w + 0.47) * d)
      assert.ok(
        cast(scene, new Vector3(a.x, -1.07, a.z), new Vector3(b.x, -1.07, b.z)),
        'unlined ceiling edge',
      )
    }
    for (const d of [-0.75, 0, 0.75]) {
      const a = rampPoint(r, 0, r.w * d),
        b = rampPoint(r, r.length, r.w * d)
      const up = (p, h) => new Vector3(p.x, p.y + h, p.z)
      for (const h of [0.66, 1.64, 1.91])
        assert.ok(!cast(scene, up(a, h), up(b, h)), JSON.stringify([r.from, d, h]))
    }
  }
  const layer = scene.getObjectByName('Hankyu food hall B1')
  assert.ok(layer.visible)
  tick({ x: 205, y: 6, z: 116 })
  assert.equal(layer.visible, false)
})
