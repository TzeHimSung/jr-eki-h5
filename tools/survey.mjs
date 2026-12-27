// Vite preview and fixed photographic checkpoints. No remote images are bundled.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { loadStationTools, parseStationArgs } from './stations.mjs'

const { stationId, rest } = parseStationArgs()
const adapter = await loadStationTools(stationId)
const baseline = rest.includes('--baseline')
const folder = baseline ? '.cache/survey-before' : '.cache/survey'
const names = rest.filter((s) => !s.startsWith('--'))
const selected = adapter.surveySpots.filter(([name]) => !names.length || names.includes(name))
if (!selected.length) throw Error('No matching checkpoint')
const app = await preview({ preview: { port: 5194, host: '127.0.0.1', open: false } })
try {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 1500))
    })
    await page.goto(app.resolvedUrls.local[0] + '?test=1')
    await page.click('#menu-toggle')
    if (!baseline) await page.selectOption('#menu-resolution', '2160p')
    await page.click(`[data-station=${stationId}]`)
    await page.click(`[data-map-station=${stationId}]`)
    await page.waitForFunction(
      () => !!window.walk || document.querySelector('#load-error')?.offsetWidth,
      null,
      { timeout: 65000 },
    )
    if (!(await page.evaluate(() => !!window.walk)))
      throw Error(errors.join('\n') || 'Could not load station ' + stationId)
    await page.keyboard.press('h')
    mkdirSync(folder, { recursive: true })
    const measurements = []
    let previous = 4.85
    for (const [i, [name, x, y, z, tx, tz, pitch = 0.02, d = 4.85]] of selected.entries()) {
      const yaw = Math.atan2(tx - x, z - tz)
      await page.evaluate(
        ([x, y, z, a, p, d, last]) => {
          const c = walk.c
          c.warp(x, y, z, a)
          c.turn(0, (p - (c.pitch ?? (x === 0 && y === 6 && z === -95 ? -0.048 : 0.068))) / 0.0025)
          c.zoom((d - last) / 0.005)
        },
        [x, y, z, yaw, pitch, d, previous],
      )
      previous = d
      await page.waitForTimeout(i ? 550 : 2000)
      const photo = await page.screenshot({ type: 'jpeg', quality: 91, path: folder + '/' + name + '.jpg' })
      const stats = await sharp(photo).stats()
      const frame = await page.evaluate(async () => {
        const r = walk.threads.stats
        const { position } = await walk.inspect()
        return {
          place: document.querySelector('#place').textContent,
          cam: position,
          calls: r.calls,
          triangles: r.triangles,
          w: r.width,
          h: r.height,
        }
      })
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
