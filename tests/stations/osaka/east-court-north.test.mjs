import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Raycaster, Vector3 } from 'three'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

const { Shop, windowGlass } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { northWindow } = await import('../../../src/stations/osaka/station/eastCourtNorth.ts')
const shops = [
  { id: 8, name: 'bookstudio', width: 7.73, x: -22, z: 1, yaw: Math.PI },
  { id: 9, name: 'episode', width: 10.42, x: 0, z: 2, yaw: 0 },
  { id: 10, name: 'ikari', width: 18.78, x: 22, z: 3, yaw: Math.PI / 2 },
]
const scene = new Group()
const batch = new Shop(scene)
for (const s of shops) northWindow(batch.at(s), s.id, s.width)
assert.equal(scene.children.length, 0, 'the arcade owns the batch')
batch.compile()
scene.updateMatrixWorld(true)

function shot(s, x, y) {
  const [u, v] = batch.at(s).point(x, 1)
  const dir = new Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw))
  return new Raycaster(new Vector3(u, y, v), dir, 0, 4.1).intersectObject(scene, true)
}

function printed(s, x, y, near, far) {
  const hit = shot(s, x, y).find((i) => !i.object.material.transparent)
  assert.ok(hit?.object.material.alphaTest && hit.object.material.map?.isCanvasTexture, [
    s.name,
    'expected a visible printed face',
    x,
    y,
    hit?.point.toArray(),
  ])
  assert.ok(hit.distance > 1 + near && hit.distance < 1 + far, [s.name, x, y, hit.distance])
}

test('Public-side names clear the lintels; glazed doors close in front of the stocked interior', () => {
  for (const s of shops) {
    assert.ok(words.has(s.name), s.name)
    printed(s, 0, 3.28, 0.007, 0.1)
    const hits = shot(s, s.id === 9 ? 2.53 : s.id === 8 ? 2.305 : 0.53, 1.55)
    assert.equal(hits[0]?.object.material, windowGlass, s.name)
    assert.ok(hits[0].distance > (s.id === 10 ? 1.45 : 1.1), s.name)
    const back = hits.find((i) => !i.object.material.transparent)
    assert.ok(back?.distance > 2.5 && back.distance < 4.09, s.name)
  }
})

test('Covers, cosmetics, bottle labels and the checkerboard light boxes face the pavement', () => {
  for (const word of ['新刊', '文具', 'LIP', 'BAG', 'ROUGE', 'チーズ']) assert.ok(words.has(word), word)
  const [books, episode, ikari] = shops
  for (const sign of [-1, 1]) {
    for (const bay of [0, 1]) {
      const x = -1.3195 + (sign * (bay + 0.5) * (books.width - 0.26 - 2.639)) / 4
      printed(books, x, 1.4, 0.3, 0.95)
    }
    printed(episode, sign * 0.85, 0.96, 0.3, 1)
    printed(ikari, sign * 6.4, 3.32, 0.02, 0.2)
    printed(ikari, sign * 8.4, 0.46, 0.02, 0.2)
    printed(ikari, sign * 8.4, 3.32, 0.02, 0.2)
  }
  printed(ikari, 8.4, 1.45, 0.2, 0.85)
})

test('The metal beading leaves the outer rows of both ikari light boxes unobstructed', () => {
  for (const x of [-8.4, -6.4, -4.4, 4.4, 6.4, 8.4]) {
    for (const y of [0.11, 0.79, 2.89, 3.79]) printed(shops[2], x, y, 0.02, 0.2)
  }
})

test('The grocery header clears the door motor and is fixed to a board above the shelves', () => {
  const hits = shot(shops[2], 0.24, 2.252).filter((i) => !i.object.material.transparent)
  assert.ok(hits[0]?.object.material.alphaTest && hits[0].distance > 3.3)
  assert.ok(!hits[1].object.material.alphaTest && hits[1].distance - hits[0].distance < 0.014)
})

test('Three differently oriented windows stay in their leases and share one modest press sheet', () => {
  const m = new Matrix4(),
    p = new Vector3(),
    sheets = new Set()
  let draws = 0,
    triangles = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    assert.ok(o.isInstancedMesh)
    draws++
    if (o.material.alphaTest) sheets.add(o.material.map)
    const a = o.geometry.attributes.position
    triangles += ((o.geometry.index?.count ?? a.count) / 3) * o.count
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      for (let k = 0; k < a.count; k++) {
        p.fromBufferAttribute(a, k).applyMatrix4(m)
        const s = shops[p.x < -11 ? 0 : p.x > 11 ? 2 : 1]
        const dx = p.x - s.x,
          dz = p.z - s.z
        const x = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)
        const z = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)
        if (
          !(
            Math.abs(x) <= s.width / 2 + 0.00005 &&
            z >= -3.09005 &&
            z <= -0.00695 &&
            p.y >= 0.01295 &&
            p.y <= 3.87605
          )
        )
          assert.fail('Outside ' + s.name + ': ' + [x, p.y, z])
      }
    }
  })
  assert.equal(sheets.size, 1)
  const { width, height } = [...sheets][0].image
  assert.ok(width <= 2048 && height <= 1280, [width, height])
  assert.ok(draws < 32 && triangles < 135000, JSON.stringify({ draws, triangles }))
})

test('The compact north entrance windows fit the calibrated bookshop and grocery bays', async () => {
  const { eastCourt } = await import('../../../src/stations/osaka/station/eastCourtLayout.ts')
  for (const i of [0, 2]) {
    const shop = eastCourt[i],
      width = shop.width - 0.42
    assert.ok(Math.abs(width - (shop.id === 8 ? 7.73 : 18.78)) < 0.001)
    const g = new Group(),
      b = new Shop(g)
    northWindow(b, shop.id, width)
    b.compile()
    g.updateMatrixWorld()
    const p = new Vector3(),
      m = new Matrix4()
    g.traverse((o) => {
      if (!o.isInstancedMesh) return
      const a = o.geometry.attributes.position
      for (let j = 0; j < o.count; j++) {
        o.getMatrixAt(j, m)
        for (let k = 0; k < a.count; k++) {
          p.fromBufferAttribute(a, k).applyMatrix4(m)
          if (Math.abs(p.x) > width / 2 + 0.001) assert.fail(shop.name + ' stock protrudes: ' + p.toArray())
        }
      }
    })
  }
})
