import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import {
  carAt,
  carLength,
  carNumber,
  nearestOnTrack,
  trackAt,
  tracks,
  trainState,
} from '../src/stations/osaka/rail.ts'

// Car numbers, not the west-to-east mesh indices. Spare and frost-clearing
// collectors are carried folded in the Osaka stopping scene.
const loop = [[2, 5, 8], [2]]
const local = [
  [2, 5, 7],
  [2, 5, 7],
]
const main = [2, 5, 8, 10, 12]
const airport = [[2, 5, 9], []]
const equipment = {
  1: loop,
  2: loop,
  3: [
    [2, 4, 7],
    [2, 4, 7],
  ],
  4: [
    [2, 4, 6, 8],
    [2, 4, 6, 8],
  ],
  5: [main, []],
  6: local,
  7: local,
  8: [main, []],
  9: [[2, 5, 8], []],
  10: [main, [2, 10]],
  11: [[2, 4, 8], []],
  21: airport,
  22: [[3, 6], []],
  23: [[3, 6], []],
  24: airport,
}

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { trains: makeRailway } = await import('../src/stations/osaka/trains.ts')
const scene = new Scene()
const render = makeRailway(scene)
const trains = tracks.map((t) => {
  const root = scene.getObjectByName('train-' + t.number)
  const track = root.parent.children.filter((g) => g !== root)
  const eye = trackAt(t, 0, t.side * 4)
  if (t.y > 0) eye.y = 12
  return (seconds) => {
    const time = t.firstDeparture + seconds
    render(time, eye)
    scene.updateMatrixWorld(true)
    assert.ok(root.visible && root.parent.visible)
    return { root, track, offset: trainState(t, time).offset }
  }
})
delete globalThis.document

// Read back the rendered metalwork without relying on a second copy of its
// placement code. A current collector carries a horizontal strip across Z.
function stripLocations(t, { root, track, offset }) {
  const strips = [[], []]
  const box = new Box3(),
    m = new Matrix4(),
    p = new Vector3()
  root.traverseVisible((mesh) => {
    if (!mesh.isInstancedMesh) return
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      if (m.elements[13] < 2.7) continue
      m.premultiply(mesh.matrixWorld)
      m.elements[13] -= t.y
      box.copy(mesh.geometry.boundingBox).applyMatrix4(m)
      assert.ok(box.max.y <= 3.952, 'no equipment through the wire')
      const span = Math.hypot(m.elements[8], m.elements[10])
      if (box.max.y < 3.224 || span < 1.17 || box.max.y - box.min.y > 0.055) continue
      box.getCenter(p)
      const { along, cross } = nearestOnTrack(t, p.x, p.z)
      const index = Math.floor((along - offset) / carLength + t.cars / 2)
      const car = carAt(t, (index + 0.5 - t.cars / 2) * carLength + offset)
      assert.ok(
        Math.abs(Math.atan2(m.elements[8], m.elements[10]) - car.yaw) < 1e-5,
        'transverse to the rigid body',
      )
      const x = Math.cos(car.yaw) * (p.x - car.x) - Math.sin(car.yaw) * (p.z - car.z)
      assert.ok(Math.abs(cross) < 0.12 && Math.abs(x) > 5.6 && Math.abs(x) < 9.15, 'above its own car end')
      const active = box.max.y > 3.8
      if (active) {
        const dir = new Vector3(Math.sin(car.yaw), 0, Math.cos(car.yaw))
        const start = p.clone().addScaledVector(dir, -0.55)
        const crosses = (delta) => {
          start.y = t.y + box.max.y + delta
          return new Raycaster(start, dir, 0, 1.1).intersectObjects(track).length > 0
        }
        assert.ok(
          !crosses(-0.001) && crosses(0.001),
          'shoe touches underside of actual wire, track ' + t.number,
        )
      } else assert.ok(box.max.y < 3.38, 'spare is folded')
      const end = t.stock === 'haruka' ? 1 : -1
      assert.equal(Math.sign(x), active ? end : -end)
      strips[active ? 0 : 1].push(carNumber(t, index))
    }
  })
  return strips.map((s) => s.sort((a, b) => a - b))
}

test('roof equipment follows individual consists, including spare and frost collectors', () => {
  for (const [i, t] of tracks.entries()) {
    const update = trains[i]
    for (const seconds of [-45, -20, 7])
      assert.deepEqual(
        stripLocations(t, update(seconds)),
        equipment[t.number].map((cars) => cars.flatMap((n) => [n, n])),
        'track ' + t.number + ' t=' + seconds,
      )
  }
})

test('the radio aerials sit beside the cabs, including both coupled unit ends', () => {
  for (const [i, t] of tracks.entries()) {
    const { root } = trains[i](-10)
    const positions = new Set()
    const m = new Matrix4(),
      p = new Vector3()
    root.traverseVisible((mesh) => {
      if (!mesh.isInstancedMesh) return
      for (let j = 0; j < mesh.count; j++) {
        mesh.getMatrixAt(j, m)
        if (m.elements[13] < 3.06) continue
        p.setFromMatrixPosition(m.premultiply(mesh.matrixWorld))
        const { along } = nearestOnTrack(t, p.x, p.z)
        const boundary = Math.round(along / carLength + t.cars / 2)
        const dx = along - (boundary - t.cars / 2) * carLength
        if (Math.abs(dx) > 0.86 || Math.abs(dx) < 0.22) continue
        positions.add(2 * boundary + Math.sign(dx))
      }
    })
    const split =
      t.cars === 12 ? 8 : t.number === 3 || t.number === 4 ? 4 : t.stock === 'haruka' ? 3 : undefined
    const wanted = split ? [1, 2 * split - 1, 2 * split + 1, t.cars * 2 - 1] : [1, t.cars * 2 - 1]
    assert.deepEqual(
      [...positions].sort((a, b) => a - b),
      wanted,
      'track ' + t.number,
    )
  }
})

test('limited expresses use one central casing; all other cars, including HARUKA, have a pair', () => {
  for (const [i, t] of tracks.entries()) {
    const { root } = trains[i](-12)
    const index = t.number === 11 ? 0 : 2
    const p = carAt(t, (index + 0.5 - t.cars / 2) * carLength)
    const hits = [-3.95, 0, 3.95].map((dx) => {
      const top = new Vector3(p.x + Math.cos(p.yaw) * dx, t.y + 3.66, p.z - Math.sin(p.yaw) * dx)
      const visible = []
      root.traverseVisible((o) => {
        if (o.isMesh) visible.push(o)
      })
      return new Raycaster(top, new Vector3(0, -1, 0), 0, 0.64).intersectObjects(visible, false)[0]?.object
        .material.map
    })
    assert.deepEqual(
      hits.map(Boolean),
      t.stock === 'express' ? [false, true, false] : [true, false, true],
      'track ' + t.number,
    )
    if (t.stock !== 'express') assert.ok(hits[0] === hits[2])
  }
})

test('crossed frames have paired outboard joints; only the 683 carries a switch rack', () => {
  const m = new Matrix4()
  for (const [i, t] of tracks.entries()) {
    const { root } = trains[i](-10)
    const bars = [],
      elbows = []
    root.traverseVisible((mesh) => {
      if (!mesh.isInstancedMesh) return
      for (let k = 0; k < mesh.count; k++) {
        mesh.getMatrixAt(k, m)
        if (m.elements[13] < 2.92) continue
        if (mesh.geometry.type === 'CylinderGeometry' && m.elements[13] < 3.7) {
          const span = Math.hypot(m.elements[4], m.elements[6])
          if (span > 0.22) elbows.push(span)
        }
        if (m.elements[13] > 3.15 && Math.hypot(m.elements[0], m.elements[2]) > 2.5) {
          const p = new Vector3().setFromMatrixPosition(m.premultiply(mesh.matrixWorld))
          const { along } = nearestOnTrack(t, p.x, p.z)
          bars.push(carNumber(t, Math.floor(along / carLength + t.cars / 2)))
        }
      }
    })
    const single = [1, 2, 3, 5, 10, 11].includes(t.number)
    assert.equal(
      elbows.length,
      equipment[t.number].flat().length * (single ? 1 : 2),
      'joints at track ' + t.number,
    )
    assert.ok(elbows.every((span) => (single ? span < 0.4 : span > 0.7)))
    assert.deepEqual(bars.sort(), t.number === 11 ? [2, 2, 4, 4, 8, 8] : [])
  }
})
