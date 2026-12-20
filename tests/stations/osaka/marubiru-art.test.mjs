import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { maruAt, u3, itmCoach, u3Pole, u3Kerb } from '../../../src/stations/osaka/districts/west/marubiruLayout.ts'
import { rampPoint } from '../../../src/core/world.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
const ink = new Set()
const glyphs = []
const ctx = new Proxy(
  {
    fillText: (s, x, y) => {
      ink.add(String(s))
      if (['バ', 'ス', '停'].includes(s)) glyphs.push([s, y])
    },
  },
  { get: (o, k) => o[k] ?? (() => ctx) },
)
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { westDistrict } = await import('../../../src/stations/osaka/districts/west/west.ts')
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { roadside } = await import('../../../src/stations/osaka/city/roadside.ts')
const { trafficModel } = await import('../../../src/stations/osaka/city/traffic.ts')
const scene = new T.Scene()
const road = roadside(scene, data, trafficModel(data).lanes, new T.MeshStandardMaterial())
const main = westDistrict(scene),
  exits = stationExits(scene, data),
  transit = transport(scene)
delete globalThis.document
const visit = (x, y, z) => {
  const p = { x, y, z }
  main(0, p)
  exits(p)
  road(0, p)
  transit(0, p)
  scene.updateMatrixWorld(true)
}
function ray(g, a, b, opaque = false) {
  const meshes = []
  g.traverseVisible((m) => {
    if (m.isMesh && !(opaque && m.material.transparent)) meshes.push(m)
  })
  const d = b.clone().sub(a)
  const r = new T.Raycaster(a, d.clone().normalize(), 0, d.length())
  return r.intersectObjects(meshes, false)[0]
}
function local(u, y, v) {
  const [x, z] = maruAt(u, v)
  return new T.Vector3(x, y, z)
}
const site = scene.getObjectByName('Marubiru worksite')
const bus = scene.getObjectByName('Marubiru U3')
const car = scene.getObjectByName('Marubiru ITM coach')
const stairs = scene.getObjectByName('Street exit D-31')

test('the construction fence has the real contractors, a planning notice and open lattice above the work yard', () => {
  visit(-78, 0, 255.5)
  assert.ok(site?.visible)
  const box = new T.Box3().setFromObject(site)
  assert.ok(box.max.y > 26 && box.max.y < 42)
  for (const title of ['建築計画のお知らせ', 'FUJITA', 'Daiwa House', '大阪マルビル', '2026年12月'])
    assert.ok(ink.has(title), title)
  for (const u of [-30, -27, -20, -8, 0, 8]) {
    for (const y of [0.24, 1.451, 3.796]) {
      const wall = ray(site, local(u, y, -0.44), local(u, y, 0.94))
      assert.ok(wall && wall.distance > 0.657 && wall.distance < 1.12, [u, y])
    }
    assert.ok(!ray(site, local(u, 4.783, -0.44), local(u, 4.783, 0.943)))
  }
})
test('the short southeast bevel has no projecting gate posts or inverted residual panels', () => {
  visit(-63.6, 0, 323.82)
  for (const y of [0.56, 1.07, 1.59]) {
    const p = new T.Vector3(-63.599, y, 323.819)
    assert.equal(w.walkY(p.x, 0, p.z), 0)
    const hit = ray(site, p, p.clone().add(new T.Vector3(-0.165, 0, 0.081)))
    assert.ok(!hit, JSON.stringify(hit?.point))
  }
  const matrix = new T.Matrix4()
  site.traverse((m) => {
    if (!m.isInstancedMesh) return
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix)
      assert.ok(matrix.determinant() > 0, JSON.stringify(matrix.elements))
    }
  })
})

test('U3 is a covered Itami stop and the timetable and the two signs face actual foot traffic', () => {
  visit(u3.x, 0, u3.z)
  assert.ok(bus?.visible)
  for (const title of [
    'U3',
    '大阪マルビル',
    '大阪（伊丹）空港行き',
    '18',
    '10  30  50',
    '19',
    '10  30',
    'ITM',
    '乗車券',
    'ICカード',
  ])
    assert.ok(ink.has(title), title)
  for (const u of [-12.198, -10.073, -5.183, -0.777, 1.782]) {
    const above = ray(bus, local(u, 2.17, -2.446), local(u, 3.318, -2.446))
    assert.ok(above && above.point.y > 2.256)
  }
  const tt = ray(bus, local(u3Pole.u, 1.41, -1.33), local(u3Pole.u, 1.41, -3.946))
  assert.ok(tt?.object.material.map?.isCanvasTexture)
  for (const [a, d] of [
    [-15.91, 1],
    [5.8, -1],
  ]) {
    const sign = ray(bus, local(a, 2.903, -2.419), local(a + 6 * d, 2.903, -2.419))
    assert.ok(sign?.object.material.map?.isCanvasTexture)
  }
  visit(182, 0, 82)
  assert.ok(!bus.visible)
})
test('the left front door faces the opening and the parked coach leaves the through pavement clear', () => {
  visit(u3.x, 0, u3.z)
  assert.ok(car)
  const center = local(itmCoach.u, itmCoach.y, itmCoach.v)
  assert.ok(center.distanceTo(car.getWorldPosition(new T.Vector3())) < 1e-5)
  const front = car.localToWorld(new T.Vector3(1.234, 1.02, 5.04))
  const step = local(-11.852, 1.02 + itmCoach.y, u3Kerb)
  assert.ok(front.distanceTo(step) < 0.4)
  for (const y of [0.305, 1.418, 2.08]) {
    for (const u of [-12.093, -11.629, -11.233]) {
      const gate = ray(bus, local(u, y, -1.304), local(u, y, -4.117))
      assert.ok(!gate, JSON.stringify(gate?.point))
    }
    for (const v of [-1.433, -0.786, -0.383]) {
      const line = ray(scene, local(-29.73, y, v), local(9, y, v))
      assert.ok(!line, JSON.stringify(line?.point))
    }
  }
  for (const u of [-29.1, -25.57, -22.96]) {
    const rail = ray(bus, local(u, 0.714, -1.532), local(u, 0.714, -5.117))
    assert.ok(rail, 'cycle parking perimeter ' + u)
  }
})
test('bus-stop paint is upright facing a coach approaching the kerb', () => {
  visit(u3.x, 0, u3.z)
  const paint = (x) => ray(bus, local(x, 0.81, -5.481), local(x, -0.14, -5.481))
  const front = paint(2.426),
    rear = paint(6.927)
  assert.ok(front?.object.material.map?.isCanvasTexture && front.object === rear?.object)
  assert.ok(front.uv.y > rear.uv.y, 'top of lettering points along the direction of travel')
  assert.deepEqual(
    glyphs
      .slice()
      .sort((a, b) => a[1] - b[1])
      .map((a) => a[0]),
    ['バ', 'ス', '停'],
  )
})

test('the D-31 flight has lit underground wayfinding, side returns and a clear route to street grade', () => {
  visit(-41, -6, 254.71)
  assert.ok(stairs?.visible)
  const r = w.ramps.find((r) => r.to.x === -51.2 && r.to.z === 254.4)
  for (const y of [-0.92, -1.212, -2, -3.256]) {
    const q = rampPoint(r, (1 + y / 6) * r.length)
    visit(q.x, q.y, q.z)
    assert.ok(site.visible, 'hoarding and north pavement at ' + y)
  }
  const p = (s, u, h) => {
    const a = rampPoint(r, s, u)
    return new T.Vector3(a.x, a.y + h, a.z)
  }
  for (const title of ['D-31', '大阪（伊丹）空港バス', 'ディアモール大阪']) assert.ok(ink.has(title), title)
  for (const u of [-0.789, 0, 0.789]) {
    for (const h of [0.218, 1.49, 2.045]) {
      const item = ray(scene, p(0, u, h), p(r.length, u, h))
      assert.ok(!item, JSON.stringify(item?.point))
    }
  }
  for (const k of [-1, 1]) {
    const wall = ray(stairs, p(2.334, k * 0.691, 1.259), p(2.334, k * 1.51, 1.259))
    assert.ok(wall)
  }
})

test('the registered stop pole and the sloping inner rails reserve room for a passing shoulder', () => {
  const r = w.ramps.find((r) => r.to.x === -51.2 && r.to.z === 254.4)
  visit(-45, -4, 254.33)
  for (const k of [-1, 1]) {
    const u = k * (r.w - 0.365)
    for (const s of [1.75, 4, 6.311]) {
      const a = rampPoint(r, s, u)
      assert.ok(Math.abs(w.walkY(a.x, a.y, a.z) - a.y) < 0.01)
      const p = rampPoint(r, s, u + 0.242 * k)
      const hit = ray(stairs, new T.Vector3(a.x, a.y + 0.688, a.z), new T.Vector3(p.x, a.y + 0.688, p.z))
      assert.ok(!hit, JSON.stringify(hit?.point))
    }
  }
  for (const k of [-1, 1]) {
    const [x, z] = maruAt(u3Pole.u + k * 0.54, u3Pole.v)
    assert.equal(w.walkY(x, 0, z), undefined)
  }
})

test('the named wayside marker at n3646929294 stands between two banks of cycle racks north of the site', () => {
  visit(-36.5, 0, 256.3)
  assert.ok(ink.has('花の二人'))
  for (const y of [0.489, 0.742, 1.08]) {
    const hit = ray(site, new T.Vector3(-36.5, y, 256.496), new T.Vector3(-36.5, y, 253.98))
    assert.ok(hit && hit.point.z < 254.956, JSON.stringify([y, hit?.point]))
  }
  for (const x of [-39.126, -34.1]) {
    const rail = ray(site, new T.Vector3(x, 0.713, 256.596), new T.Vector3(x, 0.713, 254.714))
    assert.ok(rail && rail.point.z > 254.958)
  }
})

test('both continuous lay-by stripes sit above the road, away from the gutter, and the paving reaches the corner', () => {
  visit(u3.x, 0, u3.z)
  for (const x of [-12, -10, -8, -6, -4, -2]) {
    for (const z of [-4.403, -7.086]) {
      const hit = ray(scene, local(x, 0.041, z), local(x, -0.11, z), true)
      assert.ok(hit?.point.y > -0.062 && hit.point.y < -0.024, [x, z, hit?.point.y])
      const color = new T.Color()
      hit.object.getColorAt(hit.instanceId, color)
      assert.ok(color.r > 0.55, 'white paint')
    }
  }
  for (const u of [8.79, 8.82, 8.865]) {
    const slab = ray(scene, local(u, 0.25, -1.261), local(u, 0.001, -1.261))
    assert.ok(slab?.object.material.map?.isCanvasTexture, 'uninterrupted paving at ' + u)
  }
})
