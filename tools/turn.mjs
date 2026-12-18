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
      submissions = [],
      starts = [],
      prepared = []
    window.samples = { ticks, submissions, prepared }
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        if (args[1]?.name === 'render')
          this.addEventListener('message', ({ data }) => {
            if (data.kind === 'prepared') prepared.push(data)
          })
        if (args[1]?.name === 'device')
          this.addEventListener('message', ({ data }) => {
            if (data.kind === 'frame') {
              const i = data.stats.id - 2
              submissions.push({ ...data.stats, ackMs: performance.now() - starts[i] })
            }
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
          starts.push(start)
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
  await page.waitForFunction(() => samples.prepared.at(-1)?.id >= 362, null, { timeout: 5000 })
  const { ticks, submissions, prepared } = await page.evaluate(() => samples)
  const result = await page.evaluate(() => walk.inspect())
  console.log(result.gpu, result.w, result.h)
  console.log('Shader queue', result.shaders)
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
    assert.ok(
      frames.length && frames.every((f, i) => Number.isFinite(f.ackMs) && (!i || f.id > frames[i - 1].id)),
    )
    const poses = prepared.filter((p) => p.id > 2 + offset && p.id <= 182 + offset)
    assert.ok(poses.length && frames.every((f) => poses.some((p) => p.id === f.id)))
    console.log(offset ? 'Second turn' : 'First turn', {
      prepared: poses.length,
      preparedDuringDraw: poses.filter((p) =>
        frames.some(
          (f) => f.id < p.id && f.deviceStart <= p.preparedAt && p.preparedAt < f.deviceStart + f.deviceMs,
        ),
      ).length,
      inputBytes: summary(poses.map((p) => p.inputBytes)),
      frameBytes: summary(frames.map((f) => f.frameBytes)),
      submitted: frames.length,
      over50ms: frames.filter((f) => f.interval > 50).length,
      intervalMs: summary(frames.map((f) => f.interval)),
      // Time from sampling this input to the page receiving the device's
      // submission reply. This includes messaging, not display scan-out.
      inputToAckMs: summary(frames.map((f) => f.ackMs)),
      logicMs: summary(ticks.slice(offset, offset + 180)),
      prepareMs: summary(frames.map((f) => f.prepMs)),
      deviceMs: summary(frames.map((f) => f.deviceMs)),
      meanCalls: Math.round(frames.reduce((sum, f) => sum + f.calls, 0) / frames.length),
    })
  }
  if (process.argv.includes('--stall')) {
    // Hold just the device in this test process. Use absolute monotonic
    // timestamps so the result is independent of message delivery order.
    const device = page.workers().find((w) => w.url().includes('device.worker'))
    const [begin, end] = await device.evaluate(() => {
      const begin = performance.now()
      while (performance.now() - begin < 160) {
        /* simulate a long driver call */
      }
      return [performance.timeOrigin + begin, performance.timeOrigin + performance.now()]
    })
    await page.waitForFunction(
      (end) => samples.submissions.filter((f) => f.deviceStart >= end).length >= 3,
      end,
      { timeout: 10000 },
    )
    const { prepared, submissions } = await page.evaluate(() => samples)
    const during = prepared.filter((p) => begin < p.preparedAt && p.preparedAt < end)
    const after = submissions.filter((f) => f.deviceStart >= end)
    assert.ok(during.length >= 2, 'Render should advance while Device is stalled')
    assert.ok(after[1].id >= during.at(-1).id, 'Stale poses accumulated in the device queue')
    assert.ok(after.every((f, i) => !i || f.id > after[i - 1].id))
    console.log('Device stall', {
      ms: Math.round(end - begin),
      prepared: during.map((p) => p.id),
      resumed: after.slice(0, 3).map((f) => f.id),
    })
    assert.deepEqual(errors, [])
  }
} finally {
  await browser?.close()
  await app.close()
}
