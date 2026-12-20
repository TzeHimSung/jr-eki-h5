import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const rows = async () => (await import('../../../src/stations/osaka/station/jrCrossingLayout.ts')).crossingShops

test('The station directory names six tenants on M2, not a fictitious shop in bay 3', async () => {
  const shops = await rows()
  for (const [side, expected] of [
    [1, [1, 2, 4, 5]],
    [-1, [7, 6]],
  ]) {
    const sides = shops.filter((s) => s.side === side).sort((a, b) => a.x0 - b.x0)
    assert.deepEqual(
      sides.map((s) => s.id),
      expected,
    )
    for (const [i, s] of sides.entries()) {
      if (i) assert.ok(s.x0 > sides[i - 1].x1)
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2
      assert.equal(s.y, 3)
      assert.equal(w.walkY(x, 3, z, 0.07), undefined, [s.name, x, z].join())
      const front = side > 0 ? s.z1 : s.z0
      for (const u of [s.x0 + 0.26, x, s.x1 - 0.26]) {
        const p = { x: u, y: 3, z: front + side * 0.667 }
        assert.equal(w.walkY(p.x, 3, p.z, 0.36), 3)
        assert.ok(w.paid(p))
      }
    }
  }
})

test('The full length of the M2 guide strip stays open between the two return banks', () => {
  for (let i = 0; i <= 650; i++) {
    for (const z of [26.06, 26.71, 27.22, 27.903]) {
      const x = -104.165 + i * 0.09
      assert.equal(w.walkY(x, 3, z, 0.351), 3, [x, z].join())
    }
  }
})

test('Approaching from each gate lands in the correct aisle without a shortcut into the other fare zone', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const shop of await rows()) {
    const target = {
      x: (shop.x0 + shop.x1) / 2,
      y: 3,
      z: (shop.side > 0 ? shop.z1 : shop.z0) + shop.side * 0.804,
    }
    for (const id of ['sakurabashiGate', 'centralGate', 'ekiMarcheGate']) {
      const origin = w.places.find((p) => p.id === id)
      for (const [a, b] of [
        [origin, target],
        [target, origin],
      ]) {
        const path = guide(b)(a)
        assert.ok(path.length, [id, shop.name])
        assert.equal(path.filter((q, i) => i && w.paid(q) !== w.paid(path[i - 1])).length, 1)
      }
    }
  }
})

test('M2 is a real bilingual destination automatically using the interior guide from either platform', async (t) => {
  const p = w.places.find((p) => p.id === 'sakurabashiM2')
  assert.ok(p && p.y === 3 && w.paid(p) && !p.id.startsWith('track'))
  assert.equal(w.walkY(p.x, p.y, p.z, 0.35), 3)
  assert.match(p.name.en, /Sakurabashi/)
  assert.match(p.name['zh-CN'], /樱桥/)
  assert.ok(p.jp.includes('中2階'))
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const id of ['track1', 'track4', 'track7', 'track9', 'track11']) {
    const stop = w.places.find((q) => q.id === id)
    for (const route of [guide(stop)(p), guide(p)(stop)])
      assert.ok(route.length && route.every((q) => w.paid(q)), id)
  }
})

test('The M2 crossing is visible from both stair aisles and has separate signs for the two directions', async () => {
  const { Scene, Raycaster, Vector3 } = await import('three')
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const scene = new Scene(),
    tick = halls(scene)
  scene.updateMatrixWorld(true)
  const pin = w.places.find((p) => p.id === 'sakurabashiM2')
  tick(0, pin)
  const arcade = scene.getObjectByName('Sakurabashi M2 arcade')
  assert.ok(arcade?.visible)
  for (const d of [-1, 1]) {
    const start = new Vector3(d > 0 ? -102 : -42, 5.29, 26.926)
    const hit = new Raycaster(start, new Vector3(d, 0, 0), 0, 13.5).intersectObject(arcade)[0]
    assert.equal(hit?.object.material.name, d > 0 ? 'To Central Gate' : 'To Sakurabashi Gate')
    for (const z of [25.82, 26.06, 26.97, 27.93, 28.131])
      for (const y of [0.56, 1.06, 1.59, 2.016]) {
        const hits = new Raycaster(
          new Vector3(start.x, y + 3, z),
          new Vector3(d, 0, 0),
          0,
          60.12,
        ).intersectObject(arcade)
        assert.ok(!hits.length, JSON.stringify([d, z, y, hits[0]?.point]))
      }
  }
  for (const s of await rows()) {
    const x = (s.x0 + s.x1) / 2
    const hit = new Raycaster(new Vector3(x, 5.057, 27), new Vector3(0, 0, -s.side), 0, 2.85).intersectObject(
      arcade,
    )[0]
    assert.ok(hit, [s.name, x])
  }
  tick(0, { x: -93, y: 3, z: 20 })
  assert.ok(arcade.visible)
  tick(0, { x: 284, y: 6, z: 232 })
  assert.ok(!arcade.visible)
})
