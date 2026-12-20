import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { newFront, southOutline } from '../../../src/stations/osaka/districts/east/linksLayout.ts'

globalThis.document = {
  createElement() {
    const words = []
    const ctx = new Proxy(
      { fillText: (s, x, y) => words.push({ s, x, y }) },
      { get: (obj, key) => obj[key] ?? (() => ctx) },
    )
    return { getContext: () => ctx, words }
  },
}
const { shoppingPodium } = await import('../../../src/stations/osaka/districts/east/linksTower.ts')
const scene = new T.Group()
shoppingPodium(scene)
scene.updateMatrixWorld()

// Look normal to a surveyed chord. Distances are measured from 3 m outside it.
function facade(outline, i, t, y) {
  const [x, z] = outline[i],
    [X, Z] = outline[i + 1]
  const normal = new T.Vector3(z - Z, 0, X - x).normalize()
  const eye = new T.Vector3(x + t * (X - x), y, z + t * (Z - z)).addScaledVector(normal, 3)
  return new T.Raycaster(eye, normal.negate(), 0, 4).intersectObject(scene)
}
const south = (x, y) => facade(southOutline, 8, (x - 82.5) / 93.7, y)
const words = (hit) => hit.object.material.map?.image.words.map(({ s }) => s) ?? []
function nearestText(hit) {
  const sheet = hit.object.material.map.image
  const distance = ({ x, y }) => Math.hypot(x - hit.uv.x * sheet.width, y - (1 - hit.uv.y) * sheet.height)
  return sheet.words.toSorted((a, b) => distance(a) - distance(b))[0].s
}
const wash = (hit) => hit.object.material.blending === T.AdditiveBlending

test('From JR the stone ribs run up to one row of recessed windows below the backlit name', () => {
  const panel = south(129.35, 32)[0]
  assert.ok(panel.object.material.isMeshStandardMaterial && panel.object.material.map, 'no signboard')
  const pane = south(129.35, 34)[0]
  assert.ok(pane.object.material.isMeshBasicMaterial && pane.object.material.map)
  assert.ok(pane.distance > panel.distance + 0.1)
  const rib = south(130.69, 32)[0]
  assert.ok(rib.distance < panel.distance - 0.12)
  const title = south(129.35, 44.6)[0]
  assert.ok(words(title).includes('Yodobashi-Umeda'))
  assert.ok(title.object.material.transparent || title.object.material.alphaTest > 0)
  assert.ok(title.distance < rib.distance)
  assert.ok(
    south(130.69, 44.6).some(
      (p) => p.object.material.isMeshStandardMaterial && p.distance > title.distance && p.distance < 2.8,
    ),
    'the raised lettering is tied back to the crown',
  )
})

test('The A-deck directory and the two camera racks occupy separate bays and leave the stone visible', () => {
  assert.ok(words(south(160, 17.5)[0]).includes('LINKS'))
  assert.ok(!words(south(143, 17.5)[0]).includes('LINKS'))
  for (const [i, t, subtitle, brand] of [
    [3, 0.5, 'Yodobashi-Umeda', 'SHARP'],
    [10, 0.25, 'マルチメディア', 'TOSHIBA'],
  ]) {
    const at = (y) => facade(southOutline, i, t, y)[0]
    assert.ok(words(at(15)).includes('ヨドバシカメラ'))
    assert.ok(words(at(15)).includes(subtitle))
    const plate = at(30.8)
    assert.equal(nearestText(plate), brand)
    assert.ok(at(29.3).distance > plate.distance + 0.08, 'gap between individual lightboxes')
    assert.ok(words(at(44.6)).some((s) => s.startsWith('Yodobashi')))
  }
})

test('Six flanking plates frame the station directory, distinct from the one facing Shibata', () => {
  assert.ok(words(south(160, 30.8)[0]).includes('ニトリ'))
  assert.ok(words(facade(newFront, 5, 0.5, 30.8)[0]).includes('wework'))
  const plates = Array.from({ length: 6 }, (_, i) => south(166.8, 29.4 - 2.6 * i)[0])
  assert.ok(plates.every((p) => p.distance < 2.4))
  assert.equal(nearestText(plates[1]), 'BunBun')
  assert.equal(nearestText(plates[3]), 'ABC-MART')
})

test('Uplights come in pairs, cooler on the old store than under the annex', () => {
  function lights(outline, i) {
    const spans = []
    let previous = false
    for (let j = 0; j < 180; j++) {
      const hit = facade(outline, i, (j + 0.5) / 180, 14).find(wash)
      if (hit && !previous) {
        const tint = new T.Color()
        hit.object.getColorAt(hit.instanceId, tint)
        spans.push({ j, tint })
      }
      previous = !!hit
    }
    return spans
  }
  const jr = lights(southOutline, 8),
    tower = lights(newFront, 9)
  assert.ok(jr.length >= 12 && tower.length >= 12)
  assert.ok(jr.some(({ j }, i) => i > 0 && j - jr[i - 1].j <= 4))
  assert.ok(jr[0].tint.b / jr[0].tint.r > tower[0].tint.b / tower[0].tint.r)
})

test('The surveyed roofs stay at their original heights within the exterior rendering budget', () => {
  for (const [x, z, roof] of [
    [130, -147, 53.01],
    [147, -203, 39.62],
  ]) {
    const hit = new T.Raycaster(new T.Vector3(x, 62, z), new T.Vector3(0, -1, 0)).intersectObject(scene)[0]
    assert.ok(Math.abs(hit.point.y - roof) < 0.001)
  }
  let meshes = 0,
    triangles = 0
  const maps = new Set()
  scene.traverse((o) => {
    if (!o.isMesh) return
    meshes++
    triangles += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) * o.count) / 3
    if (o.material.map) maps.add(o.material.map.image)
  })
  assert.ok(meshes <= 22, meshes)
  assert.ok(triangles <= 36000, triangles)
  assert.ok([...maps].reduce((sum, m) => sum + m.width * m.height, 0) <= 4400000)
})
