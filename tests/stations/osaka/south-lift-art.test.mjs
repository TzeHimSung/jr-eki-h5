import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Scene, Vector3 } from 'three'

const ink = []
const ctx = new Proxy({ fillText: (s) => ink.push(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

async function fixture() {
  const { southLiftArt } = await import('../../../src/stations/osaka/lifts/southLiftArt.ts')
  const { southExpress: r } = await import('../../../src/stations/osaka/districts/south/sunLayout.ts')
  const scene = new Scene()
  ink.length = 0
  const animate = southLiftArt(scene),
    cabin = scene.getObjectByName('South express cabin')
  const update = (s) => {
    animate(0, { x: r.x, y: s?.y ?? 0, z: r.z + 2.1 }, s)
    scene.updateMatrixWorld(true)
  }
  const landings = ['1F', '14F', '16F'].map((f) => scene.getObjectByName('South lift ' + f))
  const point = (car, y, x, h, z) => new Vector3(r.x + r.offset * car + x, y + h, r.z + z)
  const blocked = (group, car, y, x, h) => hit(group, point(car, y, x, h, 2.1), point(car, y, x, h, -1.68))
  update()
  return { r, landings, cabin, update, point, blocked }
}

function hit(group, a, b) {
  const dir = b.clone().sub(a)
  const ray = new Raycaster(a, dir.clone().normalize(), 0, dir.length())
  ray.layers.enableAll()
  return ray.intersectObject(group)[0]
}

test('South express 11 and 12 have signed, closed fronts and a solid housing on all three landings', async () => {
  const { r, landings, cabin, point, blocked } = await fixture()
  assert.equal(cabin.visible, false)
  for (const text of ['LUCUA', 'SOUTH', 'DINING', '14F', '16F', '11', '12'])
    assert.ok(ink.includes(text), text)
  for (const [i, g] of landings.entries()) {
    const y = r.levels[i],
      bounds = new Box3().setFromObject(g)
    g.traverse((o) => assert.equal(o.layers.mask, 1))
    assert.ok(bounds.min.x >= r.x - 3.301 && bounds.max.x <= r.x + 3.301)
    assert.ok(bounds.min.z >= r.z - 3.081 && bounds.max.z <= r.z + 0.091)
    assert.ok(bounds.min.y >= y - 0.001 && bounds.max.y <= y + 4.271)
    for (const car of [-1, 1]) {
      for (const x of [-0.49, 0, 0.49]) assert.ok(blocked(g, car, y, x, 1.55), g.name + ' door ' + car)
      assert.ok(hit(g, point(car, y, 0, 1.55, -4), point(car, y, 0, 1.55, -1.6)), g.name + ' back')
      assert.ok(hit(g, point(car, y, car * 2, 1.55, -1.6), point(car, y, 0, 1.55, -1.6)), g.name + ' side')
    }
  }
})

test('Only the docked pair opens, with matched, centre-parting leaves and a clear boarding path', async () => {
  const { r, landings, cabin, update, blocked } = await fixture()
  for (const car of [-1, 1])
    for (const [i, y] of r.levels.entries()) {
      const ride = { car, y, from: y, to: r.levels[(i + 1) % 3], floor: [1, 14, 16][i] }
      update({ ...ride, open: 0.5 })
      for (const g of [landings[i], cabin])
        for (const d of [-1, 1]) {
          assert.ok(blocked(g, car, y, d * 0.48, 1.55), 'half-open panel')
          assert.ok(!blocked(g, car, y, d * 0.26, 1.55), 'half-open gap')
        }
      update({ ...ride, open: 1 })
      for (const g of [landings[i], cabin])
        for (const x of [-0.685, 0, 0.685])
          for (const h of [0.08, 1.55, 2.35]) {
            assert.ok(!blocked(g, car, y, x, h), JSON.stringify([g.name, x, h]))
          }
      for (const [j, g] of landings.entries()) {
        assert.ok(blocked(g, -car, r.levels[j], 0, 1.55), g.name + ' other car')
        if (i !== j) assert.ok(blocked(g, car, r.levels[j], 0, 1.55), g.name + ' remote door')
      }
    }
  update()
  assert.ok(!cabin.visible && blocked(landings[2], 1, 65, 0, 1.55))
})

test('The marble concourse and dark dining landings share live indicators but not the 1F door wrap', async () => {
  const { landings, point, blocked, update } = await fixture()
  const front = (i, y, x, h) =>
    hit(landings[i], point(0, y, x, h, 1), point(0, y, x, h, -0.1)).object.material
  const stone = front(0, 0, 0.759, 1.763)
  assert.ok(stone.map && stone.isMeshStandardMaterial)
  assert.ok(blocked(landings[0], 1, 0, 0.3, 1.6).object.material.isMeshBasicMaterial)
  for (const [i, y] of [
    [1, 56],
    [2, 65],
  ]) {
    const metal = blocked(landings[i], 1, y, 0.3, 1.6).object.material
    assert.ok(metal.isMeshStandardMaterial && metal.color.r < 0.24)
  }
  const left = front(0, 0, -0.493, 2.281).map,
    right = front(0, 0, 0.493, 2.281).map
  assert.equal(left, front(1, 56, -0.493, 2.281).map)
  const [a, b] = [left.version, right.version]
  update({ car: -1, from: 65, to: 0, y: 56, floor: 14, open: 1 })
  assert.ok(left.version > a && right.version === b)
  assert.ok(blocked(landings[1], -1, 56, 0, 1.55), 'no stop on a through trip')
})

test('The moving cabin alone encloses the travelling camera and displays the passing floor', async () => {
  const { cabin, landings, update, point, blocked } = await fixture()
  cabin.traverse((o) => assert.equal(o.layers.mask, 2))
  const ride = { car: -1, from: 0, to: 65, y: 31.7, open: 0, floor: 8 }
  ink.length = 0
  update(ride)
  assert.ok(cabin.visible)
  assert.ok(ink.includes('8'), 'show 8 rather than the height or the target')
  assert.ok(cabin.position.distanceTo(point(-1, 31.7, 0, 0, 0)) < 0.001)
  const eye = point(-1, 31.7, 0, 1.55, -1.68)
  for (const [x, y, z] of [
    [0, 0, 4],
    [0, 0, -4],
    [-4, 0, 0],
    [4, 0, 0],
    [0, 3, 0],
    [0, -3, 0],
  ]) {
    assert.ok(hit(cabin, eye, eye.clone().add(new Vector3(x, y, z))), JSON.stringify({ x, y, z }))
  }
  ink.length = 0
  update({ ...ride, y: 32 })
  assert.equal(ink.length, 0, 'no per-frame texture redraw')
  update({ ...ride, y: 56, floor: 14 })
  assert.ok(ink.includes('14'))
  assert.ok(blocked(cabin, -1, 56, 0, 1.55) && blocked(landings[1], -1, 56, 0, 1.55))
  update({ ...ride, y: 65, floor: 16, open: 1 })
  assert.ok(!blocked(cabin, -1, 65, 0, 1.55) && !blocked(landings[2], -1, 65, 0, 1.55))
})

test('Cabin hardware lines the perimeter without obstructing the rider or the mirror-side handrail', async () => {
  const { cabin, update, point } = await fixture()
  update({ car: 1, from: 65, to: 56, y: 61, open: 0, floor: 15 })
  const at = (x, h, z) => point(1, 61, x, h, z)
  const eye = at(0, 1.55, -1.68)
  for (const x of [-1.18, 1.18]) assert.ok(!hit(cabin, eye, at(x, 1.55, -1.68)))
  for (const [x, z] of [
    [1.2, -1.68],
    [-1.2, -1.68],
    [0, -2.81],
  ]) {
    assert.ok(hit(cabin, at(0, 0.88, -1.68), at(x, 0.88, z)), 'missing handrail')
  }
  for (const x of [0, 0.711, -0.711, 1.24, -1.24])
    for (const h of [0.017, 1.55, 2.396, 2.62]) {
      const target = at(x, h, -0.14)
      assert.ok(hit(cabin, eye, target.lerp(eye, -0.5)), 'open joint ' + [x, h])
    }
  for (const text of ['開', '閉', '非常']) assert.ok(ink.includes(text), text)
  const display = hit(cabin, at(0, 2.515, -1.68), at(0, 2.515, 0))
  assert.ok(display?.object.material.map && display.object.material.isMeshBasicMaterial)
})

test('The panel opposite the doors is a real cabin mirror facing the entering passenger', async () => {
  const { cabin, point, update } = await fixture()
  update({ car: -1, from: 0, to: 56, y: 0, open: 1, floor: 1 })
  const hit0 = hit(cabin, point(-1, 0, 0, 1.55, -1.19), point(-1, 0, 0, 1.55, -2.95))
  assert.equal(hit0.object.isReflector, true)
  assert.equal(hit0.object.layers.mask, 2)
  assert.ok(hit0.object.getRenderTarget().width >= 1024)
})
