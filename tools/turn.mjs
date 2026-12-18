// Repeatable cold and warm sweeps in a fresh profile. Use the submission
// clock on the device, since the page may keep ticking while the GPU is busy.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'

const app = await preview({ preview: { host: '127.0.0.1', port: 5191, open: false } })
let browser
try {
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 2560, height: 1440 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  await page.addInitScript(() => {
    const ticks = [],
      submissions = []
    window.samples = { ticks, submissions }
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        if (args[1]?.name === 'device')
          this.addEventListener('message', ({ data }) => {
            if (data.kind === 'frame') submissions.push(data.stats)
          })
      }
    }
    // Install before the first interactive tick, including the first time
    // the player looks behind the spawn. Do not teleport or change quality.
    let api
    Object.defineProperty(window, 'walk', {
      configurable: true,
      get: () => api,
      set(value) {
        api = value
        const { c } = value,
          step = c.frame
        c.frame = (...args) => {
          const start = performance.now()
          if (ticks.length <= 360) c.turn((2 * Math.PI) / 180 / 0.0028, 0)
          step(...args)
          queueMicrotask(() => ticks.push(performance.now() - start))
        }
      },
    })
  })
  await page.goto(app.resolvedUrls.local[0] + '?test=1')
  const start = Date.now()
  await page.click('[data-station=osaka]')
  await page.waitForFunction(
    () => !!window.walk || document.querySelector('#load-error')?.offsetWidth,
    null,
    { timeout: 90000 },
  )
  assert.ok(await page.evaluate(() => walk.threads.stats.threaded), errors.join('\n'))
  console.log('Entry ms', Date.now() - start)
  await page.waitForFunction(() => samples.submissions.at(-1)?.id >= 362, null, { timeout: 90000 })
  const { ticks, submissions } = await page.evaluate(() => samples)
  const result = await page.evaluate(() => walk.inspect())
  console.log(result.gpu, result.w, result.h)
  assert.deepEqual([result.w, result.h, result.error], [2560, 1440, 0])
  assert.deepEqual(errors, [])
  const summary = (values) => {
    const sorted = values.slice().sort((a, b) => a - b)
    const percentile = (p) => +sorted[Math.ceil(sorted.length * p) - 1].toFixed(1)
    return { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99), max: percentile(1) }
  }
  for (const offset of [0, 180]) {
    // ID 1 is the loading pass. ID 2 establishes the first interactive timestamp.
    const frames = submissions.filter((f) => f.id > 2 + offset && f.id <= 182 + offset)
    assert.ok(frames.length)
    console.log(offset ? 'Second turn' : 'First turn', {
      submitted: frames.length,
      over50ms: frames.filter((f) => f.interval > 50).length,
      intervalMs: summary(frames.map((f) => f.interval)),
      logicMs: summary(ticks.slice(offset, offset + 180)),
      prepareMs: summary(frames.map((f) => f.prepMs)),
      deviceMs: summary(frames.map((f) => f.deviceMs)),
      meanCalls: Math.round(frames.reduce((sum, f) => sum + f.calls, 0) / frames.length),
    })
  }
} finally {
  await browser?.close()
  await app.close()
}
