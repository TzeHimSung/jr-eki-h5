// Repeatable sweeps in a fresh profile. Device submissions and browser
// swaps are separate clocks. Neither measures physical display scan-out.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { frameDistribution, startSwapTrace } from './frameTrace.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { loadStationTools, parseStationArgs } from './stations.mjs'

const { stationId, rest } = parseStationArgs()
const adapter = await loadStationTools(stationId)
const { values: options } = parseArgs({
  args: rest,
  options: {
    walk: { type: 'boolean' }, trace: { type: 'boolean' }, fsr4k: { type: 'boolean' }, stall: { type: 'boolean' },
    bench: { type: 'string' }, mode: { type: 'string' }, effects: { type: 'string' }, preset: { type: 'string' },
    unpaced: { type: 'boolean' }, headed: { type: 'boolean' }, dist: { type: 'string', default: 'dist' },
  },
})
const { bench, fsr4k, mode = 'fsr', effects = fsr4k ? 'full' : 'fast', preset = 'quality', trace: tracing } = options
if (fsr4k) assert.ok(mode === 'fsr' && effects === 'full' && preset === 'quality',
  '--fsr4k selects --mode fsr --effects full --preset quality')
const moving = tracing || options.walk || !!bench
const viewport = bench || fsr4k ? { width: 3840, height: 2160 } : { width: 2560, height: 1440 }
if (bench !== undefined) {
  assert.match(bench, /^[\w-]+$/)
  assert.ok(['gl', 'native', 'fsr'].includes(mode))
  assert.ok(['fast', 'full'].includes(effects))
  assert.ok(['native', 'quality', 'balanced', 'performance', 'ultraPerformance'].includes(preset))
} else {
  for (const key of ['mode', 'effects', 'preset', 'unpaced', 'headed'])
    assert.ok(options[key] === undefined, '--' + key + ' requires --bench')
}

// Capture the device that actually owns the presentation canvas, not a
// second requestAdapter() that might pick a different GPU on multi-GPU PCs.
async function activeAdapter(page) {
  const worker = page.workers().find(w => w.url().includes('device.worker'))
  return worker.evaluate(() => new Promise((resolve, reject) => {
    const proto = GPUCanvasContext.prototype
    const original = proto.getCurrentTexture
    const timer = setTimeout(() => {
      proto.getCurrentTexture = original
      reject(Error('No frame from WebGPU canvas'))
    }, 5000)
    proto.getCurrentTexture = function () {
      proto.getCurrentTexture = original
      clearTimeout(timer)
      try {
        const { device } = this.getConfiguration()
        const { vendor, architecture, description, isFallbackAdapter } = device.adapterInfo
        resolve({ vendor, architecture, description, isFallbackAdapter })
      } catch (error) {
        reject(error)
      }
      return original.call(this)
    }
  }))
}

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
    ({ points, byTime }) =>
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
          if (byTime) {
            if (prev !== index) stuck = performance.now()
          } else stuck = prev === index ? stuck + 1 : 0
          prev = index
          const seconds = (performance.now() - start) / 1000
          c.keys.clear()
          // Keep the original 2K sweep. The benchmark must steer the same
          // way at different input rates regardless of the monitor.
          const elapsed = byTime ? performance.now() - stuck : stuck
          if (index === points.length || elapsed > (byTime ? 2400 : 140) || seconds > 120) {
            performance.mark('orbit-end')
            resolve({
              points: index,
              startTime: performance.timeOrigin + start,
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
          const target = elapsed > (byTime ? 175 : 10) ? heading : yaw + seconds * 1.92 + 0.54 * Math.sin(2.25 * seconds)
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
    { points: route, byTime: !!bench },
  )
  assert.equal(result.points, route.length)
  assert.equal(result.level, expectedLevel)
  return { ...result, swaps: await finish?.() }
}

const app = await preview({ build: { outDir: options.dist }, preview: { host: '127.0.0.1', port: 5191, open: false } })
let browser
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER || 'chrome', headless: !options.headed,
    args: options.headed ? ['--start-fullscreen'] : [],
  })
  const page = await browser.newPage({ viewport: options.headed ? null : viewport })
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
  await page.click('#menu-toggle')
  if (bench || fsr4k) {
    await page.selectOption('#menu-resolution', '2160p')
    await page.selectOption('#menu-presentation', mode)
    await page.evaluate(({ effects, preset }) => {
      localStorage.setItem('jr-eki.effects', effects)
      localStorage.setItem('jr-eki.crowdDistance', '150')
      localStorage.setItem('jr-eki.fsr.' + effects,
        JSON.stringify({ fsrQuality: preset, fsrSharpness: 2 ** -0.6 }))
    }, { effects, preset })
  }
  const start = Date.now()
  await page.click(`[data-station=${stationId}]`)
  await page.click(`[data-map-station=${stationId}]`)
  await page.waitForFunction(
    () => !!window.walk || document.querySelector('#load-error')?.offsetWidth,
    null,
    { timeout: 90000 },
  )
  assert.ok(await page.evaluate(() => walk.threads.stats.threaded), errors.join('\n'))
  console.log('Entry ms', Date.now() - start)
  let gpu, entry
  if (bench) {
    await page.waitForFunction(() => walk.threads.stats.frames > 24)
    if (mode !== 'gl') {
      gpu = await activeAdapter(page)
      assert.equal(gpu.isFallbackAdapter, false)
    }
    entry = await page.evaluate(() => walk.inspect())
    assert.equal(await page.inputValue('#effects'), effects)
    assert.equal(entry.crowd.distance, 150)
    assert.equal(await page.evaluate(() => walk.threads.stats.presentation), mode)
    assert.deepEqual(entry.pipeline.output, [3840, 2160])
    if (mode === 'fsr') {
      assert.equal(entry.pipeline.webgpu.algorithm, 'fsr3.1')
      const scale = { native: 1.0, quality: 1.5, balanced: 1.7, performance: 2.0, ultraPerformance: 3.0 }[preset]
      assert.deepEqual([entry.w, entry.h], [Math.round(3840 / scale), Math.round(2160 / scale)])
    }
    console.log(bench, entry.gpu, gpu, entry.w, entry.h, effects)
    // Drive the page (not the GPU worker) from wall time, independently of
    // the monitor. Do not report these submissions as displayed frames.
    if (options.unpaced) await page.evaluate(() => {
      const callbacks = new Map()
      let id = 0
      const cancel = window.cancelAnimationFrame.bind(window)
      window.requestAnimationFrame = fn => {
        callbacks.set(--id, fn)
        return id
      }
      window.cancelAnimationFrame = key => key < 0 ? callbacks.delete(key) : cancel(key)
      setInterval(() => {
        const now = performance.now()
        for (const [key, fn] of [...callbacks]) if (callbacks.delete(key)) fn(now)
      }, 4)
    })
    await page.waitForTimeout(1400)
  }
  const walkResult = moving ? await walkAndTurn(page) : null
  await page.waitForFunction(() => samples.submissions.at(-1)?.id >= 362, null, { timeout: 90000 })
  await page.waitForFunction(() => samples.prepared.at(-1)?.id >= 362, null, { timeout: 5000 })
  const { ticks, submissions, prepared } = await page.evaluate(() => samples)
  const result = await page.evaluate(() => walk.inspect())
  console.log(result.gpu, result.w, result.h)
  console.log('Shader queue', result.shaders)
  console.log('First frame GPU wait ms', result.firstFrameWaitMs.toFixed(1))
  if (fsr4k) {
    assert.equal(result.pipeline?.webgpu?.algorithm, 'fsr3.1', 'Expected WebGPU FSR 3.1')
    assert.deepEqual(result.pipeline.output, [3840, 2160])
    assert.ok(result.pipeline.probe.active && result.pipeline.ssgi.litSamples > 0)
  }
  assert.deepEqual([result.w, result.h, result.error], [entry?.w ?? 2560, entry?.h ?? 1440, 0])
  assert.deepEqual(errors, [])
  const summary = (values) => {
    const sorted = values.slice().sort((a, b) => a - b)
    const percentile = (p) => +sorted[Math.ceil(sorted.length * p) - 1].toFixed(1)
    return { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99), max: percentile(1) }
  }
  if (walkResult) {
    const { swaps, startTime, ...route } = walkResult
    const frames = submissions.slice(route.from, route.to)
    assert.ok(frames.length > 1 && result.boards.uploaded > 0)
    const distances = frames.map((f) => f.cameraDistance)
    assert.ok(distances.every(Number.isFinite), 'Camera measurements require a matching test build')
    // Older --dist builds predate this measurement. Keep comparisons
    // available and distinguish missing samples from zero waiting.
    const waits = frames.map((f) => f.previousWaitMs)
    const previousWaitMs = waits.every(Number.isFinite) ? summary(waits) : null
    const contractions = distances.slice(1).map((d, i) => Math.max(0, distances[i] - d))
    const maxPull = Math.max(...contractions)
    const peak = frames.reduce((a, b) => (a.interval > b.interval ? a : b))
    const submission = (f) => ({
      second: +((f.deviceStart + f.deviceMs - startTime) / 1000).toFixed(3),
      intervalMs: +f.interval.toFixed(1),
      deviceMs: +f.deviceMs.toFixed(1),
      gapMs: +(f.interval - f.deviceMs).toFixed(1),
      previousWaitMs: Number.isFinite(f.previousWaitMs) ? +f.previousWaitMs.toFixed(1) : null,
    })
    if (bench) {
      assert.ok(frames.every(frame => frame.presentation === mode && frame.width === 3840 && frame.height === 2160))
      assert.deepEqual(result.pipeline.output, entry.pipeline.output)
      assert.equal(result.crowd.distance, 150)
      if (mode === 'fsr') assert.equal(result.pipeline.webgpu.algorithm, 'fsr3.1')
      const stats = {
        bench, stationId, mode, effects, preset: mode === 'fsr' ? preset : null,
        unpaced: !!options.unpaced, headed: !!options.headed, browser: browser.version(),
        gl: result.gpu, gpu, input: [result.w, result.h], output: result.pipeline.output,
        crowd: result.crowd.distance, route, submission: frameDistribution(frames.map(f => f.interval)),
        swaps: swaps && frameDistribution(swaps.intervals), repeated: swaps?.repeated,
        deviceMs: summary(frames.map(f => f.deviceMs)), calls: summary(frames.map(f => f.calls)),
        previousWaitMs, slowestSecond: submission(peak).second,
        // Keep the interval series for comparing stalls at the same point
        // along a route without another expensive trace.
        submissionMs: frames.map(f => +f.interval.toFixed(3)),
        memoryBytes: result.pipeline.webgpu?.memoryBytes, residentBytes: result.streaming.residentBytes,
        fsrInput: result.pipeline.fsrInput, sharpness: result.pipeline.webgpu?.sharpness,
        vectors: result.pipeline.vectors,
        firstFrameWaitMs: result.firstFrameWaitMs, boards: result.boards,
      }
      await mkdir('.cache/fsr', { recursive: true })
      await writeFile('.cache/fsr/' + bench + '.json', JSON.stringify(stats, null, 2) + '\n')
      console.log('Submission intervals (not scan-out)', stats.submission)
    }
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
      previousWaitMs,
      intervalMs: summary(frames.map((f) => f.interval)),
      deviceMs: summary(frames.map((f) => f.deviceMs)),
      over50ms: frames.filter((f) => f.interval > 50).length,
      over100ms: frames.filter((f) => f.interval > 100).length,
      slowest: submission(peak),
      ...(tracing ? { spikes: frames.filter((f) => f.interval > 50).map(submission) } : {}),
    })
    if (swaps) {
      const { intervals, phases, dxgi, ...counts } = swaps
      const measured = phases.filter((p) => p.aggregateToSwapMs !== null)
      console.log('New canvas swaps', {
        ...counts,
        samples: intervals.length,
        timedSamples: measured.length,
        dxgiPresentMs: dxgi.length ? summary(dxgi.map((p) => p.ms)) : null,
        slowPresents: dxgi.filter((p) => p.ms > 50),
        receiveToAggregateMs: measured.length ? summary(measured.map((p) => p.receiveToAggregateMs)) : null,
        aggregateToSwapMs: measured.length ? summary(measured.map((p) => p.aggregateToSwapMs)) : null,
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
  if (options.stall) {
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
