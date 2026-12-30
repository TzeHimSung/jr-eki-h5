import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { prepareGlass } from '../../../src/core/viewBatches.ts'

const ctx = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { glass, Batch } = await import('../../../src/core/art.ts')

test('Fare screen transoms close the gap above the west and central partitions except at the actual M2 deck', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const scene = new T.Scene()
  wayfinding(scene)
  scene.updateMatrixWorld(true)
  function pane(x, z, dx, dz, y) {
    const hits = new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(dx, 0, dz), 0, 1.3).intersectObject(
      scene,
      true,
    )
    return hits.some((h) => h.object.material.userData.glazing)
  }
  for (const h of [2.94, 3.32, 3.711])
    for (const d of [-1, 1]) {
      assert.ok(pane(-82 - d, 21.36, d, 0, h), 'east wall')
      assert.ok(pane(-82 - d, -36.343, d, 0, h), 'north hall')
      assert.ok(pane(-93.524, -60 - d, 0, d, h), 'north face')
      assert.ok(pane(-23.37, 46 - d, 0, d, h), 'central return')
      assert.ok(!pane(-82 - d, 11.8, d, 0, h), 'M2 must stay open')
    }
})

test('Osaka glazing treats both window faces without altering opaque panels, transparent graphics or future visits', async () => {
  const { stationGlazing } = await import('../../../src/stations/osaka/station/glazing.ts')
  const scene = new T.Scene(),
    visit = new AbortController()
  const pane = glass.clone()
  pane.opacity = 0.14
  pane.side = T.FrontSide
  const opaque = new T.MeshStandardMaterial()
  const glow = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, opacity: 0.18 })
  const original = glass.onBeforeCompile
  const b = new Batch(scene)
  for (const [i, m] of [glass, pane, opaque, glow].entries()) b.block(0, 1.5, 3 * i, 2, 3, 0.04, 0xbddcd5, m)
  b.finish()
  const prepare = stationGlazing(scene, visit.signal)
  prepare()
  const hook = pane.onBeforeCompile
  assert.notEqual(hook, original)
  assert.equal(opaque.onBeforeCompile, original)
  assert.equal(glow.onBeforeCompile, original)
  prepare()
  assert.equal(pane.onBeforeCompile, hook)
  prepareGlass(scene, glass)
  assert.equal(scene.children.length, 4)
  for (const mat of [scene.children[0].material, pane]) {
    const shader = { ...T.ShaderLib.standard }
    mat.onBeforeCompile(shader, {})
    assert.ok(shader.fragmentShader.includes('vPane'))
    assert.ok(shader.vertexShader.includes('vPane'))
    assert.ok(mat.transparent && !mat.depthWrite)
  }
  visit.abort()
  assert.equal(glass.onBeforeCompile, original)
  assert.equal(pane.onBeforeCompile, original)
})

test('The 2F atrium has glazed returns on both sides, not an open wall or a blocked tactile spine', async () => {
  const { fixtures } = await import('../../../src/stations/osaka/world.ts')
  for (const x of [-27.09, 20.82]) {
    const across = (z) =>
      fixtures.some((f) => f.y === 6 && f.height > 3 && f.x0 < x && f.x1 > x && f.z0 < z && f.z1 > z)
    for (const z of [-94, -83.2]) assert.ok(across(z), 'missing panel at ' + [x, z])
    for (const z of [-89, -88, -87, -74]) assert.ok(!across(z), 'sealed exit at ' + [x, z])
  }
})

test('Bridge glazing survives distant views from the platforms, with all stair mouths and corridor junctions clear', async () => {
  const { bridgeConcourseArt } = await import('../../../src/stations/osaka/station/bridgeConcourseArt.ts')
  const { bridgeBanks } = await import('../../../src/stations/osaka/station/platformAccess.ts')
  const scene = new T.Scene(),
    show = bridgeConcourseArt(scene)
  scene.updateMatrixWorld(true)
  for (const x of [-93, 112]) {
    show({ x, y: 6, z: 1 })
    const panes = []
    scene.traverseVisible((m) => {
      if (m.material?.userData.glazing) panes.push(m)
    })
    const glazed = (a, z, y = 13.53) =>
      new T.Raycaster(new T.Vector3(a - 0.5, y, z), new T.Vector3(1, 0, 0), 0, 1).intersectObjects(panes, false)
        .length > 0
    for (const z of [-48, -24, 5, 41, 47.3, 55.6]) assert.ok(glazed(-12, z), 'west ' + z)
    for (const z of [-55, 58.95]) assert.ok(!glazed(-12, z), 'west opening ' + z)
    for (const [r] of bridgeBanks.values())
      if (r.to.x === 34) {
        assert.ok(!glazed(34, r.to.z), 'escalator ' + r.platform)
        assert.ok(glazed(34, r.to.z, 16.76), 'transom ' + r.platform)
        for (const side of [-1, 1]) assert.ok(glazed(34, r.to.z + side * (r.w + 0.38)), 'side ' + r.platform)
      }
  }
})

test('The recessed sides between the station doors and the retail floors are glazed too, not exposed slab edges', async () => {
  const { stationEntrances } = await import('../../../src/stations/osaka/station/stationEntrances.ts')
  const scene = new T.Scene(),
    update = stationEntrances(scene)
  for (const [x, y, z, depth] of [
    [19.65, 18, -58.5, 5],
    [-26.63, 18, -59, 4.9],
    [-26.839, 18, -67.1, 2.8],
    [19.356, 18, -66.1, 3.1],
    [-26.668, 12, -66.95, 2.4],
    [19.94, 12, -67.7, 3.6],
  ]) {
    update({ x, y, z })
    scene.updateMatrixWorld(true)
    for (const h of [0.51, 1.53, 2.14])
      for (const side of [-1, 1]) {
        const ray = new T.Raycaster(new T.Vector3(x, y + h, z), new T.Vector3(0, 0, side), 0, depth / 2 + 0.15)
        const pane = ray.intersectObject(scene, true).find((hit) => hit.object.material.userData.glazing)
        assert.ok(pane && Math.abs(pane.distance - depth / 2) < 0.11, 'return ' + [x, y, z, h, side])
      }
    for (const side of [-1, 1]) {
      const ray = new T.Raycaster(new T.Vector3(x, y + 1.33, z), new T.Vector3(side, 0, 0), 0, 1.32)
      assert.equal(ray.intersectObject(scene, true).length, 0, 'walk-through ' + [x, y, z, side])
    }
  }
})

test('Station portals actually close with glass, open over their whole width from either side and reset by floor', async () => {
  const { stationEntrances, passages } = await import('../../../src/stations/osaka/station/stationEntrances.ts')
  const { localPoint } = await import('../../../src/core/world.ts')
  const scene = new T.Scene()
  const update = stationEntrances(scene)
  for (const [x, y, z] of [
    [-27.09, 6, -88],
    [20.82, 6, -88],
    [-59.03, 0, 78.5],
    [-26.2, 12, -66.95],
    [6.24, 12, 59.15],
    [0, 18, 62.82],
    [-15.22, -6, 79.8],
    [9.22, -6, 92.6],
    [86, 12, -57.6],
    [25.385, 0, -69.52],
  ]) {
    assert.ok(
      passages.some((d) => y === d.y && Math.hypot(x - d.x, z - d.z) < 0.12),
      'missing at ' + [x, y, z],
    )
  }
  assert.equal(new Set(passages.map((d) => d.id)).size, passages.length)
  assert.ok(!passages.some((d) => d.y === 0 && Math.abs(d.x) < 15 && d.z > 60), 'south through passage stays open')
  for (const d of passages) {
    const root = scene.getObjectByName(d.id + ' automatic door')
    const leaves = root.children.filter((e) => e.userData.slideOpenX !== undefined)
    assert.ok(leaves.length >= 2, d.id)
    for (const leaf of leaves)
      assert.ok(
        leaf.children.some((m) => m.material?.userData.glazing),
        d.id,
      )
    for (const [u, v, h, open] of [
      [0, 4, 0, false],
      [0, 0.5, 0, true],
      [d.width / 2 - 0.24, -0.45, 0, true],
      [0, 0, 3, false],
      [0, -0.5, 0, true],
      [0, -4, 0, false],
    ]) {
      const [x, z] = localPoint(d.x, d.z, d.yaw, u, v)
      update({ x, y: d.y + h, z })
      for (const leaf of leaves) {
        assert.ok(Math.abs(leaf.position.x - leaf.userData[open ? 'slideOpenX' : 'slideClosedX']) < 0.001, d.id)
        if (open) assert.ok(Math.abs(leaf.position.x) > d.width / 2, d.id)
      }
    }
  }
})
