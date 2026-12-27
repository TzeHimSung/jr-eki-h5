// Local art review. Defaults to dist; GAME_URL may point to the Vite dev server.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { parseStationArgs } from './stations.mjs'

const { stationId, rest } = parseStationArgs()
const server = process.env.GAME_URL
  ? undefined
  : await preview({ preview: { port: 5191, host: '127.0.0.1', open: false } })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const [w, h, ...tour] = rest
  const page = await browser.newPage({ viewport: { width: +w || 1440, height: +h || 900 } })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 2500))
  })
  page.on('pageerror', (e) => console.log(e))
  await page.goto((process.env.GAME_URL || server.resolvedUrls.local[0]) + '?test=1')
  if (await page.isVisible('#menu-toggle')) await page.click('#menu-toggle')
  await page.click(`[data-station="${stationId}"]`)
  await page.click(`[data-map-station="${stationId}"]`)
  await page.waitForFunction(() => window.walk || document.querySelector('#load-error')?.offsetWidth, null, {
    timeout: 45000,
  })
  if (!(await page.evaluate(() => !!window.walk))) throw Error('failed to load')
  if (process.env.HIDE_HUD) await page.keyboard.press('h')
  let distance = 4.85
  for (const stop of tour.length ? tour : ['first']) {
    const [name, ...vals] = stop.split(',')
    if (name === 'map') await page.keyboard.press('Tab')
    else if (vals.length)
      await page.evaluate(
        ({ values, previous }) => {
          const [x, y, z, a = 0, pitch = 0.135, d = 4.85] = values
          const c = window.walk.c
          c.warp(x, y, z, a)
          c.turn(0, (pitch - c.pitch) / 0.0025)
          c.zoom((d - previous) / 0.005)
        },
        { values: vals.map(Number), previous: distance },
      )
    if (vals.length) distance = Number(vals[5] ?? 4.85)
    await page.waitForTimeout(1050)
    await page.screenshot({ path: '.cache/' + name + '.jpg', quality: 91 })
    console.log(
      name,
      await page.evaluate(async () => {
        const { c, fps, threads } = window.walk
        const { position } = await walk.inspect()
        return [
          c.p.toArray(),
          position,
          threads.stats.calls,
          threads.stats.triangles,
          threads.stats.width,
          fps,
        ]
      }),
    )
  }
} finally {
  await browser.close()
  await server?.close()
}
