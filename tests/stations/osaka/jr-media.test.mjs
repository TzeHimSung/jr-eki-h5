import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Scene, Vector3, Raycaster } from 'three'
import { walkY, gates } from '../../../src/stations/osaka/world.ts'
import { localPoint } from '../../../src/core/world.ts'
import { artPillars } from '../../../src/stations/osaka/districts/west/inogateLayout.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { westArt } = await import('../../../src/stations/osaka/districts/west/westArt.ts')
const scene = new Scene()
const view = halls(scene)
const { lucuaArt } = await import('../../../src/stations/osaka/districts/north/lucua.ts')
lucuaArt(scene)
const showWest = westArt(scene)
scene.updateMatrixWorld(true)
const panels = (g, condition) => {
  const panels = []
  g?.traverse((o) => {
    if (!o.isInstancedMesh || !condition(o)) return
    for (let i = 0; i < o.count; i++) {
      const m = new Matrix4()
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      const p = new Vector3().setFromMatrixPosition(m)
      const dim = new Vector3().setFromMatrixScale(m)
      const normal = new Vector3().setFromMatrixColumn(m, 2).normalize()
      panels.push({ o, dim, p, normal })
    }
  })
  return panels
}
const ads = (g) => panels(g, (o) => o.material.name === 'Station portrait display')
const diagonal = ({ dim }) => Math.hypot(dim.x, dim.y) / 0.0254

test('The 2026 six-station-passage package has 93 panels, including the twelve 65-inch West Art screens', () => {
  let count = 0
  for (const [zone, total] of [
    ['LUCUA', 30],
    ['Central', 12],
    ['South', 10],
    ['Sakurabashi', 13],
    ['Bridge', 16],
  ]) {
    const g = scene.getObjectByName('JR displays ' + zone)
    const list = ads(g)
    assert.equal(list.length, total, zone)
    count += list.length
    for (const panel of list) {
      assert.ok(Math.abs(diagonal(panel) - 70) < 0.1, zone)
      const { p, normal } = panel
      const y = zone === 'Bridge' ? 12 : 0
      assert.ok(p.y > y + 1.23 && p.y < y + 4.28)
      const test = p.clone().addScaledVector(normal, 0.78)
      const hit = new Raycaster(test, normal.clone().negate(), 0, 0.87).intersectObject(g)[0]
      assert.ok(hit && hit.object === panel.o, JSON.stringify([zone, p, hit?.point]))
    }
  }
  const displays = panels(scene.getObjectByName('West Gate displays'), (o) => o.material.uniforms?.moment)
  assert.equal(displays.length, 12)
  assert.equal(displays.length + count, 93)
  assert.equal(artPillars.filter(([, z]) => z < -5).length, 4)
  for (const panel of displays) assert.ok(Math.abs(diagonal(panel) - 65) < 0.1)
})

test('Midosuji has three rows of two-sided 70-inch pillars both north and south, with a clear tactile aisle', () => {
  const panels = ads(scene.getObjectByName('JR displays Midosuji'))
  assert.equal(panels.length, 42)
  assert.equal(new Set(panels.map((a) => a.p.x)).size, 3)
  assert.equal(panels.filter((a) => a.p.z > 0).length, 24)
  for (const panel of panels) {
    assert.ok(Math.abs(diagonal(panel) - 70) < 0.1)
    const { p, normal } = panel
    assert.ok(Math.abs(normal.z) > 0.99)
    assert.equal(walkY(p.x, 0, p.z - normal.z * 0.29), undefined)
    assert.equal(walkY(p.x, 0, p.z + normal.z * 0.825, 0.31), 0)
  }
  for (let z = -56; z < 45; z += 0.6) assert.equal(walkY(120, 0, z, 0.32), 0)
})

test('Hanging displays never cover the walking lane. The cabinets and returned faces at the other gates have solid footprints', () => {
  for (const zone of ['Central', 'South', 'Sakurabashi', 'Bridge', 'LUCUA']) {
    const list = ads(scene.getObjectByName('JR displays ' + zone))
    assert.ok(list.length)
    for (const { p, normal, dim } of list) {
      const back = p.clone().addScaledVector(normal, -0.24)
      const y = zone === 'Bridge' ? 12 : 0
      if (walkY(back.x, y, back.z, 0.21) !== undefined)
        assert.ok(p.y - dim.y / 2 >= y + 2.26, JSON.stringify([zone, p]))
    }
  }
  for (const g of gates) {
    // Use every real lane. The gap between the two Central rows has
    // a divider with a public stamp desk and lockers, not a passage.
    for (const lane of g.passages)
      for (const d of [-1.8, -1.33, 1.33, 1.8, 3.1]) {
        const [x,z] = localPoint(g.x, g.z, g.yaw, g.sign * d, lane.v)
        assert.equal(walkY(x, g.y, z, 0.31), g.y, JSON.stringify([g.name,x,z]))
      }
  }
})

test('Portrait panels respect the 15 second program and stay synchronised without per-frame canvas uploads', () => {
  const g = scene.getObjectByName('JR displays Central')
  const frames = ads(g)
  assert.ok(frames.length)
  const textures = new Set(frames.map((p) => p.o.material.map))
  assert.equal(textures.size, 1)
  const [map] = textures
  const sample = (t) => {
    view(t, { x: -3, y: 0, z: -4 })
    return map.offset.toArray()
  }
  const version = map.version,
    first = sample(0.01)
  assert.deepEqual(sample(14.99), first)
  assert.notDeepEqual(sample(15.02), first)
  assert.notDeepEqual(sample(60.05), first)
  const mido = ads(scene.getObjectByName('JR displays Midosuji'))[0].o.material.map
  assert.notDeepEqual(sample(180), first)
  assert.deepEqual(mido.offset.toArray(), first)
  assert.deepEqual(sample(360.01), first)
  sample(342 * 60)
  assert.equal(frames[0].o.material.color.r, 0)
  sample((342 + 360) * 60)
  assert.equal(frames[0].o.material.color.r, 1)
  assert.equal(map.version, version)
  assert.equal(g.visible, true)
  view(80, { x: 481, y: 6, z: -171 })
  assert.equal(g.visible, false)
})

test('The paid M2 passage keeps the north wall panel and the six-sheet landscape south of the crosswalk', () => {
  const murals = panels(scene, (o) => o.material.name === 'Central M2 posters')
  assert.equal(murals.length, 2)
  for (const { p, dim, normal } of murals) {
    assert.ok(p.x > -43 && p.x < -42.8 && normal.x > 0.999)
    assert.ok(Math.abs(dim.y - 2.06) < 0.01 && p.y - dim.y / 2 > 3.12 && p.y + dim.y / 2 < 5.59)
    assert.ok(p.z < -36 || p.z > 31)
    assert.ok(Math.abs(dim.x - (p.z > 31 ? 4.368 : 7.28)) < 0.01)
  }
  for (const z of [-49.6, -30.1, 27, 35]) {
    const target = new Vector3(-40, 4.661, z)
    const hits = new Raycaster(target, new Vector3(-1, 0, 0), 0, 3.2).intersectObject(scene)
    assert.ok(
      hits.some((h) => !h.object.material.transparent),
      z,
    )
  }
  for (const z of [10.42, 11.6, 12.78]) {
    const target = new Vector3(-40, 4.652, z)
    const hits = new Raycaster(target, new Vector3(-1, 0, 0), 0, 8.46).intersectObject(scene)
    assert.equal(hits.length, 0, z)
  }
})

test('Each south kiosk and Sakurabashi pier serves only its documented viewing directions', async () => {
  const { jrDisplays } = await import('../../../src/stations/osaka/signage/jrMediaLayout.ts')
  for (const [zone, layout] of [
    ['South', ['ENSW', 'ENSW', 'EW']],
    ['Sakurabashi', ['E', 'EW', 'EW', 'ENSW', 'ENSW']],
  ]) {
    const items = ads(scene.getObjectByName('JR displays ' + zone))
    const matches = jrDisplays[zone].map(([x, z]) =>
      items
        .filter((a) => Math.hypot(a.p.x - x, a.p.z - z) < 1.22)
        .map(({ normal: n }) => (Math.abs(n.x) > 0.99 ? (n.x > 0 ? 'E' : 'W') : n.z > 0 ? 'S' : 'N'))
        .sort()
        .join(''),
    )
    assert.deepEqual(matches, layout, zone)
  }
})

test('The West Art run lasts four of the 24 slots. Midnight and a return from off screen use the station clock', () => {
  const west = panels(scene.getObjectByName('West Gate displays'), (o) => o.material.uniforms?.moment)[0]
  const sample = (time) => {
    showWest(time, { x: -215, z: -21, y: 0 })
    return west.o.material.uniforms.program?.value
  }
  assert.equal(sample(0), -1)
  assert.equal(sample(59.99), -1)
  assert.ok(sample(60) >= 0)
  assert.notEqual(sample(60), sample(75))
  assert.ok(sample(359.99) >= 0)
  assert.equal(sample(360), -1)
  showWest(475, { x: 115, z: -8, y: 0 })
  assert.ok(sample(501) >= 0)
  assert.equal(sample(342 * 60), -2)
  assert.equal(sample(702 * 60), -1)
})

test('Central has an end panel each way on all four cases, and paired east panels at the two ends of the hall', async () => {
  const { jrDisplays } = await import('../../../src/stations/osaka/signage/jrMediaLayout.ts')
  const items = ads(scene.getObjectByName('JR displays Central'))
  const normals = jrDisplays.Central.map(([, z]) =>
    items
      .filter((a) => Math.abs(a.p.z - z) < 3.5)
      .map(({ normal: n }) => (n.x > 0.99 ? 'E' : n.z > 0.99 ? 'S' : 'N'))
      .sort()
      .join(''),
  )
  assert.deepEqual(normals, ['EENS', 'NS', 'NS', 'EENS'])
})
test('LUCUA screen top edges clear the actual overhead lighting in both directions', () => {
  const faces = ads(scene.getObjectByName('JR displays LUCUA'))
  for (const { p, o, dim, normal } of faces) {
    for (const off of [-0.357, 0, 0.357]) {
      const target = p.clone()
      target.y += dim.y * 0.5 - 0.02
      target.z += off
      const eye = p.clone().addScaledVector(normal, 4.1)
      eye.y = 1.6
      const hits = new Raycaster(
        eye,
        target.clone().sub(eye).normalize(),
        0,
        target.distanceTo(eye) + 0.01,
      ).intersectObject(scene)
      assert.ok(
        hits[0]?.object === o,
        JSON.stringify([target, hits[0]?.point, hits[0]?.object.geometry.type]),
      )
    }
  }
})
