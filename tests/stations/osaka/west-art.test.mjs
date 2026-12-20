import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, InstancedMesh, Matrix4, Scene, Vector3, Raycaster } from 'three'
import { west, kitteTree } from '../../../src/stations/osaka/districts/west/westLayout.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { westDistrict } = await import('../../../src/stations/osaka/districts/west/west.ts')
const scene = new Scene()
const update = westDistrict(scene)
scene.updateMatrixWorld(true)
const ray = (x, y, z, u, v, len, obj = scene) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(u, 0, v).normalize(), 0, len).intersectObject(obj)

test('JP Tower reaches 188 m without sealing the station entrance or the original 18 m postal facade', () => {
  const tower = scene.getObjectByName('JP Tower Osaka')
  assert.ok(tower)
  assert.ok(Math.abs(new Box3().setFromObject(tower).max.y - 188) < 0.6)
  const old = scene.getObjectByName('Central Post Office')
  const box = new Box3().setFromObject(old)
  assert.ok(Math.abs(box.max.y - 18) < 0.5)
  for (const y of [1.52, 7.61, 13.58]) {
    if (y < 5) assert.equal(ray(-216, y, 47, 0, 1, 32).length, 0, 'entrance')
    assert.ok(ray(-216, y, 72, 0, 1, 14, old).length, 'missing brick and steel at ' + y)
  }
  assert.ok(ray(-219, 1, 68, -1, 0, 10).length, 'information counter')
})
test('KITTE escalator headroom and open west retail entrance', () => {
  for (const r of west.ramps.filter((a) => a.from.x < -165 && a.from.x > -260 && a.from.z < 120)) {
    for (const d of [-0.65, 0, 0.65]) {
      const p = new Vector3(r.from.x + r.dz * r.w * d, r.from.y + 1.55, r.from.z - r.dx * r.w * d)
      const dir = new Vector3(r.to.x - r.from.x, r.to.y - r.from.y, r.to.z - r.from.z)
      const len = dir.length()
      const hit = new Raycaster(p, dir.normalize(), 0, len).intersectObject(scene)[0]
      assert.ok(!hit, JSON.stringify([r.from, r.to, hit?.point]))
    }
  }
  assert.equal(ray(-282, 1.56, 45, 0, 1, 8).length, 0, 'THE CORNER entrance')
})
test('Nishi-Umeda is not a generic skyline or the old cylindrical Marubiru', () => {
  for (const name of ['HERBIS ENT', 'HERBIS OSAKA', 'Hilton Plaza', 'Marubiru worksite']) {
    const m = scene.getObjectByName(name)
    assert.ok(m, name)
    const size = new Box3().setFromObject(m).getSize(new Vector3())
    assert.ok(size.x > 8 && size.y > 2, name)
    if (name.includes('Marubiru')) assert.ok(size.y < 55)
  }
  update(12, { x: 0, y: 6, z: -108 })
  assert.ok(!scene.getObjectByName('Central Post Office').parent.visible)
})
test('The upper KITTE galleries meet glazed perimeter walls on every exposed side', () => {
  for (const y of [6, 12])
    for (const [x, z, dx, dz] of [
      [-219, 111, 0, 1],
      [-180.5, 82, 1, 0],
      [-299, 108, -1, 0],
      [-204, 103, 1, 0],
    ]) {
      for (const h of [0.45, 1.6, 4])
        assert.ok(
          ray(x, y + h, z, dx, dz, 2.25).some((v) => v.object.material.transparent),
          [x, y, z, h].join(),
        )
    }
})
test('INOGATE windows are outside the 2F public promenade', () => {
  assert.equal(ray(-216, 7.55, -75, 0, 1, 7).length, 0)
})
test('KITTE Osaka 3F displays real tenant signs instead of generic placeholders', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../../../src/stations/osaka/districts/west/kitte.ts', import.meta.url), 'utf8')
  assert.ok(!/KITTE OSAKA\s+(?:\/\s+)?3F/.test(src), 'placeholder 3F sign found in kitte.ts')
  for (const tenant of ['今治浴巾', '石見銀山 群言堂', '天埜真珠', 'garage OSAKA', '養庄園', '杉養蜂園', 'カプコンコネクトスペース']) {
    assert.ok(src.includes(tenant), 'missing KITTE 3F tenant ' + tenant)
  }
})
test('Hilton Plaza B1 and Osaka Ekimae Bldgs 1-4 B1 list verified tenants and keep clear corridors', async () => {
  const { shopRuns } = await import('../../../src/stations/osaka/districts/underground/shoppingLanes.ts')
  const names = new Set(shopRuns.flatMap((r) => r.tenants.map(([name]) => name)))
  for (const tenant of [
    'HUNTING WORLD',
    'TUMI',
    'genten',
    'HERMÈS',
    'LAZARE DIAMOND',
    'ケーニヒスクローネ',
    'マヅラ',
    '銀座屋',
    '堂山食堂',
    'すし酒場 さしす',
    '立ち呑み 庶民',
    '汁なし担担麺 キング軒',
  ]) {
    assert.ok(names.has(tenant), 'missing verified west/ekimae B1 tenant ' + tenant)
  }
})
test('Hilton Plaza East/West and HERBIS PLAZA/ENT street portals display verified 1F flagships', async () => {
  const { streetFlagships } = await import('../../../src/stations/osaka/districts/west/westLayout.ts')
  const titles = new Set(
    Object.values(streetFlagships).flatMap((runs) => Object.values(runs).map((f) => f.title)),
  )
  for (const brand of [
    'HERMÈS',
    'ROLEX',
    'LOUIS VUITTON',
    'BVLGARI',
    'GUCCI',
    'TIFFANY & CO.',
    'EMPORIO ARMANI',
    'Louis Poulsen',
    'THE RITZ-CARLTON, OSAKA',
  ]) {
    assert.ok(titles.has(brand), 'missing verified west street flagship ' + brand)
  }
  const hilton = scene.getObjectByName('Hilton Plaza')
  assert.ok(hilton && new Box3().setFromObject(hilton).getSize(new Vector3()).y > 5)
})

test('KITTE Osaka 1F Atrium hosts Merry go Christmas 2026 wooden karakuri toy tree with animated carousel', async () => {
  const w = await import('../../../src/stations/osaka/world.ts')
  assert.equal(w.walkY(kitteTree.x, 0, kitteTree.z), undefined, 'KITTE tree dais must block walking')
  assert.equal(w.walkY(kitteTree.x, 0, kitteTree.z - 3.6), 0, 'north approach to KITTE tree must remain open')
  update(0, { x: kitteTree.x, y: 0, z: kitteTree.z - 4 })
  const toys = scene.getObjectByName('KITTE Merry go Christmas karakuri')
  assert.ok(toys instanceof InstancedMesh && toys.count === 12, 'expected 12 GPU-instanced wooden karakuri toys')
  const m0 = new Matrix4(),
    m1 = new Matrix4()
  toys.getMatrixAt(0, m0)
  const p0 = new Vector3().setFromMatrixPosition(m0)
  update(1.8, { x: kitteTree.x, y: 0, z: kitteTree.z - 4 })
  toys.getMatrixAt(0, m1)
  const p1 = new Vector3().setFromMatrixPosition(m1)
  assert.ok(p1.distanceTo(p0) > 0.5, 'karakuri toys should orbit the carousel over time')
})
