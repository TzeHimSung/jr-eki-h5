import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { contains, across, along, localPoint } from '../src/core/world.ts'
import * as rail from '../src/stations/osaka/rail.ts'
import { ramps, fixtures } from '../src/stations/osaka/layout.ts'
import { walkY } from '../src/stations/osaka/world.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { transport } = await import('../src/stations/osaka/transport.ts')
const scene = new Scene()
transport(scene)
scene.updateMatrixWorld(true)
delete globalThis.document

const island = (n) => scene.getObjectByName('island-' + n)
function beams(n, x, z) {
  const p = rail.platformAt(
    rail.platforms.find((p) => p.number === n),
    x,
    z,
  )
  return new Raycaster(new Vector3(p.x, p.y + 3.79, p.z), new Vector3(0, 1, 0), 0, 2.51).intersectObject(
    island(n),
  )
}

function cover(n, x, z) {
  const hits = beams(n, x, z)
  if (hits.some((o) => o.object.material.transparent)) return 'glass'
  if (!hits.length) return 'open'
  const h = hits.at(-1).point.y - 6
  if (h > 5.54) return 'vault'
  return 'solid'
}

// Take multiple samples to distinguish a real roof from one transverse
// girder or a cable tray crossing an otherwise open line of sight.
function dominant(n, x, z) {
  const samples = Array.from({ length: 9 }, (_, i) => cover(n, x + (i - 4) * 0.365, z))
  return samples.find((s) => samples.filter((t) => t === s).length >= 6) ?? samples.join('/')
}
test('the Loop Line is open under the dome, and the higher north side carries more glass', () => {
  for (const x of [-50.7, 55.1]) {
    for (const n of [1, 3, 5, 7, 9, 11]) {
      assert.equal(
        dominant(n, x, 1.38),
        n === 1 ? 'open' : n === 11 ? 'solid' : 'glass',
        'platform ' + n + ' at ' + x,
      )
    }
  }
  for (const x of [-73.3, 73.2]) {
    for (const n of [3, 5, 7, 9])
      assert.equal(dominant(n, x, 0.88), n <= 5 ? 'vault' : 'glass', 'platform ' + n + ' at ' + x)
  }
  for (const n of [1, 3, 5, 7, 9]) {
    for (const x of [-110.08, 97.56]) {
      assert.equal(dominant(n, x, 0.47), 'vault', 'arched end ' + n + ' at ' + x)
    }
    assert.equal(dominant(n, -166, 0.47), 'solid')
  }
})

test('glass pitches towards the gutters and is divided into narrow panels without solid backing', () => {
  for (const n of [3, 5, 7, 9]) {
    for (const s of [-1, 1]) {
      let clear = 0
      for (let i = 0; i < 19; i++) {
        const x = -52.82 + i * 0.341
        const center = beams(n, x, 0.75 * s),
          side = beams(n, x, 3.64 * s)
        const plate = (hits) => hits.find((h) => h.object.material.transparent)
        const difference = plate(center)?.point.y - plate(side)?.point.y
        assert.ok(difference > 0.084 && difference < 0.46, 'glazed slope ' + [n, x, difference])
        if (!center.some((h) => !h.object.material.transparent)) clear++
      }
      assert.ok(clear > 9, 'visible truss through glass, platform ' + n)
    }
  }
})

test('new bare uprights have footings and physical clearance to both sides of every platform', () => {
  const posts = rail.platformPosts
  assert.ok(posts?.length > 40)
  for (const f of posts) {
    // Subtract the edge wall and the half-footing before measuring the path.
    assert.ok(f.y === 6 && f.width / 2 - 0.374 - 0.248 > 2.12)
    assert.ok(
      fixtures.some((o) => o.y === 6 && o.height > 4 && contains(o, f.x, f.z)),
      'physical post',
    )
    assert.notEqual(walkY(f.x, 6, f.z, 0.3), 6)
    for (const s of [-1, 1]) {
      const [x, z] = localPoint(f.x, f.z, f.yaw, 0, s * 1.04)
      assert.equal(walkY(x, 6, z, 0.3), 6, 'flank at ' + [f.number, f.x])
    }
    for (const r of ramps.filter((r) => r.platform === f.number)) {
      if (Math.abs(across(r, f.x, f.z)) < r.w + 0.8)
        assert.ok(along(r, f.x, f.z) < -2.5 || along(r, f.x, f.z) > r.length + 2.5, 'clear of flights')
    }
    const dir = new Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw))
    for (const y of [0.12, 1.51, 3.54]) {
      const a = new Vector3(f.x, f.y + y, f.z).addScaledVector(dir, -0.81)
      const hit = new Raycaster(a, dir, 0, 0.8).intersectObject(island(f.number))[0]
      assert.ok(hit && hit.distance > 0.469 && hit.distance < 0.742, 'post at ' + [f.number, f.x, y])
    }
  }
})

test('the column lights run as a pair on each side of the rails, not through the bridge stair', () => {
  for (const n of [1, 3, 5, 7, 9, 11]) {
    const f = rail.platformAt(
      rail.platforms.find((p) => p.number === n),
      -51.67,
    )
    for (const side of [-1, 1]) {
      let runs = 0,
        on = false
      for (let i = -19; i <= 19; i++) {
        const hits = beams(n, f.x, side * (f.width / 2 - 1.43 + 0.023 * i))
        const lit = hits.some((h) => h.object.material.isMeshBasicMaterial && !h.object.material.map)
        if (lit && !on) runs++
        on = lit
      }
      assert.equal(runs, 2, 'platform ' + n + ' side ' + side)
    }
  }
})

test('the outside of each bend stays sealed through the vault flashings and Umekita concrete', () => {
  for (const [n, x, z] of [
    [1, -91, 5.56],
    [1, 91, 3.49],
    [3, 62.005, -4.3],
    [7, -147, -6.85],
    [7, -141.006, -7],
    [21, -221.55, 8.97],
    [21, -115.629, 6.2],
    [23, -132.228, 6.836],
    [23, -128.091, 6.816],
  ]) {
    for (const shift of [-0.018, -0.007, 0, 0.007, 0.018]) {
      // The Loop Line opening begins directly beyond the cut edge.
      if (n === 1 && Math.abs(x + shift) < 91) continue
      assert.ok(beams(n, x + shift, z).length, 'open roof joint ' + [n, x + shift, z])
    }
  }
})
test('the covered approach to each Umekita staircase stays open up to B1', () => {
  for (const r of ramps.filter((r) => r.platform && r.from.y === -12)) {
    for (const cross of [-1.25, -0.5, 0, 0.5, 1.25]) {
      const dir = new Vector3(r.to.x - r.from.x, r.to.y - r.from.y, r.to.z - r.from.z)
      const length = dir.length()
      for (const h of [0.11, 1, 1.72]) {
        const p = new Vector3(r.from.x + cross * r.dz, r.from.y + h, r.from.z - cross * r.dx)
        assert.equal(
          new Raycaster(p, dir.normalize(), 0, length).intersectObject(island(r.platform)).length,
          0,
        )
      }
    }
  }
})
