import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { clocks, fixtures, ramps, start } from '../../../src/stations/osaka/layout.ts'
import { plazaLamps } from '../../../src/stations/osaka/station/tokiPlazaLayout.ts'
import { bridgeLine, gates } from '../../../src/stations/osaka/station/jrGateLayout.ts'
import { southGatePublicFacilities } from '../../../src/stations/osaka/station/midoSouthDetailsLayout.ts'

// Exercise the actual meshes, transforms and ray hits without a GPU. The browser
// checks cover the pixels; here CanvasTexture only needs a drawing surface.
const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const scene = new Scene()
const update = station(scene)
scene.updateMatrixWorld()
const meshes = []
scene.traverse((o) => {
  if (o.isMesh) meshes.push(o)
})

test('The extended Bridge Gate leaves both the approach to its counters and the split gates clear', () => {
  const targets = [
    ...bridgeLine.passages.map((a) => [bridgeLine.z + a.v, 2.9]),
    [bridgeLine.z + bridgeLine.counterV, 1.62],
    [bridgeLine.z + bridgeLine.counterV + 1.8, 1.62],
  ]
  for (const [z, length] of targets) {
    const ray = new Raycaster(new Vector3(4, 13.66, z), new Vector3(1, 0, 0), 0, length)
    assert.equal(ray.intersectObjects(meshes, false).length, 0, 'obstruction before service face z=' + z)
  }
})
test('South Gate AED is on the public face of the east pier beside fare adjustment, not across the west lockers', () => {
  const south = gates.find((g) => g.id === 'south')
  const aed = southGatePublicFacilities.find((f) => f.id === 'southGatePublicAed')
  // JR station map 20104 shows the AED by the east-end fare machines.
  assert.ok(Math.abs(aed.x - (south.x + south.pierV)) < 0.12)
  assert.ok(aed.x - aed.w / 2 > south.x - south.cabinets[0])
  assert.ok(aed.z - aed.d/2 >= south.z + 0.75)
  assert.ok(aed.z > south.z)
})

test('station clocks advance clockwise from the evening train clock', () => {
  assert.equal(typeof update, 'function')
  for (const t of [0, 60, 342 * 60]) {
    update(t, start)
    const seconds = (18 * 60 + 18) * 60 + t
    for (const face of ['Light', 'Gold', 'Silver', 'Carillon', 'Stone', 'Rose', 'Sun']) {
      for (const [hand, period] of [
        ['minute', 3600],
        ['hour', 43200],
      ]) {
        const angle = scene.getObjectByName(face + ' ' + hand).rotation.z
        const error = angle + (2 * Math.PI * seconds) / period
        assert.ok(Math.abs(Math.cos(error) - 1) < 1e-7, face + ' ' + hand)
      }
    }
  }
})

test('the 180 by 100 m Osaka roof reaches 66 m at the north end on a 20 degree pitch', () => {
  const roof = scene.getObjectByName('Dome roof')
  assert.ok(roof)
  const size = new Box3().setFromObject(roof).getSize(new Vector3())
  assert.ok(Math.abs(size.x - 180) < 2 && Math.abs(size.z - 100) < 2)
  const height = (z) =>
    new Raycaster(new Vector3(4.35, 90, z), new Vector3(0, -1, 0)).intersectObject(roof)[0].point.y
  assert.ok(Math.abs(height(-49) - 66) < 1)
  assert.ok(Math.abs((Math.atan((height(-40) - height(40)) / 80) * 180) / Math.PI - 20) < 0.2)
})

test('station cladding and rails leave all bridge and plaza escalator entrances open', () => {
  for (const { from, to, dx, dz, w } of ramps.filter((r) => r.to.y >= 12)) {
    for (const { x, y, z } of [from, to]) {
      for (const off of [0, 0.73 * w, -0.73 * w]) {
        const ray = new Raycaster(
          new Vector3(x - dx + dz * off, y + 0.87, z - dz - dx * off),
          new Vector3(dx, 0, dz),
          0,
          2,
        )
        assert.equal(ray.intersectObjects(meshes, false).length, 0, 'blocked landing at ' + [x, y, z, off])
      }
    }
  }
})

const approach = new Vector3(
  start.x - 4.85 * Math.sin(start.yaw),
  start.y + 1.21,
  start.z + 4.85 * Math.cos(start.yaw),
)

function towards(eye, x, y, z) {
  const aim = new Vector3(x, y, z).sub(eye)
  return new Raycaster(eye, aim.normalize()).intersectObjects(meshes, false)[0]
}

test('the two 175-inch O-Vision panels flank the 2F opening below the bridge', () => {
  const faces = new Set()
  for (const x of [-8.65, 1.15]) {
    for (const eye of [approach, new Vector3(-3.75, 7.62, -91)]) {
      for (const u of [-1.76, 0, 1.76]) {
        for (const v of [-0.94, 0.94]) {
          const hit = towards(eye, x + u, 8.31 + v, -82.55)
          assert.equal(hit?.object.material.name, 'O-Vision', 'obscured panel at ' + [x, u, v])
          assert.ok(Math.abs(hit.point.z + 82.55) < 0.1)
          faces.add(hit.instanceId)
          const matrix = new Matrix4()
          hit.object.getMatrixAt(hit.instanceId, matrix)
          const { x: w, y: h } = new Vector3().setFromMatrixScale(matrix)
          assert.ok(Math.abs(Math.hypot(w, h) / 0.0254 - 175) < 1)
        }
      }
    }
  }
  assert.equal(faces.size, 2)
})

test('the Light clock is an open skeleton with twelve luminous indices on the 3F fascia', () => {
  const hand = scene.getObjectByName('Light minute')
  const p = hand.getWorldPosition(new Vector3())
  assert.ok(Math.abs(p.x + 3.75) < 0.1 && p.y > 10.7 && p.y < 11.7 && Math.abs(p.z + 70.75) < 0.3)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const hit = towards(approach, p.x + Math.sin(a) * 1.04, p.y + Math.cos(a) * 1.04, p.z + 0.03)
    assert.ok(hit?.object.material.isMeshBasicMaterial && Math.abs(hit.point.z - p.z) < 0.12, 'index ' + i)
  }
  const between = new Vector3(p.x + 0.51, p.y + 0.46, p.z - 0.2)
  const ray = new Raycaster(between, new Vector3(0, 0, 1), 0, 0.53)
  assert.equal(ray.intersectObjects(meshes, false).length, 0, 'solid clock dial')
})

test('the lift bank sits east of the atrium, clear of the two lower flights and the split 3F landing', () => {
  for (const z of [-79.6, -76.5, -73.4]) {
    const hit = new Raycaster(new Vector3(12, 14, z), new Vector3(1, 0, 0), 0, 2.3)
    assert.ok(
      hit.intersectObjects(meshes, false).some((h) => h.object.material.transparent),
      'missing shaft ' + z,
    )
  }
  for (const { from, dx, dz, length } of ramps.filter((r) => r.to.z === -82.4 || r.to.z === -70)) {
    for (let i = 0; i <= length; i += 1) {
      const p = new Vector3(from.x + dx * i, from.y + (6 * i) / length + 0.3, from.z + dz * i)
      const headroom = new Raycaster(p, new Vector3(0, 1, 0), 0, 2.35)
      assert.equal(headroom.intersectObjects(meshes, false).length, 0, 'blocked flight at ' + p.toArray())
    }
  }
  const lower = new Raycaster(new Vector3(-3.75, 1.6, -78), new Vector3(0, 1, 0), 0, 9)
  assert.equal(lower.intersectObjects(meshes, false).length, 0, 'filled-in atrium void')
})

test('the observation lift moves in its shaft and both LED displays share the same timed feed', () => {
  const lift = scene.getObjectByName('North Gate observation lift')
  const panels = meshes.find((m) => m.material.name === 'O-Vision')
  assert.equal(panels.count, 2)
  update(0, start)
  const y = lift.position.y,
    offset = panels.material.map.offset.y
  update(17, start)
  assert.ok(lift.position.y > y && lift.position.y <= 18)
  assert.notEqual(panels.material.map.offset.y, offset)
  update(0, start)
  assert.equal(lift.position.y, y)
  assert.equal(panels.material.map.offset.y, offset)
})

test('inside North Gate the upper soffit and recessed shop windows close the raw building shells', () => {
  const soffit = towards(new Vector3(-3.75, 26.8, -70), -3.75, 37, -70)
  assert.ok(soffit.point.y > 35 && soffit.point.y < 37 && soffit.object.material.map)
  for (const [origin, target] of [
    [
      [-3.75, 8.31, -81],
      [-3.75, 8.31, -60],
    ],
    [
      [-20, 14.2, -65],
      [-27, 14.2, -65],
    ],
    [
      [11, 14.2, -65],
      [20, 14.2, -65],
    ],
  ]) {
    const eye = new Vector3(...origin)
    const hit = new Raycaster(eye, new Vector3(...target).sub(eye).normalize(), 0, 23)
      .intersectObjects(meshes, false)
      .find((h) => !h.object.material.transparent)
    assert.equal(hit?.object.material.name, 'North Gate retail', 'unfinished return at ' + origin)
  }
})

test('LUCUA galleries and the two long upper escalators remain visible from the plaza', async () => {
  for (const [x, name] of [
    [-34, 'LUCUA 1100'],
    [31, 'LUCUA'],
  ]) {
    const ray = new Raycaster(new Vector3(x, 34, -42), new Vector3(0, 0, -1), 0, 11)
    assert.ok(ray.intersectObjects(meshes, false).some((h) => h.object.material.name === name + ' bays'))
  }
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const moving = new Scene()
  transport(moving)(0.2, { x: 0, y: 18, z: -23 })
  moving.updateMatrixWorld(true)
  const belts = moving.children.filter((g) => g.visible && g.name === 'Paired escalators')
  const top = (z, y) =>
    new Raycaster(new Vector3(-12.9, y, z), new Vector3(0, -1, 0)).intersectObjects(belts, true)[0].point.y
  assert.ok(top(-69, 27) > top(-61, 27) + 3.7)
  assert.ok(top(-95, 40) > top(-80, 40) + 7.2)
  const landing = new Raycaster(new Vector3(-12.2, 26.47, -75), new Vector3(0, 0, -1), 0, 2)
  assert.equal(landing.intersectObjects(meshes, false).length, 0, 'railing through 7F upper flight')
})

test('the 2F north concourse has guardrails at open ends but not across adjoining decks', () => {
  for (const [x, z, dx, dz, expected] of [
    [-119, -61, -1, 0, true],
    [-119, -72, -1, 0, false],
    [-119, -88, -1, 0, false],
    [-119, -95, -1, 0, true],
    [-119, -80, -1, 0, false],
    [-21, -61, 0, 1, true],
    [13, -61, 0, 1, true],
    [4.7, -103, 0, -1, false],
    [40.1, -95, 1, 0, true],
    [71, -86.6, 0, -1, true],
    [121, -84, 1, 0, false],
  ]) {
    const ray = new Raycaster(new Vector3(x, 6.69, z), new Vector3(dx, 0, dz), 0, 1.4)
    assert.equal(ray.intersectObjects(meshes, false).length > 0, expected, 'rail at ' + [x, z])
  }
})

test('the meeting clocks have opposite dials, foil side medallions and the specified heights', () => {
  for (const { x, z, gold } of clocks) {
    assert.equal(x, 0)
    assert.equal(Math.sign(z), gold ? -1 : 1)
    const hands = meshes.filter((o) => o.name === (gold ? 'Gold minute' : 'Silver minute'))
    assert.equal(hands.length, 2)
    const p = hands.map((o) => o.getWorldPosition(new Vector3()))
    assert.ok(p.every((v) => Math.abs(v.x - x) < 0.05) && (p[0].z - z) * (p[1].z - z) < 0)
    const up = new Raycaster(new Vector3(x, 29, z), new Vector3(0, -1, 0), 0, 5)
    const top = up.intersectObjects(meshes, false)[0].point.y
    assert.ok(Math.abs(top - (gold ? 27 : 25.6)) < 0.04)
    for (const dx of [-1, 1]) {
      const side = towards(new Vector3(x + 4 * dx, p[0].y, z), x, p[0].y, z)
      assert.equal(side.object.material.name, 'Station City medallion')
    }
  }
})

test('the plaza lamps and the northern cafe follow walkable fixture locations', () => {
  const plaza = fixtures.filter((f) => f.y === 18)
  const cafe = plaza.find((f) => f.x0<14.7&&f.x1>14.7 && f.z0<-24&&f.z1>-24)
  const z = (cafe.z0 + cafe.z1) / 2
  assert.equal(z, clocks.find((c) => c.gold).z)
  const inside = new Raycaster(new Vector3(14.7, 19.15, z), new Vector3(0, 1, 0), 0, 2.9)
  assert.ok(inside.intersectObjects(meshes, false).length, 'missing cafe canopy')
  assert.equal(plazaLamps.length,22)
  for(const {x,z} of plazaLamps){
    assert.ok(plaza.some(f=>f.x0<x&&f.x1>x&&f.z0<z&&f.z1>z),'missing lamp footprint')
    const lamp = new Raycaster(new Vector3(x, 19.24, z - 1), new Vector3(0, 0, 1), 0, 1)
    assert.ok(lamp.intersectObjects(meshes, false).length, 'missing lamp at ' + [x, z])
  }
})

test('four hourglass posts frame the Daimaru and LUCUA SOUTH entrance and follow station time', () => {
  const posts = meshes.find((o) => o.material.name === 'Hourglass LEDs')
  assert.equal(posts?.count, 4)
  const xs = []
  for (let i = 0; i < posts.count; i++) {
    const mat = new Matrix4()
    posts.getMatrixAt(i, mat)
    const { x, z } = new Vector3().setFromMatrixPosition(mat)
    xs.push(x)
    assert.ok(fixtures.some((f) => f.y === 18 && f.x0 < x && f.x1 > x && f.z0 < z && f.z1 > z))
  }
  assert.deepEqual(
    xs.sort((a, b) => a - b),
    [-13.5, -4.5, 4.5, 13.5],
  )
  for (const t of [0, 17, 42 * 60]) {
    update(t, start)
    assert.equal(posts.material.uniforms.seconds.value, (18 * 60 + 18) * 60 + t)
  }
})

test('both gate buildings face the tracks and shelter the malls', async () => {
  const { southGate } = await import('../../../src/stations/osaka/station/southGate.ts')
  const southScene = new Scene()
  southGate(southScene)
  southScene.updateMatrixWorld(true)
  const southMeshes = []
  southScene.traverse((o) => {
    if (o.isMesh) southMeshes.push(o)
  })
  for (const sign of [-1, 1]) {
    const ray = new Raycaster(new Vector3(41, 23, 0), new Vector3(0, 0, sign), 45, 60)
    assert.ok(ray.intersectObjects(meshes, false).length)
    const up = new Raycaster(new Vector3(41, 7.75, 88 * sign), new Vector3(0, 1, 0), 1, 6)
    const targetMeshes = sign < 0 ? meshes : southMeshes
    assert.ok(up.intersectObjects(targetMeshes, false).length)
  }
})

test('5F has a sightline into both gate galleries', () => {
  for (const { from, dz } of ramps.filter(
    (r) => r.to.y === 18 && Math.abs(r.from.x) < 20 && Math.abs(r.from.z) < 65,
  )) {
    const view = new Raycaster(new Vector3(from.x, 19.62, 0), new Vector3(0, 0, -dz), 41.9, 62)
    assert.equal(view.intersectObjects(meshes, false).length, 0, 'solid wall across gallery')
  }
})

test('the plaza flights and east-facing bridge stairs including platform 11 keep full headroom', () => {
  const inclines = ramps.filter((r) => r.to.y === 18 || (r.to.y === 12 && r.platform))
  assert.equal(inclines.find((r) => r.platform === 11).to.x, 34)
  for (const { from, dx, dz, length } of inclines) {
    for (let i = 0; i <= length; i += 2) {
      const p = new Vector3(from.x + dx * i, from.y + (6 * i) / length + 0.3, from.z + dz * i)
      const headroom = new Raycaster(p, new Vector3(0, 1, 0), 0, 2.35)
      assert.equal(headroom.intersectObjects(meshes, false).length, 0, 'low ceiling at z=' + p.z)
    }
  }
})
