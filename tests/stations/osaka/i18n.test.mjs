import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { dictionaries, getLocale, onLocaleChange, setLocale, t } from '../../../src/i18n/index.ts'
import { stations } from '../../../src/stations/registry.ts'
import { places, mapLabels, miniLabels } from '../../../src/stations/osaka/world.ts'

test('Both languages cover the same messages, parameters and HTML attributes', () => {
  const zh = dictionaries['zh-CN']
  const en = dictionaries.en
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  const params = (value) => (value.match(/\{\w+\}/g) ?? []).sort()
  for (const key in zh) {
    assert.ok(zh[key].trim() && en[key].trim(), key)
    assert.deepEqual(params(en[key]), params(zh[key]), key)
  }
  for (const file of ['../../../index.html', '../../../src/core/game.html']) {
    const html = readFileSync(new URL(file, import.meta.url), 'utf8')
    for (const [, key] of html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g))
      assert.ok(Object.hasOwn(zh, key), key)
  }
})

test('Language updates are immediate, ignore invalid values and stop on leaving a station', () => {
  const visit = new AbortController()
  const messages = []
  assert.equal(getLocale(), 'zh-CN')
  onLocaleChange(() => messages.push(t('arrived', { place: 'LUCUA' })), visit.signal)
  setLocale('en')
  setLocale('en')
  setLocale('invalid')
  assert.equal(getLocale(), 'en')
  visit.abort()
  setLocale('zh-CN')
  assert.deepEqual(messages, ['已到达 LUCUA', 'You’ve arrived at LUCUA'])
  assert.equal(t('direction', { place: 'LUCUA', floor: '2F', distance: 21 }), 'LUCUA · 2F   21 m')
})

test('Station names, map labels and all destinations have both translations and stable IDs', () => {
  const ids = new Set(places.map((p) => p.id))
  assert.ok(places.length >= 24 + 15)
  for (const id of ['umekitaGate', 'bridgeGate', 'tokiPlaza', 'whity', 'kitashinchi'])
    assert.ok(ids.has(id), id)
  assert.equal(ids.size, places.length)
  assert.equal(mapLabels.length, 4)
  for (const id of miniLabels) assert.ok(ids.has(id), id)
  for (const lang of Object.keys(dictionaries)) {
    for (const station of stations) assert.ok(station.name[lang].trim(), station.id)
    for (const [name] of mapLabels) assert.ok(name[lang].trim())
    for (const p of places) {
      assert.ok(p.name[lang].trim() && p.info[lang].trim() && p.jp.trim(), p.id)
      assert.doesNotMatch(p.name.en + p.info.en, /\p{Script=Han}/u, p.id)
    }
  }
})
