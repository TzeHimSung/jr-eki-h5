import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import data from '../../../public/stations/osaka/walkways.json' with { type: 'json' }
import survey from '../../../public/stations/osaka/street.json' with { type: 'json' }
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const ways = [
  'w850399264',
  'w1313244355',
  'w537367760',
  'w504385461',
  'w533778889',
  'w788888926',
  'w766957710',
  'w794334802',
]
test('Two actual approaches join the circumferential 2F deck, not an extra north arcade', () => {
  assert.equal(w.walkY(70, 6, -111), undefined)
  for (const id of ways) {
    const line = data.paths.find((p) => p.id === id)
    for (let i = 1; i < line.points.length; i++) {
      const [x, z] = line.points[i - 1],
        [X, Z] = line.points[i]
      for (let j = 0; j <= 32; j++) {
        const a = x + ((X - x) * j) / 32,
          c = z + ((Z - z) * j) / 32
        assert.equal(w.walkY(a, 6, c, 0.41), 6, id + ' ' + [a, c])
      }
    }
  }
  for (const [id, y] of Object.entries({
    linksUmeda: 6,
    yodobashiCamera: 6,
    respire: 6,
    oishii: -6,
    phoneHall: 0,
  })) {
    const p = w.places.find((q) => q.id === id)
    assert.equal(p?.y, y, id)
    assert.equal(w.walkY(p.x, y, p.z, 0.71), y)
  }
})

test('The camera, phone and PC aisles occupy 2F, 1F and B1 and keep all demo islands solid', async () => {
  const { demoTables, linksRows } = await import('../../../src/stations/osaka/districts/east/linksLayout.ts')
  for (const [type, y] of [
    ['camera', 6],
    ['phone', 0],
    ['computer', -6],
  ]) {
    const tables = demoTables.filter((t) => t.type === type)
    assert.ok(tables.length >= 14, type)
    for (const t of tables) {
      assert.equal(t.y, y)
      assert.equal(w.walkY(t.x, y, t.z), undefined)
      assert.equal(w.walkY(t.x, y, t.z + 1.76, 0.38), y, type + ' ' + t.x + ' ' + t.z)
    }
  }
  const host = (label) => linksRows.filter((r) => r.stores.some((s) => s[0] === label)).map((r) => r.y)
  assert.deepEqual(host('UNIQLO').sort(), [0, 6])
  assert.deepEqual(host('AINZ & TULPE'), [6])
  assert.deepEqual(host('漁師酒場あらき'), [-6])
})

test('The 35-storey hotel is a tower on its retail podium with a separate public entrance', async () => {
  const { linksDistrict } = await import('../../../src/stations/osaka/districts/east/links.ts')
  const { linksPlan, demoTables } = await import('../../../src/stations/osaka/districts/east/linksLayout.ts')
  const scene = new T.Scene(),
    tick = linksDistrict(scene)
  scene.updateMatrixWorld()
  const building = survey.sites.find((s) => s.id === 'w788888925')
  const box = new T.Box3().setFromObject(scene.getObjectByName('Hotel Hankyu Respire Osaka'))
  assert.equal(building.stories, 35)
  assert.ok(Math.abs(box.max.y - building.height) < 0.12)
  assert.ok(box.min.y >= 38)
  assert.ok(box.getSize(new T.Vector3()).z < 78)
  assert.ok(!w.buildings.some((b) => b.id === 'lod1_144:-205'))
  const cast = (x, y, z, delta) =>
    new T.Raycaster(new T.Vector3(x, y, z), delta.clone().normalize(), 0, delta.length()).intersectObject(
      scene,
    )
  for (const id of ways) {
    const { points } = data.paths.find((p) => p.id === id)
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      for (const y of [6.66, 7.59]) {
        const hit = cast(x, y, z, new T.Vector3(X - x, 0, Z - z))[0]
        assert.ok(!hit, JSON.stringify([id, i, hit?.point]))
      }
    }
  }
  for (const r of linksPlan.ramps) {
    const { x, y, z } = r.from
    for (const side of [-0.81, -0.74, 0, 0.74, 0.81])
      for (const h of [0.52, 1.7]) {
        const v = side * r.w
        const hit = cast(x + v * r.dz, y + h, z - v * r.dx, new T.Vector3(r.to.x - x, 6, r.to.z - z))[0]
        assert.ok(!hit, JSON.stringify([r.from, side, hit?.point]))
      }
  }
  for (const type of ['camera', 'phone', 'computer']) {
    const t = demoTables.find((o) => o.type === type)
    const hit = cast(t.x, t.y + 1.98, t.z, new T.Vector3(0, -1.95, 0))[0]
    assert.ok(hit && hit.point.y - t.y > 0.79, type)
  }
  const visible = () => {
    let n = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) n++
    })
    return n
  }
  tick(
    0,
    w.places.find((p) => p.id === 'yodobashiCamera'),
  )
  const close = visible()
  tick(1, { x: -357, y: 0, z: 341 })
  assert.ok(visible() < close * 0.15)
  tick(0, { x: -24, y: -12, z: 5 })
  assert.equal(visible(), 0)
})
test('A clear two-level escalator well frames the LINKS Vision panels at the metro approach', async () => {
  const { linksPlan, visionSite } = await import('../../../src/stations/osaka/districts/east/linksLayout.ts')
  const { linksDistrict } = await import('../../../src/stations/osaka/districts/east/links.ts')
  const scene = new T.Scene()
  linksDistrict(scene)
  scene.updateMatrixWorld()
  const panels = scene.getObjectByName('LINKS Vision')
  const sign = scene.getObjectByName('1F LINKS Vision')
  assert.equal(sign.geometry.parameters.width, 11)
  assert.equal(sign.geometry.parameters.height, 3)
  assert.ok(visionSite)
  const video = scene.getObjectByName('B1 LINKS column')
  assert.ok(Math.abs(video.geometry.parameters.radiusTop * 2 * Math.PI - 6) < 0.001)
  assert.equal(panels.children.filter((c) => c.name === 'B1 portrait').length, 7)
  const q = linksPlan.at(visionSite)
  const [x, z] = q.point(0, -14.4)
  assert.ok(Math.hypot(sign.position.x - x, sign.position.z - z) < 0.52)
  for (const u of [-4, 0, 4])
    for (const v of [-1, -4, -9, -12]) {
      const [x, z] = q.point(u, v)
      assert.equal(w.surfaceAt(x, 0, z), undefined)
      assert.ok(w.surfaceAt(x, 6, z))
    }
})
test('The B1 food alley has two independent public aisles around a staffed central island', async () => {
  const { linksPlan, oishii, linksRows } = await import('../../../src/stations/osaka/districts/east/linksLayout.ts')
  assert.ok(oishii)
  const p = linksPlan.at(oishii)
  const shops = linksRows.filter((r) => r.site === oishii)
  assert.ok(shops.flatMap((r) => r.stores).length >= 7)
  assert.ok(shops.some((r) => r.meals))
  for (let z = -11; z <= 12; z += 0.22) {
    for (const x of [-4.51, 4.23]) {
      const [u, v] = p.point(x, z)
      assert.equal(w.walkY(u, -6, v, 0.36), -6, JSON.stringify([x, z]))
    }
  }
  const [u, v] = p.point(0, 0)
  assert.equal(w.walkY(u, -6, v), undefined)
})
test('The B1 metro passage actually enters the southern portal and the dining signs match the directory', async () => {
  const { linksRows } = await import('../../../src/stations/osaka/districts/east/linksLayout.ts')
  const [to, from] = data.paths.find((a) => a.id === 'w1010195566').points
  for (let j = 0; j <= 64; j++) {
    const t = j / 64
    const x = from[0] + (to[0] - from[0]) * t,
      z = from[1] + (to[1] - from[1]) * t
    assert.equal(w.walkY(x, -6, z, 0.4), -6, JSON.stringify([x, z]))
  }
  const labels = linksRows.flatMap((s) => s.stores.map((t) => t[0]))
  for (const name of ['中華そば 桐麺', 'ニューすしセンター200', '大衆中華酒場 若林'])
    assert.ok(labels.includes(name))
})
test('B1 curtain partitions match their blockers without covering the metro entrances', async () => {
  const { linksDistrict } = await import('../../../src/stations/osaka/districts/east/links.ts')
  const scene = new T.Scene()
  linksDistrict(scene)
  scene.updateMatrixWorld()
  for (const x of [86, 94, 105, 113, 122, 130, 139, 181]) {
    for (const y of [-5.35, -4.4]) {
      const visible = new T.Raycaster(
        new T.Vector3(x, y, -117),
        new T.Vector3(0, 0, -1),
        0,
        4,
      ).intersectObject(scene)
      const closed = x !== 130 && x !== 181
      assert.equal(visible.length > 0, closed, 'wall at ' + x)
      assert.equal(w.walkY(x, -6, -119.47) === undefined, closed, 'collision at ' + x)
    }
  }
})
