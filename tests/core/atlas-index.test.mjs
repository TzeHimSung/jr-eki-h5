import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { atlasVisibility, buildSpatialIndex, querySpatialIndex } from '../../src/menu/atlas.ts'
import { cityById } from '../../src/menu/japanMapData.ts'
import { camera, cityView, frame, wholeCountry } from '../../src/menu/mapCamera.ts'

const overview = JSON.parse(
  gunzipSync(readFileSync(new URL('../../public/shared/maps/atlas/overview.bin', import.meta.url))),
)

test('Spatial index returns the exact same places and refs in original priority order as linear scan', () => {
  const placesIndex = buildSpatialIndex(overview.places)
  const refsIndex = buildSpatialIndex(overview.refs)
  const desktop = { width: 1920, height: 1080 }
  const wide4k = { width: 3840, height: 2160 }

  const views = [
    frame(camera(), desktop),
    frame(wholeCountry(desktop), desktop),
    frame({ ...cityById('tokyo'), zoom: 8 }, desktop),
    frame({ ...cityById('tokyo'), zoom: 22 }, wide4k),
    frame({ ...cityById('osaka'), zoom: 12 }, desktop),
    frame({ ...cityById('kyoto'), zoom: 28 }, desktop),
    frame({ ...cityById('sapporo'), zoom: 10 }, desktop),
    frame({ ...cityById('naha'), zoom: 18 }, desktop),
    frame(cityView(cityById('fukuoka'), desktop), desktop),
  ]

  for (const f of views) {
    const inside = ([x, y]) => x >= f.x && y >= f.y && x <= f.x + f.width && y <= f.y + f.height
    const expectedPlaces = overview.places.filter(inside)
    const indexedPlaces = querySpatialIndex(placesIndex, f)
    assert.deepEqual(indexedPlaces, expectedPlaces)

    const onlyCities = p => p[4] === 'city'
    assert.deepEqual(
      querySpatialIndex(placesIndex, f, onlyCities),
      overview.places.filter(p => inside(p) && onlyCities(p)),
    )

    const expectedRefs = overview.refs.filter(inside)
    const indexedRefs = querySpatialIndex(refsIndex, f)
    assert.deepEqual(indexedRefs, expectedRefs)
  }
})

test('Atlas layer visibility culls invisible detail/regional layers only when fully covered', () => {
  // National landing view: only national layer is active.
  const national = atlasVisibility(1, false, false)
  assert.equal(national.drawNational, true)
  assert.equal(national.drawRegional, false)
  assert.equal(national.drawDetail, false)
  assert.equal(national.drawRoads, false)
  assert.equal(national.drawBlocks, false)

  // Mid cross-fade from national to regional keeps both visible.
  const fadeRegion = atlasVisibility(2.1, false, true)
  assert.equal(fadeRegion.drawNational, true)
  assert.equal(fadeRegion.drawRegional, true)
  assert.ok(fadeRegion.region > 0 && fadeRegion.region < 1)

  // Fully opaque regional view skips covered national paths, unless regional is not ready yet.
  const regionalReady = atlasVisibility(8, false, true)
  assert.equal(regionalReady.drawNational, false)
  assert.equal(regionalReady.drawRegional, true)
  assert.equal(regionalReady.drawDetail, false)

  const regionalLoading = atlasVisibility(8, false, false)
  assert.equal(regionalLoading.drawNational, true, 'Keep national visible while overview.bin loads')
  assert.equal(regionalLoading.drawRegional, true)

  // Detail zoom below road/block thresholds skips hidden road/park/block layers.
  const detailEarly = atlasVisibility(25, true, true)
  assert.equal(detailEarly.drawRegional, true, 'Keep regional underneath while detail fades in')
  assert.equal(detailEarly.drawDetail, true)
  assert.equal(detailEarly.drawRoads, false)
  assert.equal(detailEarly.drawBlocks, false)

  // Full detail at zoom 45 skips covered regional/national layers and still culls blocks (<= 65).
  const detailMid = atlasVisibility(45, true, true)
  assert.equal(detailMid.opaqueDetail, true)
  assert.equal(detailMid.drawNational, false)
  assert.equal(detailMid.drawRegional, false)
  assert.equal(detailMid.drawDetail, true)
  assert.equal(detailMid.drawRoads, true)
  assert.equal(detailMid.drawBlocks, false)

  // While any visible tile is still loading/fading, regional stays visible underneath.
  const detailLoading = atlasVisibility(45, false, true)
  assert.equal(detailLoading.opaqueDetail, false)
  assert.equal(detailLoading.drawRegional, true)
  assert.equal(detailLoading.drawDetail, true)

  // City street zoom enables blocks once zoom > 65.
  const cityStreet = atlasVisibility(201, true, true)
  assert.equal(cityStreet.opaqueDetail, true)
  assert.equal(cityStreet.drawRoads, true)
  assert.equal(cityStreet.drawBlocks, true)
  assert.equal(cityStreet.blocks, 1)
})
