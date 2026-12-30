import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import sharp from 'sharp'
import { makeGuide } from '../../src/core/route.ts'
import * as osaka from '../../src/stations/osaka/world.ts'
import { jrLifts } from '../../src/stations/osaka/lifts/jrLiftLayout.ts'
import { landing } from '../../src/core/lift.ts'
import { transferLifts } from '../../src/stations/osaka/station/westTransferLayout.ts'
import { laboExhibit } from '../../src/stations/osaka/station/laboExhibit.ts'

// A worker ACK says which camera was drawn. It does not guarantee the
// browser has composited that canvas with the new dialog yet.
async function nextPresentation(page) {
  const frame = await page.evaluate(() => walk.threads.stats.frames)
  await page.waitForFunction((n) => walk.threads.stats.frames > n, frame)
}

async function exhibitFrame(page, program, inspected) {
  const { width, height } = page.viewportSize()
  const aspect = width / height
  await page.waitForFunction((a) => Math.abs(walk.cam.aspect - a) < 0.0001, aspect)
  const visitor = await page.evaluate(() => ({ ...walk.c.p }))
  const terminal = laboExhibit.at(visitor)
  assert.ok(terminal)
  const { eye } = laboExhibit.view(aspect, { terminal, program, since: 0 }, visitor)
  const frame = inspected ?? await page.evaluate(() => walk.inspect())
  assert.ok(frame.colors > 50 && !frame.error && !frame.stale)
  assert.ok(Math.abs(frame.w / frame.h - aspect) < 0.002, 'wrong render aspect')
  const [a, b, c] = frame.position
  assert.ok(Math.hypot(a - eye.x, b - eye.y, c - eye.z) < 0.002,
    program + ' ' + JSON.stringify({ actual: frame.position, eye }))
  await nextPresentation(page)
  return frame
}

async function imageGrid(bytes) {
  return sharp(bytes).resize(48, 80, { fit: 'fill' }).removeAlpha().raw().toBuffer()
}

async function photoShot(page, shot, prior) {
  const end = Date.now() + 7500
  do {
    const pixels = await imageGrid((await shot('jr-labo-photo')) ?? (await page.screenshot()))
    // Ignore the bottom quarter with the controls. A true change of
    // lens affects a broad area, unlike drifting petals or a button tint.
    let changed = 0
    for (let i = 0; i < 48 * 60 * 3; i += 3) {
      if ([0,1,2].some(k => Math.abs(prior[i+k] - pixels[i+k]) > 48)) changed++
    }
    if (changed > 48 * 60 * 0.2) return
    await nextPresentation(page)
  } while (Date.now() < end)
  assert.fail('The photo controls changed, but the compositor still shows the spring panorama')
}

// Walk between the cars on M2 or B2 without a warp. A direct jump would
// not catch a wall, broken guide or blocked last turn at the lockers or the transfer corridor.
async function followChange(page, from, to) {
  const guide = await makeGuide(osaka, async (f) =>
    gunzipSync(await readFile(new URL('../../public/stations/osaka/' + f, import.meta.url))),
  )
  try {
    const path = guide(to)(from)
    assert.ok(path.length > 20 && path.every((p) => p.y === from.y && osaka.paid(p)))
    const fast = await page.evaluate(() => walk.c.running)
    if (!fast) await page.keyboard.press('Shift')
    await page.keyboard.down('w')
    try {
      const result = await page.evaluate(
        (points) =>
          new Promise((resolve) => {
            const c = walk.c
            let i = 0,
              last = -1,
              frames = 0
            const walkAhead = () => {
              while (i < points.length && c.p.distanceTo(points[i]) < 0.39) i++
              frames = i === last ? frames + 1 : 0
              last = i
              if (i === points.length || frames > 102 || c.p.y !== points[0].y) {
                c.keys.delete('KeyW')
                resolve({ n: i, count: points.length, pos: c.p.toArray() })
                return
              }
              const q = points[i]
              c.turn((Math.atan2(q.x - c.p.x, c.p.z - q.z) - c.yaw) / 0.0028, 0)
              requestAnimationFrame(walkAhead)
            }
            walkAhead()
          }),
        path,
      )
      assert.equal(result.n, result.count, JSON.stringify(result))
    } finally {
      await page.keyboard.up('w')
      if (!fast) await page.keyboard.press('Shift')
    }
  } finally {
    guide.dispose()
  }
}

export async function verifyJRSeat(page, shot) {
  const anchor = (id) => osaka.places.find((p) => p.id === id)
  await followChange(page, anchor('track21'), anchor('bench_21_m1'))
  const use = page.locator('#use-item')
  await use.waitFor({ state: 'visible' })
  await page.evaluate(() => {
    document.addEventListener('keydown', () => {
      window.seatOrigin = { p: walk.c.p.toArray(), running: walk.c.running }
    }, { capture:true, once:true })
  })
  await page.keyboard.down('f')
  await page.keyboard.down('f')
  await page.keyboard.up('f')
  const here = await page.evaluate(() => {
    const state = window.seatOrigin
    delete window.seatOrigin
    return state
  })
  await page.waitForFunction(() => walk.c.seated && walk.c.viewPosition.distanceTo(walk.c.seated) < 0.01)
  assert.match(await use.textContent(), /起身/)
  await shot('platform-seated')
  await page.keyboard.press('Space')
  await page.keyboard.press('e')
  assert.equal(await page.evaluate(() => walk.mode), 'info')
  await page.keyboard.press('Escape')
  await page.keyboard.press('m')
  await page.fill('#search', 'F')
  await page.keyboard.press('Escape')
  const check = await page.evaluate(async () => {
    window.dispatchEvent(new Event('blur'))
    const frame = await walk.inspect()
    return { seated: !!walk.c.seated, jumping: walk.c.jumping, colors: frame.colors, err: frame.error }
  })
  assert.ok(check.seated && !check.jumping && check.colors > 50 && !check.err)
  await use.click()
  await page.waitForFunction(() => !walk.c.seated)
  assert.deepEqual(await page.evaluate(() => ({ p: walk.c.p.toArray(), running: walk.c.running })), here)
}

async function transfer(page, shot, search, id, legs) {
  const at = async (lift, y) => {
    const p = landing(lift, y)
    const heading = -lift.shaft.yaw + (lift.shaft.sides[lift.levels.indexOf(y)] < 0 ? Math.PI : 0)
    await page.evaluate(({ p, heading }) => walk.c.warp(p.x, p.y, p.z, heading), { p, heading })
    await page.locator('#call-lift').waitFor({ timeout: 6000 })
  }
  const pace = await page.evaluate(() => walk.c.running)
  await at(legs[0][0], 0)
  await page.keyboard.press('Tab')
  await page.fill('#search', search)
  await page.click('[data-place=' + id + ']')
  await page.click('#navigate')
  const [via, change] = legs[0]
  for (const [lift, y, label, tag] of legs) {
    if (lift !== via) {
      await page.setViewportSize({ width: 390, height: 844 })
      await followChange(page, landing(via, change), landing(lift, change))
      await page.locator('#call-lift').waitFor({ timeout: 5000 })
    }
    await page.waitForFunction((s) => document.querySelector('#direction').innerText.includes(s), label, {
      timeout: 5800,
    })
    await page.keyboard.press('e')
    assert.ok(await page.isVisible('#lift-choice'))
    const active = page.locator('#lift-buttons button.primary')
    assert.equal(await active.getAttribute('data-lift-level'), String(y))
    assert.equal(await active.locator('b').innerText(), label)
    assert.equal(await page.locator('#lift-buttons button:disabled').count(), 1)
    await shot('jr-' + tag + '-panel')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => walk.c.ride?.moving, null, { timeout: 16500 })
    const result = await page.evaluate(async () => {
      const closed = walk.c.ride.open === 0
      const frame = await walk.inspect()
      return {
        closed,
        mask: frame.layers,
        shown: frame.jr,
        other: frame.express,
        err: frame.error,
        count: frame.colors,
        px: frame.w * frame.h,
      }
    })
    assert.ok(
      result.closed &&
        result.mask === 2 &&
        result.shown &&
        !result.other &&
        result.err === 0 &&
        result.count > 40 &&
        Math.abs(result.px - 8294400) < 7600,
      JSON.stringify(result),
    )
    await shot('jr-' + tag + '-cabin')
    await page.waitForFunction(
      (expected) => !walk.c.ride && document.querySelector('#level').textContent === expected,
      label,
      { timeout: 15900 },
    )
    const p = landing(lift, y)
    const end = await page.evaluate(async () => {
      const frame = await walk.inspect()
      return { p: walk.c.p.toArray(), mask: frame.layers, visible: frame.jr, pace: walk.c.running }
    })
    assert.ok(Math.hypot(end.p[0] - p.x, end.p[2] - p.z, end.p[1] - p.y) < 0.02, JSON.stringify(end))
    assert.ok(!end.visible && end.mask === 1 && end.pace === pace)
    await shot('jr-' + tag + '-arrival')
  }
  await page.waitForFunction(() => document.querySelector('#direction').hidden)
  await page.setViewportSize({ width: 1920, height: 1080 })
}

export async function verifyJRChange(page, shot) {
  await transfer(page, shot, '1・2番のりば', 'jrLift1Platform', [
    [jrLifts.find((l) => l.platform === 3), 3, 'M2', 'mido'],
    [jrLifts.find((l) => l.platform === 1), 6, '2F', 'loop'],
  ])
  console.log('JR lifts: map change at M2, through doors, 4K cabin and platform exit PASS')
  await transfer(page, shot, 'Umekita transfer lift', 'umekitaLinkGate', [
    [transferLifts[0], -12, 'B2', 'west'],
    [transferLifts[1], -6, 'B1', 'umekita'],
  ])
  console.log('JR lifts: West Gate to Umekita inside the gates, B2 transfer and B1 lobby PASS')
  const kiosk = osaka.places.find((p) => p.id === 'umekitaSeasons')
  await page.keyboard.press('m')
  await page.fill('#search', 'SEASONS')
  await page.click('[data-place=' + kiosk.id + ']')
  await page.click('#navigate')
  await followChange(page, landing(transferLifts[1], -6), kiosk)
  await page.waitForFunction(
    () =>
      document.querySelector('#direction').hidden &&
      !document.querySelector('#use-item').hidden &&
      document.querySelector('#use-label').textContent === '触控演出',
  )
  const origin = () =>
    page.evaluate(() => ({
      position: walk.c.p.toArray(),
      pace: walk.c.running,
      yaw: walk.c.yaw,
      pitch: walk.c.pitch,
    }))
  // The approach ends at a walking threshold. Let the controller stop
  // before comparing the walk camera on opposite sides of the visit.
  await page.waitForFunction(async () => {
    const p = walk.c.p.clone(),
      eye = walk.cam.position.clone()
    await new Promise((resolve) => requestAnimationFrame(resolve))
    return p.distanceTo(walk.c.p) < 0.001 && eye.distanceTo(walk.cam.position) < 0.005
  })
  const walkView = await page.evaluate(() => walk.inspect())
  const before = await origin()
  await page.keyboard.down('f')
  await page.keyboard.down('f')
  await page.keyboard.up('f')
  await page.locator('#exhibit [data-program=winter][aria-pressed=true]').waitFor({ timeout: 5000 })
  await exhibitFrame(page, 'winter')
  await shot('jr-labo-winter')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.getAttribute('[data-program=spring]', 'aria-pressed'), 'true')
  await page.setViewportSize({ width: 390, height: 844 })
  const spring = await exhibitFrame(page, 'spring')
  const prior = await imageGrid(await page.screenshot())
  // Read back in the same click task, before a free-running animation
  // frame could accidentally conceal a missing state update.
  await page.evaluate(() => {
    document.querySelector('[data-program=photo]').addEventListener(
      'click',
      () => {
        window.photoFrame = walk.inspect()
      },
      { once: true },
    )
  })
  await page.click('[data-program=photo]')
  const shotFrame = await page.evaluate(async () => {
    const frame = await window.photoFrame
    delete window.photoFrame
    return frame
  })
  assert.ok(shotFrame)
  assert.equal(await page.getAttribute('[data-program=photo]', 'aria-pressed'), 'true')
  const photo = await exhibitFrame(page, 'photo', shotFrame)
  assert.ok(photo.visible, 'the visitor must be included in the photo')
  assert.notDeepEqual(photo.position, spring.position, 'the same aspect must use a different lens')
  await photoShot(page, shot, prior)
  const mark = page.locator('#exhibit-postmark')
  assert.ok(await mark.isVisible())
  assert.match(await mark.innerText(), /OSAKA.*UMEKITA/)
  await page.keyboard.press('h')
  assert.equal(await page.isVisible('#exhibit-close'), false)
  assert.ok(await mark.isVisible())
  await page.mouse.click(172, 219)
  await page.locator('#exhibit-close').waitFor({ timeout: 3000 })
  await page.click('#exhibit-close')
  await page.waitForFunction(() => walk.mode === 'play')
  const after = await origin()
  assert.equal(after.pace, before.pace)
  assert.equal(after.yaw, before.yaw)
  assert.equal(after.pitch, before.pitch)
  assert.ok(!(await mark.isVisible()))
  assert.ok(Math.hypot(...after.position.map((x, i) => x - before.position[i])) < 0.075)
  await page.click('#use-item')
  assert.ok(!(await mark.isVisible()))
  assert.equal(await page.getAttribute('[data-program=winter]', 'aria-pressed'), 'true')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'exhibit-close')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.dataset.program), 'winter')
  await page.keyboard.press('3')
  assert.equal(await page.getAttribute('[data-program=summer]', 'aria-pressed'), 'true')
  await page.keyboard.press('Escape')
  assert.ok(!(await page.isVisible('#exhibit')))
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.keyboard.press('f')
  await exhibitFrame(page, 'winter')
  await page.keyboard.press('m')
  assert.ok((await page.isVisible('#map')) && !(await page.isVisible('#exhibit')))
  await page.keyboard.press('Escape')
  await page.keyboard.press('f')
  await page.keyboard.press('f')
  assert.equal(await page.evaluate(() => walk.mode), 'play')
  const restored = await page.evaluate(() => walk.inspect())
  assert.ok(
    Math.hypot(...restored.position.map((x, i) => x - walkView.position[i])) < 0.17,
    'return from photo to original walking camera',
  )
  console.log('JR LABO: B1 lift to touchscreen, selection and walking pose restore PASS')
}
