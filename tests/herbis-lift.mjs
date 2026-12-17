import assert from 'node:assert/strict'
import { landing } from '../src/core/lift.ts'
import { herbisLift as lift } from '../src/stations/osaka/herbisLiftLayout.ts'

// On the map these are the same slabs as JR B1 and street level. On the
// actual door, in the car, and on the route they must say B2 and B1.
export async function verifyHerbisTransfer(page, shot) {
  const start = landing(lift, -6)
  const goal = landing(lift, 0)
  await page.evaluate(({ p, yaw }) => walk.c.warp(p.x, p.y, p.z, yaw), { p: start, yaw: -lift.shaft.yaw })
  await page.locator('#call-lift').waitFor({ timeout: 6000 })
  await page.waitForFunction(() => document.querySelector('#level').textContent === 'B2')
  await page.keyboard.press('Tab')
  await page.fill('#search', '6-71')
  for (const [id, level, local] of [
    ['herbisLiftB2', 'B1', 'B2'],
    ['herbisLift1', '2F', '1F'],
    ['herbisLiftB1', '1F', 'B1'],
  ]) {
    await page.click('[data-place=' + id + ']')
    assert.equal(await page.locator('#floors .active').innerText(), level)
    const detail = await page.locator('#selection small').innerText()
    assert.ok(detail.startsWith(level + ' ·') && detail.includes('ハービス ' + local))
  }
  await page.click('#navigate')
  await page.waitForFunction(() => document.querySelector('#direction').innerText.includes('B1'), null, {
    timeout: 5700,
  })
  await page.setViewportSize({ width: 412, height: 866 })
  await page.keyboard.press('e')
  const buttons = page.locator('#lift-buttons button')
  assert.deepEqual(await buttons.locator('b').allTextContents(), ['1F', 'B1', 'B2'])
  const recommended = page.locator('#lift-buttons button.primary')
  assert.equal(await recommended.getAttribute('data-lift-level'), '0')
  await shot('herbis-lift-panel')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => walk.c.ride?.moving, null, { timeout: 14000 })
  const sample = await page.evaluate(() => {
    const { gl, c, cam, scene, render } = walk
    render(0)
    const row = new Uint8Array(gl.drawingBufferWidth * 4)
    gl.readPixels(
      0,
      Math.floor(gl.drawingBufferHeight * 0.61),
      gl.drawingBufferWidth,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      row,
    )
    return [
      c.ride.open,
      cam.layers.mask,
      scene.getObjectByName('HERBIS transfer cabin').visible,
      scene.getObjectByName('JR platform cabin').visible,
      scene.getObjectByName('South express cabin').visible,
      gl.getError(),
      new Set(new Uint32Array(row.buffer)).size,
      gl.drawingBufferWidth * gl.drawingBufferHeight,
    ]
  })
  assert.deepEqual(sample.slice(0, 6), [0, 2, true, false, false, 0])
  assert.ok(sample[6] > 40 && Math.abs(sample[7] - 8294400) < 7200, JSON.stringify(sample))
  await shot('herbis-lift-car')
  await page.waitForFunction(() => walk.c.ride?.open > 0.952 && walk.c.ride.y === 0, null, { timeout: 9000 })
  await page.setViewportSize({ width: 1920, height: 1080 })
  await shot('herbis-lift-open')
  await page.waitForFunction(
    () => !walk.c.ride && document.querySelector('#level').textContent === 'B1',
    null,
    { timeout: 12000 },
  )
  const [x, y, z, mask] = await page.evaluate(() => [...walk.c.p.toArray(), walk.cam.layers.mask])
  assert.ok(mask === 1 && Math.hypot(x - goal.x, y, z - goal.z) < 0.018)
  await page.waitForFunction(() => document.querySelector('#direction').hidden)
  console.log('Herbis: local floor names, map via B2, public 4K lift to street B1 PASS')
}
