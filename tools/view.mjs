// Local art review. Run against the dev server with an optional camera tour.
import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const [w, h, ...tour] = process.argv.slice(2)
  const page = await browser.newPage({ viewport: { width: +w || 1440, height: +h || 900 } })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 2500))
  })
  page.on('pageerror', (e) => console.log(e))
  await page.goto((process.env.GAME_URL || 'http://127.0.0.1:5188/') + '?test=1')
  await page.click('[data-station="osaka"]')
  await page.waitForFunction(() => window.walk, null, { timeout: 25000 })
  for (const stop of tour.length ? tour : ['first']) {
    const [name, ...vals] = stop.split(',')
    if (name === 'map') await page.keyboard.press('Tab')
    else if (vals.length)
      await page.evaluate((values) => {
        const [x, y, z, a = 0, pitch = 0.135, d = 4.85] = values
        const c = window.walk.c
        c.warp(x, y, z, a)
        c.turn(0, (pitch - 0.068) / 0.0025)
        c.zoom((d - 4.85) / 0.005)
      }, vals.map(Number))
    await page.waitForTimeout(1050)
    await page.screenshot({ path: '.cache/' + name + '.jpg', quality: 91 })
    console.log(
      name,
      await page.evaluate(() => {
        const { renderer: r, c, fps, cam } = window.walk
        return [
          c.p.toArray(),
          cam.position.toArray(),
          r.info.render.calls,
          r.info.render.triangles,
          r.domElement.width,
          fps,
        ]
      }),
    )
  }
} finally {
  await browser.close()
}
