import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { gates } from '../../../src/stations/osaka/layout.ts'

globalThis.document = {
  createElement() {
    const words = []
    const ctx = new Proxy(
      { fillText: (text) => words.push(text) },
      { get: (obj, key) => obj[key] ?? (() => ctx) },
    )
    return { words, getContext: () => ctx }
  },
}
const { Batch } = await import('../../../src/core/art.ts')
const { jrTurnstiles, jrIcLanes } = await import('../../../src/stations/osaka/station/jrTurnstiles.ts')
const scene = new Scene()
const banks = gates.map((gate) => {
  const g = new Group()
  scene.add(g)
  g.position.set(gate.x, 0, gate.z)
  g.rotation.y = gate.yaw
  const b = new Batch(g)
  const tick = jrTurnstiles(b, gate)
  b.finish()
  g.updateMatrixWorld(true)
  function ray(x, y, z, dx, dy, dz, far = 2) {
    const start = g.localToWorld(new Vector3(x, gate.y + y, z))
    const dir = new Vector3(dx, dy, dz).transformDirection(g.matrixWorld)
    return new Raycaster(start, dir, 0, far).intersectObject(g)[0]
  }
  return { ...gate, g, tick, ray }
})

test('The nine recessed steel cases at each JR gate fit the existing traversal fixtures', () => {
  const matrix = new Matrix4()
  for (const { name, y, g, ray } of banks) {
    for (const mesh of g.children) {
      assert.ok(mesh.isInstancedMesh, name)
      if (mesh.userData.slideReach) continue
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const box = mesh.geometry.boundingBox.clone().applyMatrix4(matrix)
        const { min, max } = box
        const z = Math.round(matrix.elements[14] / 1.62) * 1.62
        assert.ok(
          min.x >= -0.8201 &&
            max.x <= 0.8201 &&
            min.y >= y - 0.0001 &&
            max.y <= y + 1.13 &&
            Math.abs(z) <= 6.481 &&
            min.z >= z - 0.1601 &&
            max.z <= z + 0.1601,
          name + ' ' + JSON.stringify(box),
        )
      }
    }
    for (let n = -4; n <= 4; n++) {
      const z = n * 1.62
      const head = ray(1, 0.6, z, -1, 0, 0)
      const toe = ray(1, 0.15, z, -1, 0, 0)
      assert.ok(head && toe && head.distance < 0.24 && toe.distance > head.distance + 0.09, name)
      assert.ok(toe.object.material.metalness > 0.45, name + ' metal skirt')
      assert.equal(ray(1, 1.24, z, -1, 0, 0), undefined, name + ' no arch')
    }
  }
})

const lanes = Array.from({ length: 8 }, (_, i) => (i - 3.5) * 1.62)
const print = (hit) => hit?.object.material.map?.image.words?.join(' ') ?? ''

test('Each approach presents its own right-hand IC pad, indicator and matching ticket or IC nose', () => {
  const maps = new Set()
  for (const gate of banks) {
    const { name, g, ray } = gate
    const marked = []
    for (const lane of lanes) {
      const ends = [-1, 1].map((d) => {
        const right = lane - d * 0.73
        const face = print(ray(d, 0.62, right, -d, 0, 0))
        const nose = print(ray(d, 0.795, right, -d, 0, 0))
        const reader = ray(0.51 * d, 1.25, right, 0, -1, 0)
        const ticket = nose.includes('投入口')
        assert.match(nose, /投入口|IC 専用/, name + ' separate IC and dedicated lines')
        assert.match(face, ticket ? /←/ : /IC/, name + ' approach')
        assert.match(print(reader), /IC/, name + ' pad')
        assert.equal(print(ray(d, 0.62, lane - d * 0.89, -d, 0, 0)), '', name + ' passive half')
        const rear = ray(-0.43 * d, 1.25, right, 0, -1, 0)
        assert.equal(print(rear).includes('取出口'), ticket, name + ' return')
        return ticket
      })
      assert.equal(ends[0], ends[1], name + ' same lane')
      if (!ends[0]) marked.push(lane)
    }
    if (name === '南口') assert.deepEqual(marked, lanes)
    else if (name === 'エキマルシェ大阪口') assert.deepEqual(marked, [])
    else assert.ok(marked.length > 0 && marked.length < lanes.length, name + ' mixed and IC-only')
    if (name === '中央口')
      assert.deepEqual(
        lanes.filter((z) => !marked.includes(z)),
        [lanes[0], lanes[3]],
        'Only the two ends of the north bank accept a paper ticket',
      )
    if (name === '御堂筋口')
      assert.ok(
        lanes.filter((z) => !marked.includes(z)).every((z) => z < 0),
        'Only northern lanes accept paper here',
      )
    assert.deepEqual(jrIcLanes(gate), marked, name + ' IC floor decals')
    for (const mesh of g.children) if (mesh.material.map) maps.add(mesh.material.map)
  }
  const pixels = [...maps].reduce((n, m) => n + m.image.width * m.image.height, 0)
  assert.ok(pixels < 512 * 1024, 'shared reader/indicator pixels: ' + pixels)
})

test('The rounded reader hood continues over the nose; Central has a red add-on on a mixed lane', () => {
  for (const gate of banks) {
    const { name, ray, sign } = gate
    const red = []
    for (const lane of lanes) {
      const right = lane - sign * 0.73
      const head = ray(sign * 0.655, 1.2, right, 0, -1, 0)
      assert.ok(head.distance < 0.27 && head.distance > 0.252, name + ' curved top')
      const ledge = ray(sign * 0.763, 1.2, right + 0.056, 0, -1, 0)
      const tint = ledge.object.instanceColor
      if (tint.getX(ledge.instanceId) > tint.getY(ledge.instanceId) * 3) red.push(lane)
    }
    if (name === '中央口') {
      assert.ok(red.length > 0)
      assert.ok(red.every((z) => !jrIcLanes(gate).includes(z)))
    } else assert.deepEqual(red, [], name)
  }
})

test('Only Bridge and Umekita have the paired low blue fairings on an IC lane', () => {
  for (const gate of banks) {
    const { name, ray, sign } = gate
    const equipped = []
    for (const lane of lanes) {
      const covers = []
      for (const d of [-1, 1]) {
        for (const x of [0.26, -0.51]) {
          const hit = ray(d * x, 1.25, lane - d * 0.73, 0, -1, 0)
          if (hit.distance < 0.26) covers.push(hit)
        }
      }
      if (covers.length) {
        assert.equal(covers.length, 4, name + ' both directions')
        for (const hit of covers) {
          const tint = hit.object.instanceColor
          assert.ok(tint.getZ(hit.instanceId) > 2 * tint.getX(hit.instanceId), name + ' blue')
        }
        assert.ok(jrIcLanes(gate).includes(lane))
        equipped.push(lane * sign)
      }
    }
    if (name === '連絡橋口') assert.deepEqual(equipped, [lanes[3]])
    else if (name === 'うめきた地下口') assert.deepEqual(equipped, [lanes[0]])
    else assert.deepEqual(equipped, [], name)
  }
})

test('Both pairs fold flush before entry and recover independently, even on rotated gates', () => {
  for (const { name, tick, ray, g } of banks) {
    assert.ok(g.children.length <= 14, name + ' submissions: ' + g.children.length)
    const crossing = (d, z) => ray(d, 0.62, z, -d, 0, 0)
    for (const [i, lane] of lanes.entries()) {
      const neighbour = lanes[(i + 4) % lanes.length]
      for (const d of [-1, 1]) {
        tick(4 * d, lane)
        const shut = crossing(d, lane - 0.15)
        assert.ok(shut && shut.distance < 0.97, name + ' closed end')
        tick(2.4 * d, lane)
        assert.equal(crossing(d, lane - 0.15), undefined, name + ' opening')
        assert.ok(crossing(d, lane - 0.4), name + ' partly folded')
        for (const u of [0.82 * d, 0, -0.82 * d]) {
          tick(u, lane)
          for (const offset of [-0.64, 0.64]) {
            assert.equal(crossing(d, lane + offset), undefined, name + ' lane edge')
          }
          assert.ok(crossing(d, neighbour + 0.15), name + ' other lane')
        }
        tick(-4 * d, lane)
        assert.ok(crossing(d, lane - 0.15), name + ' recovered')
      }
    }
    const moving = g.children.filter((m) => m.userData.slideReach)
    assert.equal(moving.length, 1, name + ' one camera-indexed wing batch')
    const mesh = moving[0]
    const version = mesh.instanceMatrix.version
    tick(18, 0)
    assert.equal(mesh.instanceMatrix.version, version, name + ' no idle GPU uploads')
  }
})
