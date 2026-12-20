import assert from 'node:assert/strict'
import test from 'node:test'
import { renderSize } from '../../src/core/resolution.ts'

test('Auto follows the window in physical pixels and caps it at QHD', () => {
  for (const [w, h, dpr, width, height] of [
    [1280, 720, 1, 1280, 720],
    [1280, 720, 2, 2560, 1440],
    [1920, 1080, 1.25, 2400, 1350],
    [2560, 1440, 1, 2560, 1440],
    [3840, 2160, 1, 2560, 1440],
    [2160, 3840, 1, 1440, 2560],
    [3440, 1440, 1, 2560, 1072],
  ])
    assert.deepEqual(renderSize(w, h, dpr), { width, height })
})

test('Presets ignore desktop scaling and retain the viewport aspect ratio', () => {
  for (const h of [720, 1080, 1440, 2160]) {
    assert.deepEqual(renderSize(1600, 900, 2, h + 'p'), { width: (h * 16) / 9, height: h })
    const size = renderSize(3440, 1440, 1, h + 'p')
    assert.ok(Math.abs(size.width / size.height - 3440 / 1440) < 0.003)
    assert.ok(Math.abs(size.width * size.height - (h * h * 16) / 9) < 4000)
  }
})
