import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

const ink = new Set()
const ctx = new Proxy({ fillText: (s) => ink.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Shop, wood } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { glow, shadow } = await import('../../../src/core/art.ts')
const { capWall, capIsland } = await import('../../../src/stations/osaka/districts/underground/diamorCaps.ts')

// Inspect actual vertices after batching, including a rotated shop and any atlas prints.
function inventory(build) {
  const shop = new T.Group(),
    owner = new Shop(shop),
    frame = { x: -12, z: 220, yaw: 1.87 }
  build(owner.at(frame))
  assert.equal(shop.children.length, 0, 'the caller owns compilation')
  const detail = owner.compile()
  shop.updateMatrixWorld()
  const inverse = new T.Matrix4().makeRotationY(frame.yaw).setPosition(frame.x, 0, frame.z).invert()
  const bounds = new T.Box3(),
    pieces = []
  let draws = 0,
    triangles = 0
  shop.traverse((m) => {
    if (!m.isMesh) return
    assert.ok(m.isInstancedMesh)
    draws++
    const { position, normal } = m.geometry.attributes
    triangles += ((m.geometry.index?.count ?? position.count) / 3) * m.count
    if (normal) {
      for (let j = 0; j < normal.count; j++)
        assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normal, j).length() - 1) < 0.001)
    }
    const matrix = new T.Matrix4()
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix)
      matrix.premultiply(m.matrixWorld).premultiply(inverse)
      const points = Array.from({ length: position.count }, (_, j) =>
        new T.Vector3().fromBufferAttribute(position, j).applyMatrix4(matrix),
      )
      const box = new T.Box3().setFromPoints(points)
      bounds.union(box)
      const color = new T.Color()
      m.getColorAt(i, color)
      const { x, z } = box.getCenter(new T.Vector3())
      const { x: w, y: h, z: d } = box.getSize(new T.Vector3())
      const { min, max } = box
      pieces.push({
        x,
        z,
        w,
        h,
        d,
        min,
        max,
        color,
        material: m.material,
        points,
        close: m.parent === detail,
      })
    }
  })
  return { bounds, pieces, triangles, draws }
}

const walls = [2, 3, 6].map((n) => [n, inventory((b) => capWall(b, n))])
const island = inventory(capIsland)
const { draws, triangles } = inventory((b) => {
  capWall(b, 6)
  capIsland(b.at({ x: 0, z: 2, yaw: Math.PI / 2 }))
})
delete globalThis.document

function levels(pieces) {
  return [...new Set(pieces.map((p) => Math.round(p.min.y * 1000)))].sort((a, b) => a - b)
}

function caps(pieces, twoSided) {
  const crowns = pieces.filter(
    (p) => p.h > 0.11 && p.h < 0.17 && p.w > 0.16 && p.w < 0.23 && p.d > 0.17 && p.d < 0.24,
  )
  const visors = pieces.filter(
    (p) => p.h > 0.016 && p.h < 0.05 && p.w > 0.14 && p.w < 0.2 && p.d > 0.105 && p.d < 0.18,
  )
  const foils = pieces.filter(
    (p) => p.material.metalness > 0.3 && p.d > 0.036 && p.d < 0.06 && p.w > 0.036 && p.w < 0.06,
  )
  const patches = pieces.filter(
    (p) => p.material.alphaTest && p.h > 0.03 && p.h < 0.05 && p.w > 0.08 && p.w < 0.11,
  )
  assert.ok(crowns.length > 0, 'missing baseball caps')
  assert.equal(visors.length, crowns.length)
  assert.equal(foils.length, crowns.length)
  assert.equal(patches.length, crowns.length)
  const shadows = pieces.filter((p) => p.material === shadow)
  assert.equal(shadows.length, crowns.length)
  assert.ok(
    [...crowns, ...visors, ...foils, ...patches, ...shadows].every((p) => p.close),
    'stock and contact shadows disappear together',
  )
  for (const crown of crowns) {
    const { x, z, min, max, points } = crown
    assert.ok(new Set(points.map((p) => p.y.toFixed(3))).size >= 6, 'profiled crown')
    assert.ok(
      points.filter((p) => p.y > max.y - 0.01).every((p) => Math.abs(p.x - x) < 0.052),
      'rounded top',
    )
    const dir = twoSided ? Math.sign(z) : 1
    const atFront = (p) =>
      Math.abs(p.x - x) < 0.05 &&
      Math.abs(p.min.y - min.y) < 0.036 &&
      (p.z - z) * dir > 0.08 &&
      (p.z - z) * dir < 0.17
    const bill = visors.find(atFront)
    assert.ok(
      bill && foils.some(atFront) && patches.some(atFront),
      'each visor, foil and insignia faces the shopper',
    )
    assert.ok(
      bill.points.some((p) => (p.z - z) * dir > 0.165 && p.y > bill.min.y + 0.014),
      'arched bill',
    )
    assert.ok(
      pieces.some(
        (p) =>
          p.material === wood &&
          Math.abs(p.max.y - min.y) < 0.0001 &&
          p.min.x < x &&
          p.max.x > x &&
          p.min.z < z &&
          p.max.z > z,
      ),
      'rests on a shelf',
    )
  }
  assert.ok(
    foils.some(({ color }) => color.r > 1.5 * color.b) && foils.some(({ color }) => color.b >= color.r),
    'gold and silver stickers',
  )
  return crowns
}

test('each wall bay has six illuminated wood shelves of curved, mixed-colour caps', () => {
  for (const [n, { bounds, pieces }] of walls) {
    const r = 0.604 * n
    assert.ok(bounds.min.x >= -r - 0.0001 && bounds.max.x <= r + 0.0001)
    assert.ok(bounds.min.y >= -0.0001 && bounds.max.y <= 2.7831 && bounds.max.y > 2.6)
    assert.ok(bounds.min.z >= -0.5361 && bounds.max.z <= 0.0001)
    const stock = caps(pieces, false)
    assert.ok(new Set(stock.map((p) => p.color.getHex())).size >= 6)
    for (let i = 0; i < n; i++) {
      const inBay = (p) => Math.abs(p.x - (i + 0.5) * 1.208 + r) < 0.604
      const bay = stock.filter(inBay)
      const heights = levels(bay)
      assert.equal(heights.length, 6)
      for (const [j, y] of heights.entries()) {
        assert.ok(bay.filter((p) => Math.round(p.min.y * 1000) === y).length >= 2)
        if (j) assert.ok(y - heights[j - 1] > 200, 'vertical clearance')
      }
      assert.equal(levels(pieces.filter((p) => inBay(p) && p.material === glow && p.w > 0.9)).length, 6)
    }
  }
})

test('both faces of the stepped island carry opening colours over a drawer base', () => {
  const { bounds, pieces } = island
  assert.ok(bounds.min.x >= -0.9401 && bounds.max.x <= 0.9401)
  assert.ok(bounds.min.y >= -0.0001 && bounds.max.y <= 1.4501)
  assert.ok(bounds.min.z >= -0.5601 && bounds.max.z <= 0.5601)
  const stock = caps(pieces, true)
  assert.ok(stock.length >= 6 && stock.length <= 12)
  for (const dir of [-1, 1]) {
    const face = stock.filter((p) => p.z * dir > 0)
    const [bottom, top] = levels(face)
    assert.ok(top - bottom > 180)
    const upper = face.filter((p) => Math.round(p.min.y * 1000) === top)
    assert.ok(upper.every((p) => Math.abs(p.z) < 0.17))
    assert.ok(
      upper.some(({ color: c }) => c.r > 0.55 && c.r > c.g && c.g > c.b),
      'beige',
    )
    assert.ok(
      upper.some(({ color: c }) => c.r > 0.14 && Math.abs(c.r - c.b) < 0.08),
      'grey',
    )
    const drawers = pieces.filter(
      (p) => p.z * dir > 0.43 && p.d < 0.04 && p.h > 0.13 && p.w > 0.32 && p.w < 0.65,
    )
    assert.ok(drawers.length >= 4, 'drawer fronts')
  }
  for (const word of ['NEW ERA', 'UMEDA SOUTH', '9FORTY', '9THIRTY']) assert.ok(ink.has(word), word)
})

test('the six-bay wall and double-sided island reuse shop batches', (t) => {
  t.diagnostic(`${draws} draws, ${triangles} triangles`)
  assert.ok(draws > 0 && draws <= 24 && triangles < 125000)
})
