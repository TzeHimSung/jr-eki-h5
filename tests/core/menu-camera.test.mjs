import assert from 'node:assert/strict'
import test from 'node:test'
import { cityById, FUTURE_CITIES } from '../../src/menu/japanMapData.ts'
import { camera, frame, project, transform, unproject } from '../../src/menu/mapCamera.ts'

const desktop = { width: 1160, height: 780 }
const phone = { width: 360, height: 360 }

test('a moving pinch midpoint and wheel both preserve the map point under the gesture', () => {
  const start = camera(null)
  const anchor = { x: 476, y: 386 }
  const to = { x: 504, y: 347 }
  const point = unproject(frame(start, desktop), anchor)
  for (const end of [anchor, to]) {
    const next = transform(start, desktop, anchor, end, 1.6)
    const actual = project(frame(next, desktop), point)
    assert.ok(Math.hypot(actual.x - end.x, actual.y - end.y) < 0.01)
  }
})

test('zoom opens the nearest registered city, not nearby unregistered Kyoto', () => {
  for (const size of [phone, desktop]) {
    const start = camera(null)
    const zoomTo = (p) => {
      const anchor = project(frame(start, size), p)
      return transform(start, size, anchor, anchor, 4)
    }
    for (const id of ['osaka', 'tokyo']) {
      const guide = zoomTo(cityById(id))
      assert.equal(guide.city, id)
      const center = { x: size.width / 2, y: size.height / 2 }
      assert.equal(transform(guide, size, center, center, 0.25).city, null)
    }
    for (const landmark of FUTURE_CITIES) assert.equal(zoomTo(landmark).city, null, landmark.id)
  }
})

test('panning and resizing never expose the edge of the local city sheet', () => {
  for (const size of [desktop, phone, { width: 3200, height: 976 }]) {
    for (const x of [-5000, 5000]) {
      const c = transform(camera('tokyo'), size, { x: 0, y: 0 }, { x, y: -x }, 1)
      const f = frame(c, size)
      assert.ok(f.x >= -0.01 && f.y >= -0.01)
      assert.ok(f.x + f.width <= 2000.01 && f.y + f.height <= 1400.01)
    }
  }
})
