import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { foodHallPlan, foodHallRows, diningBays, hallBar } from '../../../src/stations/osaka/districts/east/foodHallLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const paper = () => {
  const c = new Proxy({}, { get: (obj, k) => obj[k] ?? (() => c) })
  return { getContext: () => c }
}
const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Hankyu Sanbangai North B2 UMEDA FOOD HALL exposes 17 perimeter kitchens, bar pavilion, 8 dining islands and twin paired B1<->B2 escalators', () => {
  const names = foodHallRows.flatMap((r) => r.stores.map((s) => s[0]))
  assert.equal(names.length, 17)
  for (const required of [
    '宮武讃岐うどん',
    'どうとんぼり神座',
    'みそかつ 矢場とん',
    'YORKYS Creperie / sucréuf',
    '&COFFEE MAISON KAYSER',
    'BURN SIDE ST CAFE',
  ]) {
    assert.ok(names.includes(required), 'missing UMEDA FOOD HALL stall: ' + required)
  }
  assert.equal(diningBays.length, 8)
  assert.ok(hallBar.w > 8)
  const b2Ramps = foodHallPlan.ramps.filter((r) => r.from.y === -12 && r.to.y === -6)
  assert.equal(b2Ramps.length, 2, 'expected twin paired B2<->B1 escalators')
  for (const r of b2Ramps) {
    assert.equal(r.paired, true)
    assert.equal(r.moving, true)
  }
  for (const id of ['umedaFoodHall', 'umedaFoodHallSweets']) {
    const p = pin(id)
    assert.ok(p && p.y === -12 && !w.paid(p), id)
    assert.equal(w.walkY(p.x, -12, p.z, 0.5), -12, id)
  }
})

test('Public navigation connects Atrium Plaza, Sanbangai North B1 and UMEDA FOOD HALL B2 without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId] of [
    ['sanbangaiNorthB1', 'umedaFoodHall'],
    ['popondetta', 'umedaFoodHallSweets'],
    ['umedaFoodHall', 'atriumPlaza'],
    ['umedaFoodHallSweets', 'hankyuStation'],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length >= 2, `no route ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.ok(!w.paid(pt), `public route ${fromId} -> ${toId} entered paid zone`)
    }
  }
})

test('UMEDA FOOD HALL B2 renders cleanly underground and hides on 1F and above', async () => {
  globalThis.document = { createElement: paper }
  const { umedaFoodHallArt } = await import('../../../src/stations/osaka/districts/east/foodHall.ts')
  const scene = new T.Scene()
  const tick = umedaFoodHallArt(scene)
  delete globalThis.document
  const hall = scene.getObjectByName('UMEDA FOOD HALL B2')
  assert.ok(hall)
  const p = pin('umedaFoodHall')
  tick(p)
  assert.equal(hall.visible, true)
  tick({ x: p.x, y: 0, z: p.z })
  assert.equal(hall.visible, false)
})
