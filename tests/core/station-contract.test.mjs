import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { stations } from '../../src/stations/registry.ts'
import { osakaManifest } from '../../src/stations/osaka/manifest.ts'
import { shinjukuManifest } from '../../src/stations/shinjuku/manifest.ts'
import { tokyoManifest } from '../../src/stations/tokyo/manifest.ts'
import { loadStationTools } from '../../tools/stations.mjs'

const ROOT = resolve(new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))

const manifests = {
  osaka: osakaManifest,
  shinjuku: shinjukuManifest,
  tokyo: tokyoManifest,
}

const BLUEPRINT_FILES = [
  'index.ts',
  'manifest.ts',
  'layout.ts',
  'places.ts',
  'world.ts',
  'scene.ts',
  'runtime.ts',
  'tools.ts',
  'workers/device.worker.ts',
]

test('Registry exposes osaka and tokyo as enabled and keeps shinjuku disabled without load hook', () => {
  const byId = new Map(stations.map((s) => [s.id, s]))
  assert.deepEqual([...byId.keys()].sort(), ['osaka', 'shinjuku', 'tokyo'])

  for (const id of ['osaka', 'tokyo']) {
    const entry = byId.get(id)
    assert.equal(entry.enabled, true, `${id} must be enabled`)
    assert.equal(typeof entry.load, 'function', `${id} must expose a lazy load() chunk`)
    assert.ok(entry.backdrop?.image.startsWith(`./stations/${id}/`), `${id} backdrop must be station-scoped`)
  }

  const shinjuku = byId.get('shinjuku')
  assert.equal(shinjuku.enabled, false, 'shinjuku must stay disabled until implemented')
  assert.equal(shinjuku.load, undefined, 'shinjuku must not attach a load() chunk while disabled')
})

test('Every registered station conforms to the standard folder blueprint and manifest contract', () => {
  for (const entry of stations) {
    const dir = resolve(ROOT, 'src/stations', entry.id)
    for (const rel of BLUEPRINT_FILES) {
      assert.ok(existsSync(resolve(dir, rel)), `Missing ${entry.id}/${rel}`)
    }
    const manifest = manifests[entry.id]
    assert.ok(manifest, `Missing manifest for ${entry.id}`)
    assert.equal(manifest.id, entry.id)
    assert.equal(manifest.name['zh-CN'], entry.name['zh-CN'])
    assert.equal(manifest.name.en, entry.name.en)
    assert.ok(manifest.japanese.trim())
    assert.ok(manifest.region['zh-CN'].trim() && manifest.region.en.trim())
    assert.ok(manifest.mapTitle['zh-CN'].trim() && manifest.mapTitle.en.trim())
    assert.ok(manifest.home['zh-CN'].trim() && manifest.home.en.trim())
    assert.equal(manifest.assets.base, `stations/${entry.id}/`)
    assert.equal(manifest.assets.navFull, `stations/${entry.id}/station.nav`)
    assert.equal(manifest.assets.navPublic, `stations/${entry.id}/public.nav`)
    assert.ok(manifest.audio.announcement.includes(manifest.japanese))
  }

  assert.match(osakaManifest.audio.platformAnnouncement(1, '大阪環状線'), /1番のりば/)
  assert.match(tokyoManifest.audio.platformAnnouncement(5, '山手線'), /5番線/)
  assert.match(shinjukuManifest.audio.platformAnnouncement(14, '山手線'), /14番線/)
})

test('Multi-station CLI resolver loads every registered station adapter cleanly', async () => {
  for (const entry of stations) {
    const adapter = await loadStationTools(entry.id)
    assert.equal(adapter.id, entry.id)
    assert.equal(adapter.assetsDir, `public/stations/${entry.id}`)
    assert.ok(Array.isArray(adapter.world.levels) && adapter.world.levels.length > 0)
    assert.ok(Array.isArray(adapter.world.solidLevels))
    assert.equal(typeof adapter.bake, 'function')
    assert.equal(typeof adapter.buildOfflineScene, 'function')
  }
})

test('Shared, Osaka, and Tokyo public asset directories contain required runtime files', () => {
  for (const rel of [
    'public/CREDITS.txt',
    'public/shared/mark.svg',
    'public/shared/models/fixtures.glb',
    'public/shared/models/shrubs.glb',
    'public/shared/surfaces/stone-diff.ktx2',
    'public/shared/surfaces/concrete-diff.ktx2',
    'public/shared/surfaces/road-diff.ktx2',
    'public/shared/surfaces/steel-diff.ktx2',
    'public/stations/osaka/backdrop.jpg',
    'public/stations/osaka/station.nav',
    'public/stations/osaka/public.nav',
    'public/stations/osaka/street.json',
    'public/stations/osaka/walkways.json',
    'public/stations/osaka/city.json',
    'public/stations/osaka/far.json',
    'public/stations/tokyo/backdrop.jpg',
    'public/stations/tokyo/station.nav',
    'public/stations/tokyo/public.nav',
  ]) {
    assert.ok(existsSync(resolve(ROOT, rel)), `Missing required asset ${rel}`)
  }
})
