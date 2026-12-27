import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import {
  carAt,
  carLength,
  jrTimetable,
  jrVariants,
  nearestOnTrack,
  trackAt,
  tracks,
  trainState,
  variantCarNumber,
} from '../../../src/stations/osaka/rail/rail.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { trains: makeRailway } = await import('../../../src/stations/osaka/rail/trains.ts')
const { roofEquipment } = await import('../../../src/stations/osaka/rail/railRoofs.ts')
const scene = new Scene()
const render = makeRailway(scene)

// Build a helper to render any track at the exact departure time of a specific
// real trip so all 43 consist variants across the 15 tracks are verified.
const sampleVariantTrips = tracks.flatMap((t) => {
  const list = jrTimetable.get(t.number)
  const variants = jrVariants.get(t.number)
  const root = scene.getObjectByName('train-' + t.number)
  const track = root.parent.children.filter((g) => g !== root)
  const eye = trackAt(t, 0, t.side * 4)
  if (t.y > 0) eye.y = 12
  return variants.map((v) => {
    const trip = list.find((item) => item.stock === v.stock && item.cars === v.cars)
    assert.ok(trip, `no trip for ${t.number} ${v.key}`)
    return {
      t,
      v,
      trip,
      at(seconds) {
        const time = trip.relSec + seconds
        render(time, eye)
        scene.updateMatrixWorld(true)
        assert.ok(root.visible && root.parent.visible, `hidden train-${t.number} (${v.key})`)
        const state = trainState(t, time)
        assert.equal(state.activeTrip.stock, v.stock)
        assert.equal(state.activeTrip.cars, v.cars)
        const berth = t.stock === 'east' && v.cars === 6 ? 20 : 0
        return { root, track, offset: state.offset + berth }
      },
    }
  })
})
delete globalThis.document

// Read back the rendered metalwork without relying on a second copy of its
// placement code. A current collector carries a horizontal strip across Z.
function stripLocations(t, v, { root, track, offset }) {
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
      const index = Math.floor((along - offset) / carLength + v.cars / 2)
      const car = carAt(t, (index + 0.5 - v.cars / 2) * carLength + offset)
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
          'shoe touches underside of actual wire, track ' + t.number + ' ' + v.key,
        )
      } else assert.ok(box.max.y < 3.38, 'spare is folded')
      const end = v.stock === '281' ? 1 : -1
      assert.equal(Math.sign(x), active ? end : -end)
      strips[active ? 0 : 1].push(variantCarNumber(t, v.stock, v.cars, index))
    }
  })
  return strips.map((s) => s.sort((a, b) => a - b))
}

test('roof equipment follows every real rolling-stock variant, including diesel DMUs and spare collectors', () => {
  for (const { t, v, at } of sampleVariantTrips) {
    const eq = roofEquipment(v.stock, v.cars, t.number)
    const expected = [eq.live.flatMap((n) => [n, n]).sort((a, b) => a - b), eq.folded.flatMap((n) => [n, n]).sort((a, b) => a - b)]
    for (const seconds of [-45, -20, 7]) {
      assert.deepEqual(stripLocations(t, v, at(seconds)), expected, `track ${t.number} ${v.key} t=${seconds}`)
    }
  }
})

test('the radio aerials sit beside the cabs, including both coupled unit ends', () => {
  for (const { t, v, at } of sampleVariantTrips) {
    const { root, offset } = at(-10)
    const positions = new Set()
    const m = new Matrix4(),
      p = new Vector3()
    root.traverseVisible((mesh) => {
      if (!mesh.isInstancedMesh) return
      for (let j = 0; j < mesh.count; j++) {
        mesh.getMatrixAt(j, m)
        if (m.elements[13] < 3.06) continue
        p.setFromMatrixPosition(m.premultiply(mesh.matrixWorld))
        const along = nearestOnTrack(t, p.x, p.z).along - offset
        const boundary = Math.round(along / carLength + v.cars / 2)
        const dx = along - (boundary - v.cars / 2) * carLength
        if (Math.abs(dx) > 0.86 || Math.abs(dx) < 0.22) continue
        positions.add(2 * boundary + Math.sign(dx))
      }
    })
    const { split } = roofEquipment(v.stock, v.cars, t.number)
    const wanted = split ? [1, 2 * split - 1, 2 * split + 1, v.cars * 2 - 1] : [1, v.cars * 2 - 1]
    assert.deepEqual(
      [...positions].sort((a, b) => a - b),
      wanted,
      `track ${t.number} ${v.key}`,
    )
  }
})

test('limited expresses use one central casing; all other cars, including HARUKA, have a pair', () => {
  for (const { t, v, at } of sampleVariantTrips) {
    const { root, offset } = at(-12)
    const { cooler } = roofEquipment(v.stock, v.cars, t.number)
    const index = v.stock === '683' ? 0 : Math.min(2, v.cars - 1)
    const p = carAt(t, (index + 0.5 - v.cars / 2) * carLength + offset)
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
      cooler === 704 ? [false, true, false] : [true, false, true],
      `track ${t.number} ${v.key}`,
    )
    if (cooler !== 704) assert.ok(hits[0] === hits[2])
  }
})

test('crossed frames have paired outboard joints; only the 683 carries a switch rack', () => {
  const m = new Matrix4()
  for (const { t, v, at } of sampleVariantTrips) {
    const { root, offset } = at(-10)
    const eq = roofEquipment(v.stock, v.cars, t.number)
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
          const along = nearestOnTrack(t, p.x, p.z).along - offset
          bars.push(variantCarNumber(t, v.stock, v.cars, Math.floor(along / carLength + v.cars / 2)))
        }
      }
    })
    const single = eq.collector === 'single'
    const collectors = eq.live.length + eq.folded.length
    assert.equal(elbows.length, collectors * (single ? 1 : 2), `joints at track ${t.number} ${v.key}`)
    assert.ok(elbows.every((span) => (single ? span < 0.4 : span > 0.7)))
    assert.deepEqual(bars.sort((a, b) => a - b), v.stock === '683' ? [2, 2, 4, 4, 8, 8] : [])
  }
})
