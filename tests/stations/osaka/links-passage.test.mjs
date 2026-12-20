import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { localPoint, onRamp, rampY } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import * as l from '../../../src/stations/osaka/districts/east/linksLayout.ts'
import data from '../../../public/stations/osaka/walkways.json' with { type: 'json' }

const angle = Math.atan2(-40.48, 94.98)
const north = (u, v) => localPoint(101.72, -235.08, angle, u, v)
const pin = (id) => w.places.find((q) => q.id === id)
function clear(y, [x, z], r = 0.365) {
  assert.equal(w.walkY(x, y, z, r), y, JSON.stringify([x, y, z]))
  assert.ok(!w.paid({ x, y, z }))
}
const steps = (y, a, b, n = 32) => {
  for (let k = 0; k <= n; k++)
    clear(
      y,
      a.map((v, i) => v + ((b[i] - v) * k) / n),
    )
}
test('Both bridges end at the measured doors, with a turn at the A-deck screen, not a shortcut through it', () => {
  for (const y of [0, 6]) {
    for (const x of [91, 139.32, 142.66, 144.93])
      assert.equal(w.walkY(x, y, -119.468, 0.12), undefined, JSON.stringify([x, y]))
  }
  const doors = l.linksEdges.filter((f) => f.open && f.y >= 0)
  for (const [x, y, z] of [
    [71.4, 0, -125.7],
    [193.4, 0, -127],
    [68.1, 6, -133.4],
    [187.5, 6, -122],
    [107.1, 0, -232.2],
  ]) {
    const f = doors.find((a) => a.y === y && Math.hypot(a.x - x, a.z - z) < 1.25)
    assert.ok(f, JSON.stringify([x, y, z]))
    for (const u of [-0.57, 0, 0.57]) {
      const at = (v) => localPoint(f.x, f.z, f.yaw, u, v)
      steps(y, at(-1.38), at(1.38))
    }
  }
  steps(6, [143, -86.6], [143, -118.12], 144)
  steps(6, [80.91, -116.995], [177.16, -116.531], 352)
  for (const id of ['w400240789', 'w794334806', 'w850405152', 'w866270767', 'w794334800']) {
    const { points, y } = data.paths.find((a) => a.id === id)
    for (let i = 1; i < points.length; i++) steps(y, points[i - 1], points[i], 82)
  }
})
test('The C passage follows the glass on both levels past 16 and 23 upright faces, out of the through aisle', () => {
  assert.ok(l.cPiers?.length)
  for (const y of [0, 6]) {
    const piers = l.cPiers.filter((p) => p.y === y)
    assert.equal(piers.flatMap((p) => p.sides).length, y === 0 ? 16 : 23)
    for (const p of piers) {
      assert.ok(p.u > 0 && p.u < 65 && p.v < 1.13 && p.v > 0.49)
      assert.ok(p.sides.length === new Set(p.sides).size)
      for (const d of p.sides) {
        assert.equal(Math.abs(d), 1)
        clear(y, north(p.u + 1.81 * d, p.v), 0.315)
      }
      const [x, z] = north(p.u, p.v)
      assert.equal(w.walkY(x, y, z), undefined)
    }
    for (const v of [2.42, 3.42, 4.46, 5.18]) steps(y, north(1.36, v), north(98, v), 382)
    // A gap between AINZ or the sweet stand and the clothing row
    // connects the front escalators. Keep both ends open.
    steps(y, north(23.53, 3.42), north(23.53, 22.02), 88)
    steps(y, north(87.43, 3.42), north(87.43, 19.63), 74)
    for (let u = 33.21; u < 80; u += 1.18) {
      const [x, z] = north(u, 6.26)
      assert.equal(w.walkY(x, y, z, 0.033), undefined)
    }
  }
})
test('Northwest LINKS services align to the 2026 survey, with a usable frontage for each', () => {
  for (const [x, y, z] of [
    [94.2, 0, -234.3],
    [94.1, 0, -222.6],
    [103, 0, -225.3],
    [102.9, 6, -221.4],
    [149.9, 0, -201.5],
    [149.9, 6, -201.5],
  ])
    assert.equal(w.walkY(x, y, z, 0.02), undefined, JSON.stringify([x, y, z]))
  for (const v of [2.17, 3.4, 4.65]) clear(0, north(-5.01, v))
  for (const y of [0, 6]) {
    for (const u of [3.61, 5.22, 6.87, 35.6, 47.74]) clear(y, north(u, 5.23))
  }
})
test('Detour uses the new doors and never crosses the display or reserved merchandise', async (t) => {
  const guide = await makeGuide(w, async (u) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + u, import.meta.url))),
  )
  t.after(guide.dispose)
  const start = { x: 143, y: 6, z: -112 }
  for (const id of [
    'linksA',
    'linksC',
    'yodobashiCamera',
    'respire',
    'linksUmeda',
    'phoneHall',
    'metroNorth',
  ]) {
    const dest = pin(id)
    assert.ok(dest, id)
    clear(dest.y, [dest.x, dest.z])
    for (const [a, b] of [
      [start, dest],
      [dest, start],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && path.every((q) => !w.paid(q)), id)
      assert.ok(
        path.every((q) => q.y !== 6 || Math.abs(q.z + 119.46) > 0.28 || q.x < 82.39 || q.x > 175.86),
        id,
      )
    }
  }
})

test('Both ends of the C wall have a continuous apron, including the narrow edge of each entry', () => {
  for (const door of l.linksEdges.filter((q) => q.open && q.y >= 0)) {
    const { x, z, yaw, length, y } = door
    for (const u of [0, 0.57, -0.57, length / 2 - 0.48, 0.48 - length / 2]) {
      const at = (v) => localPoint(x, z, yaw, u, v)
      // The southern doorway now opens directly onto M16 stair 4.
      for (let k = -43; k <= 43; k++) {
        const [x, z] = at((1.53 * k) / 43)
        const h = y === 0 && onRamp(l.exitFour, x, z) ? rampY(l.exitFour, x, z) : y
        clear(h, [x, z])
      }
    }
  }
})
