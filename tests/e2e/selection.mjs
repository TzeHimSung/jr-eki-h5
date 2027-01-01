import { once } from 'node:events'
import { floorNames, places, start as spawn } from '../../src/stations/osaka/world.ts'
import {
  floorNames as tokyoFloorNames,
  places as tokyoPlaces,
  start as tokyoSpawn,
} from '../../src/stations/tokyo/world.ts'
import assert from 'node:assert/strict'
import { checkMapNames, checkMapSelection, checkTouchMap } from './menu.mjs'
import { verifyTokyoWalk } from './tokyo-walk.mjs'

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
    // Verify the cosmic Earth-to-Japan startup animation plays on cold boot, renders,
    // and cleanly detaches without leaking WebGL contexts or rAF callbacks.
    const intro = page.locator('#earth-intro')
    await intro.waitFor({ state: 'attached', timeout: 3000 })
    const introSize = await intro.evaluate(c => [c.width, c.height])
    assert.ok(introSize[0] > 0 && introSize[1] > 0, 'Earth intro canvas must be sized on boot')
    await page.waitForTimeout(420)
    await shot('menu-earth-intro')
    await page.waitForSelector('#earth-intro', { state: 'detached', timeout: 6000 })
    assert.equal(await page.evaluate(() => document.querySelector('#menu').classList.contains('intro-active')), false)

    const buttons = page.locator('#station-list button')
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN')
    assert.equal(await page.title(), 'JR 车站漫游')
    assert.deepEqual(await buttons.locator('strong').allTextContents(), ['大阪站', '新宿站', '东京站'])
    assert.deepEqual(await buttons.locator('[lang=en]').allTextContents(), [
      'Osaka Station',
      'Shinjuku Station',
      'Tokyo Station',
    ])
    assert.equal(await page.textContent('[data-city-filter=all]'), '所有地区')
    await checkMapNames(page)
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
    assert.equal(await page.textContent('[data-city-filter=all]'), 'All Regions')
    await checkMapNames(page)
    await page.reload()
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    assert.equal(await page.title(), 'JR Station Walk')
    await page.click('.language-switch [lang=zh-CN]')
    await page.waitForSelector('#earth-intro', { state: 'detached', timeout: 2500 })
    await shot('menu-en-skipped')
    await page.click('.language-switch [lang=en]')
    await shot('menu-en')
    await page.click('.language-switch [lang=zh-CN]')
    assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false')
    await page.click('#menu-toggle')
    assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'true')
    await buttons.nth(1).click()
    await page.waitForSelector('[data-map-station=shinjuku]:disabled')
    assert.equal(await page.locator('#preview-name').textContent(), '新宿站')
    await page.locator('[data-map-station=shinjuku]').evaluate((b) => {
      b.click()
      b.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    await page.keyboard.press('m')
    await page.keyboard.press('Escape')
    assert.ok(await page.isHidden('#map-popover'))
    assert.equal(await page.evaluate(() => document.activeElement.dataset.station), 'shinjuku')
    await page.keyboard.press('Escape')
    assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-toggle')
    await page.locator('.deck-card').evaluate((node) => Promise.all(node.getAnimations().map((a) => a.finished)))
    await page.click('#map-reset')
    await page.waitForSelector('#japan-map-stage:not([aria-busy=true])')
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

    await checkMapSelection(page, shot)
    await checkTouchMap(page, client, shot)
    assert.deepEqual(
      requests.filter((path) =>
        /\.(glb|wasm|json)$|\/(osaka|tokyo|controller)-[^/]+\.js$|basis_transcoder/.test(path),
      ),
      [],
    )

    await page.setViewportSize({ width: 3440, height: 1440 })
    await shot('menu-wide')
    await page.click('#menu-toggle')
    await page.locator('.deck-card').evaluate((node) => Promise.all(node.getAnimations().map((a) => a.finished)))
    for (const b of await buttons.all()) {
      const box = await b.boundingBox()
      assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width < 3440 && box.y + box.height < 1440)
    }
    await page.click('#menu-close')
    await page.setViewportSize({ width: 1920, height: 1080 })
    // Check keyboard entry from a fresh document. Pressing Tab skips the intro without losing focus,
    // and holding the first Enter key cannot also confirm.
    await page.reload()
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-toggle')
    await page.waitForSelector('#earth-intro', { state: 'detached', timeout: 2500 })
    await page.keyboard.press('Enter')
    assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'true')
    assert.equal(await page.evaluate(() => document.activeElement.dataset.station), 'osaka')
    await page.keyboard.down('Enter')
    await page.waitForSelector('#map-popover [data-map-station=osaka]:focus')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    assert.ok(await page.isHidden('#loader'))
    await page.keyboard.press('Enter')
    await page.waitForSelector('#loader')
    await shot('loading')
  }
  async function verifyVisits() {
    await page.setViewportSize({ width: 1920, height: 1080 })
    for (let i = 1; i <= 5; i++) {
      if (i !== 1) {
        assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false')
        if (i === 2) {
          // Enter directly from the map while the left drawer stays collapsed; loader must still appear.
          await page.click('#japan-map-labels [data-city="osaka"]')
          await page.waitForSelector('[data-map-station=osaka]')
          await page.locator('[data-map-station=osaka]').evaluate((b) => {
            b.click()
            b.click()
          })
          await page.waitForSelector('#loader')
        } else {
          await page.click('#menu-toggle')
          await page.click('[data-station=osaka]')
          await page.click('[data-map-station=osaka]')
        }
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
      assert.deepEqual(await page.evaluate(() => {
        const c = document.querySelector('#atlas-canvas')
        return [c.width, c.height]
      }), [0, 0], 'menu atlas canvas backing store must be released while inside a 3D station')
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
        canvases: document.querySelectorAll('#game canvas').length,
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
      assert.ok(await page.evaluate(() => {
        const c = document.querySelector('#atlas-canvas')
        return c.width > 0 && c.height > 0 && !document.querySelector('#earth-intro')
      }), 'menu atlas canvas must restore backing store without replaying Earth intro after returning from station')
    }
    // Visit 6: Enter Tokyo Station from the selection menu, verify spawn/HUD/map/search/boards,
    // then return to menu and verify zero WebGL/Worker/Audio/listener/scene leaks.
    await page.click('.language-switch [lang=zh-CN]')
    assert.equal(await page.title(), 'JR 车站漫游')
    await page.click('#menu-toggle')
    await page.click('[data-station=tokyo]')
    await page.click('[data-map-station=tokyo]')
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
    await page.click('#minus')
    await page.click('#minus')
    await shot('tokyo-map')
    // Verify Phase 4 local floor label (Marubiru 5F on shared 22 m 6F layer) and Phase 5 Daimaru B1 search
    await page.fill('#search', '丸大厦 5F')
    await page.press('#search', 'Enter')
    assert.equal(await page.getAttribute('#destinations .selected', 'data-place'), 'maruBldgTerrace5f')
    assert.equal(await page.innerText('[data-place=maruBldgTerrace5f] span'), '5F')
    assert.match(await page.innerText('#selection small'), /^6F · 楼内 5F · /)
    await page.fill('#search', '大丸东京')
    assert.ok(await page.isVisible('[data-place=daimaruHoppeHall]'))
    await page.fill('#search', '银之铃')
    assert.ok(await page.isVisible('[data-place=silverBell]'))
    await page.click('[data-place=silverBell]')
    await page.click('#navigate')
    await page.waitForFunction(() => document.querySelector('#direction').textContent.includes('银之铃'))
    await page.keyboard.press('Tab')
    await page.click('#navigate')
    assert.equal(await page.evaluate(() => walk.mode), 'play')
    await verifyTokyoWalk(page, shot)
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
      canvases: document.querySelectorAll('#game canvas').length,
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
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  try {
    const uncaught = []
    page.on('pageerror', (error) => uncaught.push(error.message))
    async function waitWorkersClosed() {
      const signal = AbortSignal.timeout(5000)
      await Promise.all(page.workers().map((worker) => once(worker, 'close', { signal })))
      assert.equal(page.workers().length, 0)
    }
    async function verifyLoadingLayout(width, height) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(80)
      const check = await page.evaluate(() => {
        const stage = document.querySelector('#japan-map-stage')
        const stageStyle = getComputedStyle(stage)
        const utility = document.querySelector('.deck-utility')
        const trigger = document.querySelector('.menu-trigger-bar')
        const atlas = document.querySelector('#atlas-canvas')
        const card = document.querySelector('.deck-card').getBoundingClientRect()
        const cancel = document.querySelector('#loader-cancel').getBoundingClientRect()
        const lang = document.querySelector('.language-switch').getBoundingClientRect()
        const overlapsLang =
          card.left < lang.right && card.right > lang.left && card.top < lang.bottom && card.bottom > lang.top
        return {
          stageHidden: stageStyle.visibility === 'hidden' || stageStyle.display === 'none',
          stageOpacity: Number(stageStyle.opacity),
          stageInert: stage.inert,
          stageAriaHidden: stage.getAttribute('aria-hidden'),
          utilityDisplay: getComputedStyle(utility).display,
          utilityInert: utility.inert,
          triggerHidden: getComputedStyle(trigger).visibility === 'hidden',
          triggerInert: trigger.inert,
          atlasSize: [atlas.width, atlas.height],
          cardInView: card.left >= 0 && card.top >= 0 && card.right <= innerWidth + 1 && card.bottom <= innerHeight + 1,
          cancelInView: cancel.width > 0 && cancel.left >= 0 && cancel.top >= 0 && cancel.right <= innerWidth + 1 && cancel.bottom <= innerHeight + 1,
          overlapsLang,
        }
      })
      assert.equal(check.stageHidden, true, `map stage must be hidden while loading at ${width}x${height}`)
      assert.equal(check.stageOpacity, 0, `map stage opacity must be 0 at ${width}x${height}`)
      assert.equal(check.stageInert, true)
      assert.equal(check.stageAriaHidden, 'true')
      assert.equal(check.utilityDisplay, 'none', `settings utility must hide while loading at ${width}x${height}`)
      assert.equal(check.utilityInert, true)
      assert.equal(check.triggerHidden, true)
      assert.equal(check.triggerInert, true)
      assert.deepEqual(check.atlasSize, [0, 0], `resizing to ${width}x${height} during load must not resurrect atlas canvas`)
      assert.equal(check.cardInView, true, `loading card must fit inside ${width}x${height}`)
      assert.equal(check.cancelInView, true, `cancel button must fit inside ${width}x${height}`)
      assert.equal(check.overlapsLang, false, `loading card must not overlap language switch at ${width}x${height}`)
    }
    await page.goto(base + '?test=1')
    await page.evaluate(() => localStorage.setItem('jr-eki.locale', 'invalid'))
    await page.reload()
    assert.equal(await page.title(), 'JR 车站漫游')
    // A transient atlas failure must recover while the camera is stationary.
    await page.route('**/atlas/overview.bin', route => route.abort(), { times: 1 })
    await page.click('#menu-toggle')
    await page.click('[data-city-filter=osaka]')
    await page.waitForSelector('#japan-map[data-atlas-detail="1"]')
    assert.equal(await page.getAttribute('#japan-map', 'data-atlas-national'), '1')
    assert.ok(await page.isHidden('#loader'))

    // 1. Hold city fetch to verify loading UI isolation, multi-viewport layout,
    //    live language switching, resize non-resurrection, and Escape cancellation.
    const cancelGate = Promise.withResolvers()
    await page.route('**/stations/osaka/far.json', (route) => cancelGate.promise.then(() => route.abort().catch(() => {})), { times: 1 })
    await page.click('[data-station=osaka]')
    await page.click('[data-map-station=osaka]')
    await page.waitForSelector('#loader [data-i18n=loadPeople]')
    assert.equal(await page.textContent('#loader-jp'), '大阪駅')
    assert.equal(await page.textContent('#loader-percent'), '51%')
    assert.equal(await page.textContent('#loader-cancel'), '取消')
    assert.match(await page.textContent('#loader-meta'), /WebGL 2/)
    for (const [w, h] of [
      [1920, 1080],
      [3440, 1440],
      [390, 844],
      [667, 320],
      [1920, 1080],
    ]) {
      await verifyLoadingLayout(w, h)
    }
    const progress = await page.getAttribute('#loader progress', 'value')
    await page.click('.language-switch [lang=en]')
    assert.equal(await page.textContent('#loader h2'), 'Osaka Station')
    assert.equal(await page.textContent('#loader p'), 'Loading characters and map…')
    assert.equal(await page.textContent('#loader-cancel'), 'Cancel')
    assert.equal(await page.getAttribute('#loader progress', 'aria-label'), 'Station loading progress')
    assert.equal(await page.getAttribute('#loader progress', 'value'), progress)
    await page.keyboard.press('Escape')
    cancelGate.resolve()
    assert.ok(await page.isHidden('#loader'))
    assert.equal(await page.locator('#game canvas').count(), 0)
    assert.equal(await page.evaluate(() => document.querySelector('#menu').classList.contains('loading')), false)
    await waitWorkersClosed()
    assert.ok(await page.evaluate(() => {
      const c = document.querySelector('#atlas-canvas')
      return c.width > 0 && c.height > 0 && !document.querySelector('#japan-map-stage').inert
    }), 'canceling load via Escape must restore the Japan map canvas cleanly')

    // 2. Verify Cancel button mid-load and subsequent failed-load recovery.
    const buttonCancelGate = Promise.withResolvers()
    await page.route('**/stations/osaka/far.json', (route) => buttonCancelGate.promise.then(() => route.abort().catch(() => {})), { times: 1 })
    await page.click('#menu-toggle')
    await page.click('[data-station=osaka]')
    await page.click('[data-map-station=osaka]')
    await page.waitForSelector('#loader [data-i18n=loadPeople]')
    await page.click('#loader-cancel')
    buttonCancelGate.resolve()
    assert.ok(await page.isHidden('#loader'))
    assert.equal(await page.locator('#game canvas').count(), 0)
    await waitWorkersClosed()

    // 3. Hold the city request, then abort it to verify failure recovery and retry.
    const city = Promise.withResolvers()
    await page.route('**/stations/osaka/far.json', (route) => city.promise.then(() => route.abort()), { times: 1 })
    await page.click('#menu-toggle')
    await page.click('[data-station=osaka]')
    await page.click('[data-map-station=osaka]')
    await page.waitForSelector('#loader [data-i18n=loadPeople]')
    city.resolve()
    await page.waitForSelector('#load-error')
    assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'true', 'load error keeps drawer open')
    assert.match(await page.textContent('#load-error'), /Unable to load/)
    await page.click('.language-switch [lang=zh-CN]')
    assert.match(await page.textContent('#load-error'), /加载失败/)
    await page.click('.language-switch [lang=en]')
    assert.equal(await page.locator('#game canvas').count(), 0)
    await page.click('[data-station=osaka]')
    await page.click('[data-map-station=osaka]')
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
    console.log('Loading isolation, cancel, failed city load, retry and refresh PASS')
  } finally {
    await page.close()
  }
}
