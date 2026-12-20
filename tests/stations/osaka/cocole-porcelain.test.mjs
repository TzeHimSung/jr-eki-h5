import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

// Keep the paint operations on the canvas that actually reached each mesh.
globalThis.document = {
  createElement() {
    const marks = []
    const ctx = new Proxy(
      {
        fill: () => marks.push(ctx.fillStyle),
        stroke: () => marks.push(ctx.strokeStyle),
        fillRect: () => marks.push(ctx.fillStyle),
        addColorStop: (_, color) => marks.push(color),
      },
      { get: (o, k) => o[k] ?? (() => ctx) },
    )
    return { marks, getContext: () => ctx }
  },
}
const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { porcelainBay, porcelainTable } = await import('../../../src/stations/osaka/districts/underground/cocolePorcelain.ts')

function fixture(emit) {
  const group = new T.Group()
  const b = new Shop(group)
  emit(b)
  assert.equal(group.children.length, 0, 'stock belongs to the room batch')
  b.compile()
  group.updateMatrixWorld(true)
  return group
}
const bays = Array.from({ length: 5 }, (_, i) => fixture((b) => porcelainBay(b, i)))
const table = fixture(porcelainTable)
const shop = fixture((b) => {
  for (let i = 0; i < 5; i++) porcelainBay(b.at({ x: i * 1.6, z: -2, yaw: 0 }), i)
  porcelainTable(b)
})
const frame = { x: 6.72, z: -3.41, yaw: 1.244 }
const angled = fixture((b) => porcelainBay(b.at(frame), 3))
delete globalThis.document

function ray(root, x, y, z, dx, dy, dz, far = 2) {
  return new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(dx, dy, dz), 0, far).intersectObject(root)[0]
}
function bounds(root, inverse = new T.Matrix4()) {
  const box = new T.Box3()
  const m = new T.Matrix4()
  const p = new T.Vector3()
  root.traverse((o) => {
    if (!o.isInstancedMesh) return
    const vertices = o.geometry.attributes.position
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld).premultiply(inverse)
      for (let j = 0; j < vertices.count; j++)
        box.expandByPoint(p.fromBufferAttribute(vertices, j).applyMatrix4(m))
    }
  })
  return box
}

test('oak arches, doors, fittings and displays stay inside their footprints, even after placement', () => {
  const inverse = new T.Matrix4().makeRotationY(frame.yaw).setPosition(frame.x, 0, frame.z).invert()
  for (const g of [...bays, angled]) {
    const box = bounds(g, g === angled ? inverse : undefined)
    const { min, max } = box
    assert.ok(Math.abs(min.y) < 1e-5 && max.y > 2.74 && max.y <= 2.814, JSON.stringify(box))
    assert.ok(min.x >= -0.794 && max.x <= 0.794 && min.z >= -0.524 && max.z <= 1e-5, JSON.stringify(box))
  }
  const { min, max } = bounds(table)
  assert.ok(Math.abs(min.y) < 1e-5 && max.y > 1.3 && max.y <= 1.451)
  assert.ok(min.x >= -1.18 && max.x <= 1.18 && min.z >= -0.605 && max.z <= 0.605)
})

test('the oak vault rises above both shoulders, with closed cupboards and headroom over four lit rows', () => {
  const b = bays[0]
  const crown = (x) => ray(b, x, 3, -0.18, 0, -1, 0)?.point.y
  for (const s of [-1, 1]) {
    assert.ok(crown(0) > crown(s * 0.65) + 0.15 && crown(s * 0.65) > 2.45)
    assert.ok(ray(b, s * 0.38, 0.39, 0.1, 0, 0, -1)?.point.z > -0.09)
  }
  for (const y of [1.025, 1.4, 1.775, 2.15]) {
    assert.ok(ray(b, 0.28, y + 0.044, -0.06, 0, -1, 0, 0.05))
    assert.ok(ray(b, 0.28, y - 0.078, -0.09, 0, 1, 0, 0.072)?.object.material.isMeshBasicMaterial)
    for (const g of bays) assert.equal(ray(g, -0.7, y - 0.057, -0.36, 1, 0, 0, 1.4), undefined)
  }
})

test('painted, dished plate faces lean towards the aisle; the five bays share a varied ceramic atlas', () => {
  const motifs = new Set()
  const maps = new Set()
  for (const b of bays) {
    const face = (x, y) => ray(b, x, y, 0.1, 0, 0, -1)
    const hit = face(0, 2.354)
    assert.ok(hit?.object.material.isMeshStandardMaterial && hit.object.material.map?.isCanvasTexture)
    const m = new T.Matrix4()
    hit.object.getMatrixAt(hit.instanceId, m)
    const normal = hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(m))
    assert.ok(normal.z > 0.96 && normal.y > 0.08, JSON.stringify(normal))
    const rim = face(0.173, 2.354)
    assert.ok(rim.point.z > hit.point.z + 0.01 && rim.uv.distanceTo(hit.uv) > 0.08)
    maps.add(hit.object.material.map)
    motifs.add(Math.round(hit.uv.x * 20))
    for (const y of [0.65, 1.025, 1.4, 1.775]) {
      for (const x of [-0.5, 0.5])
        assert.equal(face(x, y + 0.203)?.object.material.map, hit.object.material.map)
    }
  }
  assert.equal(maps.size, 1)
  assert.ok(motifs.size >= 3)
  const [{ image }] = maps
  assert.ok(
    image.marks.length > 100 && new Set(image.marks).size >= 9,
    'painted petals, foliage and gilt rims',
  )
})

test('four opposing settings have patterned linen, nested china, open cups and stemware around a tea service', () => {
  const top = (x, z) => ray(table, x, 1.5, z, 0, -1, 0)
  for (const x of [-0.625, 0.625]) {
    for (const s of [-1, 1]) {
      const at = (u, v) => top(x + s * u, s * (0.325 + v))
      const mat = at(-0.383, 0.158)
      assert.ok(mat?.object.material.map?.image.marks.length > 30)
      const center = at(-0.04, 0.015)
      const charger = at(-0.172, 0.015)
      assert.ok(center.point.y > mat.point.y + 0.011 && charger.point.y > center.point.y)
      assert.ok(center.object.material.map?.isCanvasTexture && center.object !== charger.object)
      const cup = at(0.26, 0.083)
      assert.ok(at(0.303, 0.083).point.y > cup.point.y + 0.022, 'hollow cup, not a filled cylinder')
      const glass = ray(table, x + s * 0.2, 0.972, s * 0.04, 0, 0, s, 0.24)
      assert.ok(glass?.object.material.transparent)
    }
  }
  assert.ok(top(0.22, 0)?.point.y > 0.95, 'raised teapot')
  assert.ok(ray(table, -0.203, 0.947, 0.14, 0, 0, -1, 0.19), 'vase')
})

test('the cabinet front rows include low stacks of individually turned side plates', () => {
  for (const b of bays) {
    let stacks = 0
    for (const y of [0.65, 1.025, 1.4, 1.775]) {
      for (const x of [-0.478, 0, 0.478]) {
        const p = new T.Vector3(x + 0.089, y + 0.19, -0.157)
        const hits = new T.Raycaster(p, new T.Vector3(0, -1, 0), 0, 0.189).intersectObject(b)
        const rims = hits.filter((h) => h.object.material.map && h.point.y < y + 0.055)
        if (new Set(rims.map((h) => h.point.y.toFixed(4))).size >= 3) stacks++
      }
    }
    assert.ok(stacks >= 2)
  }
})

test('the whole five-bay and tea-table display is instanced within a single small shop budget', () => {
  let draws = 0
  let triangles = 0
  shop.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry
    draws += o.material.transparent && o.material.side === T.DoubleSide && !o.material.forceSinglePass ? 2 : 1
    triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * o.count
  })
  assert.ok(draws > 0 && draws < 27 && triangles < 118000, JSON.stringify({ draws, triangles }))
})
