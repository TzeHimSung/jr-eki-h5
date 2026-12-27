import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { renderPlan, jitter, fsrBands, fsrSharpness } from '../../src/core/renderPlan.ts'
import { projectedMip } from '../../src/core/runtime/textureDensity.ts'

test('only explicit upscaling renders below the requested pixel budget', () => {
  const size = { width: 3840, height: 2160 }
  for (const mode of [undefined, 'gl', 'native', 'dlss', 'xess', 'unknown']) {
    const plan = renderPlan(size, mode, true)
    assert.equal(plan.width, size.width)
    assert.equal(plan.height, size.height)
    assert.equal(plan.temporal, false)
    assert.equal(plan.gpu, mode === 'native')
  }
  assert.deepEqual(renderPlan(size, 'quality', true), {
    width: 2560, height: 1440, temporal: true, gpu: true,
  })
  assert.deepEqual(renderPlan(size, 'quality', false), {
    ...size, temporal: false, gpu: false,
  })
  assert.deepEqual(renderPlan(size, 'fsr', true), {
    width: 2560, height: 1440, temporal: false, gpu: true,
  })
  assert.deepEqual(renderPlan(size, 'fsr', false), { ...size, temporal: false, gpu: false })
  assert.equal(renderPlan({width: 1, height: 1}, 'quality', true).width, 1)
})

test('FSR 1 presets only scale the spatial input and leave temporal and native output alone', () => {
  for (const [fsrQuality, width, height] of [
    ['ultra', 2954, 1662],
    ['quality', 2560, 1440],
    ['balanced', 2259, 1271],
    ['performance', 1920, 1080],
  ]) {
    const size = { width: 3840, height: 2160, fsrQuality }
    assert.deepEqual(renderPlan(size, 'fsr', true), { width, height, temporal: false, gpu: true })
    assert.deepEqual(renderPlan(size, 'fsr', false), { width: 3840, height: 2160, temporal: false, gpu: false })
    assert.deepEqual(renderPlan(size, 'native', true), { width: 3840, height: 2160, temporal: false, gpu: true })
    assert.deepEqual(renderPlan(size, 'quality', true), { width: 2560, height: 1440, temporal: true, gpu: true })
    assert.equal(renderPlan({ width: 1, height: 1, fsrQuality }, 'fsr', true).width, 1)
  }
})

test('missing or stale FSR 1 options retain the original 1.5x input and RCAS strength', () => {
  for (const fsrQuality of [undefined, 'fast', '__proto__', 'toString', null, ['ultra']]) {
    assert.deepEqual(renderPlan({ width: 1440, height: 2560, fsrQuality }, 'fsr', true), {
      width: 960, height: 1707, temporal: false, gpu: true,
    })
  }
  for (const value of [undefined, '0.5', -1, 1.01, NaN, Infinity, null])
    assert.equal(fsrSharpness(value), 2 ** -0.6)
  for (const value of [0, 0.42, 1]) assert.equal(fsrSharpness(value), value)
})

test('subpixel offsets cycle, never cross a pixel and do not bias a stationary view', () => {
  const samples = Array.from({length: 16}, (_, i) => jitter(i))
  assert.equal(new Set(samples.map(String)).size, 16)
  for (const axis of [0, 1]) {
    assert.ok(samples.every(j => Math.abs(j[axis]) <= 0.5))
    assert.ok(Math.abs(samples.reduce((s,j) => s + j[axis], 0)) < 1e-5)
  }
  assert.deepEqual(jitter(16), jitter(0))
})

test('the closest user of a sign determines its density, with full detail on approach', () => {
  const eye = new T.Vector3()
  const near = new T.Sphere(new T.Vector3(0,0,-6), 1)
  const far = new T.Sphere(new T.Vector3(0,0,-80), 1)
  assert.equal(projectedMip([far], eye, 2048, 1024, 0), 2)
  assert.equal(projectedMip([far,near], eye, 2048, 1024, 2), 0)
  assert.equal(projectedMip([], eye, 2048, 1024, 0), 0)
  assert.equal(projectedMip([near], eye, 8500, 1024, 2), 0)
})

test('FSR output bands fit the same scratch texture and include both RCAS neighbours', () => {
  for (const [w,h] of [[1,1],[1920,1080],[2560,1440],[3840,2160],[3477,2385],[1265,6571],[8192,3]]) {
    const { scratchHeight, bands } = fsrBands(w,h)
    if (w === 3840) assert.equal(scratchHeight, 272)
    if (w === 1920) assert.equal(scratchHeight, h)
    let y = 0
    for (const { top, origin, rows } of bands) {
      assert.equal(top, y)
      assert.ok(rows > 0)
      // Every row required by the five-tap cross is in this band. The top
      // and bottom output edges clamp to the original image.
      for (const at of [top, top + rows - 1]) {
        for (const dy of [-1,0,1]) {
          const sample = Math.max(0, Math.min(scratchHeight-1, at-origin+dy))
          assert.equal(Math.max(0, Math.min(h-1, origin+sample)), Math.max(0, Math.min(h-1, at+dy)))
        }
      }
      y += rows
    }
    assert.equal(y, h)
  }
})
