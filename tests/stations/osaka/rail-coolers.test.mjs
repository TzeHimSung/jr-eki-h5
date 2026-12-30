import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { createGpuCarBatches } from '../../../src/kit/rail/motion.ts'
import { railCoolers } from '../../../src/stations/osaka/rail/railCoolers.ts'

// Geometry users can import the roof equipment without creating a DOM.
globalThis.document = {
  createElement() {
    const rings = new Set(),
      vents = [],
      ink = []
    const ctx = new Proxy(
      {
        arc(x, y, r) {
          if (r > 12) rings.add(r)
        },
        fillRect(x, y, w, h) {
          if (w >= 5 && w <= 20 && h >= 5 && h <= 12) vents.push([w, h])
        },
        fillText: (s) => ink.push(s),
      },
      { get: (o, k) => o[k] ?? (() => ctx) },
    )
    return { rings, vents, ink, getContext: () => ctx }
  },
}
const { Batch, resetArt, restoreModuleCanvases } = await import('../../../src/core/art.ts')
const models = [701, 702, 703, 704, 705, 708]
function roof(model, ...centres) {
  const group = new T.Group()
  const b = new Batch(group)
  for (const x of centres) railCoolers(b, x, model)
  assert.equal(group.children.length, 0, 'the moving body owns all instances')
  b.finish()
  return group
}

test('WAU704 spans the centre; distributed units stay clear of the collector and roof shoulders', () => {
  const x = -70
  for (const model of models) {
    const group = roof(model, x)
    const boxes = []
    for (const mesh of group.children) {
      assert.ok(mesh.isInstancedMesh)
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; i++) {
        const m = new T.Matrix4()
        mesh.getMatrixAt(i, m)
        boxes.push(mesh.geometry.boundingBox.clone().applyMatrix4(m))
      }
    }
    boxes.sort((a, b) => a.min.x - b.min.x)
    const central = model === 704
    assert.equal(boxes.length, central ? 1 : 2)
    for (const [i, { min, max }] of boxes.entries()) {
      const length = max.x - min.x
      assert.ok(central ? length >= 6.7 && length <= 7.8 : length >= 3.2 && length <= 3.85)
      assert.ok(min.x >= x - 5.52 && max.x <= x + 5.52)
      if (central) assert.ok(Math.abs((min.x + max.x) / 2 - x) < 0.001)
      else assert.ok(i ? min.x > x + 1.5 : max.x < x - 1.5)
      assert.ok(min.z >= -1.035 && max.z <= 1.035 && max.z - min.z > 1.7)
      assert.ok(Math.abs(min.y - 2.7795) < 0.001 && max.y > 3.1 && max.y <= 3.21)
    }
  }
})

test('Bevels, fan guards and side grilles face outward and sample distinct atlas panels', () => {
  for (const model of models) {
    const group = roof(model, 0)
    const x = model === 704 ? 0.1 : 3.5
    function hit(y, z, dy, dz) {
      const ray = new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, dy, dz))
      return ray.intersectObject(group)[0]
    }
    const top = hit(4, 0, -1, 0)
    assert.ok(top?.face.normal.y > 0.99)
    for (const d of [-1, 1]) {
      const side = hit(2.95, d * 2, 0, -d)
      const matrix = new T.Matrix4()
      side.object.getMatrixAt(side.instanceId, matrix)
      assert.ok(side.face.normal.transformDirection(matrix).z * d > 0.8)
      assert.ok(top.uv.distanceTo(side.uv) > 0.05)
      const shoulder = hit(4, 0.8 * d, -1, 0)
      assert.ok(shoulder.point.y < top.point.y - 0.04 && shoulder.face.normal.y > 0.8)
      const end = new T.Raycaster(new T.Vector3(6 * d, 2.95, 0), new T.Vector3(-d, 0, 0))
      assert.ok(end.intersectObject(group)[0]?.distance < (model === 704 ? 2.7 : 1))
    }
    const { uv } = top.object.geometry.attributes
    assert.ok(uv.array.every((u) => u >= 0 && u <= 1))
    const { map } = top.object.material
    assert.ok(map.isCanvasTexture && map.colorSpace === T.SRGBColorSpace)
    assert.ok(map.image.rings.size >= 6 && map.image.vents.length >= 100)
    assert.deepEqual(map.image.ink, [])
  }
})

test('Both fan rims rise above the screen towards the middle of each car', () => {
  for (const model of models) {
    const group = roof(model, 0)
    const ray = new T.Raycaster()
    for (const d of [-1, 1]) {
      function height(z) {
        const x = d * (model === 704 ? 0.82 : 2.6)
        ray.set(new T.Vector3(x, 4, z), new T.Vector3(0, -1, 0))
        return ray.intersectObject(group)[0].point.y
      }
      const screen = height(0)
      for (const sign of [-1, 1]) {
        const rim = [0.35, 0.36, 0.37, 0.38].map((z) => height(sign * z))
        assert.ok(Math.max(...rim) > screen + 0.008)
      }
    }
  }
})

test('Consists reuse geometry and a single station-wide finish within the moving train budget', () => {
  const finishes = new Set()
  for (const model of models) {
    const one = roof(model, 0)
    const train = roof(model, -30, -10, 10, 30)
    assert.equal(train.children.length, 1)
    const [mesh] = train.children
    assert.equal(mesh.geometry, one.children[0].geometry)
    finishes.add(mesh.material)
    finishes.add(one.children[0].material)
    const triangles = (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3
    assert.ok(mesh.count === 4 * one.children[0].count && mesh.count * triangles < 4 * 400)
  }
  assert.equal(finishes.size, 1)
  const [{ map }] = finishes
  assert.ok(map.image.width * map.image.height <= 2048 * 1024)
})

test('Fallback visits recreate the shared cooler atlas after scene disposal', () => {
  const renderer = { dispose() {}, forceContextLoss() {} }
  for (let visit = 0; visit < 3; visit++) {
    restoreModuleCanvases()
    const scene = new T.Scene()
    const bind = createGpuCarBatches(models.length)
    for (const model of models) {
      const group = roof(model, 0)
      bind(group, 1)
      scene.add(group)
    }
    const maps = new Set(scene.children.map((group) => group.children[0].material.map))
    assert.equal(maps.size, 1)
    const [{ image }] = maps
    assert.deepEqual([image.width, image.height], [2048, 1024], 'visit ' + (visit + 1))
    assert.ok(image.rings.size >= 6 && image.vents.length >= 100)
    disposeScene(scene, renderer)
    resetArt()
    assert.deepEqual([image.width, image.height], [0, 0])
  }
})
