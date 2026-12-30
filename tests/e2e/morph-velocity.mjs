// node tests/e2e/morph-velocity.mjs
// Read the actual WebGPU velocity attachment for two stationary rigs with
// different faces. No change of camera or joints can mask a missing morph.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const app = await createServer({
  server: { host: '127.0.0.1', port: 5271, watch: null },
  optimizeDeps: { entries: [], include: ['three'] },
})
let browser
try {
  await app.listen()
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  const page = await browser.newPage()
  await page.route('**/probe.html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.goto(app.resolvedUrls.local[0] + 'probe.html')
  const samples = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { objectMotion } = await import('/src/core/objectMotion.ts')
    const { velocityPipeline, velocityPass } = await import('/src/core/runtime/velocity.ts')
    const adapter = await navigator.gpu?.requestAdapter()
    if (!adapter) throw Error('WebGPU adapter required')
    const device = await adapter.requestDevice()
    device.pushErrorScope('validation')
    const create = device.createTexture.bind(device)
    let field
    device.createTexture = desc => {
      if (desc.format !== 'rgba16float') return create(desc)
      field = create({ ...desc, usage: desc.usage | GPUTextureUsage.COPY_SRC })
      return field
    }
    const flow = objectMotion(new T.Scene())
    const pass = velocityPass(device, await velocityPipeline(device), flow)
    pass.resize(128, 128)
    const plane = new T.PlaneGeometry(0.7, 0.8)
    plane.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(16), 4))
    plane.setAttribute('skinWeight', new T.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4))
    plane.morphTargetsRelative = true
    plane.morphAttributes.position = Array.from({ length: 6 }, (_, i) => {
      const delta = new T.Float32BufferAttribute(new Float32Array(12), 3)
      for (let j = 0; j < 4; j++) delta.setXYZ(j, i === 5 ? 0.125 : 0, i === 2 ? -0.25 : 0, 0)
      return delta
    })
    const left = {}, right = {}, camera = new T.Matrix4()
    const record = (id, jaw, gaze) => {
      const matrix = new T.Matrix4().makeTranslation(id === left ? -0.5 : 0.5, 0, 0.5)
      flow.skin(id, plane, new Float32Array(matrix.elements), 0, 1, undefined, [0, 0, jaw, 0, 0, gaze])
    }
    flow.begin()
    record(left, 0, -0.5)
    record(right, 1, 0)
    flow.begin()
    record(right, 0, 0)
    record(left, 1, 0.5)
    const buffer = device.createBuffer({ size: 1024, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    const encoder = device.createCommandEncoder()
    pass.draw(encoder, camera, camera, false, true)
    encoder.copyTextureToBuffer({ texture: field, origin: [0, 64] }, { buffer, bytesPerRow: 1024 }, [128, 1])
    device.queue.submit([encoder.finish()])
    const error = await device.popErrorScope()
    if (error) throw Error(error.message)
    await buffer.mapAsync(GPUMapMode.READ)
    const row = new Float16Array(buffer.getMappedRange())
    const result = [32, 96].map(x => [row[x * 4], row[x * 4 + 1]])
    buffer.unmap()
    buffer.destroy()
    pass.dispose()
    device.destroy()
    return result
  })
  // Interpolation followed by rgba16float storage may round one ULP.
  const expected = [[-0.0625, -0.125], [0, 0.125]]
  for (const [i, values] of samples.entries())
    for (const [j, value] of values.entries())
      assert.ok(Math.abs(value - expected[i][j]) <= 1 / 8192, JSON.stringify(samples))
  console.log('Per-instance WebGPU facial motion in normalized screen coordinates', samples)
} finally {
  await browser?.close()
  await app.close()
}
