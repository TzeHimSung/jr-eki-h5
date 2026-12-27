// node tests/e2e/fsr-pixels.mjs [--timings]. No station build or test-only
// shader: /whole/ changes only the CPU band plan, not the filter or format.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { transformWithOxc } from 'vite'

const sources = new Map()
for (const path of ['runtime/fsr.ts', 'runtime/fsr.wgsl', 'frameQueue.ts', 'renderPlan.ts']) {
  const text = await readFile(new URL('../../src/core/' + path, import.meta.url), 'utf8')
  sources.set('/' + path, path.endsWith('.wgsl')
    ? 'export default ' + JSON.stringify(text)
    : (await transformWithOxc(text, path)).code)
}
sources.set('/whole/renderPlan.ts', `
  export * from '/renderPlan.ts'
  export function fsrBands(width, height) {
    return { scratchHeight: height, bands: [{ top: 0, origin: 0, rows: height }] }
  }
`)

const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('http://localhost/**', route => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    const body = sources.get(pathname) ?? sources.get(pathname.replace(/^\/whole\//, '/'))
    return body ? route.fulfill({ contentType: 'text/javascript', body }) : route.abort()
  })
  await page.goto('http://localhost/')
  const results = await page.evaluate(async timings => {
    const { renderPlan, maxFsrBands } = await import('/renderPlan.ts')
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
    if (!adapter) throw Error('WebGPU adapter required')
    if (timings && !adapter.features.has('timestamp-query')) throw Error('--timings requires timestamp-query')
    const device = await adapter.requestDevice({ requiredFeatures: timings ? ['timestamp-query'] : [] })
    device.pushErrorScope('validation')
    const format = navigator.gpu.getPreferredCanvasFormat()
    const fail = error => { throw Error(error) }
    const check = (ok, message) => { if (!ok) fail(message) }
    const counters = { writes: 0, allocations: 0 }
    function count(owner, method, counter) {
      const call = owner[method].bind(owner)
      owner[method] = (...args) => { counters[counter]++; return call(...args) }
    }
    count(device.queue, 'writeBuffer', 'writes')
    for (const method of ['createBuffer', 'createTexture', 'createBindGroup']) count(device, method, 'allocations')
    let passes = 0, querySet
    const begin = GPUCommandEncoder.prototype.beginRenderPass
    GPUCommandEncoder.prototype.beginRenderPass = function (desc) {
      if (querySet) desc.timestampWrites = {
        querySet, beginningOfPassWriteIndex: 2 * passes, endOfPassWriteIndex: 2 * passes + 1,
      }
      passes++
      return begin.call(this, desc)
    }
    async function pipeline(prefix) {
      const { spatialPipelines } = await import(prefix + '/runtime/fsr.ts')
      const create = await spatialPipelines(device, format, fail)
      const canvas = new OffscreenCanvas(1, 1)
      const ctx = canvas.getContext('webgpu')
      ctx.configure({
        device, format, alphaMode: 'premultiplied',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
      const output = create(ctx, canvas)
      const input = output.scene.getContext('2d', { willReadFrequently: true })
      function draw(image) {
        output.scene.width = image.width
        output.scene.height = image.height
        input.putImageData(image, 0, 0)
      }
      function render(w, h, sharpness) {
        passes = 0
        output.render(null, w, h, '', () => {}, sharpness)
      }
      async function read(w, h, sharpness) {
        render(w, h, sharpness)
        const pitch = Math.ceil(w / 64) * 64
        const buffer = device.createBuffer({
          size: pitch * h * 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        })
        const commands = device.createCommandEncoder()
        commands.copyTextureToBuffer({ texture: ctx.getCurrentTexture() },
          { buffer, bytesPerRow: pitch * 4 }, [w, h])
        device.queue.submit([commands.finish()])
        await buffer.mapAsync(GPUMapMode.READ)
        return { pitch, pixels: new Uint32Array(buffer.getMappedRange()), close: () => buffer.destroy() }
      }
      return { output, draw, render, read }
    }
    const banded = await pipeline('')
    const whole = await pipeline('/whole')

    // Browser timestamps are quantised: a single short band can read as zero.
    // Average each stage over many frames; exclude source import and readback.
    async function measure(w, h) {
      const count = 4 * maxFsrBands
      querySet = device.createQuerySet({ type: 'timestamp', count })
      const resolve = device.createBuffer({
        size: count * 8, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
      })
      const read = device.createBuffer({
        size: count * 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
      const samples = { easuMs: [], rcasMs: [], combinedMs: [], directMs: [] }
      for (const strength of [undefined, 0]) {
        for (let frame = -5; frame < 64; frame++) {
          banded.render(w, h, strength)
          const commands = device.createCommandEncoder()
          commands.resolveQuerySet(querySet, 0, 2 * passes, resolve, 0)
          commands.copyBufferToBuffer(resolve, 0, read, 0, passes * 16)
          device.queue.submit([commands.finish()])
          await read.mapAsync(GPUMapMode.READ)
          const ns = new BigUint64Array(read.getMappedRange())
          const ms = [0, 0]
          for (let i = 0; i < passes; i++) ms[i % 2] += Number(ns[2 * i + 1] - ns[2 * i]) / 1e6
          const total = Number(ns[2 * passes - 1] - ns[0]) / 1e6
          read.unmap()
          if (frame < 0) continue
          if (strength === 0) samples.directMs.push(ms[0])
          else {
            samples.combinedMs.push(total)
            samples.easuMs.push(ms[0])
            samples.rcasMs.push(ms[1])
          }
        }
      }
      querySet.destroy()
      querySet = undefined
      read.destroy()
      resolve.destroy()
      return Object.fromEntries(Object.entries(samples).map(([key, values]) =>
        [key, (values.reduce((a, b) => a + b, 0) / values.length).toFixed(3)]))
    }

    function rgba(pixel) {
      const rgb = [pixel & 255, (pixel >>> 8) & 255, (pixel >>> 16) & 255]
      if (format === 'bgra8unorm') rgb.reverse()
      return [...rgb, pixel >>> 24]
    }
    // At 1:1 these isolated centres and their rings reach RCAS unchanged.
    const patches = [
      [[80, 0, 0], [128, 0, 0]], [[80, 1, 1], [128, 1, 1]],
      [[80, 255, 255], [128, 255, 255]], [[80, 254, 254], [128, 254, 254]],
      [[0, 80, 255], [0, 128, 255]], [[255, 0, 80], [255, 0, 128]],
      [[80, 80, 80], [128, 128, 128]],
      // A channel that touches an endpoint but varies must still limit all three.
      [[80, 0, 0], [128, 1, 0], true], [[80, 255, 0], [128, 254, 0], true],
      [[80, 1, 0], [128, 0, 0], true], [[80, 254, 0], [128, 255, 0], true],
    ]
    const image = new ImageData(9 * patches.length, 9)
    for (let i = 0; i < patches.length; i++) {
      const [ring, centre] = patches[i]
      for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
        const rgb = x === 4 && y === 4 ? centre : ring
        image.data.set([...rgb, 255], 4 * (y * image.width + i * 9 + x))
      }
    }
    banded.draw(image)
    async function centres(sharpness) {
      const frame = await banded.read(image.width, image.height, sharpness)
      const samples = patches.map((_, i) => {
        const pixel = frame.pixels[frame.pitch * 4 + i * 9 + 4]
        return rgba(pixel)
      })
      frame.close()
      return samples
    }
    const off = await centres(0)
    const initial = { ...banded.output.stats }
    check(passes === 1 && initial.rcas === 0 && initial.easu === 1 && initial.scratchBytes === 0,
      'Zero sharpness ran RCAS or allocated scratch')
    const normal = await centres()
    check(normal[0][0] === 143 && normal[1][0] === 143,
      'Constant black channel blocked RCAS: ' + normal[0] + ' vs ' + normal[1])
    const { allocations, writes } = counters
    for (const value of [2 ** -0.6, NaN, 2, -1, 1, 1, 0, 0, 0.25]) banded.render(image.width, image.height, value)
    check(counters.allocations === allocations && counters.writes === writes + 3, 'Redundant slider updates')
    const strong = await centres(1)
    for (const [samples, expected] of [[off, 128], [normal, 143], [strong, 155]]) {
      patches.forEach(([ring, centre, limited], i) => {
        const target = centre.map((value, c) => limited || ring[c] === value ? value : expected)
        target.push(255)
        check(samples[i].join() === target.join(), 'RCAS patch ' + i + ': ' + samples[i] + ' vs ' + target)
      })
    }
    check((await centres(2 ** -0.6)).join() === normal.join(), 'Changed default sharpening')

    const flat = new ImageData(7, 5)
    for (let i = 0; i < flat.data.length; i += 4) flat.data.set([0, 153, 255, 255], i)
    banded.draw(flat)
    for (const strength of [0, 1]) {
      const frame = await banded.read(13, 9, strength)
      for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) {
        check(rgba(frame.pixels[y * frame.pitch + x]).join() === '0,153,255,255', 'Changed flat colour')
      }
      frame.close()
    }

    const rows = []
    for (const [width, height, fsrQuality] of [
      [3840, 2160, 'ultra'], [3840, 2160, 'quality'], [3840, 2160, 'balanced'],
      [3840, 2160, 'performance'], [1081, 1987, 'quality'],
    ]) {
      const size = renderPlan({ width, height, fsrQuality }, 'fsr', true)
      const source = new ImageData(size.width, size.height)
      const rgb = new Uint32Array(source.data.buffer)
      for (let i = 0; i < rgb.length; i++) rgb[i] = 0xff000000 | Math.imul(i ^ (i >>> 8), 0x9e3779b1)
      banded.draw(source)
      whole.draw(source)
      const a = await banded.read(width, height)
      check(passes === banded.output.stats.bands * 2, 'Wrong number of passes')
      const b = await whole.read(width, height)
      check(banded.output.stats.bands > 1 && whole.output.stats.bands === 1, 'Expected different band plans')
      let varied = false
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const i = y * a.pitch + x
        if (a.pixels[i] !== b.pixels[i] || a.pixels[i] >>> 24 !== 255) fail('Mismatch at ' + [x, y])
        if (a.pixels[i] !== a.pixels[0]) varied = true
      }
      check(varied, 'Empty output')
      a.close()
      b.close()
      const { stats, afterSubmit } = banded.output
      const { scratchBytes, rcas } = stats
      banded.render(width, height, 0)
      check(passes === 1 && stats.bands === 1 && stats.scratchBytes === scratchBytes && stats.rcas === rcas,
        'Direct path must skip RCAS without reallocating')
      afterSubmit()
      banded.render(width, height, 0)
      const pending = afterSubmit()
      check(pending instanceof Promise, 'Direct output lost GPU backpressure')
      await pending
      const times = timings ? await measure(width, height) : {}
      rows.push({ fsrQuality, width, height, input: size.width + 'x' + size.height, identical: width * height, ...times })
    }
    const error = await device.popErrorScope()
    if (error) fail(error.message)
    whole.output.dispose()
    banded.output.dispose()
    return { format, vendor: adapter.info.vendor, architecture: adapter.info.architecture, rows }
  }, process.argv.includes('--timings'))
  assert.deepEqual(errors, [])
  console.log(results.vendor, results.architecture, results.format)
  console.table(results.rows)
} finally {
  await browser.close()
}
