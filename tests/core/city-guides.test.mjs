import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import sharp from 'sharp'
import { CITY_GUIDES, SHEET } from '../../src/menu/cityGuides.ts'
import { stations } from '../../src/stations/registry.ts'

test('City guides give each registered station, including planned stations, one in-bounds pin', () => {
  assert.deepEqual(new Set(Object.keys(CITY_GUIDES)), new Set(stations.map((s) => s.cityId)))
  for (const [city, guide] of Object.entries(CITY_GUIDES)) {
    const ids = stations.filter((s) => s.cityId === city).map((s) => s.id)
    assert.deepEqual(Object.keys(guide.stations).sort(), ids.sort())
    const names = guide.labels.map((label) => label.name.trim())
    assert.ok(names.length >= 10 && !names.includes('') && new Set(names).size === names.length)
    for (const { x, y } of [...Object.values(guide.stations), ...guide.labels]) {
      assert.ok(x > 0 && x < SHEET.width && y > 0 && y < SHEET.height, `${city}: ${x}, ${y}`)
    }
  }
})

test('North-up station guides share a scale of 100 units per km', () => {
  assert.deepEqual(SHEET, { width: 2000, height: 1400 })
  const { osaka } = CITY_GUIDES.osaka.stations
  const { shinjuku, tokyo } = CITY_GUIDES.tokyo.stations
  assert.ok(Math.hypot(osaka.x - 1000, osaka.y - 700) < 10)
  assert.ok(Math.abs(tokyo.x + shinjuku.x - 2000) < 10 && Math.abs(tokyo.y + shinjuku.y - 1400) < 10)
  assert.ok(tokyo.x > shinjuku.x && tokyo.y > shinjuku.y)
  assert.ok(Math.abs(Math.hypot(tokyo.x - shinjuku.x, tokyo.y - shinjuku.y) - 607) < 10)
})

test('Guide legends follow the orange then teal tracks', () => {
  assert.deepEqual(CITY_GUIDES.osaka.lines, ['大阪環状線', 'JR 京都線・神戸線'])
  assert.deepEqual(CITY_GUIDES.tokyo.lines, ['中央線快速', '山手線'])
})

test('Each offline vector basemap has both highlighted lines at its station pins', async () => {
  for (const [city, guide] of Object.entries(CITY_GUIDES)) {
    const svg = readFileSync(new URL(`../../public/shared/maps/${city}.svg`, import.meta.url), 'utf8')
    assert.ok(svg.includes(`viewBox="0 0 ${SHEET.width} ${SHEET.height}"`))
    assert.doesNotMatch(svg, /<(?:text|image|script)\b|href=|url\(/i)
    const data = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer()
    let water = 0, parks = 0
    for (let i = 0; i < data.length; i += 3) {
      const color = data.readUIntBE(i, 3)
      if (color === 0x204f76) water++
      if (color === 0x194646) parks++
    }
    assert.ok(water > 1000 && parks > 1000, `${city}: missing waterways or parks`)
    for (const [id, pin] of Object.entries(guide.stations)) {
      const colors = new Set()
      for (let y = Math.round(pin.y) - 15; y < pin.y + 15; y++)
        for (let x = Math.round(pin.x) - 15; x < pin.x + 15; x++)
          colors.add(data.readUIntBE(3 * (y * SHEET.width + x), 3))
      assert.ok(colors.has(0xffac77) && colors.has(0x68c8c3), `${city}/${id}: station pin off railway`)
    }
  }
})
