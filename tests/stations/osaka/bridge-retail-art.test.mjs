import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3 } from 'three'
import { localPoint } from '../../../src/core/world.ts'
import { bridgePublic, bridgePaid, platformShops } from '../../../src/stations/osaka/station/jrStandsLayout.ts'
import { tracks, platformAt, platforms, trackAt } from '../../../src/stations/osaka/rail/rail.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { preparePosters } = await import('../../../src/stations/osaka/signage/posters.ts')
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
preparePosters()
const scene = new Scene()
const refresh = [station(scene), transport(scene), halls(scene)],
  signage = wayfinding(scene)
function update(p, t = 0) {
  for (const fn of refresh) fn(t, p)
  signage(p)
  scene.updateMatrixWorld(true)
}
const inside = (o, root) => o === root || (!!o.parent && inside(o.parent, root))
function cast(objects, a, v, len) {
  const meshes = []
  for (const obj of objects)
    obj.traverseVisible((o) => {
      if (o.isMesh) meshes.push(o)
    })
  return new Raycaster(new Vector3(...a), new Vector3(...v), 0, len)
    .intersectObjects(meshes, false)
    .filter((i) => !i.object.material.transparent)
}
test('Each shop is visible in the installed station, including both sides of the Bridge Gate partition', () => {
  for (const s of [bridgePublic, ...bridgePaid, ...platformShops]) {
    const [x, z] = localPoint(s.x, s.z, s.yaw, 0, 2.71)
    update({ x, y: s.y, z })
    const root = scene.getObjectByName(s.y === 12 ? 'Bridge Gate shops' : 'Platform 11 shops')
    assert.ok(root?.visible, s.name)
    const v = [-Math.sin(s.yaw), 0, -Math.cos(s.yaw)]
    const hit = cast([scene], [x, s.y + 2.721, z], v, 3.31)[0]
    assert.ok(
      hit && inside(hit.object, root) && hit.object.material.map?.isCanvasTexture,
      s.name + ' ' + JSON.stringify(hit?.point),
    )
  }
  update({ x: 327, y: 0, z: 183 })
  for (const name of ['Bridge Gate shops', 'Platform 11 shops'])
    assert.equal(scene.getObjectByName(name).visible, false)
})

test('The rear of the shops on 11 does not overlap wall displays and the queue lane remains open', () => {
  const platform = platforms.find((p) => p.number === 11)
  const island = scene.getObjectByName('island-11')
  assert.ok(island)
  const root = scene.getObjectByName('Platform 11 shops')
  assert.ok(root)
  for (const s of platformShops) {
    update(s)
    const [x, z] = localPoint(s.x, s.z, s.yaw, 0, 2)
    for (const sign of [-1, 1]) {
      const [X, Z] = localPoint(s.x, s.z, s.yaw, (sign * s.width) / 2, -s.depth)
      const surveyed = platformAt(platform, X)
      const clearance = Z - (surveyed.z - surveyed.width / 2)
      assert.ok(clearance > 0.24)
    }
    for (const [u, v] of [
      [0, 1.8],
      [-s.width * 0.37, 1.12],
      [s.width * 0.37, 1.12],
    ]) {
      const [a, b] = localPoint(x, z, s.yaw, u, 0)
      const hit = cast([island], [a, 6 + v, b], [0, 0, -1], s.depth + 2.09)
      assert.ok(!hit.length, JSON.stringify(hit[0]?.point))
    }
    const track = tracks.find((t) => t.number === 11)
    for (const t of [0, 12, 40, 78, 115, 167]) {
      const pos = platformAt(platform, s.x, 2.474)
      update(pos, t)
      const target = trackAt(track, s.x + 12)
      const toward = [0, 0, 1]
      for (const h of [0.63, 1.12, 1.715]) {
        const hit = cast([root], [pos.x, pos.y + h, pos.z], toward, target.z - pos.z)
        assert.equal(hit.length, 0)
      }
    }
  }
})
test('The sales room stays behind the north-south walkway and the paid side remains clear of the six flights', () => {
  update({ x: 14, y: 12, z: 1 })
  const shops = scene.getObjectByName('Bridge Gate shops')
  assert.ok(shops)
  const paths = [
    [-2, -44, 0, 1, 88],
    [17.52, -50, 0, 1, 93],
  ]
  for (const r of w.ramps.filter((r) => r.platform && r.to.y === 12)) paths.push([17.52, r.to.z, 1, 0, 16.44])
  for (const [x, z, dx, dz, l] of paths)
    for (const h of [0.52, 1.06, 1.58, 2.24]) {
      const hits = cast([shops], [x, 12 + h, z], [dx, 0, dz], l)
      assert.equal(hits.length, 0, JSON.stringify(hits[0]?.point))
    }
})

test('The iicot associate stands behind the till, inside the shop and clear of the product racks', () => {
  const [s] = bridgePaid
  const [x, z] = localPoint(s.x, s.z, s.yaw, 0, -2.769)
  const staff = w.staff.find((p) => p.y === 12 && Math.hypot(p.x - x, p.z - z) < 0.15)
  assert.ok(staff && staff.role === 'retail')
  const root = scene.getObjectByName('Bridge Gate shops')
  update(s)
  for (const dx of [-0.24, 0, 0.24])
    for (const dz of [-0.24, 0, 0.24]) {
      assert.equal(cast([root], [x + dx, 12.039, z + dz], [0, 1, 0], 1.83).length, 0)
    }
  assert.equal(cast([root], [x, 13.581, z], [-1, 0, 0], 1.88).length, 0)
  assert.ok(cast([root], [x, 12.61, z], [-1, 0, 0], 0.84).length)
})

test('Both complete station-bento inscriptions clear the corner posts on the short returns', () => {
  const s = platformShops[1]
  update(s)
  const root = scene.getObjectByName('Platform 11 shops')
  for (const side of [-1, 1]) {
    const dir = [-side * Math.cos(s.yaw), 0, side * Math.sin(s.yaw)]
    const texels = []
    for (let j = -98; j <= 98; j++) {
      const [x, z] = localPoint(s.x, s.z, s.yaw, side * (s.width / 2 + 0.631), -s.depth / 2 + j * 0.01)
      const hit = cast([root], [x, 8.72, z], dir, 0.702)[0]
      const m = hit?.object.material
      if (m?.alphaTest > 0.1) texels.push(hit.uv.x * m.map.image.width)
    }
    const inscription = Math.max(...texels) - Math.min(...texels)
    assert.ok(inscription > 872, [side, inscription])
  }
})
