import { chromium } from 'playwright-core'
import { build, preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { parseStationArgs, loadStationTools } from '../stations.mjs'

const { stationId } = parseStationArgs()
const adapter = await loadStationTools(stationId)
const root = process.cwd(),
  work = resolve(root, '.cache/webgpu', stationId)
const outDir = resolve(work, 'dist')
const write = (name, body) => writeFileSync(resolve(work, 'raw', name), body)
mkdirSync(resolve(work, 'raw'), { recursive: true })
// Instrument only the diagnostic build. Fail if the device frame boundaries change.
function instrument() {
  return {
    name: 'capture-device',
    enforce: 'pre',
    transform(code, id) {
      if (!id.replaceAll('\\', '/').endsWith('/src/core/runtime/device.ts')) return
      const insert = (a, b) => {
        assert.equal(code.split(a).length, 2, a)
        code = code.replace(a, () => b)
      }
      const key = 'const cam = walkCamera(renderer.capabilities.reversedDepthBuffer)'
      insert(key, key + '\nstationCapture(T,renderer,scene,cam)\n')
      insert('renderer.info.reset()', 'renderer.info.reset();globalThis.__clusters.begin(frame)')
      insert(
        'if (boot.debug && frame.inspect) cam.updateMatrixWorld = original',
        'globalThis.__clusters.end(); if (boot.debug && frame.inspect) cam.updateMatrixWorld = original',
      )
      return "import {stationCapture} from '../../../tools/webgpu/tap.js'\n" + code
    },
  }
}
const sink = {
  name: 'local-frames',
  configurePreviewServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url.startsWith('/__capture/')) return next()
      const id = req.url.slice('/__capture/'.length)
      if (
        req.method !== 'POST' ||
        !/^([gscpemt]\d{1,9})$/.test(id) ||
        req.headers['sec-fetch-site'] !== 'same-origin'
      ) {
        res.statusCode = 400
        return res.end()
      }
      try {
        const parts = []
        let n = 0
        for await (const buf of req) {
          n += buf.length
          if (n > 80 * 1024 * 1024) {
            res.statusCode = 413
            return res.end()
          }
          parts.push(buf)
        }
        write(id + '.bin', Buffer.concat(parts))
        res.statusCode = 204
        res.end()
      } catch (e) {
        next(e)
      }
    })
  },
}
await build({
  root,
  base: './',
  configFile: false,
  logLevel: 'warn',
  worker: { format: 'es', plugins: () => [instrument()] },
  plugins: [instrument()],
  build: { outDir, emptyOutDir: false, chunkSizeWarningLimit: 4500 },
})
const app = await preview({
  root,
  plugins: [sink],
  configFile: false,
  build: { outDir },
  preview: { host: '127.0.0.1', port: 5296, open: false },
})
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    window.framesSeen = []
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        if (args[1]?.name === 'device')
          this.addEventListener('message', ({ data: d }) => {
            if (d.kind === 'frame') window.framesSeen.push(d.stats)
          })
      }
    }
  })
  await page.goto(app.resolvedUrls.local[0] + '?test=1')
  await page.click('#menu-toggle')
  await page.click('[data-station=' + stationId + ']')
  await page.check('#baked-lighting')
  await page.click('[data-map-station=' + stationId + ']')
  await page.waitForFunction(() => window.walk?.threads && framesSeen.length >= 15, null, { timeout: 120000 })
  const info = await page.evaluate(() => walk.inspect())
  assert.equal(info.error, 0)
  assert.ok(info.lighting.baked, 'Baked lighting failed to load')
  assert.equal(info.lighting.shadow, 0)
  assert.ok(!/SwiftShader|WARP/.test(info.gpu))
  const tap = page.workers().find((w) => w.url().includes('device.worker'))
  assert.ok(tap)
  const t = adapter.world.places.find((p) => p.id === adapter.turnTarget.placeId)
  await page.keyboard.press('m')
  await page.fill('#search', t.name['zh-CN'])
  await page.click('[data-place=' + t.id + ']')
  await page.click('#navigate')
  await page.waitForFunction(() => !document.getElementById('direction').hidden)
  const route = await page.evaluate((p) => walk.threads.guide(p)(walk.c.p), { x: t.x, y: t.y, z: t.z })
  assert.ok(route.length > 1)
  await tap.evaluate(() => (globalThis.__clusters.armed = true))
  const outcome = await page.evaluate(
    (points) =>
      new Promise((resolve) => {
        const c = walk.c,
          start = performance.now(),
          yaw = c.yaw
        let i = 0,
          prev = -1,
          stuck = 0
        function steer() {
          while (i < points.length && c.p.distanceTo(points[i]) < 0.42) i++
          if (prev !== i) stuck = performance.now()
          prev = i
          const seconds = (performance.now() - start) / 1000,
            elapsed = performance.now() - stuck
          c.keys.clear()
          if (i === points.length || elapsed > 2400 || seconds > 120) {
            resolve({ reached: i, total: points.length, seconds })
            return
          }
          const p = points[i],
            heading = Math.atan2(p.x - c.p.x, c.p.z - p.z),
            target = elapsed > 175 ? heading : yaw + seconds * 1.92 + 0.54 * Math.sin(2.25 * seconds),
            d = target - c.yaw
          c.turn(Math.atan2(Math.sin(d), Math.cos(d)) / 0.0028, 0)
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
  assert.equal(outcome.reached, route.length)
  assert.equal(await page.locator('#level').textContent(), adapter.turnTarget.expectedLevel)
  const result = await tap.evaluate(async () => {
    const c = globalThis.__clusters
    c.armed = false
    await c.maps()
    await Promise.all(c.jobs)
    return JSON.stringify({ textures: c.textures, rows: c.rows, geo: c.geo, failures: c.failures })
  })
  const data = JSON.parse(result)
  assert.deepEqual(data.failures, [])
  const frames = await page.evaluate(() =>
    framesSeen.map(({ id, calls, triangles, width, height }) => ({ id, calls, triangles, width, height })),
  )
  for (const r of data.rows) assert.deepEqual(r.actual, [r.ct, r.tri])
  write('capture.json', JSON.stringify({ ...data, frames, outcome, renderer: info.gpu }))
  console.log(outcome, data.rows.length, 'samples', info.gpu)
  await page.keyboard.press('Escape')
  await page.click('#stations')
  await page.waitForSelector('#menu', { state: 'visible' })
  for (let i = 0; i < 80 && page.workers().length; i++) await page.waitForTimeout(100)
  assert.equal(page.workers().length, 0)
  assert.equal(await page.locator('#game canvas').count(), 0)
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await app.close()
}
