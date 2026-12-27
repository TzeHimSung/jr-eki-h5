import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Raycaster, Vector3 } from 'three'
import { crossingShops } from '../../../src/stations/osaka/station/jrCrossingLayout.ts'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const scene = new Group()
const { jrCrossing } = await import('../../../src/stations/osaka/station/jrCrossing.ts')
jrCrossing(scene)
scene.updateMatrixWorld(true)

test('Both sides of the paid M2 crossing show readable, outward-facing fascia and stocked counters', () => {
  for (const word of ['A-1 BAKERY', 'Heart-in', '麺亭しおつる', 'おにぎり家一粒', 'BAGEL & BAGEL', 'miniらぽPLUS+'])
    assert.ok(words.has(word), word)
  for (const { name, x0, x1, side, y } of crossingShops) {
    const hits = (h) => new Raycaster(new Vector3((x0 + x1) / 2, y + h, 11.6), new Vector3(0, 0, -side), 0, 3)
      .intersectObject(scene, true).filter((i) => !i.object.material.transparent)
    assert.ok(hits(2.2)[0]?.object.material.map?.isCanvasTexture, name)
    assert.ok(hits(0.88).some((i) => i.distance < 2.6), name)
  }
})

test('All display geometry stays inside the six bays, with a shared print atlas and bounded submissions', () => {
  const m = new Matrix4(), p = new Vector3(), atlases = new Set()
  let draws = 0, triangles = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    draws++
    if (o.material.alphaTest > 0) atlases.add(o.material.map)
    const geo = o.geometry, points = geo.attributes.position
    triangles += ((geo.index?.count ?? points.count) / 3) * o.count
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      for (let k = 0; k < points.count; k++) {
        p.fromBufferAttribute(points, k).applyMatrix4(m)
        if (!crossingShops.some((s) => p.x >= s.x0 && p.x <= s.x1 && p.y >= s.y &&
            p.y <= s.y + 2.415 && p.z >= s.z0 && p.z <= s.z1))
          assert.fail('Outside M2 shop: ' + p.toArray())
      }
    }
  })
  assert.equal(atlases.size, 1)
  assert.ok(draws < 60 && triangles < 140000, JSON.stringify({ draws, triangles }))
})
