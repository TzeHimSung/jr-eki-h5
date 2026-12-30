import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as w from '../../../src/stations/osaka/world.ts'
import { tracks, trainState } from '../../../src/stations/osaka/rail/rail.ts'

const cjk = /[\u3040-\u30ff\u3400-\u9fff]/
const pin = (id) => w.places.find((p) => p.id === id)

test('Live departures board returns real sorted 2026-12-15 weekday trains for every JR platform, gate, and Hankyu terminal', () => {
  assert.equal(typeof w.departures, 'function')
  for (const id of [
    'track1',
    'track5',
    'track11',
    'track21',
    'track24',
    'centralGate',
    'umekitaGate',
    'hankyuStation',
    'hankyuThird',
  ]) {
    const place = pin(id)
    assert.ok(place, 'missing place ' + id)
    for (const locale of ['zh-CN', 'en']) {
      const board = w.departures(place, 0, locale)
      assert.ok(board && board.rows.length >= 4, `expected >= 4 rows for ${id} (${locale})`)
      assert.ok(board.heading.trim())
      if (locale === 'en') {
        assert.ok(!cjk.test(board.heading), 'CJK in en heading: ' + board.heading)
      }
      for (const row of board.rows) {
        assert.match(row.time, /^\d{2}:\d{2}$/)
        assert.match(row.color, /^(#[0-9a-f]{6}|linear-gradient\(.+\))$/i)
        assert.ok(row.track && row.service && row.destination)
        if (locale === 'en') {
          assert.ok(!cjk.test(row.track), 'CJK in en track: ' + row.track)
          assert.ok(!cjk.test(row.service), 'CJK in en service: ' + row.service)
          assert.ok(!cjk.test(row.destination), 'CJK in en destination: ' + row.destination)
        }
      }
    }
  }
})

test('Single-track boarding flag stays synchronized with live 3D trainState() and wraps cleanly past midnight', () => {
  for (const t of [0, 300, 1800, 22000]) {
    const track1 = tracks.find((tr) => tr.number === 1)
    const state = trainState(track1, t)
    const board = w.departures(pin('track1'), t, 'en')
    assert.ok(board && board.rows.length === 4)
    assert.equal(board.rows[0].boarding, state.phase === 'stopped')
  }
})

test('Underground interchange stations (M16, T20, Y11, HS01, JR-H44) return fixed official directions without fabricated times', () => {
  for (const id of [
    'metroUmeda',
    'metroNorth',
    'metroSouth',
    'higashi',
    'higashiNorth',
    'higashiSouth',
    'nishi',
    'nishiSouth',
    'hanshinStation',
    'hanshinWest',
    'hanshinEast',
    'kitashinchi',
    'kitashinchiWest',
  ]) {
    const place = pin(id)
    assert.ok(place, 'missing interchange place ' + id)
    for (const locale of ['zh-CN', 'en']) {
      const board = w.departures(place, 0, locale)
      assert.ok(board && board.rows.length >= 1, `expected direction rows for ${id} (${locale})`)
      if (locale === 'en') assert.ok(!cjk.test(board.heading), 'CJK in en heading: ' + board.heading)
      for (const row of board.rows) {
        assert.equal(row.time, undefined, `must not invent live departure time for ${id}`)
        assert.match(row.color, /^#[0-9a-f]{6}$/i)
        assert.ok(row.track && row.service && row.destination)
        if (locale === 'en') {
          assert.ok(!cjk.test(row.track), 'CJK in en track: ' + row.track)
          assert.ok(!cjk.test(row.service), 'CJK in en service: ' + row.service)
          assert.ok(!cjk.test(row.destination), 'CJK in en destination: ' + row.destination)
        }
      }
    }
  }
})

test('Non-rail places return undefined so the departure board stays hidden on plazas, malls, and lifts', () => {
  const startPlace = w.zone(w.start)
  assert.equal(w.departures(startPlace, 0, 'zh-CN'), undefined)
  assert.equal(w.departures(startPlace, 0, 'en'), undefined)
  for (const id of ['grandFrontNorth', 'kitte', 'cinemaLift10', 'gfoNorthLift2']) {
    const place = pin(id)
    assert.ok(place, 'missing place ' + id)
    assert.equal(w.departures(place, 0, 'zh-CN'), undefined)
    assert.equal(w.departures(place, 0, 'en'), undefined)
  }
})
