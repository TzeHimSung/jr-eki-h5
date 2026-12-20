import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { carillonClock } from '../../../src/stations/osaka/districts/north/carillonLayout.ts'

const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { clockwork } = await import('../../../src/stations/osaka/station/stationClocks.ts')
const scene = new Scene()
const tick = clockwork(scene)
const { x, y, z } = carillonClock
tick(0)
scene.updateMatrixWorld(true)
const meshes = scene.getObjectsByProperty('isMesh', true).filter((m) => !m.material.transparent)

function hit(origin, dir, distance) {
  return new Raycaster(origin, dir, 0, distance).intersectObjects(meshes, false)[0]
}

test('the diagonal timber seat and open four-post frame stand on the 2F clock footprint', () => {
  const down = new Vector3(0, -1, 0)
  const top = (u, v) => hit(new Vector3(x + u, y + 1.95, z + v), down, 2)?.point.y
  assert.ok(top(0, 0) > y + 1.3)
  for (const [u, v] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const seat = top(1.28 * u, 1.28 * v)
    assert.ok(seat > y + 0.35 && seat < y + 0.55, 'missing bench corner')
    assert.equal(top(1.49 * u, 1.49 * v), undefined)
    assert.equal(top(u - v, u + v), undefined)
    const post = hit(new Vector3(x + u * 2, y + 2.4, z + v * 2), new Vector3(-u, 0, -v), 1.6)
    assert.ok(post && post.distance > 1, 'missing square post')
  }
  const diagonal = new Vector3(1, 0, 1).normalize()
  assert.equal(hit(new Vector3(x - 1, y + 2.4, z - 1), diagonal, 3), undefined)
})

test('the vane above the dials marks geographic rather than station-grid north', () => {
  const down = new Vector3(0, -1, 0)
  const crown = hit(new Vector3(x, y + 10, z), down, 1)
  assert.ok(crown && crown.point.y < y + 9.85, 'missing weather vane')
  const north = new Vector3(0.523, 0, -0.853).normalize()
  for (let i = 0; i < 4; i++) {
    const radial = north.clone().applyAxisAngle(down, (i * Math.PI) / 2)
    const eye = new Vector3(x, y + 8.82, z).addScaledVector(radial, 0.65)
    assert.ok(hit(eye, radial.negate(), 0.18), 'missing compass marker ' + i)
  }
})

test('thirteen bells hang inside and outside the frame on staggered arms above visitors', () => {
  const bells = []
  for (const mesh of meshes) {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'LatheGeometry') continue
    const matrix = new Matrix4()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const p = new Vector3().setFromMatrixPosition(matrix).applyMatrix4(mesh.matrixWorld)
      const radius = Math.hypot(p.x - x, p.z - z)
      if (radius < 2 && p.y > y + 4 && p.y < y + 7.6) bells.push({ p, radius })
    }
  }
  assert.equal(bells.length, 13)
  assert.equal(bells.filter(({ radius }) => radius < 0.1).length, 2)
  assert.ok(bells.filter(({ radius }) => radius > 1).length >= 4)
  for (const { p } of bells) {
    // Cast from inside the bell, below the tenon seated in its crown.
    const hanger = hit(p.clone().setY(p.y - 0.02), new Vector3(0, 1, 0), 0.03)
    assert.equal(hanger?.object.geometry.type, 'BoxGeometry', 'unsupported bell at ' + p.toArray())
  }
})

test('four backlit diagonal dials read station time clockwise from their own approach', () => {
  const up = new Vector3(0, 1, 0)
  for (const elapsed of [0, 17 * 60, 342 * 60]) {
    tick(elapsed)
    scene.updateMatrixWorld(true)
    for (const [name, period] of [
      ['minute', 3600],
      ['hour', 43200],
    ]) {
      const hands = scene.getObjectsByProperty('name', 'Carillon ' + name)
      assert.equal(hands.length, 4)
      const faces = new Set()
      for (const hand of hands) {
        const center = hand.getWorldPosition(new Vector3())
        const normal = hand.getWorldDirection(new Vector3())
        assert.ok(center.y > y + 7.5 && center.y < y + 8.5)
        assert.ok(Math.abs(Math.abs(normal.x) - Math.SQRT1_2) < 1e-6)
        assert.ok(Math.abs(Math.abs(normal.z) - Math.SQRT1_2) < 1e-6)
        const radial = new Vector3(center.x - x, 0, center.z - z)
        assert.ok(radial.dot(normal) > 0.5 && radial.length() < 0.85)
        faces.add([Math.sign(normal.x), Math.sign(normal.z)].join())
        const angle = (Math.PI * 2 * (18 * 3600 + 18 * 60 + elapsed)) / period
        const expected = up.clone().applyAxisAngle(normal, -angle)
        const direction = up.clone().transformDirection(hand.matrixWorld)
        assert.ok(direction.dot(expected) > 0.999999)
        assert.ok(hand.material.color.r < 0.1, 'dark hand against the luminous face')
        if (elapsed === 0 && name === 'hour') {
          const eye = center.clone().addScaledVector(up, 0.18).addScaledVector(normal, 4)
          const dial = hit(eye, normal.negate(), 4.1)
          assert.ok(dial?.object.material.isMeshBasicMaterial && dial.object.material.map)
        }
      }
      assert.equal(faces.size, 4)
    }
  }
})
