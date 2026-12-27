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

test('Offline Earth data map exists as a crisp 2048x1024 RGB PNG with land, shelf and night-light channels', async () => {
  const path = fileURLToPath(new URL('../../public/shared/maps/earth.png', import.meta.url))
  assert.ok(existsSync(path), 'public/shared/maps/earth.png must exist offline')
  const meta = await sharp(path).metadata()
  assert.equal(meta.width, 2048)
  assert.equal(meta.height, 1024)
  assert.equal(meta.channels, 3)
  const stats = await sharp(path).stats()
  for (let ch = 0; ch < 3; ch++) {
    assert.ok(stats.channels[ch].max > 200, `Channel ${ch} should contain active signal`)
    assert.ok(stats.channels[ch].mean > 1, `Channel ${ch} should not be empty`)
  }
})

test('Earth startup trajectory frames the full spinning globe in space and lands squarely on Japan', () => {
  assert.ok(INTRO_DURATION_MS >= 2000 && INTRO_DURATION_MS <= 3200, 'Intro stays brisk and snappy')
  assert.ok(INTRO_SPIN_DEG >= 300, 'Earth performs a fast dramatic spin before locking onto Japan')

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
    const end = sampleEarthIntro(1, size)
    const { startDistance, endDistance } = earthDistanceBounds(size)

    // Full globe clearly visible in starry cosmos at start.
    assert.ok(start.globeSpan > 0.48 && start.globeSpan < 0.65, `Full globe span at ${size.width}x${size.height}`)
    assert.ok(Math.abs(start.distance - startDistance) < 1e-6)
    assert.equal(start.introOpacity, 1)
    assert.equal(start.hudOpacity, 0)
    assert.ok(start.tiltRad > 10 * DEG)

    // Fast west-to-east spin (decreasing camLonRad) slows down cleanly into landing.
    const earlySpeed = sampleEarthIntro(0, size).camLonRad - sampleEarthIntro(0.15, size).camLonRad
    const lateSpeed = sampleEarthIntro(0.7, size).camLonRad - sampleEarthIntro(0.85, size).camLonRad
    assert.ok(earlySpeed > lateSpeed * 4, 'Earth spins fast initially then decelerates smoothly onto Japan')
    assert.ok(start.camLonRad > mid.camLonRad && mid.camLonRad >= end.camLonRad)
    assert.ok(start.distance > mid.distance && mid.distance > end.distance)

    // Exact landing on Japan camera() center with level north-up orientation and transparent handoff.
    assert.ok(Math.abs(end.camLonRad - TARGET_LON_DEG * DEG) < 1e-9)
    assert.ok(Math.abs(end.camLatRad - TARGET_LAT_DEG * DEG) < 1e-9)
    assert.ok(Math.abs(end.distance - endDistance) < 1e-6)
    assert.equal(end.tiltRad, 0)
    assert.equal(end.introOpacity, 0)
    assert.equal(end.hudOpacity, 1)
  }
})
