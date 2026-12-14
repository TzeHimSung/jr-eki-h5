// Tests exercise the production output in a fresh browser profile.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'
import { selectionTests, testRecovery } from './selection.mjs'

async function checkWalkLanguage(page, shot) {
  await page.click('#sound')
  await page.click('#gear')
  await page.selectOption('#quality', '0')
  await page.locator('#sens').press('ArrowRight')
  await page.check('#stats')
  const state = () =>
    page.evaluate(() => ({
      pos: walk.c.p.toArray(),
      yaw: walk.c.yaw,
      mode: walk.mode,
      quality: document.querySelector('#quality').value,
      sensitivity: document.querySelector('#sens').value,
      fps: document.querySelector('#stats').checked,
      sound: document.querySelector('#sound').getAttribute('aria-pressed'),
      contexts: visitStats.created,
    }))
  const before = await state()
  await page.selectOption('#language', 'en')
  assert.deepEqual(await state(), before)
  assert.equal(await page.title(), 'Osaka Station · JR Station Walk')
  assert.equal(await page.textContent('#settings h2'), 'Walk Settings')
  assert.equal(await page.getAttribute('#sound', 'title'), 'Turn off ambient sound')
  assert.equal(await page.getAttribute('#gear', 'aria-label'), 'Settings')
  assert.equal(await page.textContent('#place'), 'Central North Gate · Atrium Plaza')
  await shot('settings-en')
  await page.click('#resume')
  assert.match(await page.textContent('#direction'), /Grand Front North Building/)
  await page.keyboard.press('Tab')
  assert.equal(await page.textContent('#atlas-label'), 'Umeda Map')
  assert.equal(await page.textContent('#navigate'), 'Cancel Navigation')
  assert.equal(await page.textContent('#selection h2'), 'Grand Front North Building')
  assert.match(await page.textContent('#selection small'), /グランフロント大阪 北館/)
  assert.equal(await page.locator('#destinations button').count(), 24)
  assert.doesNotMatch(await page.textContent('#destinations'), /\p{Script=Han}/u)
  await shot('map-en')
  await page.setViewportSize({ width: 1024, height: 640 })
  const selection = await page.locator('#selection').boundingBox()
  const legend = await page.locator('#key').boundingBox()
  assert.ok(selection.y + selection.height < legend.y)
  const fitsOneLine = await page.locator('#selection h2').evaluate((h) => {
    return h.offsetHeight <= Math.ceil(parseFloat(getComputedStyle(h).lineHeight))
  })
  assert.ok(fitsOneLine)
  await page.setViewportSize({ width: 1920, height: 1080 })
  for (const query of ['北馆', 'Grand Front NORTH', 'グランフロント大阪 北館']) {
    await page.fill('#search', query)
    assert.equal(await page.locator('#destinations button:visible').count(), 1)
    assert.ok(await page.isVisible('[data-place=grandFrontNorth]'))
  }
  await page.keyboard.press('Tab')
  await page.keyboard.press('e')
  assert.equal(await page.textContent('#info h2'), 'Central North Gate · Atrium Plaza')
  assert.match(await page.textContent('#info small'), /アトリウム広場/)
  assert.match(await page.textContent('#info p'), /Osaka Station/)
  await page.click('#dismiss')
  await page.click('#gear')
  await page.selectOption('#language', 'zh-CN')
  assert.deepEqual(await state(), before)
  assert.equal(await page.title(), '大阪站 · JR 车站漫游')
  assert.equal(await page.getAttribute('#sound', 'title'), '关闭环境声')
  await page.uncheck('#stats')
  await page.locator('#sens').press('ArrowLeft')
  await page.selectOption('#quality', '1')
  await page.click('#resume')
  await page.click('#sound')
  assert.match(await page.textContent('#direction'), /Grand Front 北馆/)
}

const app = await preview({ preview: { port: 0, host: '127.0.0.1', open: false } })
const base = app.resolvedUrls.local[0]
const dir = '.cache/screens'
mkdirSync(dir, { recursive: true })
try {
  for (const channel of (process.env.BROWSERS || 'chrome,msedge').split(',')) {
    const browser = await chromium.launch({ channel, headless: true })
    try {
      const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1920, height: 1080 } })
      page.setDefaultTimeout(7500)
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      page.on('response', (r) => {
        if (!r.ok() && r.status() !== 304) errors.push(r.url())
      })
      const shot = async (name) =>
        page.screenshot({ path: dir + '/' + channel + '-' + name + '.jpg', quality: 92 })
      const key = (k) => page.keyboard.press(k)
      const state = () =>
        page.evaluate(() => ({
          mode: walk.mode,
          pos: walk.c.p.toArray(),
          yaw: walk.c.yaw,
          lock: !!document.pointerLockElement,
        }))
      const mode = async (m) => assert.equal((await state()).mode, m)
      const selection = await selectionTests(page, shot)
      await page.goto(base + '?test=1')
      await selection.menu()
      const t = Date.now()
      await page.waitForFunction(() => !!window.walk, null, { timeout: 45000 })
      await page.waitForTimeout(200)
      console.log(
        channel,
        'start in ms',
        Date.now() - t,
        await page.evaluate(() =>
          walk.gl.getParameter(walk.gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),
        ),
      )
      await shot('north-plaza')
      const spawn = await state()
      assert.deepEqual(spawn.pos, [0, 6, -79])
      assert.equal(spawn.yaw, Math.PI)
      await mode('play')
      await page.keyboard.down('w')
      await page.waitForTimeout(420)
      await page.keyboard.down('Tab')
      await page.keyboard.down('Tab')
      await page.keyboard.up('Tab')
      await mode('map')
      const before = await state()
      await page.waitForTimeout(270)
      assert.deepEqual((await state()).pos, before.pos)
      await page.keyboard.up('w')
      assert.ok(before.pos[2] > spawn.pos[2] + 0.15)
      await shot('map')
      await key('Tab')
      await mode('play')
      await page.waitForTimeout(150)
      assert.deepEqual((await state()).pos, before.pos)
      await key('m')
      await page.click('#floors button:has-text("2F")')
      await page.click('#plus')
      await page.mouse.move(960, 510)
      await page.mouse.down()
      await page.mouse.move(914, 476, { steps: 4 })
      await page.mouse.up()
      await page.mouse.wheel(0, 160)
      await page.fill('#search', 'grand front')
      assert.equal(await page.locator('#destinations button:visible').count(), 2)
      await page.click('#destinations button:has-text("Grand Front 北馆")')
      await page.click('#navigate')
      await mode('play')
      await page.waitForFunction(() => document.querySelector('#direction').textContent.includes('北馆'))
      await page.waitForTimeout(180)
      await shot('navigation')
      await checkWalkLanguage(page, shot)
      await key('Tab')
      await page.click('#centre')
      await key('Escape')
      await mode('play')
      await key('Tab')
      await page.click('#navigate')
      await mode('play')
      assert.equal(await page.isVisible('#direction'), false)
      await key('e')
      await mode('info')
      await page.click('#infoMap')
      await mode('map')
      await key('Tab')
      await key('h')
      assert.equal(await page.isVisible('#hud'), false)
      await key('h')
      await page.click('#sound')
      await page.click('#sound')
      await page.click('#gear')
      await page.selectOption('#quality', '2')
      await page.click('#resume')
      await page.waitForTimeout(320)
      await page.click('#gear')
      await page.selectOption('#quality', '0')
      await page.click('#shortcut')
      assert.equal((await state()).pos[1], 18)
      await page.click('#gear')
      await page.click('#home')
      assert.deepEqual((await state()).pos, spawn.pos)
      assert.equal((await state()).yaw, spawn.yaw)
      await page.mouse.move(700, 450)
      await page.mouse.down()
      await page.mouse.move(840, 550, { steps: 8 })
      await page.mouse.up()
      assert.ok((await state()).yaw !== before.yaw)
      await page.mouse.wheel(0, -190)
      await page.mouse.click(900, 520)
      await page.waitForTimeout(150)
      const locked = (await state()).lock
      await key('Tab')
      await mode('map')
      await page.waitForTimeout(200)
      assert.equal((await state()).lock, false)
      await key('Tab')
      await page.waitForTimeout(200)
      await mode('play')
      if (locked) assert.equal((await state()).lock, true, 'Tab must restore mouse capture')
      console.log(channel, 'lock and relock', locked, (await state()).lock)
      await page.evaluate(() => document.exitPointerLock())
      await page.evaluate(() => walk.setQuality(1))
      for (const [name, x, y, z, angle] of [
        ['plaza', -3.5, 18, 17, 0.035],
        ['grand-front-view', 0, 6, -79, 0],
        ['concourse', 0, 0, 2, 0],
        ['GrandFront', -4, 6, -123, 0],
        ['park', -114, 0, -87, 1.13],
        ['Hankyu', 118, 0, -20, 2.9],
        ['Hanshin', 2, -6, 84, 1.57],
        ['KITTE', -107, 0, 51, 3.12],
      ]) {
        await page.evaluate((args) => walk.c.warp(...args), [x, y, z, angle])
        await page.waitForTimeout(290)
        if (name !== 'plaza') await shot(name)
      }
      for (const [width, height] of [
        [1920, 1080],
        [3440, 1440],
      ]) {
        await page.setViewportSize({ width, height })
        await page.evaluate(() => walk.setQuality(1))
        for (const [name, x, y, z, angle] of [
          ['plaza', -3.5, 18, 17, 0.035],
          ['hall', 0, 0, 17, 0],
          ['north-plaza', 0, 6, -79, Math.PI],
        ]) {
          await page.evaluate((args) => walk.c.warp(...args), [x, y, z, angle])
          await page.waitForTimeout(850)
          const data = await page.evaluate(
            () =>
              new Promise((resolve) => {
                const timings = []
                let start = 0,
                  prev = 0
                function frame(t) {
                  if (!start) start = t
                  if (prev) timings.push(t - prev)
                  prev = t
                  walk.c.turn(0.5, 0)
                  if (t - start < 2100) {
                    requestAnimationFrame(frame)
                    return
                  }
                  timings.sort((a, b) => a - b)
                  const canvas = walk.renderer.domElement
                  resolve({
                    fps: +((1000 * timings.length) / (t - start)).toFixed(1),
                    p95_ms: +timings[Math.floor(timings.length * 0.95)].toFixed(1),
                    buffer: [canvas.width, canvas.height],
                  })
                }
                requestAnimationFrame(frame)
              }),
          )
          console.log(channel, width, height, name, data)
          if (name === 'north-plaza' && width === 3440) await shot('wide')
        }
      }
      await selection.verifyVisits()
      assert.deepEqual(errors, [])
      await testRecovery(browser, base)
      console.log(channel, 'PASS')
    } finally {
      await browser.close()
    }
  }
} finally {
  await app.close()
}
