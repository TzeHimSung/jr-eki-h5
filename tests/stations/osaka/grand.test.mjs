import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { Box3, InstancedMesh, Matrix4, Scene, Vector3 } from 'three'
import { inRing } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { forestTreeCenter, grand, northWing } from '../../../src/stations/osaka/districts/umekita/grandLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const places = (id) => w.places.find((p) => p.id === id)
test('The diagonal turn on the plaza footbridge stays inside the surveyed parapet between guidance samples', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  for (const [a, b] of [
    ['grandFrontSouth', 'umekitaPlaza'],
    ['umekitaPlaza', 'grandFrontSouth'],
  ]) {
    const path = guide(places(b))(places(a))
    assert.ok(path.length)
    for (let i = 1; i < path.length; i++) {
      const prev = path[i - 1],
        next = path[i]
      if (prev.y !== 6 || next.y !== 6) continue
      for (let j = 1; j < 13; j++) {
        const x = prev.x + ((next.x - prev.x) * j) / 13,
          z = prev.z + ((next.z - prev.z) * j) / 13
        assert.equal(w.walkY(x, 6, z, 0.3), 6, [x, z].join())
      }
    }
  }
})
test('Grand Front uses the oblique south–north bridge and has a true opening over Knowledge Plaza', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)
  const p = places('knowledgePlaza')
  assert.ok(p && p.y === 0)
  assert.equal(w.walkY(p.x, p.y, p.z), 0)
  assert.equal(w.walkY(p.x, 6, p.z), undefined)
  assert.equal(w.walkY(2, 6, -286), undefined, 'no fabricated north-south bridge')
  for (const [x, z] of [
    [42.2, -265.7],
    [51.1, -287],
    [60.3, -309.6],
  ])
    assert.equal(w.walkY(x, 6, z), 6, [x, z].join())
  const route = guide(places('grandFrontNorth'))(places('grandFrontSouth'))
  assert.ok(route.length && route.every((a) => a.y === 6))
  assert.ok(route.some((a) => Math.abs(a.z + 287) < 0.5 && Math.abs(a.x - 51) < 5))
  for (const id of [
    'appleUmeda',
    'grandFrontSouth',
    'muji',
    'knowledgePlaza',
    'grandFrontNorth',
    'umekitaPlaza',
  ]) {
    assert.ok(guide(places(id))(w.start).length, id)
  }
})
test('The retail interiors are in the correct PLATEAU wing, not in the old axis-aligned blocks', () => {
  const { buildings } = JSON.parse(readFileSync('public/stations/osaka/city.json', 'utf8'))
  for (const [id, ref] of [
    ['appleUmeda', '947f6fc4'],
    ['muji', '99632e72'],
    ['knowledgePlaza', '99632e72'],
  ]) {
    const p = places(id)
    assert.ok(p && inRing(buildings.find((b) => b.id.includes(ref)).footprint, p.x, p.z), id)
  }
})
test('GRAND WISH CHRISTMAS 2026 Evergreen Forest Tree rises ~13 m in Knowledge Plaza with animated light shower', async () => {
  const [tx, tz] = grand.at(northWing).point(forestTreeCenter.u, forestTreeCenter.v)
  assert.equal(w.walkY(tx, 0, tz, 0.1), undefined, 'tree dais center must block walking')
  const prevDoc = globalThis.document
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => ctx }) }
  try {
    const { grandFront } = await import('../../../src/stations/osaka/districts/umekita/grandFront.ts')
    const scene = new Scene()
    const update = grandFront(scene)
    const kp = places('knowledgePlaza')
    update(kp, 0)
    scene.updateMatrixWorld(true)
    const tree = scene.getObjectByName('Evergreen Forest Tree')
    assert.ok(tree, 'Evergreen Forest Tree group missing')
    const box = new Box3().setFromObject(tree)
    assert.ok(box.max.y >= 13 && box.max.y <= 35, `unexpected tree max height ${box.max.y}`)
    const shower = scene.getObjectByName('Evergreen Forest light shower')
    assert.ok(shower instanceof InstancedMesh && shower.count >= 16, 'light shower droplets should be GPU-instanced')
    const m0 = new Matrix4()
    const m1 = new Matrix4()
    shower.getMatrixAt(0, m0)
    const y0 = new Vector3().setFromMatrixPosition(m0).y
    update(kp, 1.5)
    shower.getMatrixAt(0, m1)
    assert.notEqual(new Vector3().setFromMatrixPosition(m1).y, y0, 'light shower should animate over time')
    update({ x: kp.x, y: -6, z: kp.z }, 2.0)
    assert.equal(scene.getObjectByName('Knowledge Plaza').visible, false, 'Knowledge Plaza must cull underground')
  } finally {
    globalThis.document = prevDoc
  }
})
