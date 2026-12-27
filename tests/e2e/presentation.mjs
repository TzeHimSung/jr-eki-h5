// Exercise the production worker and actual station menu, including the
// full-resolution fallback when no adapter is exposed.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 5240, open: false } })
let browser
try {
  const fallback = process.argv.includes('--no-webgpu')
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  // Chrome can ignore --disable-webgpu. Refuse the adapter in the actual
  // device worker, leaving its WebGL context and all rendering code intact.
  if (fallback) await page.route('**/device.worker-*.js', async route => {
    const response = await route.fetch()
    const body = "Object.defineProperty(navigator, 'gpu', {value:{requestAdapter: async () => null}});\n" +
      await response.text()
    await route.fulfill({ response, body })
  })
  const leave = async () => {
    await page.click('#stations')
    await page.waitForSelector('#station-list')
    await page.waitForTimeout(2600)
    assert.equal(page.workers().length, 0)
    assert.equal(await page.locator('canvas').count(), 0)
  }
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(server.resolvedUrls.local[0] + '?test=1')
  await page.click('#menu-toggle')
  await page.selectOption('#menu-resolution', '1440p')
  const spatial = process.argv.includes('--fsr')
  await page.selectOption('#menu-presentation', spatial ? 'fsr' : 'quality')
  await page.click('[data-station=osaka]')
  await page.click('[data-map-station=osaka]')
  await page.waitForFunction(() => !!window.walk, null, { timeout: 150000 })
  const inspect = () => page.evaluate(() => walk.inspect())
  await page.waitForFunction(() => walk.threads.stats.frames > 20)
  const { pipeline, error, colors, streaming, batching } = await inspect()
  assert.equal(error, 0)
  assert.ok(colors > 32 && streaming.scaled > 0)
  assert.ok(streaming.preparedBytes <= 20 * 1024 ** 2)
  assert.ok(batching.groups > 0 && batching.saved > 0)
  assert.ok(pipeline.ssgi.litSamples > 0)
  assert.ok(pipeline.probe.active)
  assert.deepEqual(pipeline.output, [2560, 1440])
  if (!pipeline.gpu || !spatial) assert.equal(pipeline.fsrInput, undefined)
  if (pipeline.gpu) {
    assert.equal(pipeline.temporal, !spatial)
    if (spatial) {
      assert.equal(pipeline.vectors, undefined)
      assert.equal(pipeline.input.opaque, true)
      assert.equal(pipeline.input.premultiplied, true)
      assert.equal(pipeline.input.depthBuffer, false)
      assert.equal(pipeline.webgpu.algorithm, 'fsr1')
      assert.ok(pipeline.fsrInput.signs > 0)
      assert.equal(pipeline.fsrInput.mipBias, Math.log2(1707 / 2560))
      assert.equal(pipeline.fsrInput.fxaaBytes, 0)
      assert.ok(pipeline.webgpu.easu > 0)
      assert.equal(pipeline.webgpu.rcas, pipeline.webgpu.easu)
      assert.ok(pipeline.ssgi.reused > 0)
      assert.equal(pipeline.webgpu.bands, 4)
      assert.equal(pipeline.webgpu.scratchBytes, 2560 * 362 * 4)
    } else {
      assert.equal(pipeline.input.opaque, false)
      assert.equal(pipeline.input.premultiplied, false)
      assert.ok(pipeline.webgpu.reused > 0)
      assert.ok(pipeline.vectors.movingFrames > 0)
      assert.equal(pipeline.vectors.dropped, 0)
      assert.ok(pipeline.vectors.draws <= pipeline.vectors.instances)
    }
    assert.deepEqual([pipeline.width, pipeline.height], [1707, 960])
  } else {
    assert.equal(pipeline.temporal, false)
    assert.equal(pipeline.vectors, undefined)
    assert.deepEqual([pipeline.width, pipeline.height], pipeline.output)
  }
  if (process.argv.includes('--require-webgpu')) assert.ok(pipeline.gpu)
  if (fallback) assert.equal(pipeline.gpu, false)
  console.log('Entry', pipeline, batching)
  await page.click('#gear')
  await page.click('#advanced-graphics summary')
  assert.equal(await page.isVisible('#fsr-controls'), spatial && pipeline.gpu)
  if (spatial && pipeline.gpu) {
    assert.equal(await page.inputValue('#fsr-quality'), 'quality')
    assert.equal(await page.inputValue('#fsr-sharpness'), '66')
    await page.selectOption('#fsr-quality', 'ultra')
    await page.press('#fsr-sharpness', 'Home')
    const direct = (await inspect()).pipeline
    assert.deepEqual([direct.width, direct.height], [1969, 1108])
    assert.equal(direct.webgpu.sharpness, 0)
    assert.equal(direct.webgpu.bands, 1)
    assert.equal(await page.innerText('#fsr-sharpness-value'), '0%')
    await page.press('#fsr-sharpness', 'End')
    assert.equal((await inspect()).pipeline.webgpu.sharpness, 1)
  }
  assert.ok(await page.isDisabled('#xess'))
  assert.ok(await page.innerText('#xess-hint'))
  assert.ok(await page.isDisabled('#dlss'))
  assert.equal(await page.isChecked('#dlss'), false)
  assert.ok(await page.innerText('#dlss-hint'))
  await page.selectOption('#probe', 'off')
  await page.selectOption('#ssgi', 'off')
  const off = (await inspect()).pipeline
  assert.equal(off.ssgi, null)
  assert.equal(off.probe.active, false)
  await page.selectOption('#probe', 'on')
  await page.selectOption('#ssgi', 'on')
  await page.selectOption('#effects', 'fast')
  const fast = (await inspect()).pipeline
  assert.equal(fast.ssgi, null)
  assert.equal(fast.probe.active, false)
  if (spatial && pipeline.gpu) {
    assert.equal(fast.webgpu.sharpness, 2 ** -0.6)
    assert.equal(await page.inputValue('#fsr-quality'), 'quality')
    await page.selectOption('#fsr-quality', 'balanced')
    await page.selectOption('#fsr-quality', 'performance')
    await page.press('#fsr-sharpness', 'ArrowLeft')
    const p = (await inspect()).pipeline
    assert.equal(p.fsrInput.fxaaBytes, 1280 * 720 * 4)
    assert.deepEqual([p.width, p.height], [1280, 720])
    assert.equal(p.webgpu.sharpness, 0.65)
    assert.equal(p.input.opaque, true)
  }
  await page.selectOption('#effects', 'full')
  await page.selectOption('#resolution', '1080p')
  const resized = (await inspect()).pipeline
  assert.deepEqual(resized.output, [1920, 1080])
  if (pipeline.gpu && spatial) {
    assert.equal(await page.inputValue('#fsr-quality'), 'ultra')
    assert.equal(resized.webgpu.sharpness, 1)
    assert.equal(resized.fsrInput.fxaaBytes, 0)
    assert.equal(resized.webgpu.bands, 1)
    assert.equal(resized.webgpu.scratchBytes, 1920 * 1080 * 4)
    await page.selectOption('#resolution', '2160p')
    const fourK = (await inspect()).pipeline
    assert.deepEqual([fourK.width, fourK.height], [2954, 1662])
    assert.deepEqual(fourK.output, [3840, 2160])
    assert.equal(fourK.input.opaque, true)
    assert.equal(fourK.webgpu.bands, 8)
    assert.equal(fourK.webgpu.scratchBytes, 3840 * 272 * 4)
  }
  assert.ok(resized.ssgi.litSamples > 0)
  await leave()
  if (spatial && pipeline.gpu) {
    // The second visit also covers a main-thread device without a structured
    // clone of DeviceBoot. A late frame must not change the active profile.
    await page.addInitScript(() => {
      Object.defineProperty(HTMLCanvasElement.prototype, 'transferControlToOffscreen', { value: undefined })
    })
    await page.reload()
    await page.click('#menu-toggle')
    await page.click('[data-station=osaka]')
    await page.click('[data-map-station=osaka]')
    await page.waitForFunction(() => !!window.walk, null, { timeout: 150000 })
    assert.equal(await page.evaluate(() => walk.threads.stats.threaded), false)
    assert.equal((await inspect()).pipeline.webgpu.sharpness, 1)
    await page.click('#gear')
    await page.click('#advanced-graphics summary')
    // Switch just as an old full-quality frame is delivered, before pose().
    await page.evaluate(async () => {
      const desc = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data')
      const restore = () => Object.defineProperty(MessageEvent.prototype, 'data', desc)
      Object.defineProperty(MessageEvent.prototype, 'data', {
        ...desc,
        get() {
          const frame = desc.get.call(this)
          if (frame?.display?.presentation === 'fsr' && frame.boom && frame.eye) {
            restore()
            const effects = document.querySelector('#effects')
            effects.value = 'fast'
            effects.dispatchEvent(new Event('change'))
          }
          return frame
        },
      })
      try {
        await walk.inspect()
      } finally {
        restore()
      }
    })
    assert.equal(await page.inputValue('#fsr-sharpness'), '65')
    await page.press('#fsr-sharpness', 'ArrowRight')
    const restored = (await inspect()).pipeline
    assert.deepEqual([restored.width, restored.height], [1920, 1080])
    assert.equal(restored.webgpu.sharpness, 0.66)
    await page.selectOption('#effects', 'full')
    assert.equal((await inspect()).pipeline.webgpu.sharpness, 1)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.selectOption('#language', 'en')
    await page.selectOption('#resolution', '720p')
    const portrait = (await inspect()).pipeline
    assert.equal(portrait.height, Math.round(portrait.output[1] / 1.3))
    assert.ok(portrait.height > portrait.width)
    assert.equal(await page.locator('#fsr-quality option:checked').innerText(), 'Ultra Quality')
    assert.ok(await page.locator('#fsr-controls').evaluate(el => el.scrollWidth <= el.clientWidth))
    await leave()
  }
  assert.deepEqual(errors, [])
  console.log('Lighting switches, resize and exit passed')
} finally {
  await browser?.close()
  await server.close()
}
