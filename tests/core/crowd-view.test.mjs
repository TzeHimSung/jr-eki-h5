import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shoulderVisibility } from '../../src/core/crowdView.ts'

const pos = (x, y, z) => ({ x, y, z })
const foot = pos(0, 0, 0)
const eye = pos(4, 1.38, 0)

test('Ascending or descending at LUCUA, the blocking rider disappears and the adjacent belt stays visible', () => {
  for (const [player, camera, rider, adjacentZ] of [
    [pos(42.75, 4.391, -70.553), pos(46.967, 8.167, -70.553), pos(43.547, 4.804, -70.553), -72.267],
    [pos(38.194, 2.035, -72.267), pos(33.347, 3.245, -72.267), pos(37.404, 1.626, -72.267), -70.553],
  ]) {
    assert.equal(shoulderVisibility(player, camera, rider), 0)
    assert.equal(shoulderVisibility(player, camera, { ...rider, z: adjacentZ }), 1)
  }
})

test('A passer-by crossing a diagonal view fades smoothly in the 20 cm outside either shoulder', () => {
  const diagonal = pos(3, 1.38, 4)
  for (const side of [-1, 1]) {
    const view = (d) => shoulderVisibility(foot, diagonal, pos(1.5 + 0.8 * d * side, 0, 2 - 0.6 * d * side))
    assert.equal(view(0.31), 0)
    assert.ok(0 < view(0.36) && view(0.36) < 0.25)
    assert.ok(Math.abs(view(0.41) - 0.5) < 1e-6)
    assert.ok(0.75 < view(0.46) && view(0.46) < 1)
    assert.equal(view(0.51), 1)
  }
})

test('Only the finite arm counts, including a body just touching either end', () => {
  for (const x of [-0.31, 0.01, 3.99, 4.31]) assert.equal(shoulderVisibility(foot, eye, pos(x, 0, 0)), 0)
  for (const x of [-0.6, 4.6, 30]) assert.equal(shoulderVisibility(foot, eye, pos(x, 0, 0)), 1)
  for (const y of [-3, 3]) assert.equal(shoulderVisibility(foot, eye, pos(2, y, 0)), 1)
})

test('A steep arm can touch the rim of a head or a shoe without passing through the body axis', () => {
  const high = pos(2, 5.38, 0)
  // At x = 1 the ray is at 3.38 m. The body reaches that point only at its outer rim.
  assert.equal(shoulderVisibility(foot, high, pos(1.31, 1.43, 0)), 0)
  assert.equal(shoulderVisibility(foot, high, pos(0.69, 3.38, 0)), 0)
  assert.equal(shoulderVisibility(foot, high, pos(1.8, 1.43, 0)), 1)
  assert.equal(shoulderVisibility(foot, high, pos(0.2, 3.38, 0)), 1)
})

test('Vertical views respect the full arm and the flat ends of a standing body', () => {
  const high = pos(0, 5, 0)
  assert.equal(shoulderVisibility(foot, high, pos(0.31, 3, 0)), 0)
  assert.equal(shoulderVisibility(foot, high, pos(0.6, 3, 0)), 1)
  assert.equal(shoulderVisibility(foot, high, pos(0, 5.25, 0)), 1)
  assert.equal(shoulderVisibility(foot, pos(0, -2, 0), pos(0, -3, 0)), 0)
  assert.ok(Math.abs(shoulderVisibility(foot, eye, pos(2, 1.48, 0)) - 0.5) < 1e-6)
})

test('A retracted arm or the first-person cabin does not add any crowd hiding', () => {
  for (const camera of [pos(0, 1.38, 0), pos(0, 1.55, 0), pos(1.03, 1.38, 0)])
    assert.equal(shoulderVisibility(foot, camera, pos(0.1, 0, 0)), 1)
})
