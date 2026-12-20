import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RepeatWrapping, SRGBColorSpace } from 'three'

let canvases = 0
globalThis.document = {
  createElement: () => {
    canvases++
    const words = [],
      lines = []
    const ctx = new Proxy(
      {
        fillText: (s, x, y, width) => words.push({ s, x, y, width }),
        lineTo: (x, y) => lines.push(x, y),
      },
      { get: (o, key) => o[key] ?? (() => ctx) },
    )
    return { getContext: () => ctx, words, lines }
  },
}
const { linksVision } = await import('../../../src/stations/osaka/districts/east/linksVision.ts')
const sizes = {
  atrium: [11, 3],
  curve: [9.36, 2.64],
  column: [6, 3.06],
  portrait: [0.9603, 1.6824],
}

test('LINKS Vision uses four independent, undistorted canvas prints for the ten screens', () => {
  const before = canvases
  const vision = linksVision()
  const maps = new Set()
  for (const [name, [w, h]] of Object.entries(sizes)) {
    const panel = vision[name]
    assert.ok(panel.isMeshBasicMaterial)
    assert.equal(panel.toneMapped, false)
    assert.ok(panel.map.isCanvasTexture)
    assert.equal(panel.map.colorSpace, SRGBColorSpace)
    const { width, height } = panel.map.image
    assert.ok(Math.abs((width * h) / (height * w) - 1) < 0.01, name)
    assert.ok(Math.max(width, height) >= 1500 && Math.max(width, height) <= 4096, name)
    maps.add(panel.map)
  }
  assert.equal(maps.size, 4)
  assert.equal(canvases - before, 4)
})

test('The four original prints rotate in 15-second slots without repainting or replacing a live texture', () => {
  const vision = linksVision()
  const before = canvases
  const panels = Object.keys(sizes).map((name) => vision[name])
  const maps = panels.map((m) => m.map)
  const drawings = maps.map(() => new Set())
  const titles = ['雪の旅へ', '冬の贈り物', '梅田の夜', '冬つばき']
  for (let i = 0; i <= 4; i++) {
    vision.update(i * 15)
    for (const [j, map] of maps.entries()) {
      assert.equal(panels[j].map, map)
      const { words, lines } = map.image
      assert.ok(words.some(({ s }) => s === titles[(i + j) % 4]))
      assert.ok(words.some(({ s }) => s === 'LINKS UMEDA'))
      assert.ok(lines.length > 0)
      drawings[j].add(lines.join())
      assert.equal(drawings[j].size, Math.min(i + 1, 4))
      words.length = lines.length = 0
    }
    const versions = maps.map((map) => map.version)
    for (const dt of [0, 0.01, 9, 14.999]) vision.update(i * 15 + dt)
    for (const [j, map] of maps.entries()) {
      assert.equal(map.version, versions[j])
      assert.equal(map.image.words.length + map.image.lines.length, 0)
    }
    if (i < 4) {
      vision.update(i * 15 + 15)
      for (const [j, map] of maps.entries()) assert.equal(map.version, versions[j] + 1)
    }
  }
  assert.equal(canvases, before)
})

test('The 360-degree column keeps the headline inside each quarter turn, away from the seam', () => {
  const { column, update } = linksVision()
  const { width, words } = column.map.image
  assert.equal(column.map.wrapS, RepeatWrapping)
  for (const t of [0, 15, 30, 45]) {
    update(t)
    const titles = words.filter(({ s }) => /\p{Script=Han}/u.test(s))
    assert.equal(titles.length, 4)
    for (const [i, title] of titles.entries()) {
      assert.equal(title.x, ((i + 0.5) * width) / 4)
      assert.ok(title.width <= width / 5)
    }
    words.length = 0
  }
})

test('All four feeds power off at Osaka midnight and seek directly to the 07:00 print on reopening', () => {
  const vision = linksVision()
  const panels = Object.keys(sizes).map((name) => vision[name])
  const opening = panels.map((m) => m.map.image.words.slice())
  // Simulation t=0 is 18:18:00 JST.
  const midnight = 342 * 60
  const seven = midnight + 7 * 3600
  vision.update(midnight - 0.001)
  const versions = panels.map((m) => m.map.version)
  for (const m of panels) {
    assert.equal(m.color.getHex(), 0xffffff)
    m.map.image.words.length = 0
  }
  for (const t of [midnight, midnight + 15, seven - 0.001]) {
    vision.update(t)
    for (const [j, m] of panels.entries()) {
      assert.equal(m.color.getHex(), 0)
      assert.equal(m.map.version, versions[j])
      assert.equal(m.map.image.words.length, 0)
    }
  }
  vision.update(seven)
  for (const [j, m] of panels.entries()) {
    assert.equal(m.color.getHex(), 0xffffff)
    assert.equal(m.map.version, versions[j] + 1)
    assert.deepEqual(m.map.image.words, opening[j])
  }
  vision.update(midnight)
  vision.update(0)
  for (const [j, m] of panels.entries()) {
    assert.equal(m.color.getHex(), 0xffffff)
    assert.equal(m.map.version, versions[j] + 1)
  }
})
