import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer/simplifier'
import { skylineLod } from '../src/stations/osaka/skylineLod.ts'

test('City proxies replace complete distant clusters and restore tiles near the viewer or at the skyline cutoff', async () => {
  await MeshoptSimplifier.ready
  const scene = new T.Scene()
  const lod = skylineLod(scene, ['-2:0', '-1:0'])
  const walls = new T.MeshStandardMaterial()
  function tile(x) {
    const g = new T.Group()
    g.userData = { x, z: 57 }
    g.add(new T.Mesh(new T.BoxGeometry(10, 20, 10).translate(x, 10, 57), walls))
    return g
  }
  const west = tile(-173),
    east = tile(-58)
  const check = (x, shown, above = true) => {
    lod.update({ x, y: above ? 0 : -6, z: 57 }, above)
    assert.deepEqual(
      scene.children.filter((c) => c.visible),
      shown,
    )
  }
  lod.add('-2:0', west)
  check(500, [west])
  assert.equal(scene.getObjectByName('skyline-proxy'), undefined)
  lod.add('-1:0', east)
  check(0, [west, east])
  lod.update({ x: 500, y: 0, z: 57 }, true)
  const proxy = scene.getObjectByName('skyline-proxy')
  assert.equal(proxy.children.length, 1)
  assert.equal(proxy.children[0].material, walls)
  assert.ok(proxy.children[0].geometry.index.count > 0)
  check(500, [proxy])
  check(390, [proxy])
  check(300, [west, east])
  check(390, [west, east])
  check(1000, [east])
  check(500, [], false)
  check(500, [proxy])
})
