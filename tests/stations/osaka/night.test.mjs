import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { light } = await import('../../../src/stations/osaka/station/environment.ts')
test('A walking camera keeps the light grid aligned to shadow texels in both effects modes', () => {
  const scene = new T.Scene()
  const display = { width: 2560, height: 1440, fast: false }
  const update = light(scene, display)
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow)
  for (const fast of [true, false]) {
    display.fast = fast
    for (const x of [1.012, 1.039, 1.103]) {
      update(0, { x, y: 0, z: 2.317 })
      scene.updateMatrixWorld(true)
      sun.shadow.updateMatrices(sun)
      const origin = new T.Vector3().applyMatrix4(sun.shadow.matrix)
      for (const n of [origin.x, origin.y]) {
        const texel = n * sun.shadow.mapSize.x
        assert.ok(Math.abs(texel - Math.round(texel)) < 1e-6)
      }
    }
  }
})
test('Winter lighting at 18:18 uses local lamps and brighter indoor bounce, not daylight', () => {
  const scene = new T.Scene()
  const update = light(scene)
  const hemi = scene.children.find((o) => o.isHemisphereLight)
  update(2, { x: -166, y: 0, z: -232 })
  const outside = hemi.intensity
  assert.ok(outside < 1, 'winter sky should not flood the streets')
  assert.ok(scene.fog.color.b < 0.16)
  const lights = scene.children.filter((o) => o.isPointLight)
  assert.ok(lights.length > 0 && lights.length <= 6)
  update(6, { x: 1, y: 0, z: 2 })
  assert.ok(hemi.intensity > outside * 1.38)
  assert.ok(lights.some((l) => l.intensity > 2 && l.position.distanceTo(new T.Vector3(1, 1, 2)) < 10))
  update(6.12, { x: -193, y: -12, z: -162 })
  assert.ok(lights.every((l) => l.position.y < 0 || !l.intensity))
  for (const [i, [x, y, z]] of [
    [339, 0, -92],
    [264, 0, 77],
    [382, 6, -201],
    [490, 0, -269],
  ].entries()) {
    update(7 + i * 3, { x: -166, y: 0, z: -232 })
    update(9 + i * 3, { x, y, z })
    assert.ok(hemi.intensity > outside * 1.38, 'enclosed gallery ' + x)
  }
})

test('Local ceiling lights never sit inside a tread on a rising escalator', async () => {
  const { ramps } = await import('../../../src/stations/osaka/layout.ts')
  const { onRamp, rampY, rampPoint } = await import('../../../src/core/world.ts')
  const scene = new T.Scene()
  const update = light(scene)
  const lamps = scene.children.filter((o) => o.isPointLight)
  let t = 0,
    inside = 0
  for (const r of ramps.filter((r) => r.moving)) {
    for (let s = 0; s < r.length; s += 0.412) {
      const q = rampPoint(r, s, r.w * 0.73)
      update((t += 0.13), q)
      for (const lamp of lamps) {
        const { x, y, z } = lamp.position
        if (!onRamp(r, x, z)) continue
        const distance = Math.abs(y - rampY(r, x, z))
        if (distance < 0.59) {
          inside++
          assert.ok(lamp.intensity < 0.01, 'Tread glare ' + [x, y, z, lamp.intensity].join())
        }
      }
    }
  }
  assert.ok(inside > 9)
})
