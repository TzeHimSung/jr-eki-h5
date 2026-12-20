import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3, Box3 } from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { arcade, east, hankyu } from '../../../src/stations/osaka/districts/east/eastLayout.ts'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const local = east.at(arcade)
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('Both permanent Hankyu windows portals open into 1F without punching through the displays', () => {
  for (const v of [42.5, 94.9]) {
    for (let u = -6; u >= -21; u -= 0.3)
      for (const d of [-1.26, 0, 1.26]) {
        const [x, z] = local.point(u, v + d)
        assert.equal(w.walkY(x, 0, z, 0.34), 0, JSON.stringify([u, v + d]))
      }
  }
  for (const [z, wid] of [
    [42.5, 9.23],
    [94.9, 10.3],
  ])
    for (const sign of [-1, 1]) {
      for (const u of [-10.14, -12.3, -14.67]) {
        const [x, v] = local.point(u, z + sign * (wid / 2 + 0.4))
        assert.equal(w.walkY(x, 0, v), undefined, 'solid arch jamb')
      }
    }
  for (const v of [12, 22, 32, 53, 63, 73, 83]) {
    const [x, z] = local.point(-11.7, v)
    assert.equal(w.walkY(x, 0, z), undefined)
    assert.equal(w.walkY(x, 6, z), undefined)
  }
})

test('Signed Hankyu entrances leave room for approaching people on both sides of every threshold', async () => {
  const { flagshipEdges } = await import('../../../src/stations/osaka/districts/south/flagshipLayout.ts')
  for (const e of flagshipEdges.filter((e) => e.open)) {
    const [a, b] = local.point(e.x, e.z)
    for (const u of [-0.32, 0, 0.32])
      for (let step = -8; step <= 8; step++) {
        const [x, z] = localPoint(a, b, arcade.yaw + e.yaw, e.length * u, step * 0.3)
        assert.equal(w.walkY(x, e.y, z, 0.3), e.y, JSON.stringify([e.x, e.z, u, step, x, z]))
      }
  }
})

test('Hankyu Beauty connects to both JR pedestrian deck arms on the sales level', async (t) => {
  const target = w.places.find((p) => p.id === 'hankyuBeauty')
  assert.equal(target?.y, 6)
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const p of [
    { x: 172.1, y: 6, z: 56.3 },
    { x: 135.9, y: 6, z: 130.3 },
  ]) {
    const path = guide(target)(p)
    assert.ok(path.length && path.every((q) => Math.abs(q.y - 6) < 0.01 && !w.paid(q)))
  }
  const { flagshipRows, counters } = await import('../../../src/stations/osaka/districts/south/flagshipLayout.ts')
  for (const [name, y] of [
    ['Cartier', 0],
    ['LOEWE', 0],
    ['TIFFANY & CO.', 0],
    ['RMK', 6],
    ['CLINIQUE', 6],
    ['PRADA', 6],
  ]) {
    assert.ok(
      flagshipRows.some((r) => r.y === y && r.stores.some((q) => q[0] === name)) ||
        counters.some((c) => c.name === name && c.y === y),
      name,
    )
  }
})

test('The Shibata closure replaces only the old New Hankyu Hotel, leaving the station link open', async () => {
  const k = east.at(hankyu)
  for (const id of ['bldg_9ac475c9', 'bldg_5e4d976a', 'lod1_277:-198']) {
    assert.ok(!w.buildings.some((a) => a.id.startsWith(id)), id)
  }
  // The 2025 tower projection no longer blocks the worksite's north frontage.
  assert.equal(w.walkY(277.25, 0, -198.36, 0.33), 0)
  // Stay on the pavement, not w178942586 or the service lane w537375615.
  for (const [u, v] of [
    [-95, -155],
    [-60, -117],
  ]) {
    const [x, z] = k.point(u, v)
    assert.equal(w.walkY(x, 0, z, 0.31), undefined)
  }
  for (const [u, v] of [
    [-95, -145],
    [-53, -117],
  ]) {
    const [x, z] = k.point(u, v)
    assert.equal(w.walkY(x, 0, z, 0.31), 0)
  }
  const [x, z] = k.point(-70, -53)
  assert.equal(w.walkY(x, 0, z), undefined)
  for (const [x, z] of [
    [182, -73],
    [211, -62.98],
    [239, -53.3],
    [271, -40.1],
  ])
    assert.equal(w.walkY(x, 6, z, 0.36), 6)
})

test('The actual stepped terracotta retail base, tower, glass gates and works screens are in place', async () => {
  const { eastDistrict } = await import('../../../src/stations/osaka/districts/east/east.ts')
  const { flagshipDistrict } = await import('../../../src/stations/osaka/districts/south/flagship.ts')
  const { flagship } = await import('../../../src/stations/osaka/districts/south/flagshipLayout.ts')
  const scene = new Scene()
  const eastern = eastDistrict(scene),
    tower = flagshipDistrict(scene)
  eastern(
    0,
    w.places.find((p) => p.id === 'hankyuStore'),
  )
  scene.updateMatrixWorld(true)
  const crown = scene.getObjectByName('Osaka Umeda Twin Towers North')
  const box = new Box3().setFromObject(crown)
  assert.ok(box.max.y > 182 && box.max.y < 188 && box.min.y < 13)
  const site = scene.getObjectByName('Shibata works')
  const works = new Box3().setFromObject(site)
  assert.ok(works.min.y < 0.2 && works.max.y >= 29 && works.max.y < 47)
  // A centimetre error puts all the mesh panels *inside* the solid hoarding.
  const [a, c] = east.at(hankyu).point(-109, -115)
  const ray = new Raycaster(
    new Vector3(a, 14.57, c),
    new Vector3(Math.cos(hankyu.yaw), 0, -Math.sin(hankyu.yaw)),
    0,
    10,
  )
  assert.ok(ray.intersectObject(site)[0]?.object.material.map, 'worksite netting is visible from Shibata')
  const clear = (x, y, z, X, Y, Z) => {
    const dir = new Vector3(X - x, Y - y, Z - z),
      len = dir.length()
    for (const offset of [0.652, 1.585]) {
      const hit = new Raycaster(new Vector3(x, y + offset, z), dir.normalize(), 0, len).intersectObject(
        scene,
      )[0]
      assert.ok(!hit, JSON.stringify([[x, y, z], [X, Y, Z], hit?.point]))
    }
  }
  for (const v of [42.5, 94.9]) {
    const [x, z] = local.point(-6, v),
      [X, Z] = local.point(-21, v)
    clear(x, 0, z, X, 0, Z)
  }
  for (const r of flagship.ramps)
    for (const s of [-0.74, 0, 0.74]) {
      const x = s * r.w * r.dz,
        z = -s * r.w * r.dx
      clear(r.from.x + x, r.from.y, r.from.z + z, r.to.x + x, r.to.y, r.to.z + z)
      for (const [t, y] of [
        [-0.69, r.from.y],
        [r.length + 0.69, r.to.y],
      ]) {
        const p = rampPoint(r, t, s * r.w)
        assert.equal(w.walkY(p.x, y, p.z, 0.32), y, 'escalator landing')
      }
    }
  for (const [x, z, X, Z] of [
    [182, -73, 239, -53.3],
    [239, -53.3, 271, -40.1],
    [172.1, 56.3, 197.2, 52.8],
    [135.9, 130.3, 182.3, 122.9],
  ])
    clear(x, 6, z, X, 6, Z)
  tower({ x: -300, y: -12, z: 200 })
  assert.ok(!crown.visible && !site.visible)
})
