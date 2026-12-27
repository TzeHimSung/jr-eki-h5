import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
} from 'three'
import { visualProbe } from '../../../tools/clearance.mjs'
import { across, along, beltCenter } from '../../../src/core/world.ts'
import * as station from '../../../src/stations/osaka/world.ts'

function cameraAt(x, y, z) {
  const camera = new PerspectiveCamera(56, 1, 0.065, 1350)
  camera.position.set(x, y, z)
  return camera
}

test('Sight crosses intermediate cells and returns only the actual sign instance, once', () => {
  const scene = new Scene(),
    wing = new Group()
  wing.name = 'upper concourse'
  wing.position.set(4, 70, 4)
  const sign = new InstancedMesh(new BoxGeometry(0.02, 0.36, 2), undefined, 2)
  sign.setMatrixAt(0, new Matrix4().makeTranslation(0, 3.38, 0))
  sign.setMatrixAt(1, new Matrix4().makeTranslation(0, 3.38, 5))
  wing.add(sign)
  scene.add(wing)
  const probe = visualProbe(scene)
  const p = new Vector3(-2, 70, -2)
  const hits = probe.sight(p, cameraAt(10, 75.38, 10))
  assert.equal(hits.length, 1)
  const [hit] = hits
  assert.equal(hit.owner, wing.name)
  assert.equal(hit.instance, 0)
  assert.deepEqual(
    hit.bounds.map((v) => +v.toFixed(2)),
    [3.99, 73.2, 3, 4.01, 73.56, 5],
  )
  assert.deepEqual(
    hit.point.map((v) => +v.toFixed(2)),
    [4.01, 73.38, 4.01],
  )
  assert.equal(probe.hits.size, 0)
})

test('A sign under the next deck follows visibility at the feet, not the high lens or the intersection', () => {
  const scene = new Scene(),
    deck = new Group()
  const ceiling = new Mesh(new PlaneGeometry(3, 2))
  ceiling.position.set(0, 3.38, 2)
  deck.add(ceiling)
  scene.add(deck)
  const probe = visualProbe(scene, (p) => {
    deck.visible = p.y < 0.1
  })
  const camera = cameraAt(0, 5.38, 4)
  assert.equal(probe.sight(new Vector3(0, 0, 0), camera).length, 1)
  assert.equal(probe.sight(new Vector3(0, 1, 0), camera).length, 0)
  assert.equal(probe.sight(new Vector3(0, 0, 0), camera).length, 1)
})

test('Glass, the visitor, train bodies, other camera layers and objects beyond the target do not block sight', () => {
  const scene = new Scene(),
    self = new Group(),
    train = new Group()
  train.name = 'train-4'
  const add = (parent, z, mat) => {
    const mesh = new InstancedMesh(new BoxGeometry(1, 2, 0.06), mat, 1)
    mesh.setMatrixAt(0, new Matrix4().makeTranslation(0, 1.38, z))
    parent.add(mesh)
    return mesh
  }
  scene.add(self, train)
  add(self, 0.1)
  add(train, 0.4)
  add(scene, 1, new MeshBasicMaterial({ transparent: true, opacity: 0.27 }))
  add(scene, 1.4, new MeshBasicMaterial({ visible: false }))
  add(scene, 2).layers.set(1)
  add(scene, 5.1)
  add(scene, -0.1)
  const p = new Vector3(),
    camera = cameraAt(0, 1.38, 4.85)
  const probe = visualProbe(scene)
  assert.deepEqual(probe.sight(p, camera, self), [])
  camera.layers.enable(1)
  assert.equal(probe.sight(p, camera, self).length, 1)
  probe.scan({ ...p, z: 0.89 }, { ...p, z: 1.12 }, 'walk')
  assert.equal(probe.hits.size, 1, 'glass still obstructs a walking route')
})

test('A clear line past a column corner does not hit its rectangular envelope', () => {
  const scene = new Scene()
  const column = new InstancedMesh(new CylinderGeometry(0.5, 0.5, 3, 8), undefined, 1)
  column.setMatrixAt(0, new Matrix4().makeTranslation(0, 1.5, 0))
  scene.add(column)
  const probe = visualProbe(scene)
  assert.deepEqual(probe.sight(new Vector3(0.47, 0, 0.3), cameraAt(0.47, 1.38, 4)), [])
  assert.equal(probe.sight(new Vector3(0.47, 0, -0.4), cameraAt(0.47, 1.38, 4)).length, 1)
})

test('Door leaves move with the current visitor, while walk tests still use the open position', () => {
  const scene = new Scene(),
    door = new Group()
  door.position.x = -3
  door.userData.slideOpenX = 3
  const leaf = new InstancedMesh(new BoxGeometry(1, 3, 0.06), undefined, 1)
  leaf.setMatrixAt(0, new Matrix4().makeTranslation(0, 1.5, 0))
  door.add(leaf)
  scene.add(door)
  const probe = visualProbe(scene, (p) => {
    door.position.x = p.z < -1 ? -3 : 3
  })
  const camera = cameraAt(-3, 1.38, 2)
  assert.equal(probe.sight(new Vector3(-3, 0, -2), camera).length, 1)
  assert.equal(probe.sight(new Vector3(-3, 0, -0.5), camera).length, 0)
  assert.equal(probe.sight(new Vector3(-3, 0, -2), camera).length, 1)
  probe.scan({ x: 3, y: 0, z: -0.1 }, { x: 3, y: 0, z: 0.1 }, 'open')
  assert.equal(probe.hits.size, 1)
})

test('A camera inside a solid sign is obstructed even when the exit face points away', () => {
  const scene = new Scene(),
    sign = new Mesh(new BoxGeometry(3, 0.5, 0.2))
  sign.position.set(0, 2, 2)
  scene.add(sign)
  const probe = visualProbe(scene)
  assert.equal(probe.sight(new Vector3(), cameraAt(0, 2, 2)).length, 1)
})

test('A controller sweep covers the pin, the initial view and both full rides in their own lanes', async () => {
  const { surveySightlines } = await import('../../../tools/sightlines.mjs')
  const r = station.ramps.find((r) => r.paired),
    pin = station.places[0]
  const world = { ...station, places: [pin], ramps: [r] }
  const scene = new Scene(),
    sign = new Mesh(new BoxGeometry(0.4, 0.14, 0.02))
  sign.name = 'pin sign'
  sign.position.set(pin.x, pin.y + 1.4, pin.z + 0.25)
  scene.add(sign)
  const probe = visualProbe(scene),
    views = []
  const audit = {
    sight(p, camera) {
      views.push({ p: p.clone(), eye: camera.position.clone() })
      return probe.sight(p, camera)
    },
  }
  const withEntryPitch = new Map()
  const { summary, hits, missed } = await surveySightlines({
    audit,
    world,
    onView(id, c) {
      if (Math.abs(c.pitch - world.start.pitch) < 1e-6)
        withEntryPitch.set(id, 1 + (withEntryPitch.get(id) ?? 0))
    },
  })
  assert.equal(withEntryPitch.get(pin.id), 8)
  for (const dir of ['up', 'down']) assert.ok(withEntryPitch.get('ramp:0:' + dir) >= 5)
  assert.deepEqual(missed, [])
  assert.equal(summary.stops, 2)
  assert.equal(summary.flights, 1)
  assert.ok(summary.stopViews >= 49)
  assert.ok(summary.rideViews >= 2 * 5 * 3)
  assert.equal(views.length, summary.stopViews + summary.rideViews)
  const shots = views.filter(({ p }) => p.x === pin.x && p.y === pin.y && p.z === pin.z)
  for (const pitch of [0.068, 0.58, 1.17]) {
    const angles = new Set()
    for (const { p, eye } of shots) {
      const d = eye.clone().sub(p)
      d.y -= 1.38
      if (Math.abs(Math.asin(d.y / d.length()) - pitch) < 0.001)
        angles.add(Math.round((Math.atan2(-d.x, d.z) * 4) / Math.PI + 8) % 8)
    }
    assert.equal(angles.size, 8, 'pitch ' + pitch)
  }
  assert.ok(
    hits.some(
      (h) =>
        h.id === pin.id && h.owner === sign.name && h.pitch === 0.068 && h.yaw === 0 && h.camera.length === 3,
    ),
  )
  for (const d of [1, -1]) {
    const samples = views
      .map((v) => v.p)
      .filter((p) => Math.abs(across(r, p.x, p.z) - beltCenter(r, d)) < 0.01)
    const fromStart = samples.map((p) => along(r, p.x, p.z))
    assert.ok(new Set(fromStart).size >= 5)
    assert.ok(d > 0 ? fromStart[0] < 0 : fromStart[0] > r.length)
    assert.ok(d > 0 ? fromStart.at(-1) > r.length : fromStart.at(-1) < 0)
  }
})

test('An up-only and a down-only ride are surveyed at full length looking both ways', async () => {
  const { surveySightlines } = await import('../../../tools/sightlines.mjs')
  const ramps = [station.westBanks.get(81)[1], station.westBanks.get(82)[0]]
  const views = new Map()
  const { missed } = await surveySightlines({
    world: { ...station, places: [], ramps }, audit: visualProbe(new Scene()),
    onView(id, c) {
      if (!id.startsWith('ramp:')) return
      const r = ramps[Number(id.split(':')[1])]
      const seq = views.get(id) ?? []
      seq.push(along(r, c.p.x, c.p.z))
      views.set(id, seq)
    },
  })
  assert.deepEqual(missed, [])
  assert.equal(views.size, 4)
  for (const [id, samples] of views) {
    const r = ramps[Number(id.split(':')[1])]
    assert.ok(Math.min(...samples) < -0.9 && Math.max(...samples) > r.length + 0.9)
    assert.equal(Math.sign(samples.at(-1) - samples[0]), r.direction)
  }
})

test('An invalid pin is reported as a missed view instead of being checked from an imaginary floor', async () => {
  const { surveySightlines } = await import('../../../tools/sightlines.mjs')
  const world = { ...station, places: [{ id: 'bogus', x: 4000, y: 40, z: 4000 }], ramps: [] }
  const { hits, missed } = await surveySightlines({ audit: visualProbe(new Scene()), world })
  assert.deepEqual(hits, [])
  assert.equal(missed.length, 1)
  assert.equal(missed[0].id, 'bogus')
})

test('Distance-stress sweeps retain the original sample count and use the requested arm and viewport', async () => {
  const { surveySightlines } = await import('../../../tools/sightlines.mjs')
  const poses = []
  const world = {
    ...station,
    places: [],
    ramps: [],
    start: { x: 1556, y: 0, z: 1556, yaw: 0.33 },
    walkY: () => 0,
  }
  const audit = {
    sight(p, camera) {
      poses.push([camera.aspect, camera.position.distanceTo(p.clone().add(new Vector3(0, 1.38, 0)))])
      return []
    },
  }
  const { summary } = await surveySightlines({ world, audit, distance: 9, aspect: 3440 / 1440 })
  assert.equal(summary.stopViews, 25)
  for (const [a, d] of poses) {
    assert.equal(a, 3440 / 1440)
    assert.ok(Math.abs(d - 9) < 0.01, d)
  }
})

test('The independent ray survey sees a lifting rail only at its current height, even after indexing', () => {
  const scene = new Scene(),
    moving = new Group()
  moving.userData.liftOpenY = 1.953
  const beam = new InstancedMesh(new BoxGeometry(1, 0.09, 0.095), undefined, 1)
  beam.setMatrixAt(0, new Matrix4().makeTranslation(0, 0.637, 2))
  moving.add(beam)
  scene.add(moving)
  const probe = visualProbe(scene, (p) => {
    moving.position.y = p.x > 0 ? moving.userData.liftOpenY : 0
  })
  for (const x of [-0.1, 0.1, -0.1]) {
    const visitor = new Vector3(x, 0, 0)
    const hits = probe.sight(visitor, cameraAt(x, 3.8, 4))
    assert.equal(hits.length, x > 0 ? 1 : 0)
  }
})

test('The survey indexes both ends even when the first live view has already shut a door', () => {
  const scene = new Scene(),
    frame = new Group()
  frame.position.x = 1.25
  frame.userData.slideOpenX = 3.73
  const jamb = new InstancedMesh(new BoxGeometry(0.089, 3, 0.095), undefined, 1)
  jamb.setMatrixAt(0, new Matrix4().makeTranslation(1.21, 1.5, 1))
  frame.add(jamb)
  scene.add(frame)
  const display = (p) => {
    frame.position.x = p.x > 3 ? 3.73 : 1.25
  }
  const probe = visualProbe(scene, display)
  const visitor = new Vector3(0, 0, 0)
  display(visitor)
  frame.updateWorldMatrix(true, true)
  assert.equal(probe.sight(visitor, cameraAt(0, 1.38, 4)).length, 0)
  for (const x of [4.94, 2.46, 4.94]) {
    assert.equal(probe.sight(new Vector3(x, 0, 0), cameraAt(x, 1.38, 4)).length, 1)
  }
})
