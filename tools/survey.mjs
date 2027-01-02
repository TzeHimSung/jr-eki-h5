// Vite preview and fixed photographic checkpoints. No remote images are bundled.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { placeCamera } from './lib/inspectionCamera.mjs'
import { loadStationTools, parseStationArgs } from './stations.mjs'

const { stationId, rest } = parseStationArgs()
const adapter = await loadStationTools(stationId)
const baseline = rest.includes('--baseline')
const scene = rest.includes('--scene')
const baked = scene || rest.includes('--baked')
if (baked && !adapter.lightBake) throw Error(`No static lighting rig for ${stationId}`)
const folder = (baseline ? '.cache/survey-before' : '.cache/survey') + (scene ? '-scene' : baked ? '-baked' : '')
const names = rest.filter((s) => !s.startsWith('--'))
const selected = adapter.surveySpots.filter(([name]) => !names.length || names.includes(name))
if (!selected.length) throw Error('No matching checkpoint')
const app = await preview({ preview: { port: 5194, host: '127.0.0.1', open: false } })
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
    const errors = []
    const problem = (message) => {
      errors.push(message)
      console.error(message)
    }
    page.on('pageerror', (e) => problem(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') problem(msg.text().slice(0, 1500))
    })
    await page.goto(app.resolvedUrls.local[0] + '?test=1')
    await page.click('#menu-toggle')
    if (scene) await page.selectOption('#menu-presentation', 'scene')
    if (!baseline) await page.selectOption('#menu-resolution', '2160p')
    await page.click(`[data-station=${stationId}]`)
    if (baked && !scene) await page.check('#baked-lighting')
    await page.click(`[data-map-station=${stationId}]`)
    await page.waitForFunction(
      () => !!window.walk || document.querySelector('#load-error')?.offsetWidth,
      null,
      { timeout: 65000 },
    )
    if (!(await page.evaluate(() => !!window.walk)))
      throw Error(errors.join('\n') || 'Could not load station ' + stationId)
    if (baked) {
      const { lighting, pipeline } = await page.evaluate(() => walk.inspect())
      if (scene && pipeline.webgpu?.algorithm !== 'scene') throw Error('WebGPU scene fell back')
      if (!lighting.baked?.materials || lighting.shadow) throw Error('Static lighting was not installed')
      console.log('Baked lighting', lighting.baked)
    }
    await page.keyboard.press('h')
    mkdirSync(folder, { recursive: true })
    const measurements = []
    for (const [i, [name, x, y, z, tx, tz, pitch = 0.02, d = 4.85]] of selected.entries()) {
      const yaw = Math.atan2(tx - x, z - tz)
      await page.evaluate(placeCamera, { x, y, z, yaw, pitch, d })
      await page.waitForTimeout(i ? 550 : 2000)
      // Confirm the device has submitted a frame from this viewpoint before
      // capturing. A failed visit can otherwise save the station picker.
      const frame = await page.evaluate(async () => {
        if (!window.walk) return null
        const r = walk.threads.stats
        const { position, colors, error, stale } = await walk.inspect()
        await new Promise(requestAnimationFrame)
        return {
          place: document.querySelector('#place').textContent,
          cam: position,
          colors, error, stale,
          calls: r.calls,
          triangles: r.triangles,
          w: r.width,
          h: r.height,
        }
      })
      if (!frame) throw Error('Visit closed at ' + name + ': ' + errors.slice(-3).join('; '))
      if (frame.error || frame.stale) errors.push('Invalid render at ' + name + ' (GL ' + frame.error + ')')
      const photo = await page.screenshot({ type: 'jpeg', quality: 91, path: folder + '/' + name + '.jpg' })
      const stats = await sharp(photo).stats()
      const deviation = +stats.channels[1].stdev.toFixed(2)
      measurements.push({ name, x, y, z, yaw, pitch, d, deviation, ...frame })
      console.log(name, frame.place, frame.calls, Math.round(frame.triangles / 1000) + 'k', deviation)
      if (!baseline && (deviation < 6 || frame.w !== 3840 || frame.h !== 2160)) errors.push('Check ' + name)
    }
    writeFileSync(folder + '/checkpoints.json', JSON.stringify(measurements, null, 2))
    if (errors.length) throw Error(errors.slice(0, 5).join('\n'))
  } finally {
    await browser.close()
  }
} finally {
  await app.close()
}
