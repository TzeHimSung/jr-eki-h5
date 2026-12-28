import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Raycaster, Vector3 } from 'three'
import { midoNoodles } from '../../../src/stations/osaka/station/eastCourtLayout.ts'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { midoCase } = await import('../../../src/stations/osaka/station/midoCases.ts')
const cases = [
  ['bento', 5.36, 2.52, ['旅の幕の内弁当', '柿の葉すし']],
  ['bento', 3.92, 1.70, ['旅の幕の内弁当', 'お茶']],
  ['warabi', 4.42, 2.87, ['本わらび餅', '元祖ぷりん大福', 'いちご大福', 'みかん大福']],
  ['menya', midoNoodles.site.width, midoNoodles.site.depth, ['食券', '鶏天うどん', 'かき揚げそば']],
  ['menyaPaid', 7.82, 8.033, ['食券', '鶏天うどん', 'かき揚げそば']],
  ['potato', 4.52, 2.74, ['ポテトアップルパイ', 'スイートポテト', '大学いも']],
]

for (const [kind, width, depth, tickets] of cases) {
  test(`${kind} in a ${width} m bay: stock, service opening and physical bounds`, () => {
    const scene = new Group(), shop = new Shop(scene)
    words.clear()
    midoCase(shop, kind, width, depth)
    shop.compile()
    scene.updateMatrixWorld(true)
    for (const title of tickets) assert.ok(words.has(title), title)
    for (const word of words) assert.doesNotMatch(word, /[¥￥円]/)
    const face = (x, y) => new Raycaster(new Vector3(x, y, 0), new Vector3(0, 0, -1))
      .intersectObject(scene, true).find(i => !i.object.material.transparent)
    if (kind === 'menya' || kind === 'menyaPaid') {
      const machines = kind === 'menya' ? midoNoodles.tickets.map(t=>t.x) : [-1.78, 1.78]
      for (const x of machines) for (const y of [1.2, 1.38, 1.58]) {
        const hit = kind === 'menya' ?
          new Raycaster(new Vector3(x,y,-1.26),new Vector3(0,0,1),0,0.82).intersectObject(scene).find(i=>!i.object.material.transparent) :
          face(x,y)
        assert.ok(hit?.object.material.alphaTest > 0, 'ticket screen')
      }
      assert.ok(face(0, 0.85)?.distance > 1, 'visible counter behind entrance')
      if (kind==='menya') for (const x of [-0.67,0,0.67])
        for (const h of [0.66,1.06,1.69]) assert.ok(face(x,h)?.distance > 2 || !face(x,h),'door blocked')
    } else assert.ok(face(0, 0.35)?.distance < 0.25, 'counter faces aisle')
    if (kind === 'bento') {
      for (const y of [0.416, 0.451, 0.548, 0.766, 0.801, 0.898])
        assert.ok(face(0.2 - width / 2, y)?.object.material.alphaTest > 0, 'unobstructed samples and shelf tickets')
      if (depth === 1.7) assert.ok(face(1.5, 0.445)?.object.material.alphaTest > 0, 'bottles visible inside cooler')
    }

    const p = new Vector3(), m = new Matrix4()
    let rear = 0
    scene.traverse(o => {
      if (!o.isMesh) return
      const points = o.geometry.attributes.position
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        m.premultiply(o.matrixWorld)
        for (let k = 0; k < points.count; k++) {
          p.fromBufferAttribute(points, k).applyMatrix4(m)
          if (!(Math.abs(p.x) <= width / 2 && p.y >= 0.02 && p.y <= 2.32 && p.z >= -depth && p.z <= 0))
            assert.fail('Nonfinite or outside stall: ' + p.toArray())
          rear = Math.min(rear, p.z)
        }
      }
    })
    assert.ok(rear < -depth + 0.45, 'fittings behind the counter')
  })
}

test('All Midosuji products and menus use a single small press sheet and share batches', () => {
  const scene = new Group(), shop = new Shop(scene), maps = new Set()
  cases.forEach(([kind, width, depth], i) =>
    midoCase(shop.at({ x: i * 10, z: 0, yaw: Math.PI * i / 2 }), kind, width, depth))
  shop.compile()
  let draws = 0, triangles = 0
  scene.traverse(o => {
    if (!o.isMesh) return
    if (o.material.alphaTest > 0) maps.add(o.material.map)
    draws++
    triangles += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * o.count
  })
  assert.equal(maps.size, 1)
  const height = [...maps][0].image.height
  assert.ok(height <= 1280 && draws <= 32 && triangles < 50000, JSON.stringify({ height, draws, triangles }))
})
