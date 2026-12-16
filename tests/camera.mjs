import assert from 'node:assert/strict'
import { start, places, ramps } from '../src/stations/osaka/world.ts'
import { rampPoint } from '../src/core/world.ts'

// Check that the real game renders with the same final boom as the
// independent geometry sweep. A detector-only correction cannot pass this.
export async function verifyShoulder(page, shot) {
  const freeze = (pose) =>
    page.evaluate(({ x, y, z, yaw, pitch }) => {
      const { c } = walk
      c.zoom(-2000)
      c.zoom(570)
      c.warp(x, y, z, yaw)
      c.turn(0, (pitch - c.pitch) / 0.0025)
    }, pose)
  const stats = () =>
    page.evaluate(() => {
      const { gl, c, cam, scene } = walk
      const poses = []
      const update = cam.updateMatrixWorld
      // Crowds read the camera transform before the renderer starts.
      // Both must observe the same, already retracted, shoulder view.
      cam.updateMatrixWorld = function (...args) {
        poses.push(this.position.clone())
        return update.apply(this, args)
      }
      try {
        walk.render(1 / 60)
      } finally {
        cam.updateMatrixWorld = update
      }
      const rider = scene.children.find((o) => o.position === c.p)
      const width = gl.drawingBufferWidth,
        height = gl.drawingBufferHeight
      const row = new Uint8Array(width * 4)
      gl.readPixels(0, Math.floor(height / 2), width, 1, gl.RGBA, gl.UNSIGNED_BYTE, row)
      const d = Math.hypot(cam.position.x - c.p.x, cam.position.y - c.p.y - 1.38, cam.position.z - c.p.z)
      return {
        width,
        height,
        colors: new Set(new Uint32Array(row.buffer)).size,
        d,
        visible: rider?.visible,
        stale: poses.some((p) => p.distanceTo(cam.position) > 0.001),
        error: gl.getError(),
      }
    })
  const gate = places.find((p) => p.id === 'taxiStand')
  const stairs = ramps.find((r) => r.from.x === -107 && r.to.y === 3)
  const platform = rampPoint(stairs, stairs.length + 1.03)
  const begin = { x: platform.x, y: 3, z: platform.z, yaw: Math.PI, pitch: 0.068 }
  for (const [label, position, lo, hi] of [
    ['taxi-canopy', { ...gate, yaw: 0, pitch: 0.58 }, 1.52, 3.28],
    ['open-view', { ...start, pitch: -0.048 }, 4.74, 4.86],
    ['mezzanine', begin, 1.18, 4.4],
  ]) {
    await freeze(position)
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
