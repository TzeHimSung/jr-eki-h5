import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { beltDirections, beltCenter, localPoint, rampPoint } from '../../../src/core/world.ts'
import { midoBanks, qb } from '../../../src/stations/osaka/station/midoLandingLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { default: osm } = await import('../../../public/stations/osaka/street.json', { with: { type: 'json' } })
const scene = new T.Scene(),
  wet = halls(scene),
  signs = wayfinding(scene),
  rail = stationExits(scene, osm)
function tick(p) {
  wet(0, p)
  signs(p)
  rail(p)
  scene.updateMatrixWorld(true)
}
function cast(g, p, d, far, glass = false) {
  const items = []
  g.traverseVisible((o) => {
    if (o.isMesh && (glass || !o.material.transparent)) items.push(o)
  })
  return new T.Raycaster(new T.Vector3(...p), new T.Vector3(...d).normalize(), 0, far).intersectObjects(
    items,
    false,
  )[0]
}
test('The paid Midosuji M2 contains the real glass-fronted service 8 beside 46', () => {
  tick(qb)
  const shop = scene.getObjectByName('Midosuji QB House')
  assert.ok(shop?.visible)
  for (const [u, h] of [
    [0.315, 1.284],
    [2.17, 1.415],
    [4.41, 1.836],
    [8.98, 1.42],
  ]) {
    const [x, z] = localPoint(qb.x, qb.z, qb.yaw, u - qb.width / 2, 0.991)
    const hit = cast(shop, [x, 3 + h, z], [0, 0, 1], 1.452, true)
    assert.ok(hit?.distance > 0.953, JSON.stringify([x, z, hit?.point]))
  }
  for (const u of [1.1, 2.815, 6.33, 9.028, 11.117]) {
    const [x, z] = localPoint(qb.x, qb.z, qb.yaw, u - qb.width / 2, 1.357)
    const h = cast(scene, [x, 4.503, z], [0, 0, 1], 1.794, true)
    assert.ok(h && h.point.z > qb.z - 0.043, JSON.stringify([x, z, h?.point]))
  }
  tick({ x: -118, y: 3, z: 24 })
  assert.ok(!shop.visible)
})
test('The two M2 rooms have tiled walls, separate low soffits, tactile lines and platform guidance', () => {
  tick(qb)
  const g = scene.getObjectByName('Midosuji M2')
  assert.ok(g)
  for (const q of [44, 46, 57, 58, 45, 56])
    assert.ok(!words.has(String(q)), 'No diagram-only stair number on the physical sign: ' + q)
  for (const label of ['1・2', '11', '大阪環状線']) assert.ok(words.has(label), label)
  assert.ok(
    [...words].some((w) => w.includes('特急サンダーバード') && w.includes('敦賀のりかえ 北陸新幹線')),
    'expected 2026 Thunderbird + Tsuruga Hokuriku Shinkansen copy on 11-track sign',
  )
  for (const [x, z] of [
    [79, 39.123],
    [73.901, 37.71],
    [84.09, 39.35],
    [98.923, 40.123],
    [104.887, 28.426],
    [104.887, 23.729],
    [84.126, -53.851],
  ]) {
    tick({ x, z, y: 3 })
    const up = cast(g, [x, 4.536, z], [0, 1, 0], 1.42)
    assert.ok(up && up.point.y > 5.189 && up.point.y < 5.795, JSON.stringify([x, z, up?.point]))
    assert.equal(w.walkY(x, 3, z, 0.31), 3)
    const pad = cast(g, [x, 3.212, z], [0, -1, 0], 0.211)
    assert.ok(pad?.point.y >= 3.022, JSON.stringify([x, z, pad?.point]))
  }
  for (const [x, z, dx, dz] of [
    [78.97, 39.3, 0, 1],
    [104.887, 28.426, 1, 0],
    [82.65, -53.822, 0, -1],
  ]) {
    const h = cast(scene, [x, 4.315, z], [dx, 0, dz], 6.07)
    assert.ok(h, JSON.stringify([x, z]))
  }
})
test('All six stair groups keep the combined overhead board above every fixed lane and moving tread', () => {
  for (const b of midoBanks)
    for (const r of b.ramps) {
      tick(r.from)
      const offsets = beltDirections(r).map((d) => beltCenter(r, d))
      if (!r.paired && !r.direction) offsets.push(0)
      for (const u of offsets) {
        for (const h of [0.48, 1.53, 1.98]) {
          for (const [i, j] of [
            [-1.29, 0],
            [0, r.length],
            [r.length, r.length + 1.21],
          ]) {
            const s = rampPoint(r, i, u),
              t = rampPoint(r, j, u)
            s.y = Math.max(r.from.y, s.y)
            t.y = Math.min(r.to.y, t.y)
            const d = [t.x - s.x, t.y - s.y, t.z - s.z]
            const hit = cast(scene, [s.x, s.y + h, s.z], d, Math.hypot(...d))
            assert.ok(!hit, JSON.stringify([b.id, r.from, u, h, hit?.point, hit?.object.parent.name]))
          }
        }
        for (const high of [false, true]) {
          const y = high ? r.to.y : r.from.y,
            sgn = high ? 1 : -1
          const a = rampPoint(r, high ? r.length + 2.186 : -2.186, u)
          const hit = cast(
            scene,
            [a.x, y + (y === 3 ? 2.421 : 2.863), a.z],
            [-sgn * r.dx, 0, -sgn * r.dz],
            2.316,
          )
          assert.ok(hit?.object.material.map?.isCanvasTexture, JSON.stringify([b.id, u, high, hit?.point]))
        }
      }
    }
})

test('Upper tiled cheeks close the view into the plenum; adjoining 1F ceiling bays have no sky leaks', () => {
  for (const bank of midoBanks) {
    for (const [i, r] of bank.ramps.entries()) {
      if (r.from.y !== 3) continue
      tick(r.from)
      const next = bank.ramps[1 - i],
        d = Math.sign((next.from.x - r.from.x) * r.dz - (next.from.z - r.from.z) * r.dx)
      const a = rampPoint(r, r.length * 0.277)
      const wall = cast(scene, [a.x, 5.331, a.z], [-r.dz * d, 0, r.dx * d], r.w + 0.17)
      assert.ok(wall, JSON.stringify([bank.id, i, a]))
    }
  }
  for (const [x, z] of [
    [97.77, 12.545],
    [106.243, 12.37],
    [105.557, 9.74],
    [85.33, -45.01],
    [79.31, 31.403],
    [68.34, 30.267],
    [78.46, 31.403],
    [80.895, 33.256],
    [69.821, 30.267],
  ]) {
    tick({ x, y: 0, z })
    const well = midoBanks.find((b) => b.id === 58)
    const inside = well.ramps.some((r) => Math.abs(r.from.x - x) < r.w && z >= r.from.z && z <= r.to.z)
    const roof = cast(scene, [x, 1.565, z], [0, 1, 0], inside ? 4.17 : 3.041)
    if (inside) assert.ok(roof?.point.y > 5.5, 'unobstructed 58 well at ' + x)
    assert.ok(roof && roof.point.y > 2.24, JSON.stringify([x, z, roof?.point]))
  }
})

test('The M2 change has a locker strip, tactile spur for P and separate wayfinding back to the ticket hall', async () => {
  const { transferLockers, qb } = await import('../../../src/stations/osaka/station/midoLandingLayout.ts')
  tick(qb)
  assert.ok(transferLockers?.length)
  assert.ok(words.has('改札口へ') && words.has('1・2番のりばへ'))
  const hall = scene.getObjectByName('Midosuji M2 services')
  for (const q of transferLockers) {
    const hit = cast(hall, [q.x, 4.36, q.z - 1.715], [0, 0, 1], 1.745)
    assert.ok(hit?.distance < 1.423)
  }
  const line = cast(scene, [77.87, 3.229, 40.47], [0, -1, 0], 0.213)
  assert.ok(line?.point.y > 3.024)
})

test('The wall facing the 3/4 lift transfer points right to the Loop Line without burying the sign behind the rider', async () => {
  const { jrLifts } = await import('../../../src/stations/osaka/lifts/jrLiftLayout.ts')
  const { landing } = await import('../../../src/core/lift.ts')
  const p = landing(jrLifts[4], 3)
  tick(p)
  const hit = cast(scene, [p.x, 5.176, p.z], [1, 0, 0], 1.72)
  assert.ok(hit?.object.material.map?.isCanvasTexture)
  assert.ok(words.has('1・2番のりば') && words.has('大阪環状線'))
  // The ramp handrail returns before the marked service door.
  const bar = cast(scene, [105.61, 3.947, 29.938], [1, 0, 0], 1.321)
  assert.ok(bar?.point.x > 106.496, JSON.stringify(bar?.point))
})
