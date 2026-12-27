import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { BufferGeometry, Float32BufferAttribute, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { expression, fitExpressions } from '../../src/core/expression.ts'

test('Face proportions vary below the eyes, preserving the lip seam and the sockets', () => {
  const widths = new Set()
  for (const name of ['traveller', 'office', 'pedestrian', 'commuter', 'tailored', 'visitor']) {
    const geometry = new BufferGeometry()
    const points = new Float32BufferAttribute([
      -0.48, 14.86, 0.92, 0.48, 14.86, 0.92, 0, 14.933, 1.26, 0.32, 15.587, 1.2,
    ], 3)
    geometry.setAttribute('position', points)
    geometry.setAttribute('uv', new Float32BufferAttribute([0.5, 0.2, 0.5, 0.2, 0.5, 0.2, 0.5, 0.8], 2))
    fitExpressions(geometry, name)
    assert.equal(points.getX(0), -points.getX(1))
    widths.add(points.getX(1))
    assert.equal(points.getY(2), Math.fround(14.933))
    assert.equal(points.getX(3), Math.fround(0.32))
    assert.equal(points.getZ(3), Math.fround(1.2))
  }
  assert.equal(widths.size, 6)
})

test('Independent blinks, syllables and reactions seek by clock and reset after rig reuse', () => {
  const a = [], b = []
  let blinks = 0, separate = 0, speech = 0, quiet = 0, lipRange = 0
  for (let i = 0; i < 720; i++) {
    expression(a, 24, i / 60, 0, 1, 0)
    expression(b, 25, i / 60, 0, 0, 1)
    if (a[0] > 0.9) blinks++
    if (b[0] > 0.9 && a[0] < 0.1) separate++
    if (a[2] > 0.5) speech++
    if (a[2] < 0.05) quiet++
    lipRange = Math.max(lipRange, a[4])
    assert.equal(b[2], 0)
    assert.ok(a.every((x, i) => Number.isFinite(x) && x >= (i === 5 ? -1 : 0) && x <= 1))
  }
  assert.ok(blinks > 3 && separate > 3 && speech > 20 && quiet > 20 && lipRange > 0.3)
  expression(a, 25, 719 / 60, 0, 0, 1)
  assert.deepEqual(a, b)
})

test('The six real bodies have relative morphs only on face tiles, sharing geometry but not weights', async t => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.self = globalThis
  t.after(() => { delete globalThis.document; delete globalThis.self })
  const { peopleLoader } = await import('../../src/core/people.ts')
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async function (path) {
    return this.parseAsync(Uint8Array.from(await readFile('public/' + path)).buffer, '')
  })
  const load = peopleLoader({ isKTX2Loader: true, parse: (_, done) => done(new Texture()) })
  for (const file of ['traveller', 'office', 'pedestrian', 'commuter', 'tailored', 'visitor']) {
    const make = await load(file)
    const first = make(file === 'traveller'), second = make(file === 'traveller')
    const a = first.body.children.find(m => m.isSkinnedMesh)
    const b = second.body.children.find(m => m.isSkinnedMesh)
    assert.equal(a.geometry, b.geometry)
    assert.notEqual(a.morphTargetInfluences, b.morphTargetInfluences)
    assert.ok(a.geometry.morphTargetsRelative)
    const { uv, position } = a.geometry.attributes
    for (const target of a.geometry.morphAttributes.position) {
      let moved = 0
      for (let i = 0; i < target.count; i++) {
        const d = Math.hypot(target.getX(i), target.getY(i), target.getZ(i))
        assert.ok(d < 0.26)
        if (d === 0) continue
        moved++
        const tile = Math.floor(3 * uv.getX(i)) + 3 * Math.floor(2 * uv.getY(i))
        assert.ok([1, 4, 5].includes(tile) && position.getY(i) > 14)
      }
      assert.ok(moved > 20, file + ' ' + target.name)
    }
    first.express(4, 0.6, 0, 1, 0)
    assert.ok(a.morphTargetInfluences[a.morphTargetDictionary.jawOpen] > 0)
    assert.equal(b.morphTargetInfluences[b.morphTargetDictionary.jawOpen], 0)
  }
})
