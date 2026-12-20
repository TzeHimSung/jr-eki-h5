// Repeatable sweeps in a fresh profile. Device submissions and browser
// swaps are separate clocks. Neither measures physical display scan-out.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { startSwapTrace } from './frameTrace.mjs'
import { loadStationTools, parseStationArgs } from './stations.mjs'

const { stationId, rest } = parseStationArgs()
const adapter = await loadStationTools(stationId)
const tracing = rest.includes('--trace')
const moving = tracing || rest.includes('--walk')

// Use the real entrance and walking controller. Change the movement keys as
// the camera turns so the player stays on the route without teleporting.
async function walkAndTurn(page) {
  const { placeId, expectedLevel } = adapter.turnTarget ?? { placeId: '', expectedLevel: '' }
  const target = adapter.world.places.find((p) => p.id === placeId)
  assert.ok(target, 'Missing turn walk target ' + placeId)
  await page.keyboard.press('m')
  await page.fill('#search', target.name['zh-CN'])
  await page.click(`[data-place=${placeId}]`)
  await page.click('#navigate')
  await page.waitForFunction(() => !document.getElementById('direction').hidden)
  const route = await page.evaluate((p) => walk.threads.guide(p)(walk.c.p), {
    x: target.x,
    y: target.y,
    z: target.z,
  })
  assert.ok(route.length > 1)
  const finish = tracing ? await startSwapTrace(page) : null
  const result = await page.evaluate(
    (points) =>
      new Promise((resolve) => {
        const { c } = walk,
          start = performance.now(),
          yaw = c.yaw
        performance.mark('orbit-start')
        const from = samples.submissions.length + 1
        let index = 0,
          stuck = 0,
          prev = -1
        function steer() {
          while (index < points.length && c.p.distanceTo(points[index]) < 0.42) index++
          stuck = prev === index ? stuck + 1 : 0
          prev = index
          const seconds = (performance.now() - start) / 1000
          c.keys.clear()
          if (index === points.length || stuck > 140 || seconds > 120) {
            performance.mark('orbit-end')
            resolve({
              points: index,
              from,
              to: samples.submissions.length,
              seconds,
              level: document.getElementById('level').textContent,
            })
            return
          }
          const p = points[index]
          const heading = Math.atan2(p.x - c.p.x, c.p.z - p.z)
          // About 110 degrees per second, alternating faster and slower sweeps.
          const target = stuck > 10 ? heading : yaw + seconds * 1.92 + 0.54 * Math.sin(2.25 * seconds)
          const delta = target - c.yaw
          c.turn(Math.atan2(Math.sin(delta), Math.cos(delta)) / 0.0028, 0)
          const dir = (Math.round(((heading - c.yaw) * 4) / Math.PI) * Math.PI) / 4
          if (Math.sin(dir) > 0.4) c.keys.add('KeyD')
          if (Math.sin(dir) < -0.4) c.keys.add('KeyA')
          if (Math.cos(dir) > 0.4) c.keys.add('KeyW')
          if (Math.cos(dir) < -0.4) c.keys.add('KeyS')
          requestAnimationFrame(steer)
        }
        steer()
      }),
    route,
  )
  assert.equal(result.points, route.length)
  assert.equal(result.level, expectedLevel)
  return { ...result, swaps: await finish?.() }
}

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
  await page.addInitScript((walking) => {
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
          if (!walking && ticks.length <= 360) c.turn((2 * Math.PI) / 180 / 0.0028, 0)
          step(...args)
          queueMicrotask(() => ticks.push(performance.now() - start))
        }
      },
    })
  }, moving)
  await page.goto(app.resolvedUrls.local[0] + '?test=1')
  const start = Date.now()
  await page.click(`[data-station=${stationId}]`)
  await page.waitForFunction(
    () => !!window.walk || document.querySelector('#load-error')?.offsetWidth,
    null,
    { timeout: 90000 },
  )
  assert.ok(await page.evaluate(() => walk.threads.stats.threaded), errors.join('\n'))
  console.log('Entry ms', Date.now() - start)
  const walkResult = moving ? await walkAndTurn(page) : null
  await page.waitForFunction(() => samples.submissions.at(-1)?.id >= 362, null, { timeout: 90000 })
  await page.waitForFunction(() => samples.prepared.at(-1)?.id >= 362, null, { timeout: 5000 })
  const { ticks, submissions, prepared } = await page.evaluate(() => samples)
  const result = await page.evaluate(() => walk.inspect())
  console.log(result.gpu, result.w, result.h)
  console.log('Shader queue', result.shaders)
  console.log('First frame GPU wait ms', result.firstFrameWaitMs.toFixed(1))
  assert.deepEqual([result.w, result.h, result.error], [2560, 1440, 0])
  assert.deepEqual(errors, [])
  const summary = (values) => {
    const sorted = values.slice().sort((a, b) => a - b)
    const percentile = (p) => +sorted[Math.ceil(sorted.length * p) - 1].toFixed(1)
    return { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99), max: percentile(1) }
  }
  if (walkResult) {
    const { swaps, ...route } = walkResult
    const frames = submissions.slice(route.from, route.to)
    assert.ok(frames.length > 1 && result.boards.uploaded > 0)
    const distances = frames.map((f) => f.cameraDistance)
    assert.ok(distances.every(Number.isFinite), 'Camera measurements require a matching test build')
    const contractions = distances.slice(1).map((d, i) => Math.max(0, distances[i] - d))
    const maxPull = Math.max(...contractions)
    const peak = frames.reduce((a, b) => (a.interval > b.interval ? a : b))
    console.log('Walk and orbit', {
      ...route,
      submitted: frames.length,
      camera: {
        maxPullInM: +maxPull.toFixed(2),
        maxPullSecond: +((frames[1 + contractions.indexOf(maxPull)].stamp - frames[0].stamp) / 1000).toFixed(
          2,
        ),
        overOneMeter: contractions.filter((d) => d > 1).length,
        meanDistanceM: +(distances.reduce((a, b) => a + b, 0) / distances.length).toFixed(2),
        skippedFrames: frames.at(-1).id - frames[0].id + 1 - frames.length,
      },
      boards: result.boards,
      streaming: result.streaming,
      intervalMs: summary(frames.map((f) => f.interval)),
      deviceMs: summary(frames.map((f) => f.deviceMs)),
      over50ms: frames.filter((f) => f.interval > 50).length,
      over100ms: frames.filter((f) => f.interval > 100).length,
      slowest: {
        second: +((peak.stamp - peak.interval - frames[0].stamp) / 1000).toFixed(2),
        deviceMs: +peak.deviceMs.toFixed(1),
        gapMs: +(peak.interval - peak.deviceMs).toFixed(1),
      },
    })
    if (swaps) {
      const { intervals, ...counts } = swaps
      console.log('New canvas swaps', {
        ...counts,
        samples: intervals.length,
        intervalMs: summary(intervals),
        over50ms: intervals.filter((x) => x > 50).length,
        over100ms: intervals.filter((x) => x > 100).length,
      })
    }
  }
  for (const offset of moving ? [] : [0, 180]) {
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
