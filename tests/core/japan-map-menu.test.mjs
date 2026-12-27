import assert from 'node:assert/strict'
import test from 'node:test'
import { en } from '../../src/i18n/en.ts'
import { zh } from '../../src/i18n/zh-CN.ts'
import {
  CITY_HUBS,
  COMPACT_VIEWBOX,
  FULL_VIEWBOX,
  FUTURE_CITIES,
  JAPAN_MAIN_ISLANDS,
  JAPAN_OKINAWA_ISLANDS,
  SHINKANSEN_CORRIDORS,
  cityById,
} from '../../src/menu/japanMapData.ts'
import { stations } from '../../src/stations/registry.ts'

test('Japan map geometry contains valid closed Natural Earth island paths and viewBoxes', () => {
  assert.ok(JAPAN_MAIN_ISLANDS.length >= 20, 'Main archipelago should include major & coastal islands')
  assert.ok(JAPAN_OKINAWA_ISLANDS.length >= 5, 'Okinawa inset should include island chain')
  for (const d of [...JAPAN_MAIN_ISLANDS, ...JAPAN_OKINAWA_ISLANDS]) {
    assert.match(d, /^M[\d.,L-]+Z$/, 'Island path must be a valid closed polyline')
  }
  assert.equal(FULL_VIEWBOX.length, 4)
  assert.equal(COMPACT_VIEWBOX.length, 4)
  assert.ok(SHINKANSEN_CORRIDORS.some((c) => c.id === 'tokaido' && c.hero && c.reverseD))
  assert.ok(FUTURE_CITIES.length >= 5)
})

test('Every registered station maps cleanly to a unique Japan map city hub with metadata', () => {
  const hubIds = new Set(CITY_HUBS.map((h) => h.id))
  assert.equal(hubIds.size, CITY_HUBS.length)
  for (const station of stations) {
    assert.ok(hubIds.has(station.cityId), `Station ${station.id} references unknown city ${station.cityId}`)
    assert.ok(station.japanese.trim(), `Station ${station.id} missing Japanese name`)
    assert.ok(station.area['zh-CN'].trim() && station.area.en.trim(), `Station ${station.id} missing area`)
    assert.match(station.accent, /^#[0-9a-fA-F]{6}$/, `Station ${station.id} accent must be hex color`)
    const hub = cityById(station.cityId)
    assert.equal(hub.id, station.cityId)
    assert.ok(hub.jp && hub.name.en && hub.region['zh-CN'] && hub.region.en)
  }
})

test('The two menus offer all regions, never counts of available or planned stations', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  assert.equal(zh.allRegions, '所有地区')
  assert.equal(en.allRegions, 'All Regions')
  for (const key of ['openStationsCount', 'cityOpenSummary', 'cityMixedSummary']) {
    assert.equal(key in zh, false)
  }
  for (const key of [
    'resetMap',
    'japanMapLabel',
    'filterCities',
    'closePopover',
    'enterStation',
    'zoomIn',
    'zoomOut',
  ]) {
    assert.ok(zh[key].trim(), `zh missing ${key}`)
    assert.ok(en[key].trim(), `en missing ${key}`)
  }
})
