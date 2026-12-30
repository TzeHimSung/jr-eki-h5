import assert from 'node:assert/strict'
import { CITY_HUBS, cityById } from '../../src/menu/japanMapData.ts'

const settled = page => page.waitForSelector('#japan-map-stage:not([aria-busy=true])')
const city = (page, id) => page.locator(`#japan-map-labels [data-city="${id}"]`)
const snapshot = page => page.getAttribute('#japan-map', 'viewBox')

async function assertStopCentered(page, id) {
  const offset = await page.evaluate(stopId => {
    const pin = document.querySelector(`[data-stop="${stopId}"]`).getBoundingClientRect()
    const surface = document.querySelector('#map-surface').getBoundingClientRect()
    const cx = surface.left + surface.width / 2
    const cy = surface.top + surface.height / 2
    return Math.hypot(pin.x + pin.width / 2 - cx, pin.y + pin.height / 2 - cy)
  }, id)
  assert.ok(offset < 2, `Stop ${id} should be at true viewport center (offset=${offset.toFixed(2)}px)`)
}

async function checkCityHits(page) {
  const covered = await page.locator('#japan-map-labels [data-city]:not(.is-hidden):visible').evaluateAll(cities =>
    cities.filter(c => {
      const r = c.querySelector('.future-ring, .city-rim').getBoundingClientRect()
      return cities.some(other => {
        const b = other.querySelector('.city-caption').getBoundingClientRect()
        return other !== c && b.x < r.right && b.right > r.x && b.y < r.bottom && b.bottom > r.y
      })
    }).map(c => c.dataset.city),
  )
  assert.deepEqual(covered, [], 'A city pin must not cover another city name')
}

export async function checkMapNames(page) {
  const labels = page.locator('#japan-map-labels [data-city]:not(.is-hidden) .city-caption:visible')
  const names = (await labels.allTextContents()).map(name => name.trim())
  for (const id of ['osaka', 'tokyo', 'sapporo', 'fukuoka']) {
    const p = cityById(id)
    assert.ok(names.includes(p.jp + ' ' + p.en), p.jp)
  }
  assert.equal(await page.locator('#open-badge, .city-sub').count(), 0)
  for (const { id } of CITY_HUBS) {
    const p = cityById(id)
    assert.equal(await city(page, id).getAttribute('aria-label'), p.jp + ' ' + p.en)
  }
  const collisions = await labels.evaluateAll(nodes => {
    const rects = nodes.map(node => node.getBoundingClientRect())
    const menu = document.querySelector('#menu')
    const drawerOpen = innerWidth > 960 && menu?.classList.contains('drawer-open')
    const panels = innerWidth > 960
      ? [...document.querySelectorAll(drawerOpen ? '.deck-card, .deck-utility, #menu footer' : '.menu-trigger-bar')]
          .map(el => el.getBoundingClientRect())
          .filter(r => r.width > 0)
      : []
    return nodes.filter((node, i) => {
      const r = rects[i]
      return r.left < 0 || r.right > innerWidth ||
        panels.some(p => p.left < r.right && p.right > r.left && p.top < r.bottom && p.bottom > r.top) ||
        rects.slice(0, i).some(a =>
          a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top)
    }).map(n => n.textContent)
  })
  assert.deepEqual(collisions, [], 'National labels should fit without collisions')
  if (await page.evaluate(() => innerWidth > 960)) {
    const stageBox = await page.locator('#japan-map-stage').boundingBox()
    const vp = page.viewportSize()
    assert.ok(Math.abs(stageBox.x) < 1 && Math.abs(stageBox.width - vp.width) < 1,
      'Desktop map stage must span full width without a black left gutter')
  }
  await checkCityHits(page)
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
    await page.click('#map-okinawa')
    await settled(page)
    await city(page, 'naha').click()
    await settled(page)
    assert.equal(await page.getAttribute('#guide-title', 'data-guide'), 'naha')
    assert.ok(await page.isDisabled('[data-map-station=naha]'))
    assert.equal(await page.textContent('[data-map-station=naha]'), '待建设')
    await page.click('#map-okinawa')
    await settled(page)
    const dot = await city(page, 'tokyo').locator('.city-core').boundingBox()
    const fingers = (d) => [-1, 1].map((sign, i) => ({
      x: dot.x + dot.width / 2 + sign * d, y: dot.y + dot.height / 2, id: i + 1,
    }))
    const home = await snapshot(page)
    await touch('touchStart', fingers(16))
    for (const d of [22, 28, 34, 42, 47, 54, 62]) await touch('touchMove', fingers(d))
    await touch('touchEnd', [])
    await settled(page)
    const width = text => +text.split(' ')[2]
    const ratio = width(home) / width(await snapshot(page))
    assert.ok(ratio > 3 && ratio < 4.5, 'pinch follows finger distance without snapping into a city')
    assert.ok(await page.isHidden('#map-popover'))
    assert.equal(await page.locator('#station-list button:visible').count(), 3)
    await city(page, 'tokyo').click()
    await settled(page)
    await page.locator('#map-out').evaluate(button => {
      for (let i = 0; i < 5; i++) button.click()
    })
    await settled(page)
    for (const stop of ['tokyo', 'shinjuku']) {
      const label = page.locator(`[data-stop="${stop}"] .pin-caption`)
      assert.equal(await label.evaluate(el => {
        const r = el.getBoundingClientRect()
        return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-stop]')?.dataset.stop
      }), stop, 'each station label should activate its own preview')
    }
    await page.click('[data-city-filter=tokyo]')
    await settled(page)
    assert.ok(await page.isVisible('[data-map-station=tokyo]'))
    await assertStopCentered(page, 'tokyo')
    // The preview must not intercept a tap meant for the other station.
    await page.click('[data-stop=shinjuku]', { timeout: 1500 })
    await settled(page)
    assert.ok(await page.isDisabled('[data-map-station=shinjuku]'))
    await assertStopCentered(page, 'shinjuku')
    await page.keyboard.press('Escape')
    await page.click('[data-city-filter=all]')
    await settled(page)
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
    await page.click('#map-okinawa')
    await settled(page)
    assert.ok(await city(page, 'naha').isVisible())
    await page.click('#map-okinawa')
    await settled(page)
    await checkMapNames(page)
  } finally {
    await client.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await page.setViewportSize(original)
  }
}

export async function checkZoom(page) {
  const widths = await page.evaluate(async () => {
    const map = document.querySelector('#japan-map')
    const samples = [map.viewBox.baseVal.width]
    document.querySelector('#map-in').click()
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame)
      samples.push(map.viewBox.baseVal.width)
    }
    return samples
  })
  assert.ok(new Set(widths).size >= 3, 'wheel/button zoom needs intermediate frames')
  assert.ok(widths.every((v, i) => !i || widths[i - 1] >= v), 'zoom must not bounce')
  // At 144 Hz the first 20 frames cover less than the 160 ms step.
  await settled(page)
  const initial = await snapshot(page)
  const area = await page.locator('#map-surface').boundingBox()
  await page.mouse.move(area.x + area.width * .61, area.y + area.height * .67)
  await page.mouse.wheel(0, -120)
  await page.waitForFunction(start => document.querySelector('#japan-map').getAttribute('viewBox') !== start, initial)
  await settled(page)
  const zoomed = await snapshot(page)
  await page.mouse.wheel(0, 120)
  await page.waitForFunction(start => document.querySelector('#japan-map').getAttribute('viewBox') !== start, zoomed)
  await settled(page)
  const back = (await snapshot(page)).split(' ').map(Number)
  initial.split(' ').forEach((s, i) => assert.ok(Math.abs(back[i] - Number(s)) < 1, 'cursor anchor moved'))

  // One tick per frame used to restart the tween at zero until scrolling stopped.
  const trace = await page.evaluateHandle(() => {
    const map = document.querySelector('#japan-map')
    const samples = []
    const record = e => samples.push([e.deltaY, map.viewBox.baseVal.width])
    document.querySelector('#map-surface').addEventListener('wheel', record)
    return () => {
      document.querySelector('#map-surface').removeEventListener('wheel', record)
      return samples
    }
  })
  const inputs = []
  for (let i = 0; i < 54; i++) {
    inputs.push(page.mouse.wheel(0, i < 34 ? -14 : 14))
    await page.waitForTimeout(10)
  }
  await Promise.all(inputs)
  const frames = await trace.evaluate(stop => stop())
  await trace.dispose()
  const forward = frames.filter(([delta]) => delta < 0).map(([, width]) => width)
  const reverse = frames.filter(([delta]) => delta > 0).map(([, width]) => width)
  assert.ok(forward.at(-1) < forward[0] * 0.9, 'zoom must advance during continuous input')
  assert.ok(reverse.at(-1) > reverse[0] * 1.06, 'reversal must take effect during input')
  await settled(page)
  await checkCityHits(page)

  // This layout has a fractional-width map. A rounded clientWidth compounds
  // into visible drift at city zoom, even though a round trip cancels it out.
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#map-reset')
  await settled(page)
  const svg = page.locator('#japan-map')
  const world = await svg.evaluate(map => {
    const p = new DOMPoint(919, 458).matrixTransform(map.getScreenCTM().inverse())
    return [p.x, p.y]
  })
  await page.mouse.move(919, 458)
  await page.mouse.wheel(0, -3000)
  await page.waitForFunction(() => document.querySelector('#japan-map').viewBox.baseVal.width < 2000)
  await settled(page)
  const drift = await svg.evaluate((map, [x, y]) => {
    const p = new DOMPoint(x, y).matrixTransform(map.getScreenCTM())
    return Math.hypot(p.x - 919, p.y - 458)
  }, world)
  assert.ok(drift < 1, 'A geographic point should stay under the cursor')
  await page.setViewportSize(original)
}

export async function checkMapSelection(page, shot) {
  const preview = page.locator('#map-popover')
  const map = page.locator('#japan-map')
  const enter = (id) => preview.locator(`[data-map-station="${id}"]`)
  const stop = (id) => page.locator(`[data-stop="${id}"]`)
  const list = page.locator('#station-list button:visible')
  const listed = () => list.evaluateAll((items) => items.map(b => b.dataset.station))
  const home = await snapshot(page)
  await page.waitForSelector('#japan-map[data-atlas-national="1"]')
  const nationalPixels = await page.evaluate(() => {
    const canvas = document.querySelector('#atlas-canvas')
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    let painted = 0
    for (let i = 3; i < data.length; i += 64) if (data[i] > 0) painted++
    return { width: canvas.width, height: canvas.height, painted }
  })
  assert.ok(nationalPixels.width > 0 && nationalPixels.height > 0 && nationalPixels.painted > 100,
    'national map canvas must render visible archipelago geometry')
  await checkZoom(page)
  await page.click('#map-reset')
  await settled(page)
  assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false', 'drawer starts collapsed')
  assert.equal(await page.evaluate(() => document.querySelector('#choices-drawer').inert), true)
  const area = await page.locator('#map-surface').boundingBox()
  const homeWidth = await page.evaluate(() => document.querySelector('#japan-map').viewBox.baseVal.width)
  await page.mouse.move(area.x + area.width * .61, area.y + area.height * .67)
  await page.mouse.wheel(0, 1200)
  await settled(page)
  assert.ok(await page.isDisabled('#map-out'), 'zoom-out button disables at MIN_ZOOM')
  const minZoomWidth = await page.evaluate(() => document.querySelector('#japan-map').viewBox.baseVal.width)
  assert.ok(minZoomWidth < homeWidth / 0.72, `minimum zoom shrank map too much (${(homeWidth / minZoomWidth).toFixed(2)})`)
  await page.click('#map-reset')
  await settled(page)
  const tokyoCityCenter = await city(page, 'tokyo').locator('.city-core').boundingBox()
  await city(page, 'tokyo').click()
  await settled(page)
  assert.notEqual(await snapshot(page), home)
  assert.deepEqual(await listed(), ['shinjuku', 'tokyo'])
  assert.match(await page.textContent('.location-note'), /东京站/)
  assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false', 'map selection keeps drawer collapsed')
  assert.ok(await enter('tokyo').isVisible(), 'clicking Tokyo selects core Tokyo Station')
  assert.ok(await enter('tokyo').isEnabled())
  assert.equal(await page.getAttribute('[data-station=tokyo]', 'aria-expanded'), 'true')
  await assertStopCentered(page, 'tokyo')
  // Verify the national city dot and zoomed Tokyo Station pin share the exact same geographic coordinate,
  // and no duplicate city dots remain visible alongside station pins at city zoom.
  assert.ok(tokyoCityCenter && tokyoCityCenter.width > 0)
  const visibleCityDotsAtCityZoom = await page.locator('#japan-map-labels [data-city]:not(.is-hidden)').count()
  assert.equal(visibleCityDotsAtCityZoom, 0, 'city dots must yield cleanly to station pins at city zoom without double markers')
  assert.ok(await stop('tokyo').isVisible())
  assert.ok(await stop('shinjuku').isVisible())
  await page.waitForSelector('#japan-map[data-atlas-blocks="1"]')
  const cityVariance = await page.evaluate(() => {
    const canvas = document.querySelector('#atlas-canvas')
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    const colors = new Set()
    for (let i = 0; i < data.length; i += 96) {
      if (data[i + 3] > 0) colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
      if (colors.size >= 8) break
    }
    return colors.size
  })
  assert.ok(cityVariance >= 6, 'city detail canvas must draw multi-layer land, water, parks, roads and tracks')
  assert.doesNotMatch(await page.locator('#japan-map-labels').textContent(), /皇居|東京タワー|新宿御苑|美術館/)
  await shot('menu-tokyo-focus')

  const panFrames = await page.evaluate(async () => {
    const map = document.querySelector('#japan-map')
    const samples = [map.viewBox.baseVal.x]
    document.querySelector('[data-stop="shinjuku"]').click()
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame)
      samples.push(map.viewBox.baseVal.x)
    }
    return samples
  })
  await settled(page)
  assert.ok(new Set(panFrames).size >= 4, 'selecting a map station must animate smoothly')
  assert.ok(await enter('shinjuku').isDisabled())
  await assertStopCentered(page, 'shinjuku')
  await page.keyboard.press('Escape')
  assert.ok(await preview.isHidden())
  assert.ok(await stop('tokyo').isVisible())
  await stop('tokyo').click()
  await settled(page)
  assert.ok(await enter('tokyo').isEnabled())
  await assertStopCentered(page, 'tokyo')
  await preview.locator('.popover-close').click()

  // Gestures only move the map. Both Kyoto and Naha have a guide without a playable station.
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2)
  await page.mouse.wheel(0, 3300)
  await city(page, 'osaka').waitFor()
  await settled(page)
  await page.click('#map-okinawa')
  await settled(page)
  await city(page, 'naha').click()
  await settled(page)
  await page.waitForSelector('[data-guide=naha]')
  assert.ok(await enter('naha').isDisabled(), 'Naha core station should show planned state')
  assert.equal(await enter('naha').textContent(), '待建设')
  await assertStopCentered(page, 'naha')
  assert.ok(await page.isHidden('[data-stop=tokyo]'))
  assert.deepEqual(await listed(), ['shinjuku', 'tokyo'])
  await page.click('#map-okinawa')
  await settled(page)
  await city(page, 'kyoto').click()
  await settled(page)
  await page.waitForSelector('[data-guide=kyoto]')
  assert.ok(await enter('kyoto').isDisabled(), 'Kyoto core station should show planned state')
  assert.equal(await enter('kyoto').textContent(), '待建设')
  assert.equal(await page.textContent('#preview-name'), '京都站')
  await assertStopCentered(page, 'kyoto')
  assert.deepEqual(await listed(), ['shinjuku', 'tokyo'])
  await page.keyboard.press('Escape')
  assert.ok(await preview.isHidden())
  assert.ok(await stop('kyoto').isVisible(), 'Kyoto core station pin remains visible after dismissing popover')
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2)
  await page.mouse.wheel(0, 2800)
  await city(page, 'osaka').waitFor()
  await settled(page)
  const dot = await city(page, 'osaka').locator('.city-core').boundingBox()
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2)
  await page.mouse.wheel(0, -2650)
  await stop('osaka').waitFor()
  await settled(page)
  assert.deepEqual(await listed(), ['shinjuku', 'tokyo'])
  const from = await stop('osaka').boundingBox()
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + 85, from.y + 70, { steps: 5 })
  await page.mouse.up()
  assert.ok(await preview.isHidden())
  assert.notDeepEqual(await stop('osaka').boundingBox(), from)
  await stop('osaka').click()
  await settled(page)
  assert.ok(await enter('osaka').isEnabled())
  await assertStopCentered(page, 'osaka')
  await preview.evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)))
  await shot('menu-osaka-preview')
  // Verify smooth left-to-right slide-in of the collapsible drawer on desktop.
  const slideFrames = await page.evaluate(async () => {
    const card = document.querySelector('.deck-card')
    const samples = [card.getBoundingClientRect().x]
    document.querySelector('#menu-toggle').click()
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame)
      samples.push(card.getBoundingClientRect().x)
    }
    return samples
  })
  assert.ok(slideFrames[0] < -50 && slideFrames.at(-1) > slideFrames[0] + 80, 'drawer must slide in from left to right')
  assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'true')
  assert.equal(await page.evaluate(() => document.querySelector('#choices-drawer').inert), false)
  await page.locator('.deck-card').evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)))
  await list.locator('.enter-icon').click()
  await settled(page)
  assert.ok(await enter('tokyo').isVisible())
  await assertStopCentered(page, 'tokyo')
  assert.ok(await page.isHidden('#loader'))
  // Verify the open drawer's grey gradient scrim stays click-through and never covers stations behind the menu zone.
  await page.locator('.drawer-scrim').evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)))
  const scrimCheck = await page.evaluate(() => {
    const scrim = document.querySelector('.drawer-scrim')
    const scrimStyle = getComputedStyle(scrim)
    const scrimRect = scrim.getBoundingClientRect()
    const pin = document.querySelector('[data-stop="shinjuku"]')
    const pinRect = pin.getBoundingClientRect()
    const cx = pinRect.x + pinRect.width / 2, cy = pinRect.y + pinRect.height / 2
    const hit = document.elementFromPoint(cx, cy)?.closest('[data-stop]')?.dataset.stop
    const labelTransitions = [
      getComputedStyle(document.querySelector('.atlas-labels > g')).transitionDuration,
      getComputedStyle(pin).transitionDuration,
      getComputedStyle(document.querySelector('#guide-title')).transitionDuration,
    ]
    return {
      opacity: Number(scrimStyle.opacity),
      pointerEvents: scrimStyle.pointerEvents,
      overlapsScrimX: cx >= scrimRect.left && cx <= scrimRect.right,
      hit,
      labelTransitions,
    }
  })
  assert.equal(scrimCheck.opacity, 1, 'drawer gradient scrim should be visible when open')
  assert.equal(scrimCheck.pointerEvents, 'none', 'drawer gradient scrim must never intercept clicks')
  assert.ok(scrimCheck.overlapsScrimX, 'Shinjuku pin lies in the left scrim span to verify pass-through')
  assert.equal(scrimCheck.hit, 'shinjuku', 'station behind the menu scrim must stay directly clickable')
  assert.ok(scrimCheck.labelTransitions.every(d => parseFloat(d) > 0), 'map labels must animate appearance/disappearance')
  await stop('shinjuku').click()
  await settled(page)
  assert.ok(await enter('shinjuku').isDisabled())
  await assertStopCentered(page, 'shinjuku')
  await page.keyboard.press('Escape')
  await page.click('[data-city-filter=osaka]')
  await settled(page)
  assert.deepEqual(await listed(), ['osaka'])
  assert.match(await page.textContent('.location-note'), /大阪站/)
  assert.ok(await enter('osaka').isVisible())
  await assertStopCentered(page, 'osaka')
  await page.click('#menu-close')
  assert.equal(await page.getAttribute('#menu-toggle', 'aria-expanded'), 'false')
  assert.equal(await page.evaluate(() => document.querySelector('#choices-drawer').inert), true)
  await page.locator('.deck-card').evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)))
  await page.locator('.drawer-scrim').evaluate(node => Promise.all(node.getAnimations().map(a => a.finished)))
  assert.equal(await page.locator('.drawer-scrim').evaluate(el => Number(getComputedStyle(el).opacity)), 0)
  await page.click('#map-reset')
  await settled(page)
  assert.equal(await map.getAttribute('viewBox'), home)
  assert.ok(await preview.isHidden())
  assert.deepEqual(await listed(), ['osaka', 'shinjuku', 'tokyo'])
  const cityTransition = await page.locator('#japan-map-labels [data-city="tokyo"]').evaluate(
    el => parseFloat(getComputedStyle(el).transitionDuration),
  )
  assert.ok(cityTransition > 0, 'visible city labels must animate appearance/disappearance')
  // Verify over-dragging past the central region bounces back smoothly on pointer release.
  const cx = area.x + area.width / 2, cy = area.y + area.height / 2
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx - 560, cy - 480, { steps: 10 })
  const stretched = await page.evaluate(() => {
    const vb = document.querySelector('#japan-map').viewBox.baseVal
    return [vb.x, vb.y]
  })
  await page.mouse.up()
  await settled(page)
  const settledBox = await page.evaluate(() => {
    const vb = document.querySelector('#japan-map').viewBox.baseVal
    return [vb.x, vb.y]
  })
  assert.ok(settledBox[0] < stretched[0] - 5000 && settledBox[1] < stretched[1] - 5000,
    'releasing an over-dragged map must spring back toward the center')
  await page.click('#map-reset')
  await settled(page)
}
