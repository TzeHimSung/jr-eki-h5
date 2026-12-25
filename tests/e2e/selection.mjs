import { once } from 'node:events'
import { floorNames, places, start as spawn } from '../../src/stations/osaka/world.ts'
import {
  floorNames as tokyoFloorNames,
  places as tokyoPlaces,
  start as tokyoSpawn,
} from '../../src/stations/tokyo/world.ts'
import assert from 'node:assert/strict'

// Observe real browser resources, independent of the game's own state flags.
export async function selectionTests(page, shot) {
  const client = await page.context().newCDPSession(page)
  const requests = []
  page.on('request', (req) => requests.push(new URL(req.url()).pathname))
  await page.addInitScript(() => {
    const frames = new Set()
    const stats = (window.visitStats = { frames, created: 0, lost: 0, sounds: [], scenes: [], workers: 0 })
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type.startsWith('webgl') && this.id === 'street') {
        stats.created++
        this.addEventListener('webglcontextlost', () => stats.lost++, { once: true })
      }
      return context.call(this, type, ...args)
    }
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        stats.sounds.push(this)
      }
    }
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args)
        stats.workers++
        const name = args[1]?.name
        if (name === 'render')
          this.addEventListener('message', ({ data }) => {
            if (data.kind === 'prepared') stats.prepared = data
          })
        if (name === 'device')
          this.addEventListener('message', ({ data }) => {
            if (data.kind === 'context') stats.created++
            if (data.kind === 'closed' && data.lost) stats.lost++
            if (data.kind === 'frame') {
              stats.returnedBuffers ||= !!(data.data || data.cars)
              stats.sample?.(data.stats)
            }
          })
      }
      terminate() {
        stats.workers--
        super.terminate()
      }
    }
    const schedule = window.requestAnimationFrame.bind(window),
      cancel = window.cancelAnimationFrame.bind(window)
    window.requestAnimationFrame = (callback) => {
      const id = schedule((time) => {
        frames.delete(id)
        callback(time)
      })
      frames.add(id)
      return id
    }
    window.cancelAnimationFrame = (id) => {
      frames.delete(id)
      cancel(id)
    }
  })
  async function listenerCount() {
    const counts = {}
    for (const expression of ['document', 'window']) {
      const {
        result: { objectId },
      } = await client.send('Runtime.evaluate', { expression })
      const { listeners } = await client.send('DOMDebugger.getEventListeners', { objectId })
      for (const { type } of listeners) {
        if (['keydown', 'keyup', 'blur', 'mousemove', 'resize'].includes(type)) {
          const key = expression + '.' + type
          counts[key] = (counts[key] || 0) + 1
        }
      }
      await client.send('Runtime.releaseObject', { objectId })
    }
    return counts
  }
  let baseline
  async function menu() {
    const buttons = page.locator('#station-list button')
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN')
    assert.equal(await page.title(), 'JR 车站漫游')
    assert.deepEqual(await buttons.locator('strong').allTextContents(), ['大阪站', '新宿站', '东京站'])
    assert.deepEqual(await buttons.locator('[lang=en]').allTextContents(), [
      'Osaka Station',
      'Shinjuku Station',
      'Tokyo Station',
    ])
    assert.deepEqual(await buttons.evaluateAll((bs) => bs.map((b) => b.disabled)), [false, true, false])
    assert.deepEqual(await buttons.locator('.unavailable').allTextContents(), ['开发中'])
    await page.click('.language-switch [lang=en]')
    assert.equal(await page.title(), 'JR Station Walk')
    assert.equal(await page.locator('.language-switch [lang=en]').getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await buttons.locator('strong').allTextContents(), [
      'Osaka Station',
      'Shinjuku Station',
      'Tokyo Station',
    ])
    assert.deepEqual(await buttons.locator('[lang=zh-CN]').allTextContents(), ['大阪站', '新宿站', '东京站'])
    assert.deepEqual(await buttons.locator('.unavailable').allTextContents(), ['Coming Soon'])
    await page.reload()
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    assert.equal(await page.title(), 'JR Station Walk')
    await shot('menu-en')
    await page.click('.language-switch [lang=zh-CN]')
    for (const button of [buttons.nth(1)]) {
      const box = await button.boundingBox()
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
      await button.evaluate((b) => {
        b.focus()
        b.click()
        b.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      })
    }
    await page.keyboard.press('m')
    await page.keyboard.press('Escape')
    assert.ok(await page.isVisible('#menu'))
    assert.equal(await page.locator('#game canvas').count(), 0)
    assert.equal(await page.evaluate(() => window.visitStats.created), 0)
    assert.deepEqual(
      requests.filter((path) =>
        /\.(glb|wasm|json)$|\/(osaka|tokyo|controller)-[^/]+\.js$|basis_transcoder/.test(path),
      ),
      [],
    )
    baseline = await listenerCount()
    await shot('menu')

    // Interactive Japan archipelago map checks: click Tokyo & Osaka hubs, verify zoom, popover, backdrop & filter sync.
    const mapSvg = page.locator('#japan-map')
    assert.ok(await mapSvg.isVisible())
    const initialVB = await mapSvg.getAttribute('viewBox')
    await page.locator('#japan-map [data-city=tokyo]').click()
    await page.waitForSelector('#map-popover:not([hidden])')
    await page.waitForTimeout(450)
    const tokyoVB = await mapSvg.getAttribute('viewBox')
    assert.notEqual(tokyoVB, initialVB, 'Clicking Tokyo hub must zoom the Japan map viewBox')
    assert.equal(await page.locator('#map-popover [data-map-station=tokyo]').isEnabled(), true)
    assert.equal(await page.locator('#map-popover [data-map-station=shinjuku]').isDisabled(), true)
    assert.equal(await page.locator('#station-list [data-station=osaka]').isVisible(), false)
    assert.equal(await page.locator('#station-list [data-station=tokyo]').isVisible(), true)
    assert.match(await page.locator('.location-note').textContent(), /东京站/)
    await shot('menu-tokyo-focus')

    await page.locator('#japan-map [data-city=osaka]').click()
    await page.waitForTimeout(450)
    assert.equal(await page.locator('#map-popover [data-map-station=osaka]').isEnabled(), true)
    assert.equal(await page.locator('#station-list [data-station=osaka]').isVisible(), true)
    assert.equal(await page.locator('#station-list [data-station=tokyo]').isVisible(), false)
    assert.match(await page.locator('.location-note').textContent(), /大阪站/)

    await page.click('#map-reset')
    await page.waitForTimeout(550)
    assert.equal(await page.locator('#map-popover').isVisible(), false)
    assert.equal(await page.locator('#station-list [data-station=osaka]').isVisible(), true)
    assert.equal(await page.locator('#station-list [data-station=tokyo]').isVisible(), true)
    assert.deepEqual(
      requests.filter((path) =>
        /\.(glb|wasm|json)$|\/(osaka|tokyo|controller)-[^/]+\.js$|basis_transcoder/.test(path),
      ),
      [],
    )

    await page.setViewportSize({ width: 3440, height: 1440 })
    await shot('menu-wide')
    for (const b of await buttons.all()) {
      const box = await b.boundingBox()
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width < 3440 && box.y + box.height < 1440)
    }
    await page.setViewportSize({ width: 1920, height: 1080 })
    // Disabled pointer hits move Chromium's sequential focus starting point. Check keyboard entry from a fresh document.
    await page.reload()
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.dataset.station), 'osaka')
    await page.keyboard.press('Enter')
    await page.waitForSelector('#loader')
    await shot('loading')
  }
  async function verifyVisits() {
    await page.setViewportSize({ width: 1920, height: 1080 })
    for (let i = 1; i <= 5; i++) {
      if (i !== 1) {
        // Include a repeated activation in the same event turn.
        if (i === 2)
          await page.locator('[data-station=osaka]').evaluate((b) => {
            b.click()
            b.click()
          })
        else await page.click('[data-station=osaka]')
        await page.waitForFunction(() => !!window.walk, null, { timeout: 70000 })
        assert.deepEqual(await page.evaluate(() => walk.c.p.toArray()), [spawn.x, spawn.y, spawn.z])
        assert.equal(await page.evaluate(() => walk.c.yaw), spawn.yaw)
        assert.equal(await page.locator('#level').textContent(), '2F')
        assert.equal(await page.evaluate(() => walk.c.running), false)
        assert.equal(await page.locator('#place').textContent(), '中央北口 · 中庭广场')
        assert.equal(await page.locator('#place').getAttribute('title'), 'アトリウム広場')
        await page.keyboard.press('Tab')
        assert.ok(await page.isVisible('#map'))
        assert.equal(await page.locator('#destinations button').count(), places.length)
        assert.deepEqual(await page.locator('#floors button').allTextContents(), [...floorNames].reverse())
        await page.keyboard.press('Tab')
        assert.equal(await page.evaluate(() => walk.mode), 'play')
      }
      await page.evaluate(() => {
        visitStats.scenes.push(new WeakRef(walk.threads))
        // DevTools, automation and accessibility tools may retain detached
        // elements. No control may retain the scene after leaving a visit.
        visitStats.detached = [
          '#effects',
          '#resolution',
          '#crowd-distance',
          '#call-lift',
          '#street',
          '#gear',
          '#home',
          '#navigate',
          '[data-place]',
        ].map((selector) => document.querySelector(selector))
      })
      if (i === 3) {
        // Unmount while Web Audio still has a resume in flight.
        await page.locator('#sound').evaluate((b) => {
          b.click()
          b.click()
          b.click()
        })
      } else await page.click('#sound')
      await page.keyboard.press('Escape')
      assert.ok(await page.isVisible('#home'))
      if (i === 1) await shot('settings')
      if (i === 5) await page.selectOption('#language', 'en')
      await page.click('#stations')
      assert.ok(await page.isVisible('#menu'))
      assert.equal(await page.title(), i === 5 ? 'JR Station Walk' : 'JR 车站漫游')
      await page.waitForFunction(
        () => visitStats.created === visitStats.lost && visitStats.sounds.every((a) => a.state === 'closed'),
      )
      assert.deepEqual(await listenerCount(), baseline)
      // Calling Worker.terminate() is not proof that its thread has exited.
      const signal = AbortSignal.timeout(5000)
      await Promise.all(page.workers().map((worker) => once(worker, 'close', { signal })))
      assert.equal(page.workers().length, 0)
      await client.send('HeapProfiler.collectGarbage')
      const metrics = await page.evaluate(() => ({
        created: visitStats.created,
        lost: visitStats.lost,
        workers: visitStats.workers,
        audio: visitStats.sounds.length,
        frames: visitStats.frames.size,
        retained: visitStats.scenes.filter((s) => s.deref()).length,
        playing: !!window.walk,
        canvases: document.querySelectorAll('canvas').length,
      }))
      await page.evaluate(() => {
        delete visitStats.detached
      })
      console.log('Visit', i, JSON.stringify(metrics))
      assert.deepEqual(metrics, {
        created: i,
        lost: i,
        workers: 0,
        audio: i,
        frames: 0,
        retained: 0,
        playing: false,
        canvases: 0,
      })
    }
    // Visit 6: Enter Tokyo Station from the selection menu, verify spawn/HUD/map/search/boards,
    // then return to menu and verify zero WebGL/Worker/Audio/listener/scene leaks.
    await page.click('.language-switch [lang=zh-CN]')
    assert.equal(await page.title(), 'JR 车站漫游')
    await page.click('[data-station=tokyo]')
    await page.waitForFunction(() => !!window.walk, null, { timeout: 70000 })
    await page.waitForTimeout(350)
    assert.deepEqual(await page.evaluate(() => walk.c.p.toArray()), [tokyoSpawn.x, tokyoSpawn.y, tokyoSpawn.z])
    assert.equal(await page.evaluate(() => walk.c.yaw), tokyoSpawn.yaw)
    assert.equal(await page.locator('#level').textContent(), '1F')
    assert.equal(await page.evaluate(() => walk.c.running), false)
    assert.equal(await page.locator('#place').textContent(), '丸之内站前广场')
    assert.equal(await page.locator('#place').getAttribute('title'), '丸の内駅前広場')
    assert.equal(await page.evaluate(() => visitStats.workers), 3, 'Tokyo render, device and boards active')
    const tokyoInspect = await page.evaluate(() => walk.inspect())
    assert.equal(tokyoInspect.error, 0)
    assert.ok(tokyoInspect.colors > 40, 'Tokyo initial frame must render rich scene pixels')
    await shot('tokyo-facade')
    await page.keyboard.press('Tab')
    assert.ok(await page.isVisible('#map'))
    assert.equal(await page.locator('#destinations button').count(), tokyoPlaces.length)
    assert.deepEqual(await page.locator('#floors button').allTextContents(), [...tokyoFloorNames].reverse())
    await page.fill('#search', '银之铃')
    assert.ok(await page.isVisible('[data-place=silverBell]'))
    await page.click('[data-place=silverBell]')
    await page.click('#navigate')
    await page.waitForFunction(() => document.querySelector('#direction').textContent.includes('银之铃'))
    await page.keyboard.press('Tab')
    await page.click('#navigate')
    assert.equal(await page.evaluate(() => walk.mode), 'play')
    await page.evaluate(() => {
      visitStats.scenes.push(new WeakRef(walk.threads))
      visitStats.detached = [
        '#effects',
        '#resolution',
        '#crowd-distance',
        '#call-lift',
        '#street',
        '#gear',
        '#home',
        '#navigate',
        '[data-place]',
      ].map((selector) => document.querySelector(selector))
    })
    await page.click('#sound')
    await page.keyboard.press('Escape')
    assert.ok(await page.isVisible('#home'))
    await page.click('#stations')
    assert.ok(await page.isVisible('#menu'))
    assert.equal(await page.title(), 'JR 车站漫游')
    await page.waitForFunction(
      () => visitStats.created === visitStats.lost && visitStats.sounds.every((a) => a.state === 'closed'),
    )
    assert.deepEqual(await listenerCount(), baseline)
    {
      const signal = AbortSignal.timeout(5000)
      await Promise.all(page.workers().map((worker) => once(worker, 'close', { signal })))
      assert.equal(page.workers().length, 0)
    }
    await client.send('HeapProfiler.collectGarbage')
    const tokyoMetrics = await page.evaluate(() => ({
      created: visitStats.created,
      lost: visitStats.lost,
      workers: visitStats.workers,
      audio: visitStats.sounds.length,
      frames: visitStats.frames.size,
      retained: visitStats.scenes.filter((s) => s.deref()).length,
      playing: !!window.walk,
      canvases: document.querySelectorAll('canvas').length,
    }))
    await page.evaluate(() => {
      delete visitStats.detached
    })
    console.log('Visit 6 (tokyo)', JSON.stringify(tokyoMetrics))
    assert.deepEqual(tokyoMetrics, {
      created: 6,
      lost: 6,
      workers: 0,
      audio: 6,
      frames: 0,
      retained: 0,
      playing: false,
      canvases: 0,
    })
    await client.detach()
  }
  return { menu, verifyVisits }
}

// Keep intentional network errors out of the success-path console assertions.
export async function testRecovery(browser, base) {
  const page = await browser.newPage()
  try {
    const uncaught = []
    page.on('pageerror', (error) => uncaught.push(error.message))
    // Hold the first city request so a language change during loading is deterministic.
    const city = Promise.withResolvers()
    await page.route('**/stations/osaka/far.json', (route) => city.promise.then(() => route.abort()), { times: 1 })
    await page.goto(base + '?test=1')
    await page.evaluate(() => localStorage.setItem('jr-eki.locale', 'invalid'))
    await page.reload()
    assert.equal(await page.title(), 'JR 车站漫游')
    await page.click('[data-station=osaka]')
    await page.waitForSelector('#loader [data-i18n=loadPeople]')
    const progress = await page.getAttribute('#loader progress', 'value')
    await page.click('.language-switch [lang=en]')
    assert.equal(await page.textContent('#loader h2'), 'Osaka Station')
    assert.equal(await page.textContent('#loader p'), 'Loading characters and map…')
    assert.equal(await page.getAttribute('#loader progress', 'aria-label'), 'Station loading progress')
    assert.equal(await page.getAttribute('#loader progress', 'value'), progress)
    city.resolve()
    await page.waitForSelector('#load-error')
    assert.match(await page.textContent('#load-error'), /Unable to load/)
    await page.click('.language-switch [lang=zh-CN]')
    assert.match(await page.textContent('#load-error'), /加载失败/)
    await page.click('.language-switch [lang=en]')
    assert.equal(await page.locator('#game canvas').count(), 0)
    await page.click('[data-station=osaka]')
    await page.waitForFunction(() => !!window.walk, null, { timeout: 70000 })
    assert.equal(await page.title(), 'Osaka Station · JR Station Walk')
    await page.keyboard.press('Tab')
    assert.ok(await page.isVisible('#map'))
    await page.click('[data-place=tokiPlaza]')
    assert.equal(await page.textContent('#navigate'), 'Start Navigation')
    await page.click('#navigate')
    await page.waitForFunction(() => document.querySelector('#hint').textContent.startsWith('Heading to'))
    await page.evaluate(() => walk.c.warp(0, 18, 8, 0))
    await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('arrived'))
    assert.equal(await page.textContent('#hint'), 'You’ve arrived at Time and Space Plaza')
    await page.reload()
    await page.waitForSelector('#station-list')
    assert.equal(await page.evaluate(() => !!window.walk), false)
    assert.ok(await page.isVisible('#menu'))
    assert.equal(await page.title(), 'JR Station Walk')
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage denied', 'SecurityError')
        },
      })
    })
    await page.reload()
    assert.equal(await page.title(), 'JR 车站漫游')
    await page.click('.language-switch [lang=en]')
    assert.equal(await page.title(), 'JR Station Walk')
    await page.reload()
    assert.equal(await page.title(), 'JR 车站漫游')
    assert.deepEqual(uncaught, [])
    console.log('Failed city load, retry and refresh PASS')
  } finally {
    await page.close()
  }
}
