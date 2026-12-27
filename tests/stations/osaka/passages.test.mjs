import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Box3, Vector3, Scene, Raycaster } from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { indexAt } from '../../../src/core/world.ts'
import * as geom from '../../../src/stations/osaka/city/cityProfile.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const stub = new Proxy({}, { get: () => () => stub })
globalThis.document = { createElement: () => ({ getContext: () => stub }) }

const read = (name) => JSON.parse(readFileSync('public/stations/osaka/' + name + '.json', 'utf8'))
function wallIndex() {
  const { buildings } = read('city')
  const render = geom.cityBuildings(buildings, read('far'))
  const walls = []
  for (const b of render) {
    const base = geom.podiumHeight(b)
    if (base > 21) continue
    const triangles = []
    for (const [i, f] of b.faces.entries()) {
      if (Math.max(...f.map((p) => p[1])) <= base + 0.01 || Math.min(...f.map((p) => p[1])) > 21) continue
      const { points, indices } = geom.triangulate(f, b.holes?.[i], undefined, base)
      const verts = points.map(({ x, y, z }) => new Vector3(x, y, z))
      for (let j = 0; j < indices.length; j += 3) triangles.push(indices.slice(j, j + 3).map((k) => verts[k]))
    }
    if (triangles.length) walls.push({ box: new Box3().setFromPoints(triangles.flat()), b, triangles })
  }
  return indexAt(walls, ({ box }) => ({ x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z }), 1)
}
test('Routes clear the actual building meshes at knee and eye level', async (t) => {
  const guide = await makeGuide(w, async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file)))
  t.after(guide.dispose)
  const near = wallIndex(),
    ray = new Ray(),
    hit = new Vector3()
  const blocked = new Map()
  for (const p of w.places) {
    const path = guide(p)(w.start)
    assert.ok(path.length, p.id)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        v = path[i],
        d = new Vector3(v.x - a.x, v.y - a.y, v.z - a.z),
        len = d.length()
      if (len < 1e-6 || Math.max(a.y, v.y) < -1.65) continue
      d.normalize()
      for (const y of [0.58, 1.62]) {
        ray.set(new Vector3(a.x, a.y + y, a.z), d)
        for (const { box, b, triangles } of near(a.x, a.z)) {
          if (blocked.has(b.id) || !ray.intersectsBox(box)) continue
          for (const poly of triangles)
            if (ray.intersectTriangle(...poly, false, hit) && hit.distanceTo(ray.origin) < len) {
              blocked.set(b.id, p.id + ' ' + hit.toArray().map((n) => +n.toFixed(2)))
              break
            }
        }
      }
    }
  }
  assert.deepEqual([...blocked], [])
})
test('The ends of panels stop on the solid side of angled B1 connectors', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const scene = new Scene()
  wayfinding(scene)
  scene.updateMatrixWorld()
  for (const [x, z] of [
    [-16, 195.86],
    [119, 313.25],
  ]) {
    const ray = new Raycaster(new Vector3(x - 0.53, -4.46, z), new Vector3(1, 0, 0), 0, 1.06)
    for (const side of [-1, 1]) assert.equal(w.walkY(x + side * 0.53, -6, z), -6)
    assert.equal(ray.intersectObject(scene).length, 0, [x, z].join(','))
  }
})
test('Sakurabashi M2 clears shop roofs and the Eki Marche gate partition to the floor', async () => {
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const { storefronts } = await import('../../../src/stations/osaka/districts/interiors/shops.ts')
  const scene = new Scene()
  halls(scene)
  storefronts(scene)
  scene.updateMatrixWorld()
  for (const h of [0.28, 0.67, 1.62]) {
    const ray = new Raycaster(new Vector3(-97, 3 + h, 11.96), new Vector3(1, 0, 0), 0, 54)
    const hit = ray.intersectObject(scene)[0]
    assert.ok(!hit, JSON.stringify(hit?.point))
  }
})

test('Mixed, paired and individual escalators have clear belts, solid dividers and matching landing posts', async () => {
  const { rampPoint, railOffsets, beltCenter, beltDirections, beltHalfWidth } = await import('../../../src/core/world.ts')
  for (const r of w.ramps.filter((r) => r.moving)) {
    for (const offset of railOffsets(r)) {
      const a = rampPoint(r, r.length / 2, r.w * offset)
      assert.equal(w.walkY(a.x, a.y, a.z), undefined, JSON.stringify(a))
      for (const t of [-0.33, r.length + 0.31]) {
        const tip = rampPoint(r, t, r.w * offset)
        assert.equal(w.walkY(tip.x, t < 0 ? r.from.y : r.to.y, tip.z), undefined, JSON.stringify(tip))
      }
    }
    const lanes = beltDirections(r).map((dir) => beltCenter(r, dir))
    if (!r.paired && !r.direction) lanes.push(0)
    const spread = Math.min(0.4 * beltHalfWidth(r), beltHalfWidth(r) - 0.39)
    for (const offset of lanes.flatMap((x) => [x - spread, x, x + spread])) {
      const a = rampPoint(r, r.length / 2, offset)
      assert.ok(Math.abs(w.walkY(a.x, a.y, a.z) - a.y) < 0.001, JSON.stringify(a))
    }
  }
})
test('The station approach pillars, Grand Green bridge posts and food-court screens cannot be walked through', () => {
  for (const [x, y, z] of [
    [2.65, 6, -130.78],
    [6.75, 6, -130.78],
    [-294.202, 6, -198.964],
    [-202.421, 6, -153.594],
    [-202.421, 12, -153.594],
  ]) {
    assert.equal(w.walkY(x, y, z, 0.1), undefined, [x, y, z].join(','))
  }
})
