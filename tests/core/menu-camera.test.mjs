import assert from 'node:assert/strict'
import test from 'node:test'
import {
  camera, clampCamera, dragTransform, frame, panBounds, project, transform, unproject, sampleMotion, sampleFlight,
  wholeCountry, cityView, zoomTarget, MIN_ZOOM, ZOOM_MS,
} from '../../src/menu/mapCamera.ts'
import { CITIES, STOPS } from '../../src/menu/cityGuides.ts'
import { cityById } from '../../src/menu/japanMapData.ts'
const desktop = { width: 1160, height: 780 }
const phone = { width: 360, height: 360 }

test('a moving pinch midpoint and wheel both preserve the map point under the gesture', () => {
  const start = camera()
  const anchor = { x: 476, y: 386 }
  const to = { x: 504, y: 347 }
  const point = unproject(frame(start, desktop), anchor)
  for (const end of [anchor, to]) {
    const next = transform(start, desktop, anchor, end, 1.6)
    const actual = project(frame(next, desktop), point)
    assert.ok(Math.hypot(actual.x - end.x, actual.y - end.y) < 0.01)
  }
})

test('zooming in and back at the same anchor never changes coordinate systems', () => {
  for (const size of [phone, desktop]) {
    for (const point of [{ x: 121460, y: 125405 }, { x: 159602, y: 114866 }, { x: 51128, y: 219642 }]) {
      const start = camera()
      const anchor = project(frame(start, size), point)
      let view = start
      for (let i = 0; i < 21; i++) view = transform(view, size, anchor, anchor, 1.24)
      const world = unproject(frame(view, size), anchor)
      assert.ok(Math.hypot(world.x - point.x, world.y - point.y) < 0.001)
      for (let i = 0; i < 21; i++) view = transform(view, size, anchor, anchor, 1 / 1.24)
      assert.ok(Math.hypot(start.x - view.x, start.y - view.y) < 0.001)
    }
  }
})

test('160 ms zoom keeps the cursor fixed on every frame and reverses before catching up', () => {
  assert.equal(ZOOM_MS, 160)
  const start = camera()
  const cursor = { x: 605, y: 625 }
  const place = unproject(frame(start, desktop), cursor)
  const target = zoomTarget(start, undefined, desktop, cursor, 1.24)
  let last = start.zoom
  for (let ms = 16; ms <= ZOOM_MS; ms += 16) {
    const pose = sampleMotion(start, target, ms / ZOOM_MS)
    assert.ok(pose.zoom > last && pose.zoom <= target.zoom)
    last = pose.zoom
    const pin = project(frame(pose, desktop), place)
    assert.ok(Math.hypot(pin.x - cursor.x, pin.y - cursor.y) < 1e-6)
  }
  const inFlight = sampleMotion(start, target, 0.35)
  const again = zoomTarget(inFlight, target, desktop, cursor, 1.24)
  assert.ok(again.zoom > target.zoom)
  const reverse = zoomTarget(inFlight, again, desktop, cursor, 1 / 1.24)
  assert.ok(reverse.zoom < inFlight.zoom)
  assert.deepEqual(sampleMotion(inFlight, reverse, 0), inFlight)
  assert.deepEqual(sampleMotion(inFlight, reverse, 1), reverse)
})

test('the opening view favours the main islands; zooming out includes Naha to the southwest', () => {
  assert.ok(MIN_ZOOM >= 0.72, 'minimum zoom must not shrink Japan too small')
  const naha = { x: 51128, y: 219642 }
  const osaka = { x: 121460, y: 125405 }
  const sizes = [
    desktop,
    phone,
    { width: 288, height: 350 },
    { width: 3100, height: 900 },
    { width: 1920, height: 1080 },
    { width: 1024, height: 640 },
  ]
  for (const size of sizes) {
    const initial = frame(camera(), size)
    assert.ok(project(initial, naha).y > size.height)
    const country = wholeCountry(size)
    assert.ok(country.zoom >= MIN_ZOOM, 'wholeCountry must not go below MIN_ZOOM')
    const full = frame(country, size)
    const p = project(full, naha)
    const q = project(full, osaka)
    assert.ok(0 < p.x && p.x < q.x && q.x < size.width && p.y > q.y && p.y < size.height)
    const city = frame(cityView(naha, size), size)
    assert.ok(city.width < 6500 && city.height < 2500)
    assert.ok(Math.abs(project(city, naha).x - size.width / 2) < 0.01)
    assert.ok(Math.abs(project(city, naha).y - size.height / 2) < 0.01)
  }
})

test('stations center strictly at true viewport center while keeping adjacent Tokyo stops visible', () => {
  const sizes = [
    { width: 1920, height: 1080 },
    { width: 1280, height: 720 },
    { width: 1024, height: 640 },
    { width: 3440, height: 1440 },
    { width: 320, height: 335 },
  ]
  for (const size of sizes) {
    const view = cityView(STOPS.tokyo, size)
    const f = frame(view, size)
    const tokyo = project(f, STOPS.tokyo)
    const shinjuku = project(f, STOPS.shinjuku)
    assert.ok(Math.hypot(tokyo.x - size.width / 2, tokyo.y - size.height / 2) < 0.01)
    assert.ok(shinjuku.x > 13 && shinjuku.x < size.width - 13, 'Shinjuku remains visible beside Tokyo')
    const cursor = { x: size.width * 0.28, y: size.height * 0.62 }
    const world = unproject(f, cursor)
    const target = zoomTarget(view, undefined, size, cursor, 1.24)
    const mid = sampleMotion(view, target, 0.5)
    const pin = project(frame(mid, size), world)
    assert.ok(Math.hypot(pin.x - cursor.x, pin.y - cursor.y) < 1e-6)
  }
})

test('a long list flight pulls back enough to see both cities and stays on one map', () => {
  const osaka = cityView(cityById('osaka'), desktop)
  const tokyo = cityView(cityById('tokyo'), desktop)
  const flight = t => sampleFlight(osaka, tokyo, desktop, t)
  assert.deepEqual(flight(0), osaka)
  assert.deepEqual(flight(1), tokyo)
  const halfway = frame(flight(0.5), desktop)
  for (const city of [osaka, tokyo]) {
    const { x, y } = project(halfway, city)
    assert.ok(x > 0 && x < desktop.width && y > 0 && y < desktop.height)
  }
  assert.ok(flight(.5).zoom > 1 && flight(.5).zoom < osaka.zoom)
  assert.ok(Math.abs(flight(.499).x - flight(.501).x) * halfway.scale < 0.1, 'subpixel midpoint continuity')
})

test('pan bounds keep Japan centred at low zoom while allowing all 60 cities and elastic bounce-back', () => {
  for (const size of [desktop, phone, { width: 1920, height: 1080 }, { width: 3440, height: 1440 }]) {
    for (const view of [camera(), wholeCountry(size)]) {
      const clamped = clampCamera(view, size)
      assert.deepEqual(clamped, view, 'opening and whole-country views stay inside resting bounds')
    }
  }
  for (const city of CITIES) {
    const view = cityView(city, desktop)
    assert.deepEqual(clampCamera(view, desktop), view, `${city.id} must be reachable without bounce`)
  }
  const center = { x: desktop.width / 2, y: desktop.height / 2 }
  const b = panBounds(1, desktop)
  const scale = frame(camera(), desktop).scale
  for (const [dx, dy] of [[-520, 0], [520, 0], [0, -520], [0, 520]]) {
    let view = camera()
    for (let i = 0; i < 8; i++) {
      view = dragTransform(view, desktop, center, { x: center.x + dx / 8, y: center.y + dy / 8 }, 1)
    }
    const clamped = clampCamera(view, desktop)
    assert.ok(view.x !== clamped.x || view.y !== clamped.y, 'over-drag stretches slightly past resting bounds')
    assert.ok(Math.hypot(view.x - clamped.x, view.y - clamped.y) * scale <= 135, 'elastic stretch stays bounded')
    assert.ok(clamped.x >= b.minX && clamped.x <= b.maxX && clamped.y >= b.minY && clamped.y <= b.maxY)
  }
})
