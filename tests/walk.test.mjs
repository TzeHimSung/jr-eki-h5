import { controller as startController } from '../src/core/controller.ts'
import * as osaka from '../src/stations/osaka/world.ts'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeGuide } from '../src/core/route.ts'
const { places, start, ramps, rampY, walkY } = osaka
const controller = (hero, camera) => startController(hero, camera, osaka)
const guide = makeGuide(osaka)

test('All named public spaces connect to the station on foot', () => {
  const back = guide(start)
  for (const p of places) {
    assert.equal(walkY(p.x, p.y, p.z), p.y, p.name)
    const path = back(p)
    assert.ok(path.length, p.name)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      for (let j = 1; j <= 10; j++) {
        const u = j / 10
        const h = walkY(a.x + (b.x - a.x) * u, a.y, a.z + (b.z - a.z) * u)
        assert.ok(h !== undefined && Math.abs(h - (a.y + (b.y - a.y) * u)) < 0.001, p.name)
      }
    }
  }
})
test('Both escalator lanes work across all landings', () => {
  for (const r of ramps)
    for (const dir of [1, -1])
      for (let i = 0; i <= 24; i++) {
        const z = r.from + ((r.to - r.from) * i) / 24
        assert.equal(walkY(r.x + dir * 2, rampY(r, z), z), rampY(r, z))
      }
})
test('Rapier lets the player walk in both directions on every flight', async () => {
  const cam = new PerspectiveCamera()
  const c = await controller({ root: new Group(), animate() {} }, cam)
  for (const r of ramps)
    for (const dir of [1, -1]) {
      const startZ = dir === 1 ? r.from : r.to
      const endZ = dir === 1 ? r.to : r.from
      const dz = Math.sign(endZ - startZ),
        height = dir === 1 ? r.y : r.y + 6
      c.warp(r.x, height, startZ - dz, dz === 1 ? Math.PI : 0)
      c.keys.add('KeyW')
      for (let i = 0; i < 390; i++) c.frame(1 / 60, i / 60)
      assert.ok(
        Math.abs(c.p.y - height - 6 * dir) < 0.01 && dz * (c.p.z - endZ) > 0.35,
        JSON.stringify({ r, dir, stopped: c.p.toArray() }),
      )
    }
})
test('The navigation paths can be followed with the real player collider', async () => {
  const c = await controller({ root: new Group(), animate() {} }, new PerspectiveCamera())
  for (const target of places) {
    const path = guide(target)(start)
    assert.ok(path.length, target.name)
    c.warp(start.x, start.y, start.z)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      for (let j = 0; j < 10; j++) c.step((b.x - a.x) / 10, (b.z - a.z) / 10)
      assert.ok(
        c.p.distanceTo(b) < 0.02,
        JSON.stringify({ target: target.name, i, a, b, stopped: c.p.toArray() }),
      )
    }
  }
})
test('The 2F spawn faces the station entrance with Grand Front behind both hero and camera', async (t) => {
  const hero = { root: new Group(), animate() {} }
  const camera = new PerspectiveCamera()
  const c = await controller(hero, camera)
  t.after(() => c.dispose())
  c.frame(0, 0)
  assert.equal(osaka.floorNames[osaka.floorIndex(c.p.y)], '2F')
  assert.equal(osaka.zone(c.p).jp, 'アトリウム広場')
  const entrance = ramps.find((r) => r.y === 6 && r.to === -52)
  const mall = places.find((p) => p.name === 'Grand Front 南馆')
  const towardEntry = new Vector3(entrance.x, entrance.y, entrance.from).sub(c.p).normalize()
  const towardMall = new Vector3().copy(mall).sub(c.p).normalize()
  for (const obj of [hero.root, camera]) {
    const forward = obj.getWorldDirection(new Vector3())
    assert.ok(forward.dot(towardEntry) > 0.99)
    assert.ok(forward.dot(towardMall) < -0.99)
  }
  assert.ok(camera.position.z < c.p.z)
  assert.ok(camera.position.z > mall.z)
})

test('Walking straight enters the station and turning around reaches Grand Front on 2F', async (t) => {
  const c = await controller({ root: new Group(), animate() {} }, new PerspectiveCamera())
  t.after(() => c.dispose())
  function walkForward() {
    c.keys.add('KeyW')
    c.keys.add('ShiftLeft')
    for (let i = 0; i < 450; i++) c.frame(1 / 50, i / 50)
  }
  walkForward()
  assert.equal(osaka.zone(c.p).jp, '時空の広場')
  c.warp(start.x, start.y, start.z)
  c.turn(Math.PI / 0.0028, 0)
  walkForward()
  assert.equal(c.p.y, 6)
  assert.equal(osaka.zone(c.p).name, 'Grand Front 南馆')
})

test('Navigation never teleports from the plaza to a different floor', () => {
  const route = guide(places.find((p) => p.name === 'DIAMOR 大阪'))(start)
  assert.deepEqual([...new Set(route.map((v) => v.y).filter((y) => y % 6 === 0))], [6, 0, -6])
  const upstairs = guide(places.find((p) => p.jp === '時空の広場'))(start)
  assert.deepEqual([...new Set(upstairs.map((v) => v.y).filter((y) => y % 6 === 0))], [6, 12, 18])
})
