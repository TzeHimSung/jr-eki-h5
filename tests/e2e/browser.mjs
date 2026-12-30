// Tests exercise the production output in a fresh browser profile.
import { places, start, walkY } from '../../src/stations/osaka/world.ts'
const point = (id) => {
  const { x, y, z } = places.find((p) => p.id === id)
  assert.equal(walkY(x, y, z), y, id)
  return [x, y, z]
}
const searchMatches = (query) => {
  const term = query.trim().normalize('NFKC').toLowerCase()
  return places.filter((p) =>
    [p.name['zh-CN'], p.name.en, p.jp, ...(p.aliases ?? [])].join('\n').normalize('NFKC').toLowerCase().includes(term),
  ).length
}
const startAt = [start.x, start.y, start.z, start.yaw]
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { preview } from 'vite'
import { selectionTests, testRecovery } from './selection.mjs'
import { verifyShoulder } from './camera.mjs'
import { verifyHerbisTransfer } from './herbis-lift.mjs'
import { verifyJRChange, verifyJRSeat } from './jr-lift.mjs'
import { verifyLift } from './lift.mjs'

async function checkWalkLanguage(page, shot) {
  await page.click('#sound')
  await page.click('#gear')
  assert.equal(await page.inputValue('#resolution'), '2160p')
  await page.locator('#sens').press('ArrowRight')
  await page.check('#stats')
  const state = () =>
    page.evaluate(() => ({
      pos: walk.c.p.toArray(),
      yaw: walk.c.yaw,
      mode: walk.mode,
      run: walk.c.running,
      sensitivity: document.querySelector('#sens').value,
      fps: document.querySelector('#stats').checked,
      sound: document.querySelector('#sound').getAttribute('aria-pressed'),
      contexts: visitStats.created,
    }))
  const before = await state()
  await page.selectOption('#language', 'en')
  assert.deepEqual(await state(), before)
  assert.equal(await page.textContent('#pace'), 'Run')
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
  assert.equal(await page.locator('#destinations button').count(), places.length)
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
  for (const query of ['Grand Front 北馆', 'Grand Front NORTH', 'グランフロント大阪 北館']) {
    await page.fill('#search', query)
    const expected = searchMatches(query)
    assert.ok(expected >= 3, query)
    assert.equal(await page.locator('#destinations button:visible').count(), expected)
    assert.ok(await page.isVisible('[data-place=grandFrontNorth]'))
  }
  for (const [query, id] of [
    ['エキマルシェ大阪', 'ekiMarche'],
    ['EKI MARCHÉ', 'ekiMarche'],
    ['mido 2F', 'deliLoft'],
  ]) {
    await page.fill('#search', query)
    await page.press('#search', 'Enter')
    assert.equal(await page.getAttribute('#destinations .selected', 'data-place'), id)
  }
  assert.equal(await page.innerText('#floors .active'), 'M2')
  assert.equal(await page.innerText('[data-place=deliLoft] span'), '2F')
  assert.match(await page.innerText('#selection small'), /^M2 · Local floor: 2F · /)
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
  await page.click('#resume')
  await page.click('#sound')
  assert.match(await page.textContent('#direction'), /Grand Front 北馆/)
}

const app = await preview({ preview: { port: 5190, host: '127.0.0.1', open: false } })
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
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (['http:', 'https:'].includes(url.protocol) && url.origin !== new URL(base).origin)
          errors.push('Non-local dependency: ' + request.url())
      })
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
      await page.waitForFunction(() => !!window.walk, null, { timeout: 70000 })
      await page.waitForTimeout(200)
      console.log(
        channel,
        'start in ms',
        Date.now() - t,
        await page.evaluate(async () => (await walk.inspect()).gpu),
      )
      assert.equal(await page.evaluate(() => walk.threads.stats.threaded), true)
      assert.equal(
        await page.evaluate(() => visitStats.workers),
        3,
        'loader released, render, device and boards active',
      )
      await page.waitForTimeout(1050)
      await shot('north-plaza')
      const buffer = () =>
        page.evaluate(async () => {
          const { w, h } = await walk.inspect()
          return [w, h]
        })
      assert.deepEqual(await buffer(), [1920, 1080])
      const pipeline = await page.evaluate(() => ({
        prepared: visitStats.prepared,
        frameBytes: walk.threads.stats.frameBytes,
        returned: visitStats.returnedBuffers,
      }))
      assert.ok(pipeline.prepared.id > 1 && pipeline.prepared.inputBytes > 0)
      assert.ok(pipeline.prepared.inputBytes < pipeline.frameBytes)
      assert.equal(pipeline.returned, false, 'Device should return only metadata and requested pixels')
      const { crowd, shaders } = await page.evaluate(async () => {
        const { crowd, shaders } = await walk.inspect()
        return { crowd, shaders }
      })
      assert.ok(shaders.batches >= 4 && shaders.programs > 0 && shaders.resident > 0, JSON.stringify(shaders))
      assert.ok(Number.isFinite(shaders.waitMs) && shaders.waitMs >= 0)
      console.log(channel, 'shader queue', shaders)
      assert.ok(crowd.rigs < crowd.total / 10 && crowd.medium > 0 && crowd.low > 0)
      assert.equal(crowd.cards, crowd.distant)
      assert.ok(crowd.cards > 0 && crowd.sizes.length === 10 && Math.max(...crowd.sizes) <= 2000)
      await page.click('#gear')
      for (const [effects, size] of [
        ['fast', 1024],
        ['full', 2048],
      ]) {
        await page.selectOption('#effects', effects)
        const { lighting, w, error, reflection } = await page.evaluate(() => walk.inspect())
        assert.deepEqual([lighting.shadow, w, error], [size, 1920, 0])
        if (effects === 'fast') assert.equal(reflection, null)
        else {
          const { width, height, hits } = reflection
          assert.deepEqual([width, height], [960, 540])
          assert.ok(hits > 0 && hits < width, 'Only polished parts of the lobby should reflect')
        }
      }
      await page.selectOption('#crowd-distance', '55')
      assert.equal(await page.evaluate(async () => (await walk.inspect()).crowd.distance), 55)
      await page.selectOption('#crowd-distance', '150')
      for (const [preset, w, h] of [
        ['720p', 1280, 720],
        ['1080p', 1920, 1080],
        ['1440p', 2560, 1440],
        ['2160p', 3840, 2160],
      ]) {
        await page.selectOption('#resolution', preset)
        assert.deepEqual(await buffer(), [w, h])
        assert.equal(await page.inputValue('#menu-resolution'), preset)
        assert.equal(await page.textContent('#settings .resolution-row output'), w + ' × ' + h)
      }
      await page.click('#resume')
      assert.deepEqual(await buffer(), [3840, 2160])
      assert.equal(await page.textContent('#pace'), '步行')
      await page.keyboard.down('ShiftLeft')
      await page.keyboard.down('ShiftLeft')
      await page.keyboard.up('ShiftLeft')
      assert.equal(await page.textContent('#pace'), '奔跑')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      assert.equal(await page.evaluate(() => walk.c.running), true)
      await page.keyboard.press('ShiftRight')
      assert.equal(await page.textContent('#pace'), '步行')
      const spawn = await state()
      assert.deepEqual(spawn.pos, startAt.slice(0, 3))
      assert.equal(spawn.yaw, start.yaw)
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
      await page.keyboard.press('ShiftLeft')
      assert.equal(await page.evaluate(() => walk.c.running), false)
      await page.click('#floors button:has-text("2F")')
      await page.click('#plus')
      await page.mouse.move(960, 510)
      await page.mouse.down()
      await page.mouse.move(914, 476, { steps: 4 })
      await page.mouse.up()
      await page.mouse.wheel(0, 160)
      for (const [q,id] of [
        ['UMEST','umest'], ['CROST','crost'], ['赤福','umest103'], ['松本清','crost11Matsukiyo'],
        ['Matsumotokiyoshi','crost11Matsukiyo'], ['ﾏﾂﾓﾄｷﾖｼ','crost11Matsukiyo'],
      ]) {
        await page.fill('#search', q)
        assert.equal(await page.locator('#destinations button:visible').first().getAttribute('data-place'), id)
        await page.press('#search', 'Enter')
        assert.equal(await page.locator('#destinations .selected').getAttribute('data-place'), id)
      }
      await page.fill('#search', 'grand front')
      const gfExpected = searchMatches('grand front')
      assert.ok(gfExpected >= 7)
      assert.equal(await page.locator('#destinations button:visible').count(), gfExpected)
      assert.ok(await page.isVisible('[data-place=muji]'))
      await page.click('[data-place=grandFrontNorth]')
      await page.click('#navigate')
      await mode('play')
      await page.waitForFunction(() => document.querySelector('#direction').textContent.includes('北馆'))
      await page.waitForTimeout(180)
      await shot('navigation')
      await page.keyboard.press('ShiftLeft')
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
      await page.click('#shortcut')
      assert.equal((await state()).pos[1], 18)
      await page.click('#gear')
      await page.click('#home')
      assert.equal(await page.textContent('#pace'), '奔跑')
      await page.keyboard.press('ShiftRight')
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
      await key('Tab')
      await page.fill('#search', '21番のりば')
      await page.click('[data-place=track21]')
      await shot('map-b2')
      await page.click('#navigate')
      await page.waitForFunction(() => document.querySelector('#direction').textContent.includes('21 番站台'))
      await page.evaluate((args) => walk.c.warp(...args), point('track21'))
      await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('已到达'))
      await verifyJRSeat(page, shot)
      const views = [
        ['plaza', 0, 18, 17, 0.035],
        ['grand-front-view', start.x, 6, start.z, 0],
        ['concourse', -3, 0, 12, -1.04],
        ['GrandFront', ...point('grandFrontSouth'), 0.348, -0.105],
        ['window', 6.61, 6, -168.15, 1.919],
        ['window-shifted', 7.02, 6, -169.28, 1.919],
        ['boutique', ...point('muji'), -1.57],
        ['park', -169, 0, -221, 1.13],
        ['fountain', -179, 0, -297, -1.57],
        ['Hankyu', ...point('bigman'), 0.36, -0.109],
        ['Hanshin', 143, -6, 267, Math.PI, -0.06],
        ['KITTE', ...point('kitte'), Math.PI, -0.231],
        ['izumi', 442, -6, 316, 1.82, -0.09],
        ['apple', ...point('appleUmeda'), 0.38, 0.028],
        ['knowledge', 86, 0, -390, 0.38, -0.38],
        ['metro', ...point('metroUmeda'), -1.276, -0.072],
        ['cityBus', ...point('cityBus'), 2.26, -0.04],
        ['west', -215, 0, -5, 1.57],
        ['bridge', 0, 12, 1, 1.57],
        ['track1', ...point('track1'), 1.57],
        ['track21', ...point('track21'), 1.04],
        ['umekita', ...point('umekitaGate'), -2.11],
        ['southGate', ...point('southTicketGate'), 0],
        ['ekiMarche', ...point('ekiMarcheGate'), 1.57],
        ['hepFive', 350, 0, 54, 1.53, -0.54],
        ['skyBuilding', ...point('skyBuilding'), 0.2, -1.29],
        ['hirameki', ...point('hirameki'), -0.08, -0.08],
      ]
      for (const [name, x, y, z, angle, pitch] of views) {
        await page.evaluate(
          (args) => {
            const c = walk.c
            c.warp(...args.slice(0, 4))
            if (args[4] != null) c.turn(0, (args[4] - c.pitch) / 0.0025)
          },
          [x, y, z, angle, pitch],
        )
        await page.waitForTimeout(550)
        await shot(name)
      }
      for (const [width, height] of [
        [390, 844],
        [1920, 1080],
        [3440, 1440],
        [3840, 2160],
      ]) {
        await page.setViewportSize({ width, height })
        await page.evaluate((args) => walk.c.warp(...args), startAt)
        await page.waitForTimeout(480)
        const pixels = await page.evaluate(() => walk.inspect())
        assert.equal(pixels.error, 0)
        assert.deepEqual([pixels.reflection.width, pixels.reflection.height], [pixels.w >> 1, pixels.h >> 1])
        assert.ok(pixels.colors > 70)
        assert.ok(Math.abs(pixels.w * pixels.h - 3840 * 2160) < 5200)
        if (width * 9 === height * 16) assert.deepEqual([pixels.w, pixels.h], [3840, 2160])
        const fits = await page.evaluate(() => {
          const overlap = (a, b) =>
            a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
          const box = (s) => document.querySelector(s).getBoundingClientRect()
          return !overlap(box('.location'), box('.toolbar')) && !overlap(box('#mini'), box('.controls'))
        })
        assert.ok(fits, 'HUD overlap at ' + width)
        await shot('size-' + width)
        if (width !== 3840) continue
        const { lighting } = pixels
        assert.ok(
          lighting.casters > 10 && lighting.shadowMap && lighting.receiver && lighting.pbr > 4,
          JSON.stringify(lighting),
        )
        await page.keyboard.press('h')
        for (const [name, x, y, z, angle, pitch] of [
          ['north-plaza', ...startAt],
          ...views.filter((v) =>
            [
              'plaza',
              'concourse',
              'track1',
              'track21',
              'GrandFront',
              'park',
              'hepFive',
              'skyBuilding',
              'hirameki',
              'KITTE',
              'izumi',
              'Hankyu',
              'apple',
            ].includes(v[0]),
          ),
        ]) {
          await page.evaluate(
            (args) => {
              const c = walk.c
              c.warp(...args.slice(0, 4))
              if (args[4] != null) c.turn(0, (args[4] - c.pitch) / 0.0025)
            },
            [x, y, z, angle, pitch],
          )
          await page.waitForTimeout(1200)
          await shot('4k-' + name)
          await page.waitForTimeout(350)
          const data = await page.evaluate(
            () =>
              new Promise((resolve) => {
                // Sample consecutive submissions on the device clock, never the
                // page's independent input/logic RAF rate.
                const timings = []
                let start
                visitStats.sample = ({ stamp, interval, width, height, calls, triangles }) => {
                  if (start === undefined) start = stamp
                  else timings.push(interval)
                  if (stamp - start < 3600) return
                  delete visitStats.sample
                  timings.sort((a, b) => a - b)
                  resolve({
                    fps: +((1000 * timings.length) / (stamp - start)).toFixed(1),
                    p95_ms: +timings[Math.floor(timings.length * 0.95)].toFixed(1),
                    buffer: [width, height],
                    calls,
                    triangles,
                  })
                }
                function turn() {
                  if (!visitStats.sample) return
                  walk.c.turn(3.5, 0)
                  requestAnimationFrame(turn)
                }
                requestAnimationFrame(turn)
              }),
          )
          console.log(channel, width, height, name, data)
          assert.deepEqual(data.buffer, [3840, 2160])
        }
        await page.keyboard.press('h')
      }
      await page.setViewportSize({ width: 1920, height: 1080 })
      const boards = await page.evaluate(async () => (await walk.inspect()).boards)
      assert.ok(boards.uploaded > 0, JSON.stringify(boards))
      console.log(channel, 'platform displays', boards)
      await verifyShoulder(page, shot)
      await verifyLift(page, shot)
      await verifyJRChange(page, shot)
      await verifyHerbisTransfer(page, shot)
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
