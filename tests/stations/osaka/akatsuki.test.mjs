import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { across, beltAt, onRamp } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { akatsukiDoors } from '../../../src/stations/osaka/station/akatsukiLayout.ts'
import { atriumFlights } from '../../../src/stations/osaka/station/skyCorridorLayout.ts'

const pin = (id) => w.places.find((p) => p.id === id)
const west = atriumFlights[2]
const east = atriumFlights[3]
const x = (west.from.x + east.from.x) / 2
const plaza = pin('akatsukiPlaza')
const publicPoint = (x, z) => {
  assert.equal(w.walkY(x, 0, z, 0.45), 0, [x, z])
  const p = { x, y: 0, z }
  assert.ok(!w.paid(p))
  return p
}

test('Akatsuki and its monument share one public meeting point below the 2F Atrium', () => {
  assert.ok(plaza, 'missing 暁の広場')
  assert.equal(plaza.jp, '暁の広場')
  assert.equal(plaza.kind, 'view')
  assert.equal(w.floorLabel(plaza), '1F')
  assert.equal(plaza.y, 0)
  assert.ok(plaza.x > west.from.x + west.w && plaza.x < east.from.x - east.w)
  assert.ok(plaza.z > west.from.z - 1 && plaza.z < -66)
  const p = publicPoint(plaza.x, plaza.z)
  assert.equal(w.zone(p), plaza)
  assert.ok(atDestination(w, p, plaza))
  assert.ok(!atDestination(w, { ...p, y: 6 }, plaza))
  assert.ok(!atDestination(w, w.start, plaza))
  for (const name of ['暁の広場', '暁に立つ', '晓之广场', 'Akatsuki Plaza', 'Akatsuki Square', 'あかつきの広場']) {
    const term = name.normalize('NFKC').toLowerCase()
    assert.deepEqual(w.places.filter((q) => searchRank(q, term) === 0).map((q) => q.id), [plaza.id], name)
  }
})

test('The island is solid between flights 47 and 48 but all four approaches stay open', () => {
  assert.equal(w.walkY(x, 0, -74.65), undefined)
  for (const z of [-76.5, -74.65, -72.69]) assert.equal(w.walkY(x, 0, z, 0.12), undefined)
  // The existing B1 escalator wells 75/76 bound the south cross aisle.
  for (const z of [-65, -70.4, -77.48, -85])
    for (let u = -12.35; u <= 12.35; u += 0.16) publicPoint(x + u, z)
  for (const side of [-1, 1]) {
    for (let z = -84; z <= -64; z += 0.18) publicPoint(x + side * 4, z)
    const p = publicPoint(x + side * 3.5, -74.65)
    assert.equal(w.zone(p), plaza)
    assert.ok(atDestination(w, p, plaza))
  }
  for (const { from } of [west, east]) {
    const p = publicPoint(from.x, from.z + 1.32)
    assert.ok(!atDestination(w, p, plaza))
  }
  for (const id of ['highwayLockerY', 'atriumLift1']) {
    const p = pin(id)
    publicPoint(p.x, p.z)
    assert.ok(!atDestination(w, p, plaza))
  }
})

test('Both Atrium escalator banks stay usable beside the island, without entering a ticket gate', async (t) => {
  const guide = await makeGuide(w, async (name) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const flight of [west, east]) {
    const landing = { ...flight.to, z: flight.to.z - 1.585 }
    for (const [start, end] of [[landing, plaza], [plaza, landing]]) {
      const mid = guide(end)(start).find((q) => Math.abs(q.y - 3) < 0.32 && onRamp(flight, q.x, q.z))
      assert.ok(mid)
      assert.equal(beltAt(flight, across(flight, mid.x, mid.z)), Math.sign(end.y - start.y))
    }
  }
  for (const d of akatsukiDoors)
    for (const sign of [-1, 1]) {
      const path = guide({ ...d, z: d.z + sign * 1.79 })({ ...d, z: d.z - sign * 1.99 })
      assert.ok(path.some((q) => Math.abs(q.x - d.x) < d.width / 2 && Math.abs(q.z - d.z) < 0.36))
      assert.ok(path.every((q) => q.y === 0 && !w.paid(q)))
    }
  for (const p of [w.start, pin('travelServiceCenter'), pin('highwayLockerY'), pin('atriumLift1')]) {
    for (const [start, end] of [[p, plaza], [plaza, p]]) {
      const path = guide(end)(start)
      assert.ok(path.length > 1, [start.id, end.id])
      for (const q of path) {
        assert.ok(!w.paid(q))
        assert.ok(Math.abs(q.x - x) > 2.56 || Math.abs(q.z + 74.65) > 2.24)
      }
    }
  }
})

test('The two-sided colour transition, angled stone, planters and plaza inlay survive the distance switch', async () => {
  drawingContext()
  const { akatsukiArt } = await import('../../../src/stations/osaka/station/akatsukiArt.ts')
  const scene = new T.Scene()
  const display = akatsukiArt(scene)
  const crown = scene.getObjectByName('Akatsuki ceramic')
  assert.ok(crown?.isMesh)
  scene.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(crown)
  const center = box.getCenter(new T.Vector3())
  assert.ok(box.min.y > 1.9 && box.max.y < 3.65)
  assert.ok(box.max.x - box.min.x > 1.67)
  assert.ok(box.max.z - box.min.z < box.max.x - box.min.x)
  const { color, position } = crown.geometry.attributes
  let blue = 0, red = 0
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) + crown.parent.position.y
    if (color.getZ(i) > color.getX(i) * 2.1 && y < center.y) blue++
    if (color.getX(i) > color.getZ(i) * 2.1 && y > center.y) red++
  }
  assert.ok(blue > 20 && red > 20)
  // The red rim and blue foot must both be visible to a person on 1F,
  // not just present as vertex colours on the top and underside.
  for (const dz of [-6.5, 3.2, 6.5]) {
    const eye = new T.Vector3(x, 1.35, -74.65 + dz)
    let cool = false, warm = false
    for (let y = 2; y < 3.55; y += 0.023) {
      const direction = new T.Vector3(x, y, -74.65).sub(eye).normalize()
      const hit = new T.Raycaster(eye, direction).intersectObject(crown)[0]
      if (!hit) continue
      const c = new T.Color().fromBufferAttribute(color, hit.face.a)
      cool ||= c.b > 2 * c.r
      warm ||= c.r > 4 * c.g
    }
    assert.ok(cool && warm, 'incomplete glaze at ' + dz)
  }
  for (const p of [plaza, { x, y: 0, z: -79.6 }, west.to, east.to]) {
    display(p)
    assert.ok(crown.parent.visible)
    const origin = new T.Vector3(p.x, p.y + 1.69, p.z)
    const ray = new T.Raycaster(origin, center.clone().sub(origin).normalize())
    assert.ok(ray.intersectObject(crown).length)
  }
  const down = (x, z) => new T.Raycaster(new T.Vector3(x, 4, z), new T.Vector3(0, -1, 0)).intersectObject(scene)
  const under = down(x, -74.65)
  assert.ok(under.some((h) => h.point.y > 1.9 && h.object !== crown))
  for (const z of [-76.59, -72.7]) assert.ok(down(x, z).some((h) => h.point.y > 0.39))
  assert.ok(down(x + 2.93, -74.65).some((h) => h.point.y < 0.03))
  display({ x: 180, y: 0, z: 36 })
  assert.ok(!crown.parent.visible)
})

const entranceZ = -82.15
function drawingContext() {
  const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (k === 'measureText' ? () => ({ width: 64 }) : () => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
}

test('North Central entrance reserves the door pockets and lightboxes, not the bus promenade', async () => {
  drawingContext()
  const { passages } = await import('../../../src/stations/osaka/station/stationEntrances.ts')
  const doors = passages.filter((d) => d.y === 0 && Math.abs(d.z - entranceZ) < 0.3 && Math.abs(d.x - x) < 6)
  assert.equal(doors.length, 3)
  for (const d of doors) {
    const start = publicPoint(d.x, d.z - 2.17)
    const end = publicPoint(d.x, d.z + 2.17)
    for (let v = start.z; v <= end.z; v += 0.124) publicPoint(d.x, v)
    for (const side of [-1, 1]) assert.equal(w.walkY(d.x + side * (d.width / 2 + 0.47), 0, d.z), undefined)
    assert.ok(!atDestination(w, { ...d }, plaza))
  }
  for (const s of [-1, 1]) {
    assert.equal(w.walkY(x + s * 6.16, 0, -79.7), undefined)
    publicPoint(x + s * 7.19, -79.7)
    publicPoint(x + s * 5.13, -79.7)
  }
})

test('Paired glass leaves clear real openings in both directions without taking out the transom', async () => {
  drawingContext()
  const { stationEntrances, passages } = await import('../../../src/stations/osaka/station/stationEntrances.ts')
  const { akatsukiArt } = await import('../../../src/stations/osaka/station/akatsukiArt.ts')
  const scene = new T.Scene(), update = stationEntrances(scene), view = akatsukiArt(scene)
  const doors = passages.filter((d) => d.y === 0 && Math.abs(d.z - entranceZ) < 0.3 && Math.abs(d.x - x) < 6)
  assert.equal(doors.length, 3)
  for (const d of doors) for (const s of [-1, 1]) {
    for (const [v, h, shut] of [[4, 0, true], [0.65, 0, false], [0.65, 6, true]]) {
      const p = { x: d.x, y: h, z: d.z + s * v }
      update(p)
      view(p, 0)
      scene.updateMatrixWorld(true)
      const pane = (u, y) => new T.Raycaster(
        new T.Vector3(d.x + u, y, d.z + s * 0.58), new T.Vector3(0, 0, -s), 0, 1.15,
      ).intersectObject(scene).some((hit) => hit.object.material?.userData.glazing)
      for (const u of [-0.47, 0.47]) assert.equal(pane(u, 1.56), shut, d.id)
      assert.ok(pane(-0.47, 3.44), 'transom')
      assert.ok(pane(d.width / 2 + 0.41, 1.56), 'sidelight')
    }
  }
})

test('Central Sound Vision faces the meeting point, changes on 15 s cuts, sleeps out of range and at night', async () => {
  drawingContext()
  const { akatsukiArt } = await import('../../../src/stations/osaka/station/akatsukiArt.ts')
  const scene = new T.Scene(), update = akatsukiArt(scene)
  let display
  scene.traverse((m) => {
    if (m.material?.name === 'Central Sound Vision') display = m
  })
  assert.ok(display)
  const { map, color } = display.material
  scene.updateMatrixWorld(true)
  const bounds = new T.Box3().setFromObject(display)
  const size = bounds.getSize(new T.Vector3())
  assert.ok(Math.abs(size.x - 11) < 0.01 && Math.abs(size.y - 3) < 0.01)
  assert.ok(bounds.min.y > 3.5 && bounds.min.z > entranceZ)
  const ray = new T.Raycaster(new T.Vector3(x, 1.6, plaza.z), bounds.getCenter(new T.Vector3()).sub(
    new T.Vector3(x, 1.6, plaza.z),
  ).normalize())
  assert.equal(ray.intersectObject(scene)[0].object, display)
  update(plaza, 0)
  const first = map.offset.y
  update(plaza, 14.96)
  assert.equal(map.offset.y, first)
  update({ x: 140, y: 0, z: -40 }, 16)
  assert.equal(map.offset.y, first)
  update(plaza, 16)
  assert.notEqual(map.offset.y, first)
  update(plaza, 6 * 3600)
  assert.equal(color.r, 0)
  update(plaza, 1)
  assert.ok(color.r > 0.55)
})

test('The bus-facing side of Central North is a 1F exit, not LUCUA retail or the Atrium upstairs', async (t) => {
  const exit = pin('centralNorthExit1')
  assert.ok(exit)
  assert.equal(w.floorLabel(exit), '1F')
  assert.ok(!w.paid(exit))
  assert.equal(w.zone(exit), exit)
  assert.equal(w.floorLabel(w.zone(w.start)), '2F')
  for (const label of [exit.name['zh-CN'], exit.name.en, exit.jp, '中央北口 1F', 'Central North Exit']) {
    const term = label.normalize('NFKC').toLowerCase()
    assert.deepEqual(w.places.filter((q) => searchRank(q, term) === 0).map((q) => q.id), [exit.id])
  }
  for (const d of akatsukiDoors) {
    for (const z of [-83, -85, -87, -89]) {
      const p = publicPoint(d.x, z)
      assert.equal(w.zone(p), exit)
      assert.ok(atDestination(w, p, exit))
    }
    assert.ok(!atDestination(w, publicPoint(d.x, d.z + 0.47), exit))
  }
  for (const p of [plaza, pin('atriumPlaza'), pin('jrBus'), pin('highwayLockerY'), pin('centralNorthInfo'),
    { ...exit, y: 6 }, { ...exit, z: -91.7 }]) {
    assert.notEqual(w.zone(p), exit)
    assert.ok(!atDestination(w, p, exit))
  }
  const guide = await makeGuide(w, async (name) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + name, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const from of [w.start, plaza, pin('travelServiceCenter'), pin('jrBus')]) {
    const path = guide(exit)(from)
    assert.ok(path.length > 1 && path.every((p) => !w.paid(p)))
    assert.ok(atDestination(w, path.at(-1), exit))
    assert.equal(w.zone(path.at(-1)), exit)
    assert.ok(guide(from)(exit).length > 1)
  }
})
