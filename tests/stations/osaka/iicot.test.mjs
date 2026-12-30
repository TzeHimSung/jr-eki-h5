import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Matrix4, Raycaster, Vector3 } from 'three'

const words = new Set()
const ctx = new Proxy({ fillText: s => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { Shop, windowGlass } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { iicot } = await import('../../../src/stations/osaka/station/iicot.ts')
const { iicotDisplay: display } = await import('../../../src/stations/osaka/station/bridgeRetailLayout.ts')
const { bridgePaid: [store] } = await import('../../../src/stations/osaka/station/jrStandsLayout.ts')
const scene = new Group(), shop = new Shop(scene)
iicot(shop)
assert.equal(scene.children.length, 0, 'the surrounding bridge stand owns compilation')
shop.compile()
scene.updateMatrixWorld(true)

function sight(x, y) {
  return new Raycaster(new Vector3(x, y, 0), new Vector3(0, 0, -1)).intersectObject(scene, true)
}

const firstSolid = (x, y) => sight(x, y).find(h => !h.object.material.transparent)

test('iicot: glazed showcases flank the open entrance, with a clear view to the cashier', () => {
  for (const x of [-4.12,-3.1,-1.81,1.81,3.1,4.12]) {
    const hits = sight(x, 1.44)
    assert.equal(hits[0]?.object.material, windowGlass)
    assert.ok(hits[0].distance < 0.12)
  }
  for (const x of [-1.37,-0.45,0.45,1.37]) for (const y of [0.46,1.44,2.12])
    assert.ok(sight(x,y).every(hit=>hit.distance>1.5),'glazing or merchandise blocks the entrance')
  for (const x of [-2.96, 2.91]) {
    assert.ok(firstSolid(x, 0.55)?.distance < 0.34, 'display cabinet faces the aisle')
    assert.ok(firstSolid(x, 1.12)?.distance < 1, 'merchandise at eye level')
  }
  const counter = firstSolid(0, 0.64)
  assert.ok(counter?.distance > 1.4 && counter.distance < 1.8, 'recessed till')
  assert.ok(firstSolid(-0.31, 1.18)?.object.material.alphaTest > 0, 'payment screen')
  for (const x of [-0.15, 0, 0.15]) for (const y of [1.39, 1.58]) {
    assert.ok(firstSolid(x, y)?.distance > 3, 'unobstructed sightline to staff')
  }
  for (const name of ['ピアス', 'ヘアクリップ', 'ストール', 'ネイル', 'リップ', 'お会計'])
    assert.ok(words.has(name), name)
  for (const word of words) assert.doesNotMatch(word, /[¥￥円]|SALE|セール|OFF/i)
})

test('iicot: stock stays in its bay and leaves the standing position clear', () => {
  const h=store.width/2-.208
  const shopBounds = new Box3(new Vector3(-h,0.01,-store.depth+.206),new Vector3(h,2.32,0))
  const staff = new Box3(new Vector3(-0.32,0,-3.089), new Vector3(0.32,1.58,-2.449))
  const box = new Box3(), p = new Vector3(), m = new Matrix4()
  scene.traverse(o => {
    if (!o.isMesh) return
    const pos = o.geometry.attributes.position
    // The print atlas packs independent rectangles into one geometry.
    const stride = o.material.alphaTest ? 4 : pos.count
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      for (let start = 0; start < pos.count; start += stride) {
        box.makeEmpty()
        for (let j = start; j < start + stride; j++) box.expandByPoint(p.fromBufferAttribute(pos, j).applyMatrix4(m))
        if (!shopBounds.containsBox(box) || staff.intersectsBox(box)) assert.fail(JSON.stringify(box))
      }
    }
  })
})

test('iicot: backlit category headers and high stock remain visible over the low displays', () => {
  for (const x of [-3.01, -1.81, -0.6, 0.6, 1.81, 3.01]) {
    const sign = firstSolid(x, 2.05)
    assert.ok(sign?.distance > 3.6 && sign.object.material.alphaTest > 0)
    const stock = firstSolid(x, 1.73)
    assert.ok(Math.abs(stock?.distance + display.shelves.z) < display.shelves.d/2)
  }
  assert.ok(firstSolid(-3.01, 1.73)?.object.material.alphaTest > 0, 'printed carton faces the aisle')
})

test('iicot: the indoor accessories stop faces stock, not the backs of the window displays', () => {
  for (const x of [display.left.x - .638, display.left.x + .638]) {
    const face = new Raycaster(new Vector3(x,1.24,-1.86),new Vector3(0,0,1))
    const hit = face.intersectObject(scene,true).find(h=>!h.object.material.transparent)
    assert.ok(hit && hit.point.z < -1 && hit.point.z > display.left.z-display.left.d/2)
    const header = new Raycaster(new Vector3(x,1.61,-1.86),new Vector3(0,0,1))
    assert.ok(header.intersectObject(scene,true)[0].object.material.alphaTest > 0)
  }
})

test('iicot: oblique views through the glass reach both side displays', () => {
  for (const s of [-1, 1]) {
    const rack=display.bags.find(a=>Math.sign(a.x)===s)
    const ray = new Raycaster(new Vector3(0, 1.69, 0), new Vector3(rack.x, 0, rack.z).normalize())
    const hit = ray.intersectObject(scene, true).find(h => !h.object.material.transparent)
    assert.ok(hit&&Math.abs(hit.point.x-rack.x)<rack.w/2,'wall stock rather than bare wall')
  }
})

test('iicot: merchandise and shelf tickets share a small press sheet and limited draws', () => {
  const sheets = new Set()
  let draws = 0, triangles = 0
  scene.traverse(o => {
    if (!o.isMesh) return
    if (o.material.alphaTest) sheets.add(o.material.map)
    draws++
    triangles += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * o.count
  })
  assert.equal(sheets.size, 1)
  const height = [...sheets][0].image.height
  assert.ok(height <= 640 && draws <= 24 && triangles < 60000, JSON.stringify({ height, draws, triangles }))
})
