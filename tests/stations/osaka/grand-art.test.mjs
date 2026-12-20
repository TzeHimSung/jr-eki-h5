import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3, Box3 } from 'three'
import { grand, northWing, southWing, grandRows } from '../../../src/stations/osaka/districts/umekita/grandLayout.ts'
import { localPoint } from '../../../src/core/world.ts'
const stub = new Proxy({}, { get: () => () => stub })
globalThis.document = { createElement: () => ({ getContext: () => stub }) }
const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
const scene = new Scene()
const tick = grandFront(scene)
scene.updateMatrixWorld(true)
function ray(x, y, z, dx, dy, dz, d) {
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize(), 0, d).intersectObject(scene)
}
test('The seven tiers leave the Knowledge Plaza void open and roofed', () => {
  // Cast just clear of the 12.8 m GRAND WISH CHRISTMAS 2026 Evergreen Forest Tree at (-8, -95)
  const [x, z] = grand.at(northWing).point(-8, -89)
  const hits = ray(x, 1.72, z, 0, 1, 0, 48)
  assert.ok(hits[0] && hits[0].distance > 14 && hits.at(-1).distance > 27)
  const atrium = scene.getObjectByName('Knowledge Plaza')
  assert.ok(atriaSize(atrium) > 28)
  function atriaSize(g) {
    return new Box3().setFromObject(g).getSize(new Vector3()).y
  }
})
test('The inclined corridor is clear between the two sets of doors', () => {
  for (const [x, z, X, Z, y] of [
    [4.7, -116, 4.7, -161, 6],
    [4.7, -162, 42.2, -265, 6],
    [42.2, -265.7, 60.3, -309.6, 6],
  ]) {
    const hit = ray(x, y + 1.54, z, X - x, 0, Z - z, Math.hypot(X - x, Z - z))[0]
    assert.ok(!hit, JSON.stringify(hit?.point))
  }
  for (const r of grand.ramps) {
    const p = r.from,
      dx = r.to.x - p.x,
      dz = r.to.z - p.z
    assert.ok(!ray(p.x, p.y + 1.58, p.z, dx, 6, dz, Math.hypot(dx, 6, dz)).length, JSON.stringify(r.from))
  }
})
test('Retail casework and stock sit behind the measured west and east glazing lines', () => {
  for (const s of grandRows.filter((r) => r.site === southWing && r.y === 6).slice(0, 4)) {
    const { site, x, y, z, yaw } = s
    const origin = grand.at(site).point(x, z)
    const layers = new Set()
    for (let u = -s.length / 2 + 0.37; u < s.length / 2; u += 0.51) {
      const a = site.yaw + yaw
      const [X, Z] = localPoint(...origin, a, u, 1.2)
      for (const h of ray(X, y + 1.25, Z, -Math.sin(a), 0, -Math.cos(a), 4.2)) {
        if (h.object.material.transparent && h.distance < 1.6) layers.add('glass')
        if (h.object.userData.drawDistance === 36 && h.distance > 1.38 && h.distance < 3.78)
          layers.add('goods')
        if (!h.object.material.transparent && h.distance > 3.4) layers.add('back')
      }
    }
    assert.deepEqual(layers, new Set(['glass', 'goods', 'back']), s.stores[0][0])
  }
  tick({ x: 0, y: -6, z: -120 })
  let visible = 0
  scene.traverseVisible((o) => {
    if (o.isMesh) visible++
  })
  assert.equal(visible, 0)
})
test('Apple front axis stays clear of the bridge mast and MUJI fits below the north slab', () => {
  const [x, z] = grand.at(southWing).point(17.8, 14)
  assert.equal(ray(x, 7.45, z, Math.sin(southWing.yaw), 0, Math.cos(southWing.yaw), 4.2).length, 0)
  const [X, Z] = grand.at(northWing).point(-5.5, -25.8)
  assert.equal(ray(X, 6.03, Z, 0, 1, 0, 5.18).length, 0)
})
test('The two openings of Grand Front South share a clear corner', () => {
  const [x, z] = grand.at(southWing).point(-5.8, 10.5)
  for (const sign of [-1, 1]) {
    const hits = ray(x + sign * 0.7, 7.41, z, -sign, 0, 0, 1.4)
    assert.equal(hits.length, 0, JSON.stringify(hits[0]?.point))
  }
})
