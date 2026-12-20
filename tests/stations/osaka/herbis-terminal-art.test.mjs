import test from 'node:test'
import assert from 'node:assert/strict'
import * as world from '../../../src/stations/osaka/world.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
import { inRing } from '../../../src/core/world.ts'
import { Scene, Raycaster, Vector3, Box3 } from 'three'
import { herbisAt, herbisAxis, herbisBays, busCoach } from '../../../src/stations/osaka/districts/west/herbisLayout.ts'
const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { westDistrict } = await import('../../../src/stations/osaka/districts/west/west.ts')
const scene = new Scene(),
  tick = westDistrict(scene)
const terminal = scene.getObjectByName('HERBIS Osaka Bus Terminal')
const visit = (u, v, y = 0) => {
  const [x, z] = herbisAt(u, v)
  tick(0, { x, y, z })
  scene.updateMatrixWorld(true)
}
const pos = (u, y, v) => {
  const [x, z] = herbisAt(u, v)
  return new Vector3(x, y, z)
}
const ray = (from, to, group = terminal, glass = false) => {
  const start = pos(...from),
    dir = pos(...to).sub(start),
    length = dir.length()
  const items = []
  group.traverseVisible((o) => {
    if (o.isMesh && (glass || !o.material.transparent)) items.push(o)
  })
  return new Raycaster(start, dir.normalize(), 0, length).intersectObjects(items, false)[0]
}

test('the covered three-stand bus street replaces, not covers, the repeating retail doorways', () => {
  assert.ok(terminal)
  visit(3.316, 1.69)
  assert.ok(terminal.visible)
  for (const title of [
    'HERBIS OSAKA BUS TERMINAL',
    '高速バスきっぷうりば',
    '空港バス券売機',
    '待合ロビー',
    'ATM',
    'KIX',
    'ITM',
    '1',
    '2',
    '3',
    '18:18',
  ])
    assert.ok(words.has(title), title)
  for (let u = -21; u <= 29; u += 0.43) {
    assert.ok(ray([u, 2.63, 1.565], [u, 5.881, 1.565]), 'soffit at ' + u)
    assert.ok(
      !ray([u, 1.412, 0.6], [u, 1.412, 4.524], scene.getObjectByName('HERBIS ENT')),
      'no shop at ' + u,
    )
  }
  for (const bay of herbisBays) {
    assert.ok(ray([bay.u, 1.16, 1.61], [bay.u, 1.16, bay.v - 0.251]))
    assert.ok(!ray([bay.u + 1.31, 0.82, 1.37], [bay.u + 1.31, 0.82, -0.68]), 'gate ' + bay.no)
  }
  for (const y of [0.18, 0.81, 1.69, 2.12]) {
    const hit = ray([-22, y, 1.334], [30, y, 1.334], scene, true)
    assert.ok(!hit, 'clear behind the safety rails: ' + JSON.stringify(hit?.point))
  }
})
test('a through aisle reaches the waiting lobby, seating and lockers, and the glass doors close behind', () => {
  visit(3.32, 3.61)
  const leaves = []
  terminal.traverse((o) => {
    if (o.userData.slideOpenX !== undefined) leaves.push(o)
  })
  assert.equal(leaves.length, 2)
  assert.ok(leaves.every((o) => Math.abs(o.position.x - o.userData.slideOpenX) < 1e-4))
  for (const u of [2.711, 3.316, 3.92])
    for (const y of [0.127, 0.839, 1.69, 2.14]) assert.ok(!ray([u, y, 1.1], [u, y, 10.43], terminal, true))
  assert.ok(ray([8.326, 1.78, 8.283], [8.326, 0.12, 8.283]))
  assert.ok(ray([3.166, 1.31, 10.3], [3.166, 1.31, 11.88]))
  assert.ok(words.has('多目的トイレ') && words.has('コインロッカー'))
  visit(3.316, 1.4, 6)
  assert.ok(
    leaves.every((o) => Math.abs(o.position.x - o.userData.slideClosedX) < 1e-4),
    'upper terrace',
  )
  visit(3.32, 3.61)
  assert.ok(leaves.every((o) => Math.abs(o.position.x - o.userData.slideOpenX) < 1e-4))
  visit(-8, 1.88)
  assert.ok(leaves.every((o) => Math.abs(o.position.x - o.userData.slideClosedX) < 1e-4))
  assert.ok(ray([3.544, 1.522, 3.2], [3.544, 1.522, 5.2], terminal, true)?.object.material.transparent)
})
test('a full size KIX high-decker faces west with its passenger entrance at stand one and clear of the pavement', () => {
  visit(-18, 1.665)
  const bus = terminal.getObjectByName('Herbis KIX coach')
  assert.ok(bus && bus.visible)
  const box = new Box3().setFromObject(bus, true)
  assert.ok(box.max.y > 3.33 && box.max.y < 3.6)
  assert.ok(Math.abs(box.min.y - busCoach.y) < 0.02)
  const front = new Vector3(0, 0, 1).transformDirection(bus.matrixWorld)
  assert.ok(front.x < -0.97 && Math.abs(front.z - Math.sin(herbisAxis.yaw)) < 0.01)
  const gate = herbisBays[0].u + 1.31
  assert.ok(ray([gate, 1.284, -0.61], [gate, 1.284, -2.47], bus, true))
  assert.ok(!ray([-23, 0.91, -0.52], [-4, 0.91, -0.52], bus, true))
  visit(0, 2, -6)
  assert.ok(!terminal.visible)
  visit(300, 0)
  assert.ok(!terminal.visible)
})

test('staff can stand behind each glazed service window without hitting the wall, documents or terminal', () => {
  visit(-3.52, 1.172)
  const staff = world.staff.filter(
    (p) => p.y === 0 && pos(-3.455, 0, 5.674).distanceTo(new Vector3(p.x, 0, p.z)) < 2,
  )
  assert.equal(staff.length, 2)
  for (const p of staff) {
    const eye = new Vector3(p.x, 1.54, p.z)
    const direction = new Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw))
    const counters = []
    terminal.traverseVisible((o) => {
      if (o.isMesh && !o.material.transparent) counters.push(o)
    })
    for (const side of [-0.24, 0.24])
      for (const front of [-0.203, 0.203]) {
        const q = eye.clone().addScaledVector(direction, front)
        q.x += direction.z * side
        q.z -= direction.x * side
        q.y = 0.079
        assert.equal(
          new Raycaster(q, new Vector3(0, 1, 0), 0, 1.833).intersectObjects(counters, false).length,
          0,
        )
      }
    assert.equal(new Raycaster(eye, direction, 0, 2.1).intersectObjects(counters, false).length, 0)
    eye.y = 0.71
    assert.ok(new Raycaster(eye, direction, 0, 2.1).intersectObjects(counters, false).length)
    assert.equal(world.walkY(p.x, p.y, p.z), undefined)
  }
})
test('trees on the raised planted median stand inside w623352502 and outside the waiting pavement', () => {
  visit(0, 0)
  const garden = terminal.getObjectByName('Herbis planted median')
  assert.ok(garden)
  const poly = data.landscape.find((g) => g.id === 'w623352502')
  const trees = []
  garden.traverseVisible((o) => {
    if (!o.isInstancedMesh) return
    o.geometry.computeBoundingBox()
    if (o.geometry.boundingBox.max.y < 4) return
    for (let i = 0; i < o.count; i++) {
      const m = o.matrixWorld.clone()
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      trees.push(new Vector3().setFromMatrixPosition(m))
    }
  })
  assert.ok(trees.length >= 3)
  for (const v of trees) {
    assert.ok(inRing(poly.points, v.x, v.z))
    assert.equal(world.walkY(v.x, 0, v.z), undefined)
  }
})

test('the tactile spur reaches the Braille guide before the lobby, and the evening card includes the last ITM trip', () => {
  visit(5.316, 2.754)
  const sign = ray([5.316, 1.497, 3.12], [5.316, 1.497, 4.391])
  assert.ok(sign)
  const q = pos(5.316, 0, 4.25)
  assert.equal(world.walkY(q.x, 0, q.z), undefined)
  for (const v of [1.645, 2.327, 3.116, 3.625]) {
    const hit = ray([5.316, 0.13, v], [5.316, -0.08, v])
    assert.ok(hit?.point.y > 0.022)
  }
  assert.ok(!ray([3.316, 0.14, 3.862], [3.316, 0.022, 3.862]), 'stop before the guide, not in the lobby door')
  assert.ok(words.has('19:22') && words.has('17:42') && words.has('18:22'))
  const bench = ray([17.958, 1.223, -0.251], [17.958, 0.188, -0.251])
  assert.ok(bench?.point.y > 0.32 && bench.point.y < 0.61, 'seats by bay 3')
})

test('short ENT wall returns are closed locally and the whole tower retains its base outside storefront range', async () => {
  const { wallRuns } = await import('../../../src/kit/floorplan.ts')
  const ent = world.buildings.find((b) => b.id.startsWith('bldg_7db6a1f4'))
  for (const near of [true, false]) {
    const draw = []
    visit(near ? 0 : 367, 1)
    scene.traverseVisible((o) => {
      if (o.isMesh && !o.material.transparent) draw.push(o)
    })
    const sampled = []
    wallRuns(ent.ring, (x, z, yaw, len, i) => {
      if (near && len > 1.5) return
      for (const y of [0.417, 1.59, 4.62]) {
        const aim = new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))
        const start = new Vector3(x, y, z).addScaledVector(aim, -0.29)
        const hit = new Raycaster(start, aim, 0, 0.813).intersectObjects(draw, false)[0]
        if (!hit) sampled.push([i, y])
      }
    })
    assert.deepEqual(sampled, [])
  }
})
test('the airport route directory, ticket arrow, and upper trim have separate bands', () => {
  visit(16.86, 1.67)
  for (const y of [3.24, 3.3, 3.46, 3.56, 3.81]) {
    const hits = []
    terminal.traverseVisible((o) => {
      if (o.material?.map && !o.material.transparent) hits.push(o)
    })
    const a = pos(16.6, y, 3.721),
      dir = pos(16.6, y, 4.615).sub(a).normalize()
    const prints = new Raycaster(a, dir, 0, 0.883).intersectObjects(hits, false)
    assert.ok(prints.length <= 1, 'overlapping prints at ' + y)
  }
})
