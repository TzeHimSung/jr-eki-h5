import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {
  fsrHandoffLayout,
  fsrJitter,
  fsrJitterPhaseCount,
  fsrMipBias,
  fsrQuality,
  fsrSharpness,
  normalizePresentation,
  renderPlan,
} from '../../src/core/renderPlan.ts'
import { projectedMip } from '../../src/core/runtime/textureDensity.ts'

test('only FSR 3.1 upscaling scales below the requested pixel budget; legacy quality migrates to fsr', () => {
  const size = { width: 3840, height: 2160 }
  for (const mode of [undefined, 'gl', 'scene', 'native', 'dlss', 'xess', 'unknown']) {
    const plan = renderPlan(size, mode, true)
    assert.equal(plan.width, size.width)
    assert.equal(plan.height, size.height)
    assert.equal(plan.fsr, false)
    assert.equal(plan.gpu, mode === 'native' || mode === 'scene')
  }
  assert.equal(normalizePresentation('scene'), 'scene')
  assert.deepEqual(renderPlan(size, 'scene', false), { ...size, fsr: false, gpu: false, ratio: 1 })
  assert.equal(normalizePresentation('quality'), 'fsr')
  assert.equal(normalizePresentation('fsr'), 'fsr')
  assert.equal(normalizePresentation('native'), 'native')
  assert.equal(normalizePresentation('gl'), 'gl')
  assert.equal(normalizePresentation('unknown'), 'gl')

  assert.deepEqual(renderPlan(size, 'quality', true), {
    width: 2560,
    height: 1440,
    fsr: true,
    gpu: true,
    ratio: 1.5,
  })
  assert.deepEqual(renderPlan(size, 'fsr', true), {
    width: 2560,
    height: 1440,
    fsr: true,
    gpu: true,
    ratio: 1.5,
  })
  assert.deepEqual(renderPlan(size, 'fsr', false), { ...size, fsr: false, gpu: false, ratio: 1 })
  assert.equal(renderPlan({ width: 1, height: 1 }, 'fsr', true).width, 1)
})

test('FSR 3.1 official 5 presets scale only FSR mode and leave native output untouched', () => {
  for (const [preset, width, height, ratio] of [
    ['native', 3840, 2160, 1.0],
    ['quality', 2560, 1440, 1.5],
    ['balanced', 2259, 1271, 1.7],
    ['performance', 1920, 1080, 2.0],
    ['ultraPerformance', 1280, 720, 3.0],
  ]) {
    const size = { width: 3840, height: 2160, fsrQuality: preset }
    assert.deepEqual(renderPlan(size, 'fsr', true), { width, height, fsr: true, gpu: true, ratio })
    assert.deepEqual(renderPlan(size, 'fsr', false), { width: 3840, height: 2160, fsr: false, gpu: false, ratio: 1 })
    assert.deepEqual(renderPlan(size, 'native', true), { width: 3840, height: 2160, fsr: false, gpu: true, ratio: 1 })
    assert.equal(renderPlan({ width: 1, height: 1, fsrQuality: preset }, 'fsr', true).width, 1)
  }
})

test('missing, legacy FSR 1 ultra, or stale presets fall back cleanly to quality (1.5x) and default RCAS', () => {
  for (const preset of [undefined, 'ultra', 'fast', '__proto__', 'toString', null, ['native']]) {
    assert.equal(fsrQuality(preset), 'quality')
    assert.deepEqual(renderPlan({ width: 1440, height: 2560, fsrQuality: preset }, 'fsr', true), {
      width: 960,
      height: 1707,
      fsr: true,
      gpu: true,
      ratio: 1.5,
    })
  }
  for (const value of [undefined, '0.5', -1, 1.01, NaN, Infinity, null])
    assert.equal(fsrSharpness(value), 2 ** -0.6)
  for (const value of [0, 0.42, 1]) assert.equal(fsrSharpness(value), value)
})

test('Halton(2, 3) jitter phase counts and offsets match AMD FSR 3.1 conventions', () => {
  assert.equal(fsrJitterPhaseCount(3840, 3840), 8)
  assert.equal(fsrJitterPhaseCount(2560, 3840), 18)
  assert.equal(fsrJitterPhaseCount(2259, 3840), 24)
  assert.equal(fsrJitterPhaseCount(1920, 3840), 32)
  assert.equal(fsrJitterPhaseCount(1280, 3840), 72)

  for (const phases of [8, 18, 32]) {
    const samples = Array.from({ length: phases }, (_, i) => fsrJitter(i, phases))
    assert.equal(new Set(samples.map((s) => s.map((v) => v.toFixed(6)).join(','))).size, phases)
    for (const axis of [0, 1]) {
      assert.ok(samples.every((j) => j[axis] >= -0.5 && j[axis] <= 0.5))
    }
    assert.deepEqual(fsrJitter(phases, phases), fsrJitter(0, phases))
  }

  assert.equal(fsrMipBias(3840, 3840), 0)
  assert.equal(fsrMipBias(1920, 3840), -2)
  assert.ok(Math.abs(fsrMipBias(2560, 3840) - (Math.log2(2560 / 3840) - 1)) < 1e-12)
})

test('3-tile opaque handoff layout adapts to landscape, portrait, and extreme maxTextureSize limits', () => {
  const fourKQuality = fsrHandoffLayout(2560, 1440, 8192)
  assert.equal(fourKQuality.kind, 'vertical')
  assert.deepEqual([fourKQuality.canvasWidth, fourKQuality.canvasHeight], [2560, 4320])

  const fourKNative = fsrHandoffLayout(3840, 2160, 8192)
  assert.equal(fourKNative.kind, 'vertical')
  assert.deepEqual([fourKNative.canvasWidth, fourKNative.canvasHeight], [3840, 6480])

  const portrait = fsrHandoffLayout(1440, 2560, 8192)
  assert.equal(portrait.kind, 'horizontal')
  assert.deepEqual([portrait.canvasWidth, portrait.canvasHeight], [4320, 2560])

  const extreme = fsrHandoffLayout(4096, 4096, 8192)
  assert.equal(extreme.kind, 'split')
  assert.deepEqual([extreme.canvasWidth, extreme.canvasHeight], [4096, 4096])
})

test('the closest user of a sign determines its density, with full detail on approach', () => {
  const eye = new T.Vector3()
  const near = new T.Sphere(new T.Vector3(0, 0, -6), 1)
  const far = new T.Sphere(new T.Vector3(0, 0, -80), 1)
  assert.equal(projectedMip([far], eye, 2048, 1024, 0), 2)
  assert.equal(projectedMip([far, near], eye, 2048, 1024, 2), 0)
  assert.equal(projectedMip([], eye, 2048, 1024, 0), 0)
  assert.equal(projectedMip([near], eye, 8500, 1024, 2), 0)
})
