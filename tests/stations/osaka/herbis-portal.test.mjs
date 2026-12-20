import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { landing } from '../../../src/core/lift.ts'
import { localPoint } from '../../../src/core/world.ts'

const words = []
globalThis.document = {
  createElement() {
    const text = []
    words.push(text)
    const ctx = new Proxy({ fillText: (s) => text.push(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
    return { text, getContext: () => ctx }
  },
}
const { herbisPortal } = await import('../../../src/stations/osaka/lifts/herbisPortal.ts')
const lift = {
  x: -233.485,
  z: 154.302,
  levels: [-6, 0, 6],
  numbers: [-2, -1, 1],
  shaft: { yaw: 1.6873, width: 2.72, depth: 3.04, approach: 1.54, sides: [-1, 1, -1] },
}

function fixture(i) {
  const scene = new T.Group(),
    led = new T.MeshBasicMaterial(),
    { g, slide } = herbisPortal(scene, lift, i, led)
  scene.updateMatrixWorld(true)
  const y = lift.levels[i],
    side = lift.shaft.sides[i]
  const pos = ([u, h, v]) => {
    const [x, z] = localPoint(lift.x, lift.z, lift.shaft.yaw, side * u, side * v)
    return new T.Vector3(x, y + h, z)
  }
  const ray = (from, to) => {
    const start = pos(from),
      axis = pos(to).sub(start),
      distance = axis.length()
    return new T.Raycaster(start, axis.normalize(), 0, distance).intersectObject(scene)[0]
  }
  const front = (u, h) => ray([u, h, 2.8], [u, h, 0.6])
  const doors = g.children.filter((o) => Number.isFinite(o.userData.slideOpenX))
  return { g, slide, doors, led, ray, front }
}

test('each HERBIS stop faces its own landing, with its floor sign, right readout and tactile pad', () => {
  const titles = [
    ['B2', 'ガーデンアベニュー'],
    ['B1', 'バスのりば'],
    ['1F', 'オフィスエントランス'],
  ]
  for (const [i, y] of lift.levels.entries()) {
    const { front, led, g } = fixture(i)
    const header = front(0, 2.43)?.object.material.map
    assert.ok(header?.isCanvasTexture)
    for (const s of titles[i]) assert.ok(header.image.text.includes(s), s)
    assert.equal(front(0.94, 1.605)?.object.material, led)
    const p = landing(lift, y)
    const rc = new T.Raycaster(new T.Vector3(p.x, y + 0.32, p.z), new T.Vector3(0, -1, 0), 0, 0.31)
    assert.ok(rc.intersectObject(g)[0])
  }
  assert.ok(!words.flat().some((s) => /JR|大阪駅/.test(s)))
})

test('the two stainless leaves seal the centre, slide behind the jambs and clear a 1.17 m doorway', () => {
  const landings = lift.levels.map((_, i) => fixture(i))
  for (const { front, g, slide, doors } of landings) {
    assert.equal(doors.length, 2)
    for (const door of doors) {
      assert.equal(door.position.x, door.userData.slideClosedX)
      assert.equal(door.material, landings[0].doors[0].material)
      assert.ok(door.material.map.isCanvasTexture && !door.material.transparent)
    }
    for (const gap of [0, 0.5, 1, 0]) {
      slide(gap)
      g.updateMatrixWorld(true)
      for (const { position, userData } of doors) {
        const expected = T.MathUtils.lerp(userData.slideClosedX, userData.slideOpenX, gap)
        assert.ok(Math.abs(position.x - expected) < 1e-6)
      }
      assert.ok(front(0, 0.0002), 'sill closes the gap to the floor')
      for (const u of [-0.598, -0.578, -0.32, -0.28, -0.0001, 0, 0.0001, 0.28, 0.32, 0.578, 0.598])
        for (const h of [0.05, 1.04, 1.57, 2.187])
          assert.equal(!!front(u, h), Math.abs(u) >= 0.585 * gap, JSON.stringify([g.name, gap, u, h]))
    }
  }
})

test('the shell seals its returns, soffit and base without obstructing the cabin or the approach', () => {
  for (const [i, height] of [4.34, 6, 3.89].entries()) {
    const { ray, front, g } = fixture(i)
    for (const u of [-1.29, 0, 1.29])
      for (const v of [-1.48, 0, 1.48]) {
        const roof = ray([u, height + 0.32, v], [u, height - 0.18, v])
        assert.ok(Math.abs(roof?.point.y - lift.levels[i] - height) < 0.01, g.name)
        assert.ok(ray([u, -0.26, v], [u, 0.06, v]))
      }
    for (const h of [-0.0002, 0.071, 1.64, 2.199, 2.563, height - 0.027]) {
      for (const u of [-1.32, 0, 1.32]) {
        assert.ok(ray([u, h, -2.4], [u, h, -1.21]))
        if (h >= 2.199) assert.ok(front(u, h))
      }
      for (const v of [-1.45, 0, 1.45])
        for (const d of [-1, 1]) assert.ok(ray([d * 2.4, h, v], [d * 1.2, h, v]))
    }
    for (const u of [-1.199, 0, 1.199])
      for (const v of [-1.406, 0, 1.406]) assert.ok(!ray([u, 0.04, v], [u, 2.488, v]))
    for (const u of [-0.94, 0, 0.94]) {
      assert.ok(!ray([u, 0.055, 1.596], [u, height, 1.596]))
      assert.ok(!ray([u, 0.055, 3.06], [u, height, 3.06]))
    }
  }
})
