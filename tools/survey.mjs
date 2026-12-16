// Vite preview and fixed photographic checkpoints. No remote images are bundled.
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

// ID, person position (x,y,z), look target (x,z), pitch, distance.
// Entries outside the previous walkable area still inspect the same location.
const stations = [
  ['atrium', 0, 6, -95, 0, -64, -0.048],
  ['atrium-wide', 0, 6, -103, 0, -56, -0.15],
  ['lucua', 50.79, 6, -74.73, 66, -76.9, 0.023],
  ['lucua1100', -47, 6, -79, -59, -54],
  ['carillon', 137.8, 6, -70.62, 141.6, -77.3, -0.286, 6.3],
  ['bridge', 0, 12, 1, 9, 1],
  ['plaza', 0, 18, 17, 2, -22, -0.12],
  ['silver', 2, 18, 9, -4, 22, -0.18],
  ['clock', 0, 18, -12, 4, -21, -0.12],
  ['trains', -15, 18, 4, -124, -2, 0.45],
  ['central', 0, 0, 2, 0, -35],
  ['ticket', -7, 0, 4, -17, 2.36, 0.039],
  ['west', -214, 0, -3.2, -201, -5],
  ['sakura', -103.8, 0, 50, -102, 37],
  ['midosuji', 121, 0, -7.2, 108, -9],
  ['gate-south', 77.2, 0, 59, 79, 46],
  ['umekita', -175.77, -6, -177.22, -184, -169, -0.17],
  ['transfer', -183, -12, -102, -183, -122],
  ['track1', 0, 6, 43, -85, 43],
  ['track7', 0, 6, -6, 93, -6],
  ['track21', -131, -12, -160, -131, -206],
  ['track24', -152, -12, -160, -151, -111],
  ['northbridge', 0, 6, -111, 1, -150, -0.12],
  ['northview', 0, 6, -130, 0, -96, -0.13],
  ['gfo-south', 0, 6, -168, 0, -220],
  ['gfo-west', -11, 6, -168, -15, -168, 0, 2.7],
  ['gfo-north', 13, 6, -325, 27, -388, -0.14],
  ['links', 111, 6, -162, 172, -167],
  ['umekita-plaza', -49, 0, -144, -20, -187, -0.08],
  ['green', -169, 0, -221, -126, -238, -0.11],
  ['fountain', -150, 0, -185, -150, -164],
  ['forest', -132, 0, -416, -185, -483, -0.04],
  ['hirameki', -153, 6, -359, -163, -390, -0.03],
  ['sky-approach', -231, 0, -455, -283, -551, -0.29],
  ['sky-tower', -266, 0, -511, -295, -571, -0.44],
  ['sky-base', -285, 0, -545, -291, -577, -0.09],
  ['inogate', -209, 6, -80, -222, -81],
  ['kitte', -181, 0, 65, -205, 87, -0.13],
  ['jp-tower', -176, 0, 50, -246, 88, -0.2],
  ['herbis', -226, -6, 154, -266, 198],
  ['hilton', -115, -6, 237, -193, 262],
  ['garden', -176, -6, 110, -214, 110],
  ['nishi', -101, -6, 237, -91, 151],
  ['kitashinchi', -69, -6, 424, -86, 322],
  ['diamor', 0, -6, 255, -2, 275, -0.14],
  ['south', 0, 6, 83, 0, 98],
  ['daimaru', -12, 0, 88, -23, 98],
  ['hanshin', 2, -6, 139, 66, 139],
  ['hankyu', 300, 6, -81, 320, -121],
  ['arcade', 247, 0, 15, 308, 15],
  ['walkway', 296, 0, -17, 296, 25],
  ['hep-sun', 301, 0, 44, 419, 50, -0.22],
  ['hep', 368, 0, 47, 419, 50, -0.36],
  ['navio', 306, 0, 73, 359, 110, -0.24],
  ['chaya', 451, 0, -239, 510, -277, -0.12],
  ['nu', 504, 0, -231, 510, -277, -0.17],
  ['whity', 245, -6, 99, 314, 105],
  ['higashi', 221, -6, 243, 200, 358],
  ['metro', 184, -6, 3, 185, -23],
  ['izumi', 457, -6, 296, 500, 331],
  ['lucua-1f', 69.65, 0, -66.73, 71.6, -72.94, 0.012],
  ['lucua-bus', 32.83, 0, -85.84, 33.6, -76.8, -0.104],
  ['carillon-tea', 132.5, 6, -67.85, 126.9, -67.111, -0.09],
  ['tea-bar', 122, 6, -65.96, 120.94, -69.25, 0.021],
  ['west-piers', -185.17, 0, -8.192, -175.1, -6.689, -0.026],
  ['sakura-m2', -107, 3, 25.97, -107, 33, 0.068],
  ['eki-marche', -52.76, 0, 6.352, -48, 4],
  ['paid-crossing', -98.85, 3, 27.116, -76.2, 26.49, 0.028],
  ['paid-east', -46.42, 3, 27.16, -68.84, 26.25, 0.04],
]
const baseline = process.argv.includes('--baseline')
const folder = baseline ? '.cache/survey-before' : '.cache/survey'
const names = process.argv.slice(2).filter((s) => !s.startsWith('--'))
const selected = stations.filter(([name]) => !names.length || names.includes(name))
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
    await page.click('[data-station=osaka]')
    await page.waitForFunction(
      () => !!window.walk || document.querySelector('#load-error')?.offsetWidth,
      null,
      { timeout: 65000 },
    )
    if (!(await page.evaluate(() => !!window.walk))) throw Error(errors.join('\n') || 'Could not load Osaka')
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
      const frame = await page.evaluate(() => {
        const r = walk.renderer
        return {
          place: document.querySelector('#place').textContent,
          cam: walk.cam.position.toArray(),
          calls: r.info.render.calls,
          triangles: r.info.render.triangles,
          w: r.domElement.width,
          h: r.domElement.height,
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
