import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { loadStationTools, parseStationArgs } from '../stations.mjs'

const { stationId, rest: flags } = parseStationArgs()
assert.ok(
  flags.every((f) => ['--gl', '--edge', '--reenter', '--smoke', '--4k'].includes(f)),
  'Unknown scene option',
)
assert.ok(!(flags.includes('--gl') && flags.includes('--reenter')), 'Re-entry exercises the scene fallback')
const adapter = await loadStationTools(stationId)
if (!adapter.lightBake) throw Error('Scene lighting not configured for ' + stationId)
const app = await preview({ preview: { host: '127.0.0.1', port: 5297, open: false } })

const channel = flags.includes('--edge') ? 'msedge' : 'chrome'
const mode = flags.includes('--gl') ? 'gl' : 'scene'
const dir = '.cache/native/' + channel + '-' + mode
mkdirSync(dir, { recursive: true })
let browser
try {
  browser = await chromium.launch({ channel, headless: true })
  const page = await browser.newPage({ viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.type(), m.text().slice(0, 600))
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    window.framesSeen = []
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        if (args[1]?.name === 'device')
          this.addEventListener('message', ({ data: d }) => {
            if (d.kind === 'error') console.error(d.error)
            if (d.kind === 'frame') window.framesSeen.push(d.stats)
          })
      }
    }
  })
  await page.goto(app.resolvedUrls.local[0] + '?test=1')
  await page.click('#menu-toggle')
  await page.selectOption('#menu-presentation', mode)
  if (flags.includes('--4k')) await page.selectOption('#menu-resolution', '2160p')
  await page.click('[data-station=' + stationId + ']')

  if (mode === 'gl') await page.check('#baked-lighting')
  await page.click('[data-map-station=' + stationId + ']')
  await page
    .waitForFunction(() => window.walk?.threads && framesSeen.length >= 10, null, { timeout: 90000 })
    .catch(async (e) => {
      console.log((await page.locator('body').innerText()).slice(-650))
      throw e
    })
  const info = await page.evaluate(() => walk.inspect())
  console.log(
    JSON.stringify({ w: info.w, h: info.h, colors: info.colors, stats: info.pipeline.webgpu, gpu: info.gpu }),
  )
  await page.screenshot({ path: dir + '/start.png' })
  assert.equal(info.error, 0)
  assert.ok(info.colors > 10)
  if (mode === 'scene') {
    assert.equal(info.pipeline.webgpu?.algorithm, 'scene')
    assert.equal(info.pipeline.webgpu.handoffs, 0)
    assert.equal(info.pipeline.webgpu.visibility.colors, info.colors)
    assert.ok(info.lighting.baked?.pages && !info.lighting.shadow)
    assert.ok(info.pipeline.webgpu.skinned > 0)
    assert.ok(info.pipeline.webgpu.visibility.indirect > 0 && info.pipeline.webgpu.visibility.visible > 0)
    assert.ok(info.pipeline.webgpu.visibility.occluders > 0)
    assert.ok(info.pipeline.webgpu.transparent > 0)
  }
  if (!flags.includes('--smoke')) {
    const t = adapter.world.places.find((p) => p.id === adapter.turnTarget.placeId)
    await page.keyboard.press('m')
    await page.fill('#search', t.name['zh-CN'])
    await page.click('[data-place=' + t.id + ']')
    await page.click('#navigate')
    await page.waitForFunction(() => !document.getElementById('direction').hidden)
    const route = await page.evaluate((p) => walk.threads.guide(p)(walk.c.p), { x: t.x, y: t.y, z: t.z })
    assert.ok(route.length > 1)
    const outcome = await page.evaluate(
      (points) =>
        new Promise((resolve) => {
          framesSeen.length = 0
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
              resolve({ reached: i, total: points.length, seconds, samples: framesSeen.length })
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

    await page.screenshot({ path: dir + '/end.png' })
    const end = await page.evaluate(() => walk.inspect())
    if (mode === 'scene') {
      assert.equal(end.pipeline.webgpu.algorithm, 'scene')
      assert.equal(end.pipeline.webgpu.handoffs, 0)
      assert.ok(end.pipeline.webgpu.textures.uploaded > info.pipeline.webgpu.textures.uploaded)
      assert.ok(end.colors > 10)
    }
    console.log('end', JSON.stringify(end.pipeline.webgpu))
    const frames = await page.evaluate((n) => framesSeen.slice(1, n), outcome.samples)
    writeFileSync(dir + '/frames.json', JSON.stringify({ info, outcome, frames, end }))
    const med = (key) => frames.map((f) => f[key]).sort((a, b) => a - b)[frames.length >> 1]
    console.log(outcome, {
      frames: frames.length,
      device: med('deviceMs'),
      interval: med('interval'),
      triangles: med('triangles'),
      calls: med('calls'),
    })
  }
  async function exit() {
    await page.keyboard.press('Escape')
    await page.click('#stations')
    await page.waitForSelector('#menu', { state: 'visible' })
    for (let i = 0; i < 80 && page.workers().length; i++) await page.waitForTimeout(100)
    assert.equal(page.workers().length, 0)
    assert.equal(await page.locator('#game canvas').count(), 0)
  }
  if (flags.includes('--reenter')) {
    await page.keyboard.press('Escape')
    assert.ok(await page.locator('#ssgi').isDisabled())
    await page.selectOption('#resolution', '720p')
    await page.selectOption('#effects', 'fast')
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => framesSeen.at(-1).height === 720)
    const small = await page.evaluate(() => walk.inspect())
    assert.equal(small.pipeline.webgpu.algorithm, 'scene')
    assert.ok(small.colors > 10)
    await exit()
    await page.route('**/lighting.gi', (route) => route.fulfill({ status: 200, body: 'invalid atlas' }))
    await page.evaluate(() => {
      framesSeen.length = 0
    })
    await page.click('#menu-toggle')
    await page.selectOption('#menu-presentation', 'scene')
    await page.click('[data-station=' + stationId + ']')
    await page.click('[data-map-station=' + stationId + ']')
    await page.waitForFunction(() => window.walk?.threads && framesSeen.length >= 5, null, { timeout: 120000 })
    const fallback = await page.evaluate(() => walk.inspect())
    console.log('fallback', fallback.pipeline.webgpu, fallback.lighting.shadow)
    assert.equal(fallback.pipeline.webgpu?.algorithm, 'native')
    assert.ok(!fallback.lighting.baked && fallback.lighting.shadow > 0 && fallback.colors > 10)
  }
  await exit()
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await app.close()
}
