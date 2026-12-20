import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MeshStandardMaterial, Raycaster, Scene, Vector3 } from 'three'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
import { rampPoint, beltCenter, localPoint } from '../../../src/core/world.ts'
import { trafficModel, masts, laneAt, project } from '../../../src/stations/osaka/city/traffic.ts'
import { midoFlights, screen, southColumns } from '../../../src/stations/osaka/station/midoStreetLayout.ts'
import { tracks, trackAt } from '../../../src/stations/osaka/rail/rail.ts'
import { viaductWidth } from '../../../src/stations/osaka/rail/railSurfaces.ts'

const lettering = new Set()
const ctx = new Proxy({ fillText: (t) => lettering.add(t) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { roadside } = await import('../../../src/stations/osaka/city/roadside.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { lanes } = trafficModel(data)
const street = new Scene(),
  station = new Scene()
const traffic = roadside(street, data, lanes, new MeshStandardMaterial())
const rail = transport(station)
const signage = wayfinding(station)
const eye = { x: 183, y: 0, z: 41 }
traffic(0, eye)
street.updateMatrixWorld(true)
rail(0, eye)
signage(eye)
station.updateMatrixWorld(true)

function meshes(g) {
  const out = []
  g.traverseVisible((o) => {
    if (o.isMesh && !o.material.transparent) out.push(o)
  })
  return out
}
function ray(meshes, p, d, far) {
  return new Raycaster(new Vector3(...p), new Vector3(...d).normalize(), 0, far).intersectObjects(
    meshes,
    false,
  )[0]
}
test('Both directions of Route 176 clear the rendered bus roof, including the two crosswalk signal heads', () => {
  const bytes = readFileSync('public/shared/models/fixtures.glb')
  const glb = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
  const roof = Math.max(
    ...glb.meshes
      .filter((m) => ['Bus', 'LowFloor'].includes(m.name))
      .map((m) => glb.accessors[m.primitives[0].attributes.POSITION].max[1]),
  )
  const poles = masts(data, lanes).filter((m) => ['n13789673291', 'n13789673292'].includes(m.stop.source))
  assert.equal(poles.length, 2)
  const scene = meshes(street)
  for (const p of poles) {
    const [x, z] = localPoint(p.x, p.z, p.yaw, 0, 0.92)
    const hit = ray(scene, [x, 0.2, z], [0, 1, 0], 4.31)
    assert.ok(hit && hit.point.y > roof + 0.068, [x, z, hit?.point.y, roof])
  }
})
const mount = async () => {
  const { midoStreetArt } = await import('../../../src/stations/osaka/station/midoStreet.ts')
  const g = new Scene(),
    move = midoStreetArt(g)
  move(0, eye)
  g.updateMatrixWorld()
  return { g, move }
}
test('From Hankyu the 217-inch display, sign and wrapped piers read as one continuous south entrance', async () => {
  const { g, move } = await mount()
  const scope = meshes(g).concat(meshes(street), meshes(station))
  const frame = g.getObjectByName('Midosuji south screen')
  assert.ok(frame)
  assert.ok(frame.position.distanceTo(screen) < 0.001)
  for (const start of [
    [193, 1.626, 41.6],
    [178, 1.62, 40.93],
    [168, 1.61, 39.65],
    [180, 7.52, 53.94],
  ]) {
    for (const dy of [-1.238, 0, 1.238])
      for (const u of [-2.274, 0, 2.274]) {
        const [x, z] = localPoint(screen.x, screen.z, screen.yaw, u, 0)
        const delta = [x - start[0], screen.y + dy - start[1], z - start[2]]
        const hit = ray(scope, start, delta, Math.hypot(...delta) + 0.26)
        assert.equal(
          hit?.object.material.name,
          'Midosuji Grand Vision',
          JSON.stringify([start, u, dy, hit?.point, hit?.object.parent.name]),
        )
      }
  }
  for (const h of [3.42, 3.61]) {
    const hit = ray(scope, [174, h, 39.04], [-1, 0, 0], 21)
    assert.ok(hit?.object.material.map?.isCanvasTexture, JSON.stringify(hit?.point))
  }
  for (const p of southColumns) {
    const hit = ray(meshes(g), [p.x + 1.5, 1.67, p.z], [-1, 0, 0], 2)
    assert.ok(hit && Math.abs(hit.point.x - p.x - p.w * 0.5) < 0.081, JSON.stringify([p, hit?.point]))
  }
  move(1, { x: -278, y: -6, z: 39 })
  assert.equal(meshes(g).length, 0)
})

test('The entrance ceiling closes the gap to the Loop viaduct without filling the pedestrian bridge stairs', async () => {
  const { g } = await mount()
  const m = meshes(g)
  for (let x = 143.1; x < 155.8; x += 0.493) {
    for (const z of [38.981, 40.3, 41.36, 42.755]) {
      const hit = ray(m, [x, 2.18, z], [0, 1, 0], 2.053)
      assert.ok(hit && hit.point.y > 2.41, [x, z, hit?.point.y])
    }
  }
  for (const r of midoFlights) {
    for (let i = 0; i <= 48; i++)
      for (const s of [-1, 1]) {
        const p = rampPoint(r, (r.length * i) / 48, r.moving ? beltCenter(r, s) : s * 0.71)
        const hit = ray(m, [p.x, p.y + 0.13, p.z], [0, 1, 0], 1.995)
        assert.ok(!hit, JSON.stringify([i, r.from, s, hit?.point]))
      }
  }
  for (const t of tracks.filter((q) => q.number <= 2))
    for (let i = 140; i <= 206; i++) {
      const p = trackAt(t, i)
      for (const u of [-1.608, 0, 1.608])
        for (const v of [5.749, 7.144, 8.754]) {
          const hit = ray(m, [p.x, v, p.z + u], [1, 0, 0], 1.2)
          assert.ok(!hit, [t.number, i, v, hit?.point.x])
        }
    }
  for (const lane of lanes.filter((q) => q.name.startsWith('176 '))) {
    const mid = project(lane.points, 167, 40)
    for (let s = mid.s - 38; s < mid.s + 38; s += 0.6) {
      const p = laneAt(lane, s)
      for (const d of [-1.22, 0, 1.22]) {
        const [x, z] = localPoint(p.x, p.z, p.yaw, d, 0)
        assert.ok(!ray(m, [x, 0.12, z], [0, 1, 0], 3.293), [x, z])
      }
    }
  }
})

test('The Loop Line crossing girder has real flange and web returns with studs above the traffic', () => {
  const bridge = station.getObjectByName('jr-viaduct')
  const m = meshes(bridge)
  let ribs = 0
  for (let x = 158; x < 193; x += 0.092) {
    const z = viaductWidth(x).south
    const front = ray(m, [x, 4.787, z + 2], [0, 0, -1], 2.3)
    assert.ok(front && front.point.z > z + 0.267, [x, front?.point.z - z])
    if (front.point.z > z + 0.448) ribs++
    for (const h of [4.038, 5.324]) {
      const hit = ray(m, [x, h, z + 1.7], [0, 0, -1], 2.43)
      assert.ok(hit && hit.point.z > z + 0.46, [x, h, hit?.point.z - z])
    }
  }
  assert.ok(ribs > 16, ribs)
})

test('The pedestrian light follows the local crossing cycle; the station remains visible from the upper deck', async () => {
  const { g, move } = await mount()
  const walk = g.getObjectByName('Midosuji walk')
  const stop = g.getObjectByName('Midosuji wait')
  assert.ok(walk && stop)
  for (const [time, on] of [
    [0, false],
    [21, false],
    [32, false],
    [37, true],
    [49, true],
    [62, false],
    [91, false],
    [113, true],
  ]) {
    move(time, eye)
    assert.equal(walk.visible, on)
    assert.equal(stop.visible, !on)
  }
  move(2, { x: 181, y: 6, z: 55 })
  assert.ok(g.getObjectByName('JR Midosuji South').visible)
})

test('White balusters alternate with open space along the Hankyu footbridge, not a solid dark parapet', () => {
  const site = new Scene()
  const update = wayfinding(site)
  update({ x: 165, y: 6, z: 53 })
  site.updateMatrixWorld()
  const m = meshes(site)
  let open = 0,
    bars = 0
  for (let i = 0; i < 250; i++) {
    const hit = ray(m, [163 + i * 0.014, 6.672, 53], [0, 0, -1], 2.9)
    if (hit) bars++
    else open++
  }
  assert.ok(bars > 24 && open > 126, [bars, open])
  const rail = ray(m, [164.992, 7.068, 53], [0, 0, -1], 2.94)
  assert.ok(rail)
})

test('The east arcade has a continuous lit roof, tactile route, wrapped returns and a G alighting stop', async () => {
  const { busPiers, eastCurb } = await import('../../../src/stations/osaka/station/midoStreetLayout.ts')
  const { g } = await mount()
  const m = meshes(g)
  assert.ok(lettering.has('おりば専用') && lettering.has('G'), 'the former 12 stop is now G')
  for (const z of [32, 20.407, 12.246, 5.72, -3.17, -12.69, -24.51, -36.24, -42.9]) {
    const x = eastCurb(z)
    const roof = ray(m, [x, 1.47, z], [0, 1, 0], 2.56)
    const pavement = ray(m, [x, 0.613, z], [0, -1, 0], 0.65)
    assert.ok(roof?.point.y > 3.22, JSON.stringify([x, z, roof?.point]))
    assert.ok(pavement && pavement.point.y > 0.016, [x, z, 'tactile'])
    const wall = ray(m, [x - 2.62, 1.43, z], [-1, 0, 0], 1.5)
    assert.ok(wall, [x, z, 'wall'])
  }
  for (const { x, z } of busPiers) {
    const pier = ray(m, [x + 0.71, 1.64, z], [-1, 0, 0], 0.8)
    assert.ok(pier && pier.distance < 0.45, JSON.stringify([x, z]))
  }
})
test('The turn between the bus mast and the pedestrian bridge has a solid ceiling, even beside the escalator cutout', async () => {
  const { g } = await mount()
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const h = new Scene()
  const animate = halls(h)
  animate(0, { x: 139, y: 0, z: 55 })
  h.updateMatrixWorld()
  const m = [...meshes(g), ...meshes(h)]
  for (const z of [47.65, 48.077, 49.764, 50.536])
    for (const x of [141.88, 143.699, 145.906, 147.39]) {
      const roof = ray(m, [x, 2.12, z], [0, 1, 0], 2.26)
      assert.ok(roof, [x, z])
    }
})

test('The cut in the station eaves leaves the climbing rider visible to the feet through the lower bend', async (t) => {
  const { controller } = await import('../../../src/core/controller.ts')
  const { cameraClip } = await import('../../../src/core/cameraClip.ts')
  const world = await import('../../../src/stations/osaka/world.ts')
  const { PerspectiveCamera, Group } = await import('three')
  const { g } = await mount()
  const lens = new PerspectiveCamera(63, 16 / 9, 0.061, 810)
  const root = new Group()
  const c = await controller({ root, animate() {} }, lens, world)
  t.after(() => c.dispose())
  const cast = cameraClip(g),
    m = meshes(g)
  for (const r of midoFlights) {
    const p = rampPoint(r, -1.32, r.moving ? beltCenter(r, 1) : 0)
    c.warp(p.x, 0, p.z, Math.atan2(r.dx, -r.dz))
    c.turn(0, (0.102 - c.pitch) / 0.0025)
    c.keys.add('KeyW')
    let missed = 0
    for (let j = 0; j < 800; j++) {
      if (r.moving && c.p.y > 1.13) c.keys.delete('KeyW')
      c.frame(1 / 60, j / 60)
      c.constrainCamera(cast)
      if (c.p.y >= 5.881) break
      if (!root.visible) continue
      const v = c.p
        .clone()
        .add(new Vector3(0, 0.12, 0))
        .sub(lens.position)
      const hit = ray(m, lens.position.toArray(), v.toArray(), v.length() - 0.026)
      if (hit) missed++
    }
    assert.ok(c.p.y > 5.88, 'reached deck')
    assert.equal(missed, 0, r.moving ? 'moving belt' : 'stairs')
  }
})

test('Both sides of the alighting post carry a legible portrait sign, not a squeezed banner', async () => {
  const { streetPosts } = await import('../../../src/stations/osaka/city/streetPosts.ts')
  const { dropOff } = await import('../../../src/stations/osaka/station/midoStreetLayout.ts')
  const { x, z, yaw } = streetPosts(data, lanes).busStops.find((o) => o.id === dropOff.id)
  const maps = new Set()
  for (const s of [-1, 1]) {
    const [a, c] = localPoint(x, z, yaw, 0, s * 0.712)
    const hit = ray(meshes(street), [a, 1.775, c], [x - a, 0, z - c], 0.765)
    const map = hit?.object.material.map
    assert.ok(map?.isCanvasTexture)
    assert.ok(Math.abs(map.image.width / map.image.height - 0.431 / 0.766) < 0.004, [
      map.image.width,
      map.image.height,
    ])
    maps.add(map)
  }
  assert.equal(maps.size, 1)
})
