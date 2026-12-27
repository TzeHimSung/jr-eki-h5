import assert from 'node:assert/strict'
import { CITY_HUBS, FUTURE_CITIES } from '../../src/menu/japanMapData.ts'

export async function checkMapNames(page) {
  const labels = page.locator('#japan-map .city-caption')
  const names = await labels.allTextContents()
  assert.deepEqual(names.map((s) => s.trim()).sort(), [...CITY_HUBS, ...FUTURE_CITIES].map(c => c.jp + ' ' + c.name.en).sort())
  assert.equal(await page.locator('#open-badge, .city-sub').count(), 0)
  for (const hub of CITY_HUBS) {
    assert.equal(await page.getAttribute(`#japan-map [data-city=${hub.id}]`, 'aria-label'), hub.jp + ' ' + hub.name.en)
  }
  const collisions = await labels.evaluateAll(nodes => {
    const rects = nodes.map(node => node.getBoundingClientRect())
    return nodes.filter((node, i) => {
      const r = rects[i]
      return r.left < 0 || r.right > innerWidth || rects.slice(0, i).some(a =>
        a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top)
    }).map(n => n.textContent)
  })
  assert.deepEqual(collisions, [], 'National labels should fit without collisions')
}

export async function checkTouchMap(page, client, shot) {
  const original = page.viewportSize()
  await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  try {
    await page.setViewportSize({ width: 320, height: 720 })
    await page.locator('#map-surface').waitFor()
    await shot('menu-mobile')
    await checkMapNames(page)
    // Kyoto sits inside Osaka's padded tap target on a compact map.
    const kyoto = await page.locator('.future-city', { hasText: '京都' }).locator('.future-dot').boundingBox()
    await page.mouse.click(kyoto.x + kyoto.width / 2, kyoto.y + kyoto.height / 2)
    assert.equal(await page.locator('.city-pill.active').getAttribute('data-city-filter'), 'all')
    const dot = await page.locator('#japan-map [data-city=tokyo] .city-core').boundingBox()
    const fingers = (d) => [-1, 1].map((sign, i) => ({
      x: dot.x + dot.width / 2 + sign * d, y: dot.y + dot.height / 2, id: i + 1,
    }))
    await touch('touchStart', fingers(16))
    for (const distance of [22, 28, 34, 42, 47, 54, 62]) await touch('touchMove', fingers(distance))
    await touch('touchEnd', [])
    await page.waitForSelector('[data-stop=tokyo]')
    await page.waitForSelector('#japan-map-stage:not([aria-busy=true])')
    assert.ok(await page.isHidden('#map-popover'))
    assert.equal(await page.locator('#station-list button:visible').count(), 3)
    await page.click('[data-stop=tokyo]')
    assert.ok(await page.isVisible('[data-map-station=tokyo]'))
    // The preview must not intercept a tap meant for the other station.
    await page.click('[data-stop=shinjuku]', { timeout: 1500 })
    assert.ok(await page.isDisabled('[data-map-station=shinjuku]'))
    await page.keyboard.press('Escape')
    await page.click('[data-station=osaka]')
    await page.waitForSelector('[data-map-station=osaka]')
    await shot('menu-mobile-preview')
    const box = await page.locator('#map-popover').boundingBox()
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 320 && box.y + box.height <= 720)
    await page.setViewportSize({ width: 667, height: 320 })
    await page.click('.popover-close')
    assert.ok((await page.locator('#map-surface').boundingBox()).height < 300,
      'Landscape phones need a swipe area outside the gesture surface')
    await page.click('#map-reset')
    await page.waitForSelector('#japan-map-stage:not([aria-busy=true])')
    await checkMapNames(page)
    await page.hover('#japan-map [data-city=tokyo] .city-caption')
    await page.mouse.wheel(0, -1000)
    await page.waitForSelector('[data-stop=tokyo]')
    await page.click('#map-reset')
    await page.waitForSelector('#japan-map-stage:not([aria-busy=true])')
  } finally {
    await client.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await page.setViewportSize(original)
  }
}

export async function checkMapSelection(page, shot) {
  const preview = page.locator('#map-popover')
  const map = page.locator('#japan-map')
  const enter = (id) => preview.locator(`[data-map-station="${id}"]`)
  const stop = (id) => page.locator(`[data-stop="${id}"]`)
  const list = page.locator('#station-list button:visible')
  const listed = () => list.evaluateAll((items) => items.map(b => b.dataset.station))
  const settle = () => page.waitForSelector('#japan-map-stage:not([aria-busy=true])')
  const home = await map.getAttribute('viewBox')
  await map.locator('[data-city=tokyo]').click()
  await settle()
  assert.notEqual(await map.getAttribute('viewBox'), home)
  assert.deepEqual(await listed(), ['shinjuku', 'tokyo'])
  assert.match(await page.textContent('.location-note'), /东京站/)
  assert.ok(await preview.isHidden())
  assert.ok(await stop('tokyo').isVisible())
  await shot('menu-tokyo-focus')

  await stop('shinjuku').click()
  assert.ok(await enter('shinjuku').isDisabled())
  await page.keyboard.press('Escape')
  assert.ok(await preview.isHidden())
  assert.ok(await stop('tokyo').isVisible())
  await stop('tokyo').click()
  assert.ok(await enter('tokyo').isEnabled())
  await preview.locator('.popover-close').click()

  // Gestures only move the map. An explicit list selection flies back across regions.
  const area = await page.locator('#japan-map-stage').boundingBox()
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2)
  await page.mouse.wheel(0, 900)
  await map.waitFor({ state: 'visible' })
  await settle()
  const dot = await map.locator('[data-city=osaka] .city-core').boundingBox()
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2)
  await page.mouse.wheel(0, -1000)
  await stop('osaka').waitFor()
  await settle()
  assert.deepEqual(await listed(), ['shinjuku', 'tokyo'])
  const from = await stop('osaka').boundingBox()
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 85, from.y + 70, { steps: 5 })
  await page.mouse.up()
  assert.ok(await preview.isHidden())
  assert.notDeepEqual(await stop('osaka').boundingBox(), from)
  await stop('osaka').click()
  assert.ok(await enter('osaka').isEnabled())
  await preview.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)))
  await shot('menu-osaka-preview')
  await list.locator('.enter-icon').click()
  await settle()
  assert.ok(await enter('tokyo').isVisible())
  assert.ok(await page.isHidden('#loader'))
  await page.keyboard.press('Escape')
  await page.click('[data-city-filter=osaka]')
  await settle()
  assert.deepEqual(await listed(), ['osaka'])
  assert.match(await page.textContent('.location-note'), /大阪站/)
  await page.click('#map-reset')
  await settle()
  assert.equal(await map.getAttribute('viewBox'), home)
  assert.ok(await preview.isHidden())
  assert.deepEqual(await listed(), ['osaka', 'shinjuku', 'tokyo'])
}
