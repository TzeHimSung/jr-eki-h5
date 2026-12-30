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

function mockStorage(t, storage) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
}

test('FSR 3.1 settings persist per effects mode without quantizing untouched sharpness', async (t) => {
  const saved = new Map([['jr-eki.effects', 'fast']])
  mockStorage(t, {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  })
  const { fsrPreferences } = await import('../../src/core/resolution.ts?preferences')
  const original = { fsrQuality: 'quality', fsrSharpness: 2 ** -0.6 }
  assert.deepEqual(fsrPreferences(false), original)
  assert.deepEqual(fsrPreferences(true), original)
  assert.equal(saved.size, 1)
  const full = { ...original, fsrQuality: 'native' }
  const fast = { fsrQuality: 'performance', fsrSharpness: 0 }
  assert.deepEqual(fsrPreferences(false, { fsrQuality: 'native' }), full)
  fsrPreferences(true, { fsrQuality: 'performance' })
  assert.deepEqual(fsrPreferences(true, { fsrSharpness: 0 }), fast)
  assert.deepEqual(fsrPreferences(false), full)
  const reloaded = await import('../../src/core/resolution.ts?reload')
  assert.deepEqual(reloaded.fsrPreferences(true), fast)
  assert.deepEqual(reloaded.fsrPreferences(false), full)
  assert.equal(saved.get('jr-eki.effects'), 'fast')
})

test('FSR preferences discard corrupt or legacy ultra data and work if storage is blocked', async (t) => {
  mockStorage(t, {
    getItem(key) {
      if (key === 'jr-eki.fsr.full') return JSON.stringify({ fsrQuality: 'ultra', fsrSharpness: 0.8 })
      if (key === 'jr-eki.fsr.fast') return JSON.stringify({ fsrQuality: 'balanced', fsrSharpness: 99 })
      return null
    },
    setItem() {
      throw new Error('Storage denied')
    },
  })
  const { fsrPreferences } = await import('../../src/core/resolution.ts?corrupt')
  assert.deepEqual(fsrPreferences(false), { fsrQuality: 'quality', fsrSharpness: 0.8 })
  assert.deepEqual(fsrPreferences(true), { fsrQuality: 'balanced', fsrSharpness: 2 ** -0.6 })
  fsrPreferences(false, { fsrQuality: 'stale', fsrSharpness: 1 })
  fsrPreferences(true, { fsrQuality: 'ultraPerformance', fsrSharpness: 0.32 })
  assert.deepEqual(fsrPreferences(false), { fsrQuality: 'quality', fsrSharpness: 1 })
  assert.deepEqual(fsrPreferences(true), { fsrQuality: 'ultraPerformance', fsrSharpness: 0.32 })
})

test('presentationControl migrates retired quality storage to fsr', async (t) => {
  const saved = new Map([['jr-eki.presentation', 'quality']])
  mockStorage(t, {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  })
  const select = Object.assign(new EventTarget(), {
    value: 'gl',
    options: [{ value: 'gl' }, { value: 'native' }, { value: 'fsr' }],
  })
  const mod = await import('../../src/core/resolution.ts?migrate')
  mod.presentationControl(select)
  assert.equal(select.value, 'fsr')
  assert.equal(mod.presentation, 'fsr')
  select.value = 'native'
  select.dispatchEvent(new Event('change'))
  assert.equal(mod.presentation, 'native')
  assert.equal(saved.get('jr-eki.presentation'), 'native')
})

test('FSR controls redraw on input, switch profiles and stop at fallback or visit end', async (t) => {
  mockStorage(t, {
    getItem() {
      throw new Error('Storage denied')
    },
    setItem() {
      throw new Error('Storage denied')
    },
  })
  const { fsrControls } = await import('../../src/core/resolution.ts?controls')
  const select = new EventTarget()
  const input = new EventTarget()
  input.setAttribute = (name, value) => {
    input[name] = value
  }
  const output = {}
  const group = { hidden: true, querySelector: (tag) => ({ select, input, output })[tag] }
  const visit = new AbortController()
  const display = { fast: false, presentation: 'fsr' }
  let redraws = 0
  const sync = fsrControls(group, display, visit.signal, () => redraws++)
  sync()
  assert.equal(select.value, 'quality')
  assert.equal(input.valueAsNumber, 66)
  assert.equal(display.fsrSharpness, 2 ** -0.6)
  input.valueAsNumber = 10
  input.dispatchEvent(new Event('input'))
  assert.equal(redraws, 0)
  group.hidden = false
  select.value = 'balanced'
  select.dispatchEvent(new Event('change'))
  assert.equal(display.fsrQuality, 'balanced')
  assert.equal(display.fsrSharpness, 2 ** -0.6)
  input.valueAsNumber = 27
  input.dispatchEvent(new Event('input'))
  assert.equal(display.fsrSharpness, 0.27)
  assert.equal(output.value, '27%')
  assert.equal(input['aria-valuetext'], '27%')
  assert.equal(redraws, 2)
  display.fast = true
  sync()
  assert.equal(select.value, 'quality')
  assert.equal(output.value, '66%')
  display.fast = false
  sync()
  assert.equal(select.value, 'balanced')
  assert.equal(output.value, '27%')
  visit.abort()
  select.value = 'native'
  select.dispatchEvent(new Event('change'))
  assert.equal(display.fsrQuality, 'balanced')
  assert.equal(redraws, 2)
  assert.equal(fsrControls(group, { fast: false, presentation: 'gl' }, new AbortController().signal, () => {}), undefined)
})
