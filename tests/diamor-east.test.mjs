import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { test } from 'node:test'
import * as T from 'three'
import { localPoint } from '../src/core/world.ts'
import { makeGuide } from '../src/core/route.ts'
import * as w from '../src/stations/osaka/world.ts'
import {
  eastCornersPlan,
  fashionableEnd,
  fashionableStart,
  kokuminFootprint,
  pierreHermeFootprint,
  venchiFootprint,
} from '../src/stations/osaka/diamorEastLayout.ts'
import { fashionable, market, shopRuns } from '../src/stations/osaka/shoppingLanes.ts'

test('Venchi and PIERRE HERMÉ PARIS are moved out of generic Market Street rows without duplicates', () => {
  const marketTenants = shopRuns.filter((r) => r.site === market).flatMap((r) => r.tenants.map((t) => t[0]))
  assert.ok(!marketTenants.some((n) => /venchi|pierre\s*herm/i.test(n)), 'duplicate in Market Street: ' + marketTenants)
  assert.ok(marketTenants.includes('Krispy Kreme'))
  assert.ok(marketTenants.includes('TULLY’S COFFEE'))
})

test('all three Circular Plaza east corners are solid, signed, and reachable on the public network', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/' + name)))
  t.after(guide.dispose)
  for (const id of ['pierreHerme', 'venchi', 'kokuminDiamor', 'diamorFashionable']) {
    const pin = w.places.find((p) => p.id === id)
    assert.ok(pin, 'missing pin ' + id)
    assert.equal(pin.y, -6, id)
    assert.equal(w.walkY(pin.x, -6, pin.z), -6, 'pin blocked ' + id)
    assert.ok(!w.paid(pin), id)
    const route = guide(pin)(w.start)
    assert.ok(route.length > 0 && !route.some(w.paid), 'public route failed for ' + id)
  }
  assert.equal(eastCornersPlan.fixtures.length, 3)
  for (const [name, ring] of [
    ['pierreHerme', pierreHermeFootprint],
    ['venchi', venchiFootprint],
    ['kokumin', kokuminFootprint],
  ]) {
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length
    const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length
    assert.equal(w.walkY(cx, -6, cz), undefined, name + ' interior should be solid')
  }
})

test('east corner boutiques and Fashionable Street daylight skylight vault render with proper heights and signage', async () => {
  const words = new Set()
  const ctx = new Proxy({ fillText: (s) => words.add(String(s)) }, { get: (o, k) => o[k] ?? (() => ctx) })
  const prevDoc = globalThis.document
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => ctx }) }
  try {
    const { arcades } = await import('../src/stations/osaka/underground.ts')
    const scene = new T.Scene()
    const visit = arcades(scene)
    const center = w.places.find((p) => p.id === 'diamor')
    visit(0, center)
    scene.updateMatrixWorld(true)

    const cornersGroup = scene.getObjectByName('Diamor east corners')
    assert.ok(cornersGroup?.visible, 'Diamor east corners should be visible from Circular Plaza')
    for (const labelText of ['PIERRE HERMÉ PARIS', 'Venchi  1878', 'コクミン   KoKuMiN']) {
      assert.ok(words.has(labelText), 'missing corner fascia text: ' + labelText)
    }

    // Raycast from each pin toward its corner boutique centroid
    for (const [id, ring] of [
      ['pierreHerme', pierreHermeFootprint],
      ['venchi', venchiFootprint],
      ['kokuminDiamor', kokuminFootprint],
    ]) {
      const pin = w.places.find((p) => p.id === id)
      const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length
      const cz = ring.reduce((s, p) => s + p[1], 0) / ring.length
      const dir = new T.Vector3(cx - pin.x, 0, cz - pin.z).normalize()
      const hits = new T.Raycaster(new T.Vector3(pin.x, -6 + 3.6, pin.z), dir, 0, 10).intersectObject(cornersGroup)
      assert.ok(hits.length > 0 && hits[0].distance < 7, 'missing fascia mesh for ' + id)
    }

    // Walk into Fashionable Street and verify the soaring vaulted skylight rises above 4.8 m local (>-1.2 m world)
    const [fx, fz] = localPoint(fashionable.x, fashionable.z, fashionable.yaw, 52, 0)
    visit(0, { x: fx, y: -6, z: fz })
    scene.updateMatrixWorld(true)
    const gallery = scene.getObjectByName('ファッショナブルストリート')
    assert.ok(gallery?.visible, 'Fashionable Street gallery should be visible')
    for (const u of [28, 44, 60, 76, 108, 124]) {
      assert.ok(u > fashionableStart && u < fashionableEnd)
      const [ux, uz] = localPoint(fashionable.x, fashionable.z, fashionable.yaw, u, 0)
      const up = new T.Raycaster(new T.Vector3(ux, -6 + 2.0, uz), new T.Vector3(0, 1, 0), 0, 4.5).intersectObject(
        gallery,
      )[0]
      assert.ok(up && up.point.y > -6 + 5.1, `Fashionable vault apex too low at u=${u}: y=${up?.point.y}`)
      const down = new T.Raycaster(new T.Vector3(ux, -6 + 1.0, uz), new T.Vector3(0, -1, 0), 0, 1.5).intersectObject(
        gallery,
      )[0]
      assert.ok(down && down.object.material?.map, `Missing Galleria floor mosaic medallion at u=${u}`)
    }
  } finally {
    globalThis.document = prevDoc
  }
})
