import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MeshStandardMaterial, Raycaster, Scene, Vector3 } from 'three'
import { walkY } from '../../../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { skyCorridorArt } = await import('../../../src/stations/osaka/station/skyCorridorArt.ts')
const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
const { atrium } = await import('../../../src/stations/osaka/station/atrium.ts')

// Cast across the actual boundary, not towards the opposite balustrade
// or a sloped escalator a metre behind it.
function glazingRays(scene) {
  const panes = []
  scene.updateMatrixWorld(true)
  scene.traverseVisible((m) => {
    if (m.material?.userData.glazing) panes.push(m)
  })
  return (x, y, z, alongX = false, guarded = true) => {
    for (const h of [0.34, 0.873])
      for (const sign of [-1, 1]) {
        const direction = new Vector3(alongX ? sign : 0, 0, alongX ? 0 : sign)
        const start = new Vector3(x, y + h, z).addScaledVector(direction, -0.15)
        const hits = new Raycaster(start, direction, 0, 0.3).intersectObjects(panes, false)
        assert.equal(hits.length > 0, guarded, [x, y + h, z, sign].join())
      }
  }
}

function paneNear(scene) {
  const rays = glazingRays(scene)
  return (x, y, z, alongX = false, guarded = true) => {
    rays(x, y, z, alongX, guarded)
    if (guarded) assert.equal(walkY(x, y, z, 0.296), undefined)
    else assert.equal(walkY(x, y, z, 0.296), y)
  }
}

test('The West Sky Corridor protects its own north edge without closing the turn onto the 3F bridge', () => {
  const scene = new Scene()
  skyCorridorArt(scene)({ x: -19.45, y: 12, z: -54.09 })
  const check = paneNear(scene)
  for (const x of [-26.12, -23, -19.5, -16.317, -12.158]) check(x, 12, -57.6)
  for (const z of [-56.68, -54.55, -50.4]) check(-12, 12, z, true, false)
})

test('Both 3L stairwell sides have level glazing wherever the landing drops away; keep the shared foot clear', () => {
  const scene = new Scene()
  southGate(scene)({ x: -5.845, y: 6, z: 64.5 })
  const check = paneNear(scene)
  for (const x of [-5.12, 5.09]) for (const z of [61.478, 62.78, 64.45, 68.031, 73.651]) check(x, 6, z, true)
  for (const x of [-2.81, 1.01, 3.117]) check(x, 6, 74, false, false)
})

test('The sloping sides of South Gate stair 16 are glazed, not its central handrail or either walking lane', async () => {
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new Scene()
  const show = transport(scene)
  for (const p of [{ x: -3, y: 6, z: 77.2 }, { x: -3, y: 12, z: 59.1 }]) {
    show(0, p)
    const rays = glazingRays(scene)
    for (const z of [62.59, 65.33, 68.165, 71.22, 73.64]) {
      const y = 6 + (74 - z) / 2
      for (const x of [-4, -0.26]) rays(x, y, z, true)
      for (const x of [-3.1, -2.13, -1.16]) {
        rays(x, y, z, true, false)
        assert.equal(walkY(x, y, z, 0.296), x === -2.13 ? undefined : y)
      }
    }
  }
})

test('The 2F Atrium north rail meets the west shop return, not the open approach to Grand Front', () => {
  const scene = new Scene()
  atrium(scene, new MeshStandardMaterial())
  const check = paneNear(scene)
  for (const x of [-26.821, -26.283, -25.967, -25.211]) check(x, 6, -104)
  for (const x of [0, 4.71, 8.334]) check(x, 6, -104, false, false)
})

test('The level 2F Atrium guards continue under both rising escalators above the 1F well', () => {
  const scene = new Scene()
  atrium(scene, new MeshStandardMaterial())
  const check = paneNear(scene)
  for (const [x, side] of [[-16.25, -1], [8.75, 1]]) {
    for (const z of [-76.63, -75.417, -74.26, -72.38, -71.55, -71.42, -70.04]) {
      check(x, 6, z, true)
      assert.equal(walkY(x + side * 0.12, 6, z, 0.296), undefined, 'body cannot straddle the edge')
      assert.equal(walkY(x + side * 0.87, 6, z, 0.296), 6, 'keep the level passage open')
    }
    check(x, 6, -84.12, true, false)
  }
})

test('The 2F decks below both open sky stairs have their own level glass, not just sloping handrails', () => {
  const scene = new Scene()
  const show = skyCorridorArt(scene)
  for (const [z, xs, approach] of [
    [-62.05, [-129.431, -128.326, -127.41, -126.09, -125.389], [-128, -71.5]],
    [-56, [132.57, 133.434, 134.99, 136.13, 137.56], [143.68, -58.88]],
  ]) {
    show({ x: xs[2], y: 6, z: z - 0.7 })
    const check = paneNear(scene)
    for (const x of xs) {
      check(x, 6, z)
      assert.equal(walkY(x, 6, z - 0.08, 0.296), undefined)
      assert.equal(walkY(x, 6, z - 0.54, 0.296), 6)
    }
    check(approach[0], 6, approach[1], false, false)
    if (z === -56) check(143.48, 6, z)
  }
})
