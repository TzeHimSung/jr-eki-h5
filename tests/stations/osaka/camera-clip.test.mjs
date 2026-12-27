import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { visualProbe } from '../../../tools/clearance.mjs'
import * as osaka from '../../../src/stations/osaka/world.ts'

const lens = async (scene) => {
  const { cameraClip } = await import('../../../src/core/cameraClip.ts')
  scene.updateMatrixWorld(true)
  return cameraClip(scene)
}
const aim = new T.Vector3(0, 1.38, 0),
  forward = new T.Vector3(0, 0, 1)

test('A thin inclined soffit and a suspended sign clamp to the nearer instance, not to a building-wide box', async () => {
  const scene = new T.Scene()
  const unit = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 3)
  const panel = (x, h, z, w, H, depth, yaw) => {
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0))
    return new T.Matrix4().compose(new T.Vector3(x, h, z), rotation, new T.Vector3(w, H, depth))
  }
  unit.setMatrixAt(0, panel(0, 1.38, 6.86, 12.78, 0.92, 0.071, -0.068))
  unit.setMatrixAt(1, panel(0, 1.38, 2.57, 3.63, 0.285, 0.042, 0.39))
  unit.setMatrixAt(2, panel(0.9, 1.38, 0.51, 3, 0.5, 0.076, 1.179))
  scene.add(unit)
  const clip = await lens(scene)
  const distance = clip(aim, forward, 9)
  assert.ok(distance > 2.29 && distance < 2.49, distance)
  assert.equal(clip(aim, forward, 2), 2, 'do not extend a shorter choice')
  unit.visible = false
  assert.equal(clip(aim, forward, 9), 9)
  unit.visible = true
  assert.equal(clip(aim, forward, 9), distance)
})

test('The lens can travel up a real stair opening and clears the underside on either side', async () => {
  const scene = new T.Scene()
  const ring = new T.Shape(
    [
      [-9, -8],
      [9, -8],
      [9, 8],
      [-9, 8],
    ].map((v) => new T.Vector2(...v)),
  )
  ring.holes.push(
    new T.Path(
      [
        [-1, -5],
        [1, -5],
        [1, 5],
        [-1, 5],
      ].map((v) => new T.Vector2(...v)),
    ),
  )
  const lid = new T.Mesh(new T.ShapeGeometry(ring))
  lid.rotation.x = -Math.PI / 2
  lid.position.y = 4.01
  scene.add(lid)
  const clip = await lens(scene)
  const up = new T.Vector3(0, 1, 0.18).normalize()
  assert.equal(clip(aim, up, 6), 6)
  for (const x of [-2.1, 2.1]) {
    const from = aim.clone().setX(x)
    const d = clip(from, up, 7)
    assert.ok(d > 2.3 && d < 2.65, d)
    assert.equal(clip(from, forward, 4.85), 4.85)
  }
})

test('Sensor response follows an open door and the solid rim, but not a clear pane or empty cylinder corners', async () => {
  const scene = new T.Scene(),
    door = new T.Group()
  door.userData.slideOpenX = 3.4
  const mullion = new T.Mesh(new T.BoxGeometry(0.12, 2.4, 0.083))
  mullion.position.set(0, 1.2, 2.2)
  door.add(mullion)
  const glass = new T.Mesh(
    new T.PlaneGeometry(3, 3),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.18 }),
  )
  glass.position.set(0.7, 1.44, 1.05)
  const tube = new T.Mesh(new T.CylinderGeometry(0.6, 0.6, 2.63, 16))
  tube.position.set(0.557, 1.3, -0.521)
  scene.add(door, tube, glass)
  const clip = await lens(scene)
  const locked = clip(aim, forward, 4.85)
  assert.ok(locked > 1.93 && locked < 2.09, locked)
  door.position.x = 3.4
  // The current frame's door motion must take effect before the full scene pass.
  assert.equal(clip(aim, forward, 4.85), 4.85)
  assert.equal(clip(aim.clone().setX(3.4), forward, 4.85), locked)
})

test('The moving stiles of a platform screen door follow the tangent of each curved track segment', async () => {
  const { bindGates } = await import('../../../src/stations/osaka/rail/railMotion.ts')
  const scene = new T.Scene(),
    gates = new T.Group()
  const stiles = new T.InstancedMesh(new T.BoxGeometry(0.058, 2.52, 0.09), undefined, 2)
  stiles.setMatrixAt(0, new T.Matrix4().makeRotationY(0.33).setPosition(-0.9, 1.26, 2.14))
  stiles.setMatrixAt(1, new T.Matrix4().makeRotationY(-0.19).setPosition(13, 1.26, 2.2))
  gates.add(stiles)
  scene.add(gates)
  const open = bindGates(gates, 0.941)
  const clip = await lens(scene)
  assert.equal(clip(aim, forward, 4.85), 4.85)
  open(0.941)
  const distance = clip(aim, forward, 4.85)
  assert.ok(distance > 1.5 && distance < 1.9, distance)
  open(0)
  assert.equal(clip(aim, forward, 4.85), 4.85)
})

test('A real gate landing retains the requested pitch, retracts before the ceiling and eases back out', async (t) => {
  const cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group(),
    scene = new T.Scene()
  const c = await controller({ root, animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  c.warp(113, 0, -9, 0)
  c.turn(0, (0.58 - c.pitch) / 0.0025)
  const lid = new T.Mesh(new T.BoxGeometry(4, 0.09, 5))
  lid.position.set(113, 3.996, -5.01)
  scene.add(lid)
  const audit = visualProbe(scene)
  const clip = await lens(scene)
  const update = () => {
    c.frame(1 / 60, 1)
    const worldDirection = cam.getWorldDirection(new T.Vector3())
    c.constrainCamera(clip)
    assert.ok(cam.getWorldDirection(new T.Vector3()).distanceTo(worldDirection) < 1e-6)
    assert.equal(audit.sight(c.p, cam, root).length, 0)
    return cam.position.distanceTo(c.p.clone().add(new T.Vector3(0, 1.38, 0)))
  }
  for (let i = 0; i < 42; i++) update()
  const near = update()
  assert.ok(near > 4 && near < 4.72, near)
  lid.visible = false
  const first = update()
  assert.ok(first > near && first < 4.85)
  for (let i = 0; i < 90; i++) update()
  assert.ok(update() > 4.849)
  assert.deepEqual(c.p.toArray(), [113, 0, -9])
  assert.ok(root.visible)
})

test('The cabin keeps its original first person pose even with a wall behind it', async (t) => {
  const cam = new T.PerspectiveCamera()
  const c = await controller({ root: new T.Group(), animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  const lift = osaka.lifts[0]
  c.warp(lift.x, lift.levels[0], lift.z + 2.28, 0)
  assert.equal(c.takeLift(65), true)
  c.frame(1 / 60, 0)
  const before = cam.position.clone()
  c.constrainCamera(() => {
    throw Error('The ride should not cast a shoulder camera')
  })
  assert.ok(cam.position.equals(before))
})

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('A rising rope and its telescoping supports on platform 5 stay in front of the lens during a stop', async (t) => {
  const { trackAt, tracks } = await import('../../../src/stations/osaka/rail/rail.ts')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new T.Scene(),
    view = transport(scene),
    clip = await lens(scene)
  const cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group(),
    c = await controller({ root, animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  // The moving sleeve runs at the end of the full-width case, not at its centre.
  const { ropeCabinets } = await import('../../../src/stations/osaka/rail/rail.ts')
  const mast = ropeCabinets(tracks[4]).find((post) => post.x === 0)
  const p = trackAt(tracks[4], mast.width / 2 - 0.102, -3)
  c.warp(p.x, 6, p.z, -p.yaw)
  c.turn(0, (0.946360495 - c.pitch) / 0.0025)
  const lane = scene.getObjectByName('track-5')
  assert.ok(lane)
  const stopAt = tracks[4].firstDeparture - 16
  for (const time of [0, stopAt, tracks[4].firstDeparture + 10]) {
    for (let i = 0; i < 45; i++) {
      c.frame(1 / 30, time)
      view(time, c.p)
      c.constrainCamera(clip)
    }
    // Independently raycast the actual meshes after animation, not the grid.
    scene.updateMatrixWorld(true)
    const target = c.p.clone().add(aim)
    const length = target.distanceTo(cam.position)
    const ray = new T.Raycaster(cam.position, target.sub(cam.position).normalize(), 0, length)
    const hit = ray.intersectObject(lane).find(({ object }) => !object.material.transparent)
    assert.ok(!hit, JSON.stringify([time, length, hit?.instanceId, hit?.point]))
    if (time === stopAt) assert.ok(length > 1.4 && length < 2.42, length)
    else assert.ok(length > 4.12, length)
  }
})

test('The tessellated west ceiling cuts out the full incline even where stairs continue across the street wall', async () => {
  const { tessellate } = await import('../../../src/core/surface.ts')
  const { inRing, rampPoint } = await import('../../../src/core/world.ts')
  const ceiling = osaka.cameraCeilings.find((c) => c.y === 3.72 && c.rings[0][0][0] === -201)
  const { points, faces } = tessellate(ceiling)
  for (const ring of ceiling.rings.slice(1))
    for (const [x, z] of ring) assert.ok(inRing(ceiling.rings[0], x, z), 'hole extends beyond the ceiling')
  const tris = faces.map((f) => f.map((i) => [points[i].x, -points[i].y]))
  for (const flights of osaka.westBanks.values()) for (const r of flights)
    for (const side of [-0.51, 0, 0.51]) for (let h = 1.4; h < 4.49; h += 0.1) {
      const a = rampPoint(r, r.length * h / 6, side * r.w)
      assert.ok(!tris.some((t) => inRing(t, a.x, a.z)), JSON.stringify(a))
    }
})

test('The West Gate stair approaches pass through the end-fence openings without snapping into first person', async (t) => {
  const { rampPoint, beltCenter, beltDirections } = await import('../../../src/core/world.ts')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new T.Scene(),
    view = transport(scene),
    clip = await lens(scene)
  const cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group(),
    c = await controller({ root, animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  const west = [81, 82, 91].flatMap((ref) => osaka.westBanks.get(ref))
  assert.equal(west.length, 4)
  for (const r of west)
    for (const d of r.moving ? beltDirections(r) : [-1, 1]) {
      const p = rampPoint(r, d === 1 ? -0.9 : r.length + 0.9, r.moving ? beltCenter(r, d) : 0)
      c.warp(p.x, d > 0 ? r.from.y : r.to.y, p.z, Math.atan2(r.dx * d, -r.dz * d))
      c.keys.add('KeyW')
      for (let i = 0; i < 240; i++) {
        c.frame(1 / 30, i / 30)
        view(i / 30, c.p)
        c.constrainCamera(clip)
        assert.ok(root.visible, JSON.stringify({ position: c.p, cam: cam.position, platform: r.platform, d }))
        if (d * (c.p.x - (d > 0 ? r.to.x : r.from.x)) > 0.82) break
      }
      assert.ok(d * (c.p.x - (d > 0 ? r.to.x : r.from.x)) > 0.8, JSON.stringify([r.platform, d, c.p]))
    }
})

test('Opposing escalator newels in LINKS end at handrail height rather than at a standing passenger head', async (t) => {
  const { beltLanding } = await import('../../../src/core/world.ts')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new T.Scene(),
    view = transport(scene),
    clip = await lens(scene)
  const cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group(),
    c = await controller({ root, animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  const flights = osaka.ramps.filter((r) => r.from.x === 185 && r.from.z < -160)
  assert.equal(flights.length, 2)
  for (const r of flights) {
    const d = r.from.y === 0 ? 1 : -1
    const p = beltLanding(r, d, false)
    c.warp(p.x, p.y, p.z, Math.atan2(d * r.dx, -d * r.dz))
    for (let i = 0; i < 30; i++) {
      c.frame(1 / 30, i / 30)
      view(i / 30, c.p)
      c.constrainCamera(clip)
    }
    assert.ok(cam.position.distanceTo(c.p) > 1.51, cam.position.toArray().join())
    assert.ok(root.visible)
  }
})

test('The default approach to the Midosuji lower stairs leaves room behind the visitor beneath the wayfinding', async (t) => {
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const { rampPoint } = await import('../../../src/core/world.ts')
  const scene = new T.Scene(),
    display = halls(scene),
    signs = wayfinding(scene),
    clip = await lens(scene)
  const cam = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const root = new T.Group(),
    c = await controller({ root, animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  const lower = osaka.ramps.filter((r) => r.platform && r.from.x > 53 && r.to.y === 3)
  assert.ok(lower.length >= 5)
  for (const r of lower) {
    const p = rampPoint(r, r.length + 1.15, r.paired ? -r.w * 0.5 : 0)
    c.warp(p.x, r.to.y, p.z, Math.atan2(-r.dx, r.dz))
    for (let i = 0; i < 35; i++) c.frame(1 / 30, i / 30)
    c.keys.add('KeyW')
    for (let i = 0; i < 40; i++) {
      c.frame(1 / 30, i / 30)
      display(i / 30, c.p)
      signs(c.p)
      c.constrainCamera(clip)
      assert.ok(root.visible, JSON.stringify([c.p, cam.position]))
    }
  }
})

test('At the western Time Out Market escalator, the timber slats and black cladding end before the headroom limit', async () => {
  const { marketHall } = await import('../../../src/stations/osaka/districts/east/marketHall.ts')
  const { ggo, southSite } = await import('../../../src/stations/osaka/districts/umekita/ggoLayout.ts')
  const { rampPoint } = await import('../../../src/core/world.ts')
  const scene = new T.Scene(),
    g = new T.Group()
  g.position.set(southSite.x, 0, southSite.z)
  g.rotation.y = southSite.yaw
  scene.add(g)
  marketHall(g)
  scene.updateMatrixWorld(true)
  const r = ggo.ramps.find((r) => r.from.y === -6 && r.moving && r.from.x < -310)
  assert.ok(r)
  for (let t = 0; t <= 11.2; t += 0.185)
    for (const lane of [-0.77, -0.245, 0, 0.245, 0.77]) {
      const p = rampPoint(r, t, lane * r.w)
      const ray = new T.Raycaster(new T.Vector3(p.x, p.y + 1.48, p.z), new T.Vector3(0, 1, 0), 0, 0.79)
      const hit = ray.intersectObject(scene)[0]
      assert.ok(!hit, JSON.stringify([t, lane, p, hit?.point]))
    }
})

test('A large, tilted roof keeps its window and original index without scanning every face at each frame', async () => {
  const scene = new T.Scene()
  const roof = new T.RingGeometry(1.81, 105, 144, 36)
  const original = roof.index.array.slice()
  const deck = new T.InstancedMesh(roof, new T.MeshBasicMaterial(), 2)
  const matrix = new T.Matrix4().makeRotationX(Math.PI / 2).scale(new T.Vector3(1.7, 1, 0.579))
  deck.setMatrixAt(0, matrix.setPosition(0, 4.7, 0))
  deck.setMatrixAt(1, matrix.setPosition(0, 17.8, 0))
  scene.add(deck)
  const clip = await lens(scene),
    up = new T.Vector3(0, 1, 0)
  assert.equal(clip(aim, up, 6), 6)
  const outside = aim.clone().setX(4)
  assert.ok(Math.abs(clip(outside, up, 6) - 3.198) < 0.01)
  const pos = roof.attributes.position,
    getX = pos.getX.bind(pos)
  let reads = 0
  pos.getX = (i) => {
    reads++
    return getX(i)
  }
  for (let i = 0; i < 12; i++) {
    const d = clip(outside.setX(4 + i * 0.1), up, 9)
    assert.ok(d > 3.1 && d < 3.28, d)
    assert.equal(clip(aim, up, 9), 9)
  }
  assert.deepEqual(roof.index.array, original)
  assert.ok(reads < 12000, 'Vertex visits per sweep: ' + reads)
})

test('Looking up the paid mezzanine belts keeps the low signs out of the centre of a portrait view', async (t) => {
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const { midoBanks } = await import('../../../src/stations/osaka/station/midoLandingLayout.ts')
  const { beltCenter, rampPoint } = await import('../../../src/core/world.ts')
  const scene = new T.Scene(),
    draw = halls(scene)
  const clip = await lens(scene)
  const cam = new T.PerspectiveCamera(56, 390 / 844, 0.065, 1350),
    root = new T.Group()
  const c = await controller({ root, animate() {} }, cam, osaka)
  t.after(() => c.dispose())
  const target = new T.Vector3(),
    ray = new T.Raycaster(),
    hits = []
  let tested = 0
  for (const pitch of [osaka.start.pitch, -0.048, 0, 0.068, 0.102])
    for (const bank of midoBanks)
      for (const r of bank.ramps.filter((r) => r.moving && r.direction !== -1)) {
        const p = rampPoint(r, -1.38, beltCenter(r, 1))
        c.warp(p.x, r.from.y, p.z, Math.atan2(r.dx, -r.dz))
        c.turn(0, (pitch - c.pitch) / 0.0025)
        for (let k = 0; k < 18; k++) c.frame(1 / 60, k / 60)
        c.keys.add('KeyW')
        let previous
        for (let i = 0; i < 224; i++) {
          c.frame(1 / 60, i / 60)
          draw(i / 60, c.p)
          c.constrainCamera(clip)
          if (i === 65) c.keys.clear()
          if (c.p.y >= r.to.y) break
          const range = cam.position.distanceTo(target.copy(c.p).add(aim))
          assert.ok(root.visible && range >= 1.05, JSON.stringify([bank.id, pitch, i, range]))
          if (previous !== undefined)
            assert.ok(Math.abs(range - previous) < 0.41, JSON.stringify([bank.id, pitch, i, previous, range]))
          previous = range
          tested++
          const dir = cam.getWorldDirection(target)
          ray.set(cam.position, dir)
          ray.far = range - 0.185
          const hit = ray.intersectObject(scene.getObjectByName('Midosuji M2'))[0]
          if (hit) hits.push([bank.id, pitch, i, hit.point.toArray().map((q) => +q.toFixed(2))])
        }
      }
  assert.ok(tested > 4750, String(tested))
  assert.equal(hits.length, 0, JSON.stringify(hits.slice(0, 5)))
})

test('The approach to banks 37 to 43 looks over the seats instead of colliding with an invisible wall', async (t) => {
  const { escalatorBanks } = await import('../../../src/stations/osaka/station/midoBeltsLayout.ts')
  const { rampPoint, beltCenter } = await import('../../../src/core/world.ts')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new T.Scene(),
    tick = transport(scene),
    clip = await lens(scene)
  const root = new T.Group(),
    camera = new T.PerspectiveCamera(53, 2560 / 1080, 0.065, 1350)
  const c = await controller({ root, animate() {} }, camera, osaka)
  t.after(() => c.dispose())
  for (const b of escalatorBanks.filter((b) => !b.triple)) {
    const [r] = b.ramps
    const q = rampPoint(r, r.length + 1.38, beltCenter(r, -1))
    c.warp(q.x, 6, q.z, Math.atan2(-r.dx, r.dz))
    for (let i = 0; i < 21; i++) {
      c.frame(1 / 30, i / 30)
      tick(i / 30, c.p)
      c.constrainCamera(clip)
    }
    const range = camera.position.distanceTo(c.p.clone().add(aim))
    assert.ok(root.visible && range > 1.37, JSON.stringify([b.id, range]))
  }
})
