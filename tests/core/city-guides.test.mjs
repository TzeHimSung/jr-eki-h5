import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import sharp from 'sharp'
import { STOPS, TILE } from '../../src/menu/cityGuides.ts'
import { PLANNED_STOPS } from '../../src/menu/guideStations.ts'
import { CITY_HUBS, cityById } from '../../src/menu/japanMapData.ts'
import { stations } from '../../src/stations/registry.ts'

const sheet = (x, y) => JSON.parse(gunzipSync(readFileSync(new URL(
  `../../public/shared/maps/atlas/${x}-${y}.bin`, import.meta.url,
))))

test('Registered stations, including locked stations, anchor to the same grid as the map', () => {
  assert.deepEqual(Object.keys(STOPS).sort(), stations.map(s => s.id).sort())
  const coreIds = new Set(CITY_HUBS.map(h => h.coreStationId))
  for (const { id, cityId } of stations) {
    const { x, y } = STOPS[id]
    const city = cityById(cityId)
    if (coreIds.has(id)) {
      assert.deepEqual({ x, y }, { x: city.x, y: city.y }, `Core station ${id} must coincide exactly with city dot ${cityId}`)
    } else {
      assert.ok(Math.hypot(x - city.x, y - city.y) < 800, `Secondary station ${id} stays within urban radius of ${cityId}`)
    }
  }
  const { osaka, shinjuku, tokyo } = STOPS
  assert.deepEqual(osaka, { x: cityById('osaka').x, y: cityById('osaka').y })
  assert.deepEqual(tokyo, { x: cityById('tokyo').x, y: cityById('tokyo').y })
  assert.ok(tokyo.x > shinjuku.x && tokyo.y > shinjuku.y)
  assert.ok(Math.abs(Math.hypot(tokyo.x - shinjuku.x, tokyo.y - shinjuku.y) - 607) < 10)
})

test('Pins lie on visible JR tracks, with water and parks but no landmark names', async () => {
  for (const [id, { x, y }] of Object.entries(STOPS)) {
    const data = sheet(Math.floor(x / TILE), Math.floor(y / TILE))
    assert.ok(data.land && data.park && data.water && data.jr && data.rail && data.road, id)
    assert.equal(data.places, undefined, 'no point-of-interest text in the detail sheets')
    const drawn = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x-15} ${y-15} 30 30"><path d="${data.jr}" fill="none" stroke="white" stroke-width="2"/></svg>`
    const pixels = await sharp(Buffer.from(drawn)).raw().toBuffer()
    assert.ok(pixels.some(c => c > 0), `${id} missing nearby JR track`)
  }
})

test('Every non-hub guide city defines one planned core station anchored on visible tracks', async () => {
  assert.equal(PLANNED_STOPS.length, 58)
  for (const stop of PLANNED_STOPS) {
    assert.equal(stop.status, 'planned')
    const city = cityById(stop.cityId)
    assert.deepEqual(stop.point, { x: city.x, y: city.y }, `${stop.id} must coincide exactly with city dot`)
    const { x, y } = stop.point
    const data = sheet(Math.floor(x / TILE), Math.floor(y / TILE))
    const tracks = [data.jr, data.shinkansen, data.rail].filter(Boolean).join(' ')
    const drawn = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x-15} ${y-15} 30 30"><path d="${tracks}" fill="none" stroke="white" stroke-width="2"/></svg>`
    const pixels = await sharp(Buffer.from(drawn)).raw().toBuffer()
    assert.ok(pixels.some(c => c > 0), `${stop.id} (${stop.japanese}) missing nearby rail track`)
  }
})
