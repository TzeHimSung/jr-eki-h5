import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { airportCoach } from '../../../src/stations/osaka/districts/west/airportCoach.ts'

globalThis.document = {
  createElement() {
    const ink = []
    const ctx = new Proxy({ fillText: (s) => ink.push(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
    return { ink, getContext: () => ctx }
  },
}
const { Batch, resetArt, restoreModuleCanvases } = await import('../../../src/core/art.ts')

function build(route) {
  const g = new Group()
  const b = new Batch(g)
  airportCoach(b, route)
  g.updateMatrix()
  assert.ok(g.matrix.equals(new Matrix4()))
  assert.equal(g.children.length, 0, 'the stop owns the transform and draw distance')
  b.finish()
  g.updateMatrixWorld()
  return g.children
}

const kix = build('KIX')
const itm = build('ITM')
function ray(coach, from, direction) {
  return new Raycaster(new Vector3(...from), new Vector3(...direction)).intersectObjects(coach, false)
}

test('The parked high-decker fits the bay, with only mirrors outboard and six tyres on asphalt', () => {
  const bounds = new Box3(),
    body = new Box3(),
    contact = []
  const m = new Matrix4(),
    p = new Vector3()
  for (const mesh of kix) {
    const { position } = mesh.geometry.attributes
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, m)
      const foot = new Box3()
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(m)
        bounds.expandByPoint(p)
        if (p.z < 5.3 || p.y < 1.85) body.expandByPoint(p)
        if (p.y < 0.001) foot.expandByPoint(p)
      }
      if (!foot.isEmpty()) contact.push(foot.getCenter(new Vector3()))
    }
  }
  assert.ok(Math.abs(bounds.min.y) < 1e-5 && bounds.max.y > 3.4 && bounds.max.y <= 3.6)
  assert.ok(Math.abs(body.min.z + 5.975) < 0.001 && Math.abs(body.max.z - 5.975) < 0.001)
  assert.ok(Math.abs(body.max.x - 1.24) < 0.025 && Math.abs(body.min.x + 1.24) < 0.025)
  assert.ok(bounds.max.z > 6 && bounds.max.z <= 6.31)
  assert.ok(bounds.min.x >= -1.53 && bounds.max.x <= 1.53)
  assert.equal(contact.length, 6)
  for (const side of [-1, 1]) {
    const [inner, outer, front] = contact
      .filter((p) => p.x * side > 0)
      .sort((a, b) => a.z - b.z || side * (a.x - b.x))
    assert.ok(Math.abs(inner.z - outer.z) < 0.005 && Math.abs(inner.x - outer.x) > 0.27)
    assert.ok(Math.abs(front.z - inner.z - 6.08) < 0.01)
    assert.ok(Math.abs(front.x * side - 1.025) < 0.025 && Math.abs(front.z - 3.385) < 0.025)
    assert.ok(ray(kix, [side * 1.41, 2.38, 7], [0, 0, -1])[0]?.point.z > 5.85, 'mirror')
    for (const wheel of [front, outer]) {
      const tyre = ray(kix, [side * 2, 0.91, wheel.z], [-side, 0, 0])[0]
      assert.ok(tyre.point.x * side > 1.09 && tyre.point.x * side < 1.23, 'real wheel well')
    }
  }
})

test('The high floor sits on luggage and engine bays, with axles and a mounted driving seat below it', () => {
  const below = (x, z) => ray(kix, [x, 0.02, z], [0, 1, 0])[0]?.point.y
  for (const s of [-1, 1]) {
    for (const z of [-4.23, 0, 1.95]) assert.ok(below(s * 1.03, z) < 0.43, 'lower bay at ' + z)
    const axle = below(s * 0.79, 3.385)
    assert.ok(axle > 0.32 && axle < 0.447, 'front axle')
  }
  const seat = ray(kix, [-0.71, 1, 5.194], [0, 0, -1])[0]
  assert.ok(seat.point.z > 4.75 && seat.point.z < 5.18, 'seat mount')
})

test('The bowed windscreen faces +Z, with the glazed stairwell on the left and the cab on the right', () => {
  const nose = (x, y) => ray(kix, [x, y, 7], [0, 0, -1])[0]
  const centre = nose(0, 2.2)
  assert.ok(centre.object.material.transparent && centre.point.z > 5.75)
  assert.ok(centre.point.z - nose(1.08, 2.2).point.z > 0.065)
  assert.ok(centre.point.z - nose(0, 3.02).point.z > 0.045)
  const left = ray(kix, [2, 0.92, 5], [-1, 0, 0])
  assert.ok(left[0].object.material.transparent && left[0].point.x > 1.21)
  assert.ok(!ray(kix, [-2, 0.92, 5], [1, 0, 0])[0].object.material.transparent)
  const cabin = ray(kix, [-0.73, 1.78, 7], [0, 0, -1])
  assert.ok(cabin.some((hit) => !hit.object.material.transparent && hit.point.z > 4.2 && hit.point.z < 5.6))
  for (const z of [-4, -2, 0, 2, 3.6]) {
    const side = ray(kix, [2, 2.35, z], [-1, 0, 0])
    assert.ok(side[0].object.material.transparent, 'passenger glazing at ' + z)
  }
})

test('The passenger deck has two pairs of seats across, with a shortened pair of columns beside the lavatory', () => {
  // Trace longitudinally so the ray passes through each seat back, not the gaps between rows.
  for (const x of [-0.89, -0.43, 0, 0.43, 0.89]) {
    const hits = ray(kix, [x, 2.178, 4.1], [0, 0, -1])
    const wall = ray(kix, [x, 2.63, 4.1], [0, 0, -1])[0]
    const rows = hits.filter(
      (hit, i) => hit.distance < wall.distance - 0.05 && (i === 0 || hits[i - 1].point.z - hit.point.z > 0.5),
    )
    assert.equal(rows.length, x < 0 ? 11 : x > 0 ? 10 : 0)
    if (x > 0) assert.ok(wall.point.z > -4.54, 'lavatory wall behind row ten')
  }
})

test('The working LED faces the street below the glass and the queue beside the door', () => {
  for (const [coach, airport, jp, en] of [
    [kix, 'KIX', '関西空港', 'Kansai Airport'],
    [itm, 'ITM', '大阪（伊丹）空港', 'Osaka (Itami) Airport'],
  ]) {
    const front = ray(coach, [0, 1, 7], [0, 0, -1])[0]
    const side = ray(coach, [2, 1.61, 3.85], [-1, 0, 0])[0]
    const display = front.object.material.map
    assert.ok(display?.isCanvasTexture && display === side.object.material.map)
    for (const s of [airport, jp, en]) assert.ok(display.image.ink.includes(s), s)
  }
})

test('Headlamps, tail lamps and the painted flanks are visible beyond the curved caps', () => {
  for (const s of [-1, 1]) {
    for (const x of [0.807, 0.961]) {
      const lamp = ray(kix, [s * x, 0.69, 7], [0, 0, -1])[0]
      assert.ok(lamp.object.material.isMeshBasicMaterial && lamp.point.z > 5.86)
    }
    const tail = ray(kix, [s * 1.013, 0.721, -7], [0, 0, 1])[0]
    assert.ok(tail.object.material.isMeshBasicMaterial && tail.point.z < -5.9)
    const flank = ray(kix, [s * 2, 1.5, -2.95], [-s, 0, 0])[0]
    assert.ok(Math.abs(flank.point.x - s * 1.24) < 0.001)
    assert.ok(flank.object.material.map.image.ink.includes('AIRPORT LIMOUSINE'))
  }
})

test('Additional coaches reuse the mesh and print buffers within the street rendering budget', () => {
  const other = build('KIX')
  for (const coach of [kix, itm]) {
    assert.ok(coach.length <= 15, coach.length + ' draw calls')
    const triangles = coach.reduce(
      (sum, { geometry: g, count }) => sum + (count * (g.index?.count ?? g.attributes.position.count)) / 3,
      0,
    )
    assert.ok(triangles < 75000, triangles + ' triangles')
  }
  assert.equal(other.length, kix.length)
  for (const { material, geometry } of other) {
    assert.ok(kix.some((m) => m.material === material && m.geometry === geometry))
  }
})

test('Repeated visits repaint both coach liveries, destination screens and licence plates', () => {
  const renderer = { dispose() {}, forceContextLoss() {} }
  for (let visit = 0; visit < 3; visit++) {
    restoreModuleCanvases()
    const scene = new Scene()
    const b = new Batch(scene)
    for (const route of ['KIX', 'ITM', 'KIX']) airportCoach(b, route)
    b.finish()
    const maps = new Set(scene.children.map((m) => m.material.map).filter(Boolean))
    assert.equal(maps.size, 6)
    for (const { image } of maps) assert.ok(image.width && image.height, 'visit ' + (visit + 1))
    const ink = [...maps].flatMap((t) => t.image.ink)
    for (const text of ['AIRPORT LIMOUSINE', 'KIX', 'ITM']) assert.ok(ink.includes(text), text)
    disposeScene(scene, renderer)
    resetArt()
    for (const { image } of maps) assert.deepEqual([image.width, image.height], [0, 0])
  }
})
