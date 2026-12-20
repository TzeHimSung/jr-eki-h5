import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { footprint, inRing } from '../../../src/core/world.ts'
import { exposed } from '../../../src/stations/osaka/world.ts'
import { exposedEdges } from '../../../src/kit/edges.ts'

function paving(style, y, ring) {
  return { ...footprint(y, ring), style, rings: [[...ring, ring[0]]] }
}
const deck = (style, y) =>
  paving(style, y, [
    [0, 0],
    [20, 0],
    [20, 5],
    [0, 5],
  ])
function survey(tiles, flights = []) {
  return exposedEdges(tiles, flights, (x, y, z) => tiles.find((t) => t.y === y && inRing(t.rings[0], x, z)))
}
function runs(edges, z = 0) {
  return edges
    .filter((e) => e.z === z && e.Z === z)
    .map((e) => [Math.min(e.x, e.X), Math.max(e.x, e.X)])
    .sort((a, b) => a[0] - b[0])
}

test('Real B1 walls and 2F parapets expose long runs at the measured positions', () => {
  for (const [a, y, b, h, width] of [
    [-298.08, -6, 140.76, 4.4, 0.14],
    [-349.83, 6, -169.74, 1.1, 0.15],
  ]) {
    const hit = exposed.find(({ x, z, X, Z, y: floor }) => {
      const dx = X - x,
        dz = Z - z,
        len = Math.hypot(dx, dz)
      const t = ((a - x) * dx + (b - z) * dz) / len
      return y === floor && len > 15 && t > 0 && t < len && Math.abs((a - x) * dz - (b - z) * dx) / len < 0.06
    })
    assert.ok(hit, [a, y, b].join())
    assert.equal(hit.h, h)
    assert.equal(hit.width, width)
  }
})

test('Only exposed B1 and bridge floors are enclosed, leaving through passages open', () => {
  for (const [style, y] of [
    ['gallery', -6],
    ['subway', -6],
    ['footbridge', 3],
    ['footbridge', 6],
    ['footbridge', 12],
  ]) {
    const opening = paving('hall', y, [
      [4, 0],
      [4, -3],
      [11, -3],
      [11, 0],
    ])
    const edges = survey([deck(style, y), opening, deck('gallery', 0)])
    assert.ok(edges.every((e) => e.y === y))
    assert.deepEqual(
      runs(edges).map((r) => r.map((n) => +n.toFixed(2))),
      [
        [0, 4],
        [11, 20],
      ],
    )
  }
  assert.deepEqual(survey([deck('gallery', -12), deck('gallery', 6), deck('hall', 0)]), [])
})

test('Two nearby bridge cuts do not put parallel rails inside a narrow paving seam', () => {
  const adjacent = paving('footbridge', 6, [
    [0, -3],
    [20, -3],
    [20, -0.05],
    [0, -0.05],
  ])
  const edges = survey([deck('footbridge', 6), adjacent])
  assert.deepEqual(runs(edges), [])
  assert.deepEqual(runs(edges, -0.05), [])
  assert.deepEqual(runs(edges, -3), [[0, 20]])
})

test('An angled mouth stays open right up to the near corner', () => {
  const opening = paving('hall', -6, [
    [4, 0],
    [8, -4],
    [14, -4],
    [10, 0],
  ])
  const wall = runs(survey([deck('subway', -6), opening]))
  assert.equal(wall.length, 2)
  assert.ok(wall[0][1] > 3.8 && wall[0][1] <= 4.005, JSON.stringify(wall))
  assert.ok(wall[1][0] >= 10 && wall[1][0] < 10.2, JSON.stringify(wall))
})

test('Both ends of ramps keep the opening clear without cutting unrelated levels', () => {
  const ramps = [
    {
      from: { x: 5, y: -6, z: 0 },
      to: { x: 5, y: 0, z: -12 },
      dx: 0,
      dz: -1,
      w: 1.5,
      length: 12,
      moving: false,
    },
    {
      from: { x: 14, y: -12, z: -12 },
      to: { x: 14, y: -6, z: 0 },
      dx: 0,
      dz: 1,
      w: 1.5,
      length: 12,
      moving: false,
    },
  ]
  const wall = runs(survey([deck('subway', -6)], ramps))
  assert.deepEqual(
    wall.map((r) => r.map((n) => +n.toFixed(2))),
    [
      [0, 3.22],
      [6.78, 12.22],
      [15.78, 20],
    ],
  )
  assert.deepEqual(runs(survey([deck('footbridge', 6)], ramps)), [[0, 20]])
})

test('The narrow B1 paving strip has one visible outer wall, not panels on both sides of the seam', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const scene = new Scene()
  wayfinding(scene)
  scene.updateMatrixWorld(true)
  // At x=125 the two cuts meet at z=-62.767. The free edge is at -62.673.
  const ray = new Raycaster(new Vector3(125, -4.53, -63.3), new Vector3(0, 0, 1), 0, 1)
  const hits = ray.intersectObject(scene).map((hit) => hit.point.z)
  assert.equal(hits.length, 1, JSON.stringify(hits))
  assert.ok(Math.abs(hits[0] - (-62.673 - 0.105 / 2)) < 0.003)
})
