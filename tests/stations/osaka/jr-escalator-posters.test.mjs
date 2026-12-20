import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Group, Matrix4, Raycaster, Triangle, Vector3 } from 'three'

const titles = []
const ctx = new Proxy({ fillText: (s) => titles.push(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { jrEscalatorPosters } = await import('../../../src/stations/osaka/signage/jrEscalatorPosters.ts')

const rows = [
  [5, -10, 2.35],
  [7, 10, 2.6],
]
const scene = new Group()
const shop = new Shop(scene)
for (const [platform, x, halfWidth] of rows)
  jrEscalatorPosters(shop.at({ x, z: 0, yaw: 0 }), platform, halfWidth)
shop.compile()
scene.updateMatrixWorld(true)

const prints = scene.children.filter((m) => m.material?.map?.isCanvasTexture)
const sheets = []
for (const mesh of prints) {
  const { position, uv } = mesh.geometry.attributes
  for (let i = 0; i < position.count; i += 4) {
    const corners = [0, 1, 2, 3].map((j) => new Vector3().fromBufferAttribute(position, i + j))
    const box = new Box3().setFromPoints(corners)
    const normal = Triangle.getNormal(...corners.slice(0, 3), new Vector3())
    sheets.push({ box, centre: box.getCenter(new Vector3()), normal, art: [uv.getX(i), uv.getY(i)] })
  }
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.0001, [actual, expected])

test('Midosuji has six level F-to-A sheets facing in on each side of both escalators', () => {
  assert.equal(sheets.length, 24)
  for (const [, x, halfWidth] of rows) {
    for (const side of [-1, 1]) {
      const row = sheets
        .filter(({ centre }) => Math.abs(centre.x - x - side * halfWidth) < 0.1)
        .sort((a, b) => a.centre.z - b.centre.z)
      assert.equal(row.length, 6)
      for (const [i, { box, centre, normal }] of row.entries()) {
        const size = box.getSize(new Vector3())
        near(size.x, 0)
        near(size.z, [3.6, 1.78, 1.78, 1.78, 1.78, 2.4][i])
        near(size.y, i === 0 || i === 5 ? 1.1 : 0.9)
        near(normal.x, -side)
        const inset = halfWidth - side * (centre.x - x)
        assert.ok(inset > 0 && inset <= 0.028)
        assert.ok(box.min.z >= 0 && box.max.z <= 12 && box.max.y <= 8.25)
        assert.ok(box.min.y >= box.max.z * 0.5 + 0.58)
        // A sits above B at the landing; the other five follow the climb.
        const height = centre.y - centre.z * 0.5
        assert.ok(Math.abs(height - (i === 5 ? 2.3 : 1.74)) < 0.35)
        if (i > 0) assert.ok(centre.y > row[i - 1].centre.y)
        const eye = new Vector3(x, centre.y, centre.z)
        const hit = new Raycaster(eye, new Vector3(side, 0, 0), 0, halfWidth).intersectObject(scene)[0]
        assert.equal(hit?.object, prints[0])
      }
      assert.ok(row[5].box.min.y - row[4].box.max.y >= 0.073)
    }
  }
})

test('Thin frames stay above the inclined treads and do not intersect adjacent frames', () => {
  const boxes = []
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || prints.includes(mesh)) continue
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new Matrix4()
      mesh.getMatrixAt(i, matrix)
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(matrix)
      assert.ok(box.max.x - box.min.x <= 0.028)
      const centre = box.getCenter(new Vector3())
      const sheet = sheets.find((p) => p.centre.distanceTo(centre) < 0.028)
      assert.ok(sheet, 'frame without a print')
      assert.ok(box.min.z < sheet.box.min.z && box.max.z > sheet.box.max.z)
      assert.ok(box.min.y < sheet.box.min.y && box.max.y > sheet.box.max.y)
      assert.ok(box.min.z >= 0 && box.max.z <= 12 && box.max.y <= 8.25)
      assert.ok(box.min.y >= box.max.z * 0.5 + 0.58)
      assert.ok(!boxes.some((other) => other.intersectsBox(box)))
      boxes.push(box)
    }
  }
  assert.equal(boxes.length, 24)
})

test('One atlas pairs the two walls of each bank without repeating the other bank campaign', () => {
  assert.equal(prints.length, 1)
  const { width, height } = prints[0].material.map.image
  assert.ok(width * height <= 2048 * 1024)
  const campaigns = rows.map(([, x]) => {
    const series = (s) =>
      sheets
        .filter(({ centre }) => Math.abs(centre.x - x) < 3 && Math.sign(centre.x - x) === s)
        .sort((a, b) => a.centre.z - b.centre.z)
        .map(({ art }) => art.join())
    assert.deepEqual(series(-1), series(1))
    return series(1)
  })
  assert.equal(new Set(campaigns.flat()).size, 12)
  assert.equal(new Set(titles.filter((s) => /[A-Z]/.test(s))).size, 12)
  assert.ok(titles.every((s) => !/[¥￥]|\d+円|\d+月|\d+年/.test(s)))
})
