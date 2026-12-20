import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, Group, Matrix4, Raycaster, Vector3 } from 'three'
import { marubiruFence } from '../../../src/stations/osaka/districts/west/westLayout.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Batch } = await import('../../../src/core/art.ts')
const { marubiruPlant } = await import('../../../src/stations/osaka/districts/west/marubiruPlant.ts')
delete globalThis.document

const yard = new Group()
const batch = new Batch(yard)
marubiruPlant(batch)
assert.equal(yard.children.length, 0, 'the worksite must own the batch')
batch.finish()
yard.updateMatrixWorld()

// Signed distances to the inside of this convex fence, including the diagonal approaches.
const edges = marubiruFence.map(([x, z], i) => {
  const [a, b] = marubiruFence[(i + 1) % marubiruFence.length]
  const length = Math.hypot(a - x, b - z)
  return (p) => ((a - x) * (p.z - z) - (b - z) * (p.x - x)) / length
})
const parts = []
let inset = Infinity,
  low = Infinity,
  high = -Infinity,
  triangles = 0
const m = new Matrix4(),
  p = new Vector3(),
  color = new Color()
for (const mesh of yard.children) {
  assert.ok(mesh.isInstancedMesh)
  const { position } = mesh.geometry.attributes
  triangles += (mesh.count * (mesh.geometry.index?.count ?? position.count)) / 3
  for (let j = 0; j < mesh.count; j++) {
    mesh.getMatrixAt(j, m)
    mesh.getColorAt(j, color)
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(m)
      for (const distance of edges) inset = Math.min(inset, distance(p))
      low = Math.min(low, p.y)
      high = Math.max(high, p.y)
    }
    const { x, y, z } = new Vector3().setFromMatrixPosition(m)
    const { r, g, b } = color
    const width = new Vector3().setFromMatrixColumn(m, 0).length()
    parts.push({
      x,
      y,
      z,
      axis: new Vector3().setFromMatrixColumn(m, 1),
      local: mesh.geometry.type === 'BoxGeometry' && y < 4 && width > 3 ? m.clone().invert() : null,
      width,
      glazed: mesh.material.transparent,
      yellow: r > 0.58 && g > 0.21 && b < 0.06,
      green: g > r * 2 && g > b && g > 0.1,
      blue: b > r * 2 && b > g && b > 0.18,
    })
  }
}

test('the entire low-rise yard stays off the pavement and shares a small draw budget', (t) => {
  t.diagnostic(`${triangles} triangles, ${yard.children.length} draws, ${inset.toFixed(2)} m inset`)
  assert.ok(inset >= 2, 'sweep of equipment and all ground vertices inside the fence')
  assert.ok(low >= 0 && low < 0.12 && high > 29 && high < 33)
  assert.ok(triangles < 100000 && yard.children.length <= 8)
})

const cranes = [
  { x: -67, z: 284, side: 1, min: 29, max: 33 },
  { x: -82, z: 302, side: -1, min: 22, max: 26 },
]
test('two opposing yellow lattice booms carry reeved blocks and hooks at different heights', () => {
  for (const { x, z, side, min, max } of cranes) {
    const boom = parts.filter((q) => (q.x + 74) * side > 0 && Math.abs(q.z - z) < 9)
    const lines = boom.filter(
      (q) => q.width < 0.09 && Math.abs(q.axis.y) > 12 && Math.hypot(q.axis.x, q.axis.z) < 0.01,
    )
    assert.ok(lines.length >= 2, 'paired vertical hoist lines')
    const line = lines[0]
    assert.ok((line.x - x) * side > 9)
    const top = line.y + Math.abs(line.axis.y) / 2
    const foot = 2 * line.y - top
    assert.ok(top > min && top < max && foot > 5)
    const reeving = boom.filter((q) => Math.hypot(q.x - line.x, q.z - line.z) < 0.8)
    for (const y of [top, foot])
      assert.ok(
        reeving.some((q) => Math.abs(q.y - y) < 0.55 && q.width > 0.42 && Math.abs(q.axis.y) < 0.01),
        'sheave',
      )
    assert.ok(
      reeving.some((q) => q.y < foot - 0.6 && q.y > foot - 1.6 && q.width < 0.18),
      'hook below the block',
    )
    const across = new Vector3(line.z - z, 0, x - line.x).normalize()
    const diagonals = boom.filter((q) => q.yellow && q.y > 7 && q.y < min && Math.abs(q.axis.y) > 0.5)
    for (const sign of [-1, 1]) {
      const braces = diagonals.filter((q) => q.axis.dot(across) * Math.sign(q.axis.y) * sign > 1)
      assert.ok(braces.length >= 7, 'alternating diagonals across the chord rails')
      assert.ok(Math.max(...braces.map((q) => q.y)) - Math.min(...braces.map((q) => q.y)) > 10)
    }
  }
})

test('separate crawler beds carry glazed cabs, engine covers and hydraulic arms', () => {
  for (const { x, z } of cranes) {
    const base = parts.filter((q) => Math.hypot(q.x - x, q.z - z) < 5)
    assert.ok(base.some((q) => q.green && q.y > 2.8 && q.width > 2))
    assert.ok(base.some((q) => q.glazed && q.y > 2.5))
    assert.ok(base.filter((q) => q.y < 0.25 && q.width > 0.7 && q.width < 1.5).length > 30, 'track shoes')
  }
  for (const [x, z, paint] of [
    [-65, 270, 'blue'],
    [-83, 286, 'yellow'],
  ]) {
    const digger = parts.filter((q) => Math.hypot(q.x - x, q.z - z) < 7)
    assert.ok(digger.some((q) => q.glazed && q.y < 3))
    assert.ok(
      digger.some((q) => q[paint] && q.y > 3 && Math.abs(q.axis.y) > 2),
      'raised dipper',
    )
  }
})

test('the thin backstays actually reach the counterweights', () => {
  for (const { x, z } of cranes) {
    const base = parts.filter((q) => Math.hypot(q.x - x, q.z - z) < 5)
    const weights = base.filter((q) => q.local && q.yellow)
    const stays = base.filter((q) => q.y > 4 && q.y < 6 && q.width < 0.14 && Math.abs(q.axis.y) > 3.5)
    assert.ok(stays.length >= 2)
    for (const q of stays) {
      const foot = new Vector3(q.x, q.y, q.z).addScaledVector(q.axis, -Math.sign(q.axis.y) / 2)
      assert.ok(
        weights.some((w) =>
          foot
            .clone()
            .applyMatrix4(w.local)
            .toArray()
            .every((v) => Math.abs(v) <= 0.5),
        ),
      )
    }
  }
})

test('open steel casings with green sleeves stand on a continuous work pad', () => {
  function height(x, z) {
    return new Raycaster(new Vector3(x, 7, z), new Vector3(0, -1, 0)).intersectObject(yard)[0]?.point.y
  }
  for (const [x, z] of [
    [-55, 268],
    [-58, 268],
  ]) {
    assert.ok(
      parts.some((q) => q.green && q.axis.y > 2.5 && q.width > 2 && Math.hypot(q.x - x, q.z - z) < 0.2),
    )
    assert.ok(height(x + 1.15, z) > 4, 'raised rim')
    assert.ok(height(x, z) > 0 && height(x, z) < 0.2, 'exposed ground inside the pipe')
  }
  for (const [x, z] of [
    [-69, 276],
    [-72, 294],
    [-85, 310],
    [-44, 266],
  ])
    assert.ok(height(x, z) > 0 && height(x, z) < 0.2, 'flat approach at ' + [x, z])
})

test('a lower pick faces down the yard and a blue sheet covers the rear stock', () => {
  const ahead = parts.filter((q) => Math.abs(q.x + 77) < 2.5 && q.z > 276 && q.z < 287)
  assert.ok(ahead.some((q) => q.yellow && q.y > 17 && q.y < 20))
  assert.ok(ahead.some((q) => q.axis.y > 8 && q.width < 0.08 && q.z > 283))
  assert.ok(parts.some((q) => q.blue && q.z > 309 && q.width > 4))
})
