import assert from 'node:assert/strict'
import test from 'node:test'
import { en } from '../../src/i18n/en.ts'
import { zh } from '../../src/i18n/zh-CN.ts'
import { CITY_HUBS, cityById } from '../../src/menu/japanMapData.ts'
import { PLANNED_STOPS, plannedStopForCity } from '../../src/menu/guideStations.ts'
import { CITIES } from '../../src/menu/cityGuides.ts'
import { stations } from '../../src/stations/registry.ts'

test('Detailed map coverage and station availability are independent', () => {
  assert.equal(CITIES.length, 60)
  assert.deepEqual(CITY_HUBS.map(hub => hub.id).sort(), [...new Set(stations.map(s => s.cityId))].sort())
  for (const city of CITIES) {
    assert.ok(city.jp && city.en && city.x > 0 && city.y > 0)
    assert.equal(cityById(city.id), city)
  }
  assert.equal(cityById('naha').jp, '那覇')
  assert.equal(cityById('kyoto').en, 'Kyoto')
  const hubSet = new Set(CITY_HUBS.map(h => h.id))
  const nonHubCities = CITIES.filter(c => !hubSet.has(c.id))
  assert.equal(PLANNED_STOPS.length, nonHubCities.length)
  for (const city of nonHubCities) {
    const stop = plannedStopForCity(city.id)
    assert.ok(stop, `Missing planned core station for ${city.id}`)
    assert.equal(stop.status, 'planned')
    assert.ok(stop.name['zh-CN'] && stop.name.en && stop.japanese && stop.area['zh-CN'] && stop.area.en)
  }
  assert.equal(plannedStopForCity('fukuoka')?.japanese, '博多駅')
  assert.equal(plannedStopForCity('kyoto')?.japanese, '京都駅')
})
test('Every registered station maps cleanly to a unique Japan map city hub with metadata', () => {
  const hubIds = new Set(CITY_HUBS.map((h) => h.id))
  assert.equal(hubIds.size, CITY_HUBS.length)
  for (const hub of CITY_HUBS) {
    const core = stations.find((s) => s.id === hub.coreStationId)
    assert.ok(core, `Hub ${hub.id} references unknown coreStationId ${hub.coreStationId}`)
    assert.equal(core.cityId, hub.id, `Hub ${hub.id} core station must belong to the same city`)
  }
  assert.equal(CITY_HUBS.find((h) => h.id === 'tokyo')?.coreStationId, 'tokyo')
  assert.equal(CITY_HUBS.find((h) => h.id === 'osaka')?.coreStationId, 'osaka')
  for (const station of stations) {
    assert.ok(hubIds.has(station.cityId), `Station ${station.id} references unknown city ${station.cityId}`)
    assert.ok(station.japanese.trim(), `Station ${station.id} missing Japanese name`)
    assert.ok(station.area['zh-CN'].trim() && station.area.en.trim(), `Station ${station.id} missing area`)
    assert.match(station.accent, /^#[0-9a-fA-F]{6}$/, `Station ${station.id} accent must be hex color`)
    const hub = CITY_HUBS.find(h => h.id === station.cityId)
    assert.ok(hub.region['zh-CN'] && hub.region.en)
    assert.ok(cityById(hub.id).jp)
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
    'openMenu',
    'closeMenu',
    'planned',
    'closePopover',
    'enterStation',
    'cancelLoad',
    'zoomIn',
    'zoomOut',
  ]) {
    assert.ok(zh[key].trim(), `zh missing ${key}`)
    assert.ok(en[key].trim(), `en missing ${key}`)
  }
})
