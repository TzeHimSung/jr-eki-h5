import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { test } from 'node:test'
import * as T from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { hankyu, east } from '../../../src/stations/osaka/districts/east/eastLayout.ts'
import { passageRows } from '../../../src/stations/osaka/districts/east/sanbangaiLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

test('Sanbangai North B1 (Kiddy Land & Popondetta) connects publicly to both South B1 and North 1F via paired escalator', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const id of ['sanbangaiNorthB1', 'popondetta']) {
    const pin = w.places.find((p) => p.id === id)
    assert.ok(pin, 'missing pin ' + id)
    assert.equal(pin.y, -6, id)
    assert.equal(w.walkY(pin.x, -6, pin.z, 0.3), -6, 'blocked pin ' + id)
    assert.ok(!w.paid(pin), id)
    for (const from of [w.start, w.places.find((p) => p.id === 'sanbangaiNorth')]) {
      const route = guide(pin)(from)
      assert.ok(route.length > 0 && !route.some(w.paid), `public route failed ${from.id} -> ${id}`)
    }
  }
  const names = new Set(passageRows.flatMap((r) => r.stores.map(([name]) => name)))
  for (const tenant of [
    'KIDDY LAND 大阪梅田店',
    'スヌーピータウンショップ',
    'miffy style',
    'どんぐり共和国',
    'ウルトラマンワールドM78',
    'ポポンデッタ 阪急三番街',
    'ユザワヤ',
    'カワチ画材',
    'ニトリ デコホーム',
  ]) {
    assert.ok(names.has(tenant), 'missing Sanbangai North B1 tenant ' + tenant)
  }
})

test('Sanbangai North B1 arcades and B1-to-1F escalator headroom render cleanly without obstructions', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  const prevDoc = globalThis.document
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => ctx }) }
  try {
    const { sanbangaiArcades } = await import('../../../src/stations/osaka/districts/east/sanbangaiArcades.ts')
    const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
    const scene = new T.Scene()
    const updateArcades = sanbangaiArcades(scene)
    const updateWay = wayfinding(scene)
    const pin = w.places.find((p) => p.id === 'sanbangaiNorthB1')
    updateArcades(pin)
    updateWay(pin)
    scene.updateMatrixWorld(true)

    const northGroup = scene.getObjectByName('Hankyu North B1')
    assert.ok(northGroup?.visible, 'Hankyu North B1 should be visible at sanbangaiNorthB1')
    const k = east.at(hankyu)
    const [ex, ez] = k.point(23.56, -188.5)
    const [tx, tz] = k.point(23.56, -176.5)
    const dir = new T.Vector3(tx - ex, 6, tz - ez)
    const len = dir.length()
    const hit = new T.Raycaster(new T.Vector3(ex, -6 + 1.55, ez), dir.normalize(), 0, len).intersectObject(scene)[0]
    assert.ok(!hit, 'escalator headroom hit: ' + JSON.stringify(hit?.point))
  } finally {
    globalThis.document = prevDoc
  }
})
