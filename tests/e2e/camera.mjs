import assert from 'node:assert/strict'
import { start, places, ramps } from '../../src/stations/osaka/world.ts'
import { rampPoint } from '../../src/core/world.ts'
import { placeCamera } from '../../tools/lib/inspectionCamera.mjs'

// Check that the real game renders with the same final boom as the
// independent geometry sweep. A detector-only correction cannot pass this.
export async function verifyShoulder(page, shot) {
  const stats = () =>
    page.evaluate(async () => {
      // The probe runs inside the device, on the same frame as the pixel
      // readback, and checks every camera matrix update during the draw.
      const { w, h, colors, d, visible, stale, error } = await walk.inspect()
      return { width: w, height: h, colors, d, visible, stale, error }
    })
  const gate = places.find((p) => p.id === 'taxiStand')
  const stairs = ramps.find((r) => r.from.x === -107 && r.to.y === 3)
  const platform = rampPoint(stairs, stairs.length + 1.03)
  const begin = { x: platform.x, y: 3, z: platform.z, yaw: Math.PI, pitch: 0.068 }
  for (const [label, position, lo, hi] of [
    ['taxi-canopy', { ...gate, yaw: 0, pitch: 0.58 }, 1.52, 3.28],
    // A short detail shot clamps at 2 m. It must not extend the next view.
    ['open-near', { ...start, d: 0.38 }, 1.99, 2.01],
    ['open-view', start, 4.74, 4.86],
    ['mezzanine', begin, 1.18, 4.4],
  ]) {
    await page.evaluate(placeCamera, position)
    // New city tiles may compile shaders on the first frame. Let the
    // controller actually settle, rather than timing the compilation.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          let frames = 0
          const tick = () => {
            if (++frames >= 36) resolve()
            else requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
        }),
    )
    const stamp = await stats()
    assert.ok(!stamp.stale, 'Culling used the uncorrected camera: ' + label)
    assert.ok(stamp.d > lo && stamp.d < hi, JSON.stringify([label, stamp]))
    assert.ok(stamp.visible && stamp.colors > 70 && !stamp.error, JSON.stringify([label, stamp]))
    assert.ok(Math.abs(stamp.width * stamp.height - 3840 * 2160) < 5200)
    await shot(label)
  }
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(() => walk.c.p.y === 0, null, { timeout: 7200 })
  } finally {
    await page.keyboard.up('w')
  }
  const landing = await stats()
  assert.ok(landing.visible && landing.colors > 70, JSON.stringify(landing))
  console.log('Shoulder camera: taxi canopy, clear plaza, Sakurabashi stairs PASS')
}
