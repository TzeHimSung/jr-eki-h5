// Exercise the production worker and actual station menu for WebGPU Native,
// WebGPU AMD FSR 3.1, and full-resolution WebGL 2 fallback when no adapter is exposed.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { fsrMipBias } from '../../src/core/renderPlan.ts'

const server = await preview({ preview: { host: '127.0.0.1', port: 5240, open: false } })
let browser
try {
  const fallback = process.argv.includes('--no-webgpu')
  const mode = process.argv.includes('--native') ? 'native' : 'fsr'
  const isFsr = mode === 'fsr'
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  if (fallback)
    await page.route('**/device.worker-*.js', async (route) => {
      const response = await route.fetch()
      const body =
        "Object.defineProperty(navigator, 'gpu', {value:{requestAdapter: async () => null}});\n" +
        (await response.text())
      await route.fulfill({ response, body })
    })
  const leave = async () => {
    await page.click('#stations')
    await page.waitForSelector('#station-list')
    await page.waitForTimeout(2600)
    assert.deepEqual(
      page.workers().map((w) => w.url()),
      [],
    )
    assert.equal(await page.locator('#game canvas').count(), 0)
  }
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(server.resolvedUrls.local[0] + '?test=1')
  await page.click('#menu-toggle')
  await page.selectOption('#menu-resolution', '1440p')
  await page.selectOption('#menu-presentation', mode)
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
  if (!pipeline.gpu || !isFsr) assert.equal(pipeline.fsrInput, undefined)
  if (pipeline.gpu) {
    assert.equal(pipeline.fsr, isFsr)
    assert.equal(pipeline.input.opaque, true)
    assert.equal(pipeline.input.premultiplied, true)
    assert.equal(pipeline.input.depthBuffer, false)
    if (isFsr) {
      assert.equal(pipeline.webgpu.algorithm, 'fsr3.1')
      assert.ok(pipeline.webgpu.reused > 0)
      assert.ok(pipeline.webgpu.memoryBytes > 0)
      assert.equal(pipeline.webgpu.jitterPhaseCount, 18)
      assert.ok(pipeline.fsrInput.signs > 0)
      assert.ok(pipeline.fsrInput.reactiveTracked > 0)
      assert.equal(pipeline.fsrInput.mipBias, fsrMipBias(1707, 2560))
      assert.deepEqual(pipeline.handoffCanvas, [1707, 960 * 3])
      assert.ok(pipeline.vectors.movingFrames > 0)
      assert.equal(pipeline.vectors.dropped, 0)
      assert.ok(pipeline.vectors.draws <= pipeline.vectors.instances)
      assert.deepEqual([pipeline.width, pipeline.height], [1707, 960])
      assert.ok(pipeline.ssgi.reused > 0)
    } else {
      assert.equal(pipeline.webgpu.algorithm, 'native')
      assert.equal(pipeline.vectors, undefined)
      assert.deepEqual([pipeline.width, pipeline.height], [2560, 1440])
    }
  } else {
    assert.equal(pipeline.fsr, false)
    assert.equal(pipeline.vectors, undefined)
    assert.deepEqual([pipeline.width, pipeline.height], pipeline.output)
  }
  if (process.argv.includes('--require-webgpu')) assert.ok(pipeline.gpu)
  if (fallback) assert.equal(pipeline.gpu, false)
  console.log('Entry', pipeline, batching)
  await page.click('#gear')
  await page.click('#advanced-graphics summary')
  assert.equal(await page.isVisible('#fsr-controls'), isFsr && pipeline.gpu)
  if (isFsr && pipeline.gpu) {
    assert.equal(await page.inputValue('#fsr-quality'), 'quality')
    assert.equal(await page.inputValue('#fsr-sharpness'), '66')
    await page.selectOption('#fsr-quality', 'native')
    await page.press('#fsr-sharpness', 'Home')
    const nativeAa = (await inspect()).pipeline
    assert.deepEqual([nativeAa.width, nativeAa.height], [2560, 1440])
    assert.equal(nativeAa.webgpu.sharpness, 0)
    assert.equal(nativeAa.webgpu.jitterPhaseCount, 8)
    assert.equal(nativeAa.fsrInput.mipBias, 0)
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
  if (isFsr && pipeline.gpu) {
    assert.equal(fast.webgpu.sharpness, 2 ** -0.6)
    assert.equal(await page.inputValue('#fsr-quality'), 'quality')
    await page.selectOption('#fsr-quality', 'balanced')
    await page.selectOption('#fsr-quality', 'ultraPerformance')
    await page.press('#fsr-sharpness', 'ArrowLeft')
    const p = (await inspect()).pipeline
    assert.deepEqual([p.width, p.height], [853, 480])
    assert.equal(p.webgpu.sharpness, 0.65)
    assert.equal(p.input.opaque, true)
  }
  await page.selectOption('#effects', 'full')
  await page.selectOption('#resolution', '1080p')
  const resized = (await inspect()).pipeline
  assert.deepEqual(resized.output, [1920, 1080])
  if (pipeline.gpu && isFsr) {
    assert.equal(await page.inputValue('#fsr-quality'), 'native')
    assert.equal(resized.webgpu.sharpness, 1)
    await page.selectOption('#fsr-quality', 'quality')
    await page.selectOption('#resolution', '2160p')
    const fourK = (await inspect()).pipeline
    assert.deepEqual([fourK.width, fourK.height], [2560, 1440])
    assert.deepEqual(fourK.output, [3840, 2160])
    assert.deepEqual(fourK.handoffCanvas, [2560, 4320])
    assert.equal(fourK.input.opaque, true)
  }
  assert.ok(resized.ssgi.litSamples > 0)
  await leave()
  if (isFsr && pipeline.gpu) {
    // Verify main-thread fallback (no OffscreenCanvas) + portrait horizontal 3-tile layout.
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
    await page.setViewportSize({ width: 390, height: 844 })
    await page.selectOption('#language', 'en')
    await page.selectOption('#resolution', '720p')
    const portrait = (await inspect()).pipeline
    assert.equal(portrait.height, Math.round(portrait.output[1] / 1.5))
    assert.ok(portrait.height > portrait.width)
    assert.equal(portrait.fsrInput.handoffKind, 'horizontal')
    assert.equal(await page.locator('#fsr-quality option:checked').innerText(), 'Quality')
    assert.ok(await page.locator('#fsr-controls').evaluate((el) => el.scrollWidth <= el.clientWidth))
    await leave()
  }
  assert.deepEqual(errors, [])
  console.log('FSR 3.1 / WebGPU Native lighting switches, resize and exit passed')
} finally {
  await browser?.close()
  await server.close()
}
