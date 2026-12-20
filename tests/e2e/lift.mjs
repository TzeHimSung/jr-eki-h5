import assert from 'node:assert/strict'
import { southExpress as lift } from '../../src/stations/osaka/districts/south/sunLayout.ts'
import { landing } from '../../src/core/lift.ts'

export async function verifyLift(page, shot) {
  const p = landing(lift, 0)
  const audio = () => page.evaluate(() => window.visitStats.sounds.at(-1)?.state)
  assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'false')
  await page.click('#sound')
  await page.waitForFunction(() => window.visitStats.sounds.at(-1)?.state === 'running')
  await page.evaluate((p) => walk.c.warp(p.x - 1.64, p.y, p.z, 0), p)
  await page.locator('#call-lift').waitFor({ timeout: 4200 })
  await shot('express-lobby')
  await page.keyboard.press('e')
  assert.ok(await page.isVisible('#lift-choice'))
  assert.ok(await page.locator('[data-lift-level="0"]').isDisabled())
  assert.equal(await page.locator('#lift-buttons button').count(), 3)
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => walk.mode), 'play')
  await page.keyboard.press('Tab')
  await page.fill('#search', 'LUCUA South Dining 16F')
  await page.click('[data-place=southDining16]')
  await page.click('#navigate')
  await page.waitForFunction(() => document.querySelector('#direction').innerText.includes('16F'))
  // Two metres before the threshold a visitor still needs the turn arrow,
  // not an instruction to use a button which isn't available there yet.
  await page.evaluate((p) => walk.c.warp(p.x, p.y, p.z + 2.72, 0), p)
  await page.locator('#call-lift').waitFor({ state: 'hidden', timeout: 3600 })
  await page.waitForTimeout(260)
  const direction = page.locator('#direction')
  assert.match(await direction.innerText(), /^↑/)
  await page.evaluate((p) => walk.c.warp(p.x - 1.64, p.y, p.z, 0), p)
  await page.locator('#call-lift').waitFor({ timeout: 3600 })
  await page.waitForFunction(
    () => /^(乘电梯|Elevator)/.test(document.querySelector('#direction').innerText),
    null,
    { timeout: 2400 },
  )
  await page.click('#call-lift')
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.liftLevel), '65')
  await shot('express-panel')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => walk.c.ride?.moving, null, { timeout: 9000 })
  const cabin = () =>
    page.evaluate(async () => {
      const frame = await walk.inspect()
      return {
        level: document.querySelector('#level').innerText,
        y: walk.c.p.y,
        visible: frame.express,
        layers: frame.layers,
      }
    })
  const during = await cabin()
  assert.ok(during.y > 0 && during.y < 65 && during.visible && during.layers === 2)
  await shot('express-cabin')
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => walk.mode), 'play')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(240)
  const paused = await cabin()
  assert.equal(await audio(), 'suspended', 'Escape must pause cabin audio without changing the mute setting')
  await page.waitForTimeout(290)
  assert.deepEqual(await cabin(), paused)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => window.visitStats.sounds.at(-1)?.state === 'running')
  await page.evaluate(() => {
    const { c } = walk,
      frame = c.frame
    c.frame = (dt, t) => {
      frame(dt, t)
      if (c.ride) return
      c.frame = frame
      queueMicrotask(() => {
        window.firstLiftFrame = {
          level: document.querySelector('#level').innerText,
          usable: !document.querySelector('#call-lift').hidden,
          direction: document.querySelector('#direction').innerText,
        }
      })
    }
  })
  await page.waitForFunction(() => !!window.firstLiftFrame, null, { timeout: 25000 })
  const first = await page.evaluate(() => window.firstLiftFrame)
  assert.ok(
    first.usable && first.level === '16F' && /^[↑↗→↘↓↙←↖]/.test(first.direction),
    JSON.stringify(first),
  )
  await page.waitForFunction(() => document.querySelector('#level').innerText === '16F')
  const after = await cabin()
  assert.ok(!after.visible && after.y === 65 && after.layers === 1)
  await shot('express-arrival')
  assert.ok(await page.isVisible('#direction'))
  await page.keyboard.press('Tab')
  await page.click('#navigate')
  await page.keyboard.press('e')
  await page.click('[data-lift-level="56"]')
  await page.waitForFunction(() => walk.c.ride?.moving, null, { timeout: 9200 })
  await page.keyboard.press('Escape')
  await page.click('#home')
  const away = await cabin()
  assert.ok(away.y === 6 && away.layers === 1 && !away.visible, JSON.stringify(away))
  assert.equal(await page.evaluate(() => !!walk.c.ride), false)
  await page.click('#sound')
  console.log('Express elevator: panel, ride, pause, arrival and reset PASS')
}
