import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {
  earthDistanceBounds,
  INTRO_DURATION_MS,
  INTRO_SPIN_DEG,
  sampleEarthIntro,
  TARGET_LAT_DEG,
  TARGET_LON_DEG,
} from '../../src/menu/earthCamera.ts'

const DEG = Math.PI / 180

test('Offline Earth data map exists as a crisp 2048x1024 RGB PNG with land, shelf and depth channels', async () => {
  const path = fileURLToPath(new URL('../../public/shared/maps/earth.png', import.meta.url))
  assert.ok(existsSync(path), 'public/shared/maps/earth.png must exist offline')
  const meta = await sharp(path).metadata()
  assert.equal(meta.width, 2048)
  assert.equal(meta.height, 1024)
  assert.equal(meta.channels, 3)
  const stats = await sharp(path).stats()
  for (let ch = 0; ch < 3; ch++) {
    assert.ok(stats.channels[ch].max > 200, `Channel ${ch} should contain active signal`)
    assert.ok(stats.channels[ch].mean > 10, `Channel ${ch} should not be empty`)
  }
})

test('Earth startup trajectory locks alignment, flatness and palette BEFORE any cross-fade or backdrop reveal begins', () => {
  assert.ok(INTRO_DURATION_MS >= 2400 && INTRO_DURATION_MS <= 3200, 'Intro stays brisk and silky')
  assert.ok(INTRO_SPIN_DEG >= 260, 'Earth performs a fast dramatic spin before locking onto Japan')

  const viewports = [
    { width: 1920, height: 1080 },
    { width: 3840, height: 2160 },
    { width: 3440, height: 1440 },
    { width: 320, height: 720 },
    { width: 667, height: 320 },
  ]

  for (const size of viewports) {
    const start = sampleEarthIntro(0, size)
    const mid = sampleEarthIntro(0.5, size)
    const preHandoff = sampleEarthIntro(0.845, size)
    const end = sampleEarthIntro(1, size)
    const { startDistance, endDistance } = earthDistanceBounds(size)

    // Start: complete Earth floating in deep starry space, backdrop and HUD hidden.
    assert.ok(start.globeSpan > 0.48 && start.globeSpan < 0.65, `Full globe span at ${size.width}x${size.height}`)
    assert.ok(Math.abs(start.distance - startDistance) < 1e-6)
    assert.equal(start.introOpacity, 1)
    assert.equal(start.backdropOpacity, 0)
    assert.equal(start.hudOpacity, 0)
    assert.equal(start.flatness, 0)
    assert.equal(start.atlasMatch, 0)
    assert.equal(start.nonJapanFade, 1)
    assert.ok(start.tiltRad > 10 * DEG)

    // Fast west-to-east spin decelerating smoothly onto Japan.
    const earlySpeed = sampleEarthIntro(0, size).camLonRad - sampleEarthIntro(0.15, size).camLonRad
    const lateSpeed = sampleEarthIntro(0.62, size).camLonRad - sampleEarthIntro(0.77, size).camLonRad
    assert.ok(earlySpeed > lateSpeed * 4, 'Earth spins fast initially then decelerates smoothly onto Japan')
    assert.ok(start.camLonRad > mid.camLonRad && mid.camLonRad >= end.camLonRad)
    assert.ok(start.distance > mid.distance && mid.distance > end.distance)

    // Critical anti-ghosting invariant: BEFORE introOpacity drops or backdrop appears (u = 0.845),
    // spin, tilt, zoom, curvature flattening, cloud clearing, neighbouring-continent fade, and
    // atlas palette convergence must ALL be 100% locked.
    assert.equal(preHandoff.introOpacity, 1, 'Globe stays fully opaque until 100% aligned')
    assert.equal(preHandoff.backdropOpacity, 0, 'Station backdrop never bleeds through the globe')
    assert.equal(preHandoff.hudOpacity, 0, 'HUD stays hidden until lock-on')
    assert.ok(Math.abs(preHandoff.camLonRad - TARGET_LON_DEG * DEG) < 1e-9, 'Spin locked before cross-fade')
    assert.ok(Math.abs(preHandoff.camLatRad - TARGET_LAT_DEG * DEG) < 1e-9, 'Lat locked before cross-fade')
    assert.equal(preHandoff.tiltRad, 0, 'Axial tilt levelled before cross-fade')
    assert.ok(Math.abs(preHandoff.zoomRatio - 1) < 1e-6, 'Zoom ratio locked to 1.0 before cross-fade')
    assert.equal(preHandoff.flatness, 1, 'Sphere-to-flat morph complete before cross-fade')
    assert.equal(preHandoff.cloudOpacity, 0, 'Clouds completely cleared before cross-fade')
    assert.equal(preHandoff.nonJapanFade, 0, 'Neighbouring continents recessed before cross-fade')
    assert.equal(preHandoff.atlasMatch, 1, 'Atlas colors converged before cross-fade')

    // End: transparent handoff complete, backdrop and HUD fully revealed.
    assert.ok(Math.abs(end.distance - endDistance) < 1e-6)
    assert.equal(end.introOpacity, 0)
    assert.equal(end.backdropOpacity, 1)
    assert.equal(end.hudOpacity, 1)
  }
})
