import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Color, Group, Matrix4, Raycaster, Vector3 } from 'three'

const words = []
const ctx = new Proxy({ fillText: (s) => words.push(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { glow } = await import('../../../src/core/art.ts')
const { Shop, windowGlass, wood } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { qbHouse } = await import('../../../src/stations/osaka/station/qbHouse.ts')

const width = 11.74,
  depth = 3.23
function draw(w = width, h = 2.584) {
  const scene = new Group(),
    shop = new Shop(scene)
  words.length = 0
  qbHouse(shop, w, depth, h)
  assert.equal(scene.children.length, 0, 'owner compiles the shared shop batch')
  shop.compile()
  scene.updateMatrixWorld(true)
  return scene
}

// Distances along the frontage measured from its left end.
function look(scene, u, y) {
  return new Raycaster(new Vector3(u - width / 2, y, 0), new Vector3(0, 0, -1)).intersectObject(scene, true)
}
const face = (scene, u, y) => look(scene, u, y).find((i) => !i.object.material.transparent)

test('QB HOUSE: illuminated jamb, closed automatic doors, frosted windows and shop notices', () => {
  const scene = draw()
  for (const title of ['QB HOUSE', 'ヘアカット専門店', '10:00～20:00', '自動', '券売機'])
    assert.ok(words.includes(title), title)
  for (const word of words) assert.doesNotMatch(word, /[¥￥円]/)
  for (const y of [0.43, 1.2, 2.1]) assert.ok(face(scene, 0.32, y)?.object.material.alphaTest > 0)
  assert.ok(face(scene, 2.02, 1.3)?.distance < 0.1, 'doors meet at the centre stile')
  assert.ok(
    look(scene, 2.02, 2.31).some((i) => i.object.material === windowGlass),
    'glazed transom',
  )
  for (const u of [2.02, 7.53]) {
    const [sign, backing] = look(scene, u, 1.86)
    assert.ok(
      sign.object.material.alphaTest > 0 && backing.object.material.transparent,
      'window decals not split by a post',
    )
  }
  for (const u of [1.2, 2.85, 5.1, 10.35]) {
    assert.ok(
      look(scene, u, 0.3).some((i) => i.object.material === windowGlass && i.distance < 0.12),
      'glass at ' + u,
    )
    const frosted = (y) =>
      look(scene, u, y).some(
        (i) => i.distance < 0.12 && i.object.material.transparent && i.object.material !== windowGlass,
      )
    assert.ok(frosted(0.8) && frosted(0.9) && !frosted(0.85), 'privacy stripes with clear gaps')
  }
})

test('The hanging wait signal has one amber middle lens and a three-row legend', () => {
  const scene = draw()
  for (const title of ['15分以上', '5-10分', '0分']) assert.ok(words.includes(title), title)
  for (const y of [1.89, 1.68, 1.47]) {
    const lens = face(scene, 3.84, y)
    assert.ok(lens.distance < 0.4)
    assert.equal(lens.object.material === glow, y === 1.68)
    if (y === 1.68) {
      const tint = new Color()
      lens.object.getColorAt(lens.instanceId, tint)
      assert.ok(tint.r > tint.g && tint.g > tint.b)
    }
    assert.ok(face(scene, 4.31, y)?.object.material.alphaTest > 0, 'legend aligned with lens')
  }
})

test('The machine, waiting bench and three workstations are visible through the glass', () => {
  const scene = draw()
  const ticket = face(scene, 1.26, 1.43)
  assert.ok(ticket?.object.material.alphaTest > 0 && ticket.distance > 0.6 && ticket.distance < 2)
  const labels = look(scene, 1.26, 1.71).filter((i) => i.object.material.alphaTest > 0)
  assert.ok(
    labels.every((i) => i.distance < 0.1),
    'no second sign competing with the door logo',
  )
  assert.ok(face(scene, 3.16, 0.64)?.distance > 2.3, 'bench at the back')
  assert.equal(
    face(scene, 3.16, 1.48)?.object.material,
    wood,
    'timber wall above the bench, clear of extra lettering',
  )
  for (const u of [6.28, 8.35, 10.41]) {
    const chair = face(scene, u, 0.72),
      mirror = face(scene, u, 1.33)
    assert.ok(chair.distance > 1.15 && chair.distance < 2, 'chair at ' + u)
    assert.ok(mirror.distance > 2.4 && mirror.object.material.alphaTest > 0, 'mirror at ' + u)
    assert.equal(face(scene, u + 0.63, 1.3)?.object.material, wood)
  }
})

test('All details stay within the M2 envelope, batched with one print sheet', () => {
  for (const [w, h] of [
    [width, 2.584],
    [10, 2.43],
    [12, 2.62],
  ]) {
    const scene = draw(w, h),
      maps = new Set(),
      p = new Vector3(),
      m = new Matrix4()
    let draws = 0,
      triangles = 0
    scene.traverse((o) => {
      if (!o.isMesh) return
      assert.ok(o.isInstancedMesh)
      draws++
      if (o.material.alphaTest > 0) maps.add(o.material.map)
      const a = o.geometry.attributes.position
      triangles += ((o.geometry.index?.count ?? a.count) * o.count) / 3
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        m.premultiply(o.matrixWorld)
        for (let k = 0; k < a.count; k++) {
          p.fromBufferAttribute(a, k).applyMatrix4(m)
          if (!(Math.abs(p.x) <= w / 2 && p.y >= 0 && p.y <= h && p.z >= -depth && p.z <= 0))
            assert.fail('Nonfinite or outside shop: ' + p.toArray())
        }
      }
    })
    assert.equal(maps.size, 1)
    const height = [...maps][0].image.height
    assert.ok(height < 1400 && draws <= 22 && triangles < 24000, JSON.stringify({ height, draws, triangles }))
  }
})
