import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { stations, transfers } from '../../../src/stations/osaka/districts/underground/transferLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const scene = new Scene()
const { transferArt } = await import('../../../src/stations/osaka/districts/underground/transferArt.ts')
const view = transferArt(scene)
scene.updateMatrixWorld(true)
const ray = (x, y, z, a, b, c, range) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(a, b, c).normalize(), 0, range).intersectObject(scene)

test('B2 East Gate is fully enclosed by a tiled hall, without a ceiling across either stair', () => {
  const hall = scene.getObjectByName('Hanshin B2')
  assert.ok(hall)
  for (const [x, z] of [
    [127.4, 148.2],
    [126.6, 165.1],
    [141.4, 157.9],
    [156.21, 157.9],
    [167.6, 167.6],
  ]) {
    const h = ray(x, -10.38, z, 0, 1, 0, 3.06)[0]
    assert.ok(h && h.point.y > -9.8, 'open roof at ' + [x, z])
  }
  const position = { x: 131, y: -12, z: 154.8 }
  view(0, position)
  assert.ok(hall.visible)
  for (const r of w.ramps.filter((r) => r.from.y === -12 && r.from.x > 0)) {
    for (const lane of [-0.75, 0, 0.75]) {
      const a = rampPoint(r, 0, r.w * lane),
        b = rampPoint(r, r.length, r.w * lane)
      for (const y of [0.58, 1.64, 1.96]) {
        const hit = ray(a.x, a.y + y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, Math.hypot(r.length, 6))[0]
        assert.ok(!hit, JSON.stringify([r.from, hit?.point]))
      }
    }
  }
  view(1, w.start)
  assert.ok(!hall.visible)
})

test('North and central Umeda have different portrait sizes and two-sided displays; Higashi-Umeda has one bent row', () => {
  const counts = { 55: 0, 65: 0 }
  const matrix = new Matrix4(),
    scale = new Vector3()
  const textures = new Set()
  scene.traverse((o) => {
    if (o.material?.name !== 'Concourse Vision') return
    textures.add(o.material.map)
    assert.ok(o.isInstancedMesh)
    for (let j = 0; j < o.count; j++) {
      o.getMatrixAt(j, matrix)
      scale.setFromMatrixScale(matrix)
      const inches = Math.round(Math.hypot(scale.x, scale.y) / 0.0254)
      assert.ok(scale.y > scale.x)
      assert.ok(inches === 55 || inches === 65)
      counts[inches]++
    }
  })
  assert.deepEqual(counts, { 55: 52, 65: 12 })
  assert.equal(textures.size, 2, 'M16 and T20 concourses use distinct line-specific campaign textures')
  const p = w.places.find((t) => t.id === 'higashiNorth')
  view(0, p)
  const offsets = [...textures].map((t) => t.offset.x)
  view(12, p)
  for (const [i, t] of [...textures].entries()) assert.notEqual(offsets[i], t.offset.x)
})

test('All gate assemblies face the public platform markers, not a blank wall or open sky', () => {
  for (const s of stations) {
    const g = scene.getObjectByName(s.code + ' ' + s.exit)
    const box = new Box3().setFromObject(g)
    assert.ok(box.max.y >= s.y + 3.1 && box.max.y < s.y + 4.47, s.code + s.exit)
    const [x, z] = localPoint(s.x, s.z, s.yaw, 0, 3.66)
    const ceiling = ray(x, s.y + 1.63, z, 0, 1, 0, 3.07)[0]
    assert.ok(ceiling, s.code + s.exit + ' exposed approach')
    const p = { x, y: s.y, z }
    view(12, p)
    assert.ok(g.visible)
    view(12, w.start)
    assert.ok(!g.visible)
  }
  for (const r of transfers.ramps.filter((r) => r.from.y === -6)) {
    for (const u of [-0.68, 0, 0.68]) {
      const a = rampPoint(r, 0, u * r.w)
      const hits = ray(a.x, a.y + 1.58, a.z, r.to.x - r.from.x, 6, r.to.z - r.from.z, Math.hypot(r.length, 6))
      assert.equal(hits.length, 0, JSON.stringify([r.from, hits[0]?.point]))
    }
  }
})

test('Ceiling beams do not mask the exit-only Metro legends', () => {
  for (const s of stations.filter((s) => s.mode === 'out' || s.mode === 'am' || s.mode === 'in')) {
    const group = scene.getObjectByName(s.code === 'T20' ? 'T20 public passage' : 'Y11 public passage')
    for (const offset of [-2, 0, 2]) {
      const [x, z] = localPoint(s.x, s.z, s.yaw, offset, 8.52)
      const [X, Z] = localPoint(s.x, s.z, s.yaw, offset, 1.075)
      const d = new Vector3(X - x, 3.59 - 1.58, Z - z),
        length = d.length()
      const hit = new Raycaster(new Vector3(x, s.y + 1.58, z), d.normalize(), 0, length).intersectObject(
        group,
      )[0]
      assert.ok(!hit, JSON.stringify([s.exit, hit?.point]))
    }
  }
})

test('The ceiling on B1 spans Hanshin stairs going down, but not the flights going up to the street', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const hall = new Scene()
  wayfinding(hall)
  halls(hall)
  hall.updateMatrixWorld(true)
  for (const r of transfers.ramps.filter((r) => r.from.y === -12)) {
    for (const d of [1, r.length / 2, r.length - 1]) {
      const p = rampPoint(r, d)
      const hits = new Raycaster(new Vector3(p.x, -3.91, p.z), new Vector3(0, 1, 0), 0, 3.74).intersectObject(
        hall,
      )
      assert.ok(hits.length, JSON.stringify(p))
    }
  }
})

test('The B2 juice stand has six physical mixers around a register, illuminated fruit panels and room for staff', async () => {
  const { juice, juiceStaff, lanterns } = await import('../../../src/stations/osaka/districts/underground/transferLayout.ts')
  const shop = scene.getObjectByName('Umeda Mix Juice')
  assert.ok(shop)
  view(
    0,
    w.places.find((p) => p.id === 'mixJuice'),
  )
  assert.ok(shop.visible)
  let blenders = 0,
    fascia = 0
  shop.traverse((o) => {
    if (o.geometry?.name === 'blender jar') blenders += o.count
    if (o.material?.name === 'juice lightbox') fascia += o.count
  })
  assert.equal(blenders, 6)
  assert.equal(fascia, 1)
  for (const { x, y, z } of juiceStaff) {
    const n = new Vector3(Math.sin(juice.yaw), 0, Math.cos(juice.yaw))
    const blocked = new Raycaster(new Vector3(x, y + 1.62, z), n, 0, 4.68).intersectObject(shop)[0]
    assert.ok(!blocked)
  }
  for (const [x, z] of lanterns)
    assert.ok(ray(x, -9.21, z, 1, 0, 0, 0.77).length || ray(x - 1, -10.6, z, 1, 0, 0, 0.81).length)
  view(0, w.start)
  assert.ok(!shop.visible)
})

test('Opaque station cores extend to the actual collision edges of M16, JR-H44 and HS01', async () => {
  const { m16, jr44 } = await import('../../../src/stations/osaka/districts/underground/transferLayout.ts')
  for (const [site, u, v, X, Z] of [
    [m16, -17, 28, -11, 28],
    [m16, -15.5, -80, -12, -80],
    [m16, 13.64, 49, 9, 49],
    [jr44, 0, -10.68, 0, -6.28],
    [jr44, 0, 10, 0, 6.28],
    [{ x: 0, z: 0, yaw: 0 }, -41.57, 144, -41.57, 151],
  ]) {
    const [x, z] = localPoint(site.x, site.z, site.yaw, u, v)
    const [a, b] = localPoint(site.x, site.z, site.yaw, X, Z)
    const dist = Math.hypot(a - x, b - z)
    for (const h of [0.73, 1.64]) {
      const hit = ray(x, h - 6, z, a - x, 0, b - z, dist)[0]
      assert.ok(hit, JSON.stringify([u, v, X, Z, h]))
      assert.equal(w.walkY(hit.point.x, -6, hit.point.z, 0.28), undefined)
    }
  }
})

test('Both arrivals down to B2 read an East Gate sign before leaving the stairs', () => {
  const group = scene.getObjectByName('Hanshin B2')
  for (const r of transfers.ramps.filter((r) => r.from.y === -12)) {
    const a = rampPoint(r, 4)
    const at = new Vector3(a.x, a.y + 1.58, a.z)
    const aim = new Vector3(r.from.x, -12 + 3.03, r.dz < 0 ? 156.69 : 160.02)
    const dir = aim.sub(at)
    const hit = new Raycaster(at, dir.normalize(), 0, 10).intersectObject(group)[0]
    assert.ok(hit?.object.material.map, JSON.stringify(hit?.point))
  }
})
