import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { rampPoint } from '../../../src/core/world.ts'
import { d33, d39, d41, eastPavement } from '../../../src/stations/osaka/districts/underground/diamorLayout.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
const ink = new Set()
const positions = []
const ctx = new Proxy(
  {
    fillText: (s, x, y) => {
      ink.add(String(s))
      if (s === '現在地' && x === 135) positions.push(y)
    },
  },
  { get: (o, k) => o[k] ?? (() => ctx) },
)
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { skyline } = await import('../../../src/stations/osaka/city/city.ts')
const { arcades } = await import('../../../src/stations/osaka/districts/underground/underground.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { westDistrict } = await import('../../../src/stations/osaka/districts/west/west.ts')
const scene = new T.Scene()
const arcade = arcades(scene),
  stairs = transport(scene),
  plates = stationExits(scene, data),
  street = westDistrict(scene)
delete globalThis.document
function see(q) {
  arcade(0, q)
  stairs(0, q)
  plates(q)
  street(0, q)
  scene.updateMatrixWorld(true)
}
const at = (x, y, z) => {
  const [X, Z] = eastPavement(x, z)
  return new T.Vector3(X, y, Z)
}
function ray(a, b, root = scene) {
  const obj = []
  root.traverseVisible((m) => {
    if (m.isMesh) obj.push(m)
  })
  const d = b.clone().sub(a)
  return new T.Raycaster(a, d.clone().normalize(), 0, d.length()).intersectObjects(obj, false)[0]
}
function stair(r, t, u, h, level) {
  const p = rampPoint(r, t, u)
  return new T.Vector3(p.x, (level ?? p.y) + h, p.z)
}
const pairs = [
  [d33, 'D-33'],
  [d39, 'D-39'],
  [d41, 'D-41'],
]
test('only D-33 carries the row of scalloped arches; the two south wells are independently signed', () => {
  for (const [r, ref] of pairs) {
    see(r.to)
    const g = scene.getObjectByName('Street exit ' + ref)
    assert.ok(g?.visible && ink.has(ref), ref)
    for (const u of [-0.757, 0, 0.757])
      for (const ratio of [0.141, 0.428, 0.677, 0.901]) {
        const a = stair(r, ratio * r.length, u, 2.28, 0)
        const cover = ray(a, a.clone().setY(3.45), g)
        assert.equal(!!cover, r === d33, ref + ' canopy')
      }
    for (const k of [-1, 1]) {
      const guard = (h, offset = 0) =>
        ray(
          stair(r, 0.393 * r.length + offset, 0.36 * k, h, 0),
          stair(r, 0.393 * r.length + offset, 1.55 * k, h, 0),
          g,
        )
      assert.ok(guard(0.25) && guard(1.056), ref + ' guard base and top')
      if (r !== d33) {
        const hits = Array.from({ length: 17 }, (_, i) => guard(0.73, i * 0.016)).filter(Boolean)
        assert.ok(hits.length >= 2 && hits.length < 15, ref + ' uprights with views between them')
      }
    }
  }
})

test('D-33 and both lower passages have fitted returns with solid sides but clear headroom', () => {
  for (const [r, ref] of pairs) {
    see(r.from)
    const g = scene.getObjectByName('Street exit ' + ref)
    assert.ok(g?.visible)
    for (const k of [-1, 1]) {
      for (const f of [0.116, 0.343, 0.588]) {
        const item = ray(stair(r, r.length * f, k * 0.79, 1.818), stair(r, r.length * f, k * 1.605, 1.818), g)
        assert.ok(item?.object.material.map?.isCanvasTexture, ref + ' tiled return')
      }
    }
    for (const u of [-0.803, 0, 0.803])
      for (const h of [0.36, 1.643, 2.051]) {
        const hit = ray(stair(r, 0, u, h), stair(r, r.length, u, h))
        assert.ok(!hit, JSON.stringify([ref, hit?.point]))
      }
  }
})
test('the joint passage is open from the shop line for both stairs without a display case or wall across it', () => {
  see(at(3, -6, 47.3))
  for (const label of ['D-39・D-41', 'カジュアルストリート', 'D-33', '地上出口', 'ディアモール大阪'])
    assert.ok(ink.has(label), label)
  for (const h of [0.364, 1.654, 2.095]) {
    const y = h - 6
    for (const v of [10.33, 11.448, 12.423, 47.094, 48.634, 50.16]) {
      const a = ray(at(-0.556, y, v), at(9.948, y, v))
      assert.ok(!a, JSON.stringify([v, a?.point]))
    }
    for (const u of [-1.823, -0.941, -0.073]) {
      const a = ray(at(u, y, 31.026), at(u, y, 66.71))
      assert.ok(!a, JSON.stringify([u, a?.point]))
    }
  }
  const shop = scene.getObjectByName('カジュアルストリート')
  assert.ok(shop)
  for (const z of [4.513, 22.882, 36.9, 48.33, 64.17]) {
    const light = ray(at(10.189, -3.3, z), at(10.189, -1.78, z), shop)
    assert.ok(light, 'continuous soffit ' + z)
  }
})
test('the tactile route at the edge of the site follows all three wells and the corner rather than entering the road', () => {
  see(at(-1.92, 0, 31.73))
  const east = scene.getObjectByName('Marubiru east pavement')
  assert.ok(east?.visible)
  for (let i = 1; i < 71; i += 0.56) {
    const hit = ray(at(-1.94, 0.38, i), at(-1.94, 0.004, i), east)
    assert.ok(hit && hit.point.y > 0.025, 'guide strip ' + i)
  }
  for (const h of [0.253, 1.646, 2.073]) {
    const item = ray(at(-1.98, h, -6), at(-1.98, h, 71.62))
    assert.ok(!item, JSON.stringify(item?.point))
  }
})

test('the limestone wall stops at the end of the exposed edge rather than blocking the cross passage', () => {
  see(at(14, -6, 12.1))
  for (const h of [0.36, 1.316, 2.066]) {
    for (const v of [11.95, 12.192, 12.438])
      assert.ok(!ray(at(13.22, h - 6, v), at(17.361, h - 6, v)), 'rotunda radial passage ' + [v, h])
  }
})

test('the two return walls and their door signs close off the dark pockets under both upper flights', () => {
  see(at(2, -6, 48.321))
  for (const r of [d39, d41]) {
    for (const k of [-0.751, 0, 0.79]) {
      const a = stair(r, r.length + 1.38, k, 1.74, -6)
      const c = stair(r, r.length - 0.53, k, 1.74, -6)
      const hit = ray(a, c)
      assert.ok(hit, JSON.stringify([a, c]))
    }
  }
  for (const z of [11.28, 48.596]) {
    const h = ray(at(7.683, -5, z), at(7.683, -6, z))
    assert.ok(h && h.point.y > -5.946, 'tactile marker above the stone at ' + z)
  }
})

test('the skyline remains in the opening while climbing, not just when the camera clears the pavement', async (t) => {
  const block = [
    [
      55,
      [
        [95, 287],
        [120, 287],
        [120, 300],
        [95, 300],
      ],
    ],
  ]
  t.mock.method(globalThis, 'fetch', async (name) =>
    Response.json(name.endsWith('city.json') ? { buildings: [], roads: [] } : block),
  )
  const abort = new AbortController()
  const root = new T.Scene()
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    delete globalThis.document
  })
  const tick = await skyline(root, new T.MeshStandardMaterial(), abort.signal)
  tick(d33.to)
  const tile = root.children.find((q) => q.userData.cameraIgnore && Number.isFinite(q.userData.x))
  const north = root.getObjectByName('Grand Green Osaka THE NORTH RESIDENCE')
  assert.ok(tile?.visible && north.visible)
  for (const r of [d33, d39, d41]) {
    for (const step of [0.96, 0.81, 0.54, 0.26, 0.08]) {
      tick(rampPoint(r, r.length * step, 0.54))
      assert.ok(tile.visible && north.visible, 'climbing from ' + JSON.stringify(r.from) + ' at ' + step)
    }
    tick({ ...r.from, x: r.from.x - 3.121 })
    assert.ok(!tile.visible && !north.visible)
  }
  for (const x of [-18.65, 11.1]) {
    tick({ x, y: -4.5, z: -65 })
    assert.ok(!tile.visible && !north.visible, 'no skyline inside LUCUA')
  }
  abort.abort()
})
test('the two ends of Casual Street have different location markers on their printed directories', () => {
  assert.ok(Math.max(...positions) - Math.min(...positions) > 57)
})
