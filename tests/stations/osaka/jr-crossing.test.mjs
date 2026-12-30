import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { across, beltAt, beltCenter, beltLanding, rampPoint, onRamp } from '../../../src/core/world.ts'
import { rampArrows } from '../../../src/core/map.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const rows = async () => (await import('../../../src/stations/osaka/station/jrCrossingLayout.ts')).crossingShops

test('The station directory names six tenants on M2, not a fictitious shop in bay 3', async () => {
  const shops = await rows()
  for (const [side, expected] of [
    [1, [1, 2, 4, 5]],
    [-1, [7, 6]],
  ]) {
    const sides = shops.filter((s) => s.side === side).sort((a, b) => a.x0 - b.x0)
    assert.deepEqual(
      sides.map((s) => s.id),
      expected,
    )
    for (const [i, s] of sides.entries()) {
      if (i) assert.ok(s.x0 > sides[i - 1].x1)
      const x = (s.x0 + s.x1) / 2,
        z = (s.z0 + s.z1) / 2
      assert.equal(s.y, 3)
      if(s.kind==='heart' || s.kind==='bagel') {
        assert.equal(w.walkY(x,3,z,0.35),3,[s.name,x,z].join())
        assert.ok(w.paid({x,y:3,z}))
      } else assert.equal(w.walkY(x, 3, z, 0.07), undefined, [s.name, x, z].join())
      assert.equal(w.walkY(x,3,side>0?s.z0+.1:s.z1-.1,.07),undefined,s.name+' rear wall')
      const front = side > 0 ? s.z1 : s.z0
      for (const u of [s.x0 + 0.26, x, s.x1 - 0.26]) {
        const p = { x: u, y: 3, z: front + side * 0.667 }
        assert.equal(w.walkY(p.x, 3, p.z, 0.36), 3)
        assert.ok(w.paid(p))
      }
    }
  }
})

test('Only the actual crossing between the 3/4 and 5/6 islands links the two long M2 galleries', () => {
  const path = w.places.find((p) => p.id === 'sakurabashiM2')
  assert.ok(path.z > 7 && path.z < 16, 'cross-passage in the wrong inter-island gap')
  for (const z of [-53, -35, 0, 26.8, 34, 39.9]) {
    assert.equal(w.walkY(-60, 3, z, 0.25), undefined, 'not a second through passage at ' + z)
  }
  for (const z of [10.7, 11.2, 11.82, 12.5]) {
    for (let i = 0; i <= 650; ++i) {
      const x = -104.165 + i * 0.095
      assert.equal(w.walkY(x, 3, z, 0.351), 3, [x, z].join())
      assert.ok(w.paid({ x, y: 3, z }))
    }
  }
  const spur = w.mezzanineBanks.get(29)[0]
  assert.ok(spur.from.x > -84 && spur.from.x < -65 && spur.dx < 0)
  for (let z = 12; z <= 40; z += 0.15) {
    assert.equal(w.walkY(spur.from.x + 2.55, 3, z, 0.35), 3, 'independent southern spur to 29')
  }
})

test('Seven Sakurabashi and eight Central platform groups; 51-55 lead to the hall, not the platform', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const expected = [11, 11, 11, 9, 9, 7, 7, 5, 5, 3, 3, 3, 1, 1, 1]
  for (const [i, number] of expected.entries()) {
    const ref = i + 17
    const group = w.mezzanineBanks.get(ref)
    assert.equal(group.length, ref >= 30 ? 2 : 1, 'group ' + ref)
    const towardEast = [17, 19, 20, 22, 24, 27, 31].includes(ref)
    for (const r of group) {
      assert.ok(w.ramps.includes(r))
      assert.equal(r.platform, number)
      assert.equal(r.from.y, 3)
      assert.equal(r.to.y, 6)
      assert.equal(Math.sign(r.dx), towardEast ? 1 : -1)
      assert.equal(r.paired === true, ref === 18 || ref === 19)
      assert.equal(w.platformExits.get(r).en, [17,20,22,24,26,27,29].includes(ref) ? 'Sakurabashi Exit' : 'Central Exit')
    }
  }
  assert.ok(w.mezzanineBanks.get(30).some((r) => r.direction === 1))
  assert.ok(w.mezzanineBanks.get(31).some((r) => r.direction === -1))
  for (const ref of [51, 52, 53, 54, 55, 'north']) {
    const [r] = w.mezzanineBanks.get(ref)
    assert.ok(r.from.y === 0 && r.to.y === 3 && !r.platform)
    assert.equal(r.moving, ref === 55 || ref === 'north')
    assert.ok(w.paid(r.from) && w.paid(r.to))
  }
  for (const [ref, group] of w.mezzanineBanks) {
    for (const r of group) {
      for (const d of [-1, 1]) {
        if (r.direction && r.direction !== d) continue
        const lane = r.paired ? beltCenter(r, d) : 0
        const a = { ...rampPoint(r, -1.03, lane), y: r.from.y }
        const b = { ...rampPoint(r, r.length + 1.03, lane), y: r.to.y }
        for (const q of [a,b]) {
          assert.ok(w.paid(q), 'paid ' + ref)
          assert.equal(w.walkY(q.x, q.y, q.z, 0.35), q.y, JSON.stringify({ ref, q }))
        }
        const route = d > 0 ? guide(b)(a) : guide(a)(b)
        assert.ok(route.length && route.every(w.paid), 'M2 landing ' + ref + ' direction ' + d)
        assert.ok(route.some((p) => onRamp(r, p.x, p.z) && p.y > a.y + 0.8 && p.y < b.y - 0.8))
      }
    }
  }
})

test('Central M2 rises gently towards the 11 landing and has a separate short flight of steps', async (t) => {
  const step = (x, z, y) => {
    const value = w.walkY(x, y, z, 0.31)
    const p = { x, y: value, z }
    assert.ok(Number.isFinite(value) && Math.abs(value - y) < 0.05, JSON.stringify(p))
    assert.ok(w.paid(p))
    assert.equal(w.floorLabel(p), 'M2')
    return value
  }
  for (const x of [-38, -33.9]) {
    const heights = []
    let h = 3
    for (let i = 0; i <= 165; ++i) {
      h = step(x, -46 - i * 0.05, h)
      heights.push(h)
    }
    assert.ok(h > 3.19 && h <= 3.32)
    assert.ok(x === -38 ? heights[66] > 3.05 : heights[66] === 3)
    for (let i = 165; i >= 0; --i) h = step(x, -46 - i * 0.05, h)
    assert.equal(h, 3)
  }
  for (let z = -50.8; z <= -47.5; z += 0.02) assert.equal(w.walkY(-35.8, 3, z), undefined)
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const f = { x: -36.4, y: 3, z: -44.2 }
  const dst = w.places.find((p) => p.id === 'track11')
  for (const path of [guide(dst)(f), guide(f)(dst)]) {
    assert.ok(path.length && path.every(w.paid))
    assert.ok(path.some((p) => p.x > -40 && p.x < -32 && p.z < -51.2 && p.y > 3.19 && p.y <= 3.32))
  }
})

test('Only the applicable end of each Loop stair displays the adjoining escalator', async () => {
  const { accessMode } = await import('../../../src/stations/osaka/station/platformAccess.ts')
  for (const [ref, bottom, top] of [[30, 'both', 'steps'], [31, 'steps', 'both']]) {
    for (const flight of w.mezzanineBanks.get(ref)) {
      assert.equal(accessMode(flight, 3), bottom)
      assert.equal(accessMode(flight, 6), top)
    }
  }
  for (const r of w.bridgeBanks.get(13)) {
    assert.equal(accessMode(r, 6), 'both')
    assert.equal(accessMode(r, 12), 'both')
  }
})

test('Central 32-35 are direct pairs: the ascending sides alternate north, south, north, south', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  const direct = w.ramps.filter((r) => r.platform && r.from.y === 0 && r.to.y === 6 && r.from.x > -48 && r.from.x < -17)
  assert.equal(direct.length, 4)
  for (const [ref, island, side] of [[32,9,-1], [33,7,1], [34,5,-1], [35,3,1]]) {
    const r = w.centralBanks.get(ref)
    assert.ok(direct.includes(r) && r.platform === island && r.paired && r.moving && r.dx > 0.99)
    if (ref === 33) {
      assert.ok(r.divider && r.divider > 0.55, 'the 7/8 column separates the two escalators')
      for (const offset of [-0.45, 0, 0.45]) {
        for (const dist of [-0.4, 0.5, r.length * 0.45, r.length + 0.26]) {
          const p = rampPoint(r, dist, offset)
          const y = Math.max(0, Math.min(p.y, 6))
          assert.equal(w.walkY(p.x, y, p.z, 0.29), undefined, JSON.stringify(p))
        }
      }
    }
    const lower = beltLanding(r, 1, false)
    const landing = w.places.find((p) => p.id === 'centralDirect' + island)
    assert.ok(landing && Math.hypot(landing.x - lower.x, landing.z - lower.z) < 0.1)
    assert.ok(w.paid(landing))
    assert.equal(w.zone(landing), landing)
    const upper = beltLanding(r, -1, false)
    assert.equal(Math.sign(lower.z - r.from.z), side)
    assert.equal(Math.sign(upper.z - r.to.z), -side)
    for (const d of [1, -1]) {
      const a = beltLanding(r, d, false), b = beltLanding(r, d, true)
      for (const p of [a,b]) {
        assert.ok(w.paid(p))
        assert.equal(w.walkY(p.x, p.y, p.z, 0.4), p.y)
      }
      const lane = beltCenter(r, d)
      assert.equal(beltAt(r, lane), d)
      const marker = rampArrows([r], a.y, 16)[0]
      assert.ok(Math.abs(across(r, marker.x, marker.z) - lane) < 0.01)
      for (const at of [a, rampPoint(r, r.length * 0.47, lane)]) {
        const route = guide(b)(at)
        assert.ok(route.length && route.every(w.paid))
        const inside = route.filter((q) => q.y > 0.3 && q.y < 5.7)
        assert.ok(inside.length > 7 && inside.every((q) =>
          onRamp(r, q.x, q.z) && Math.abs(across(r, q.x, q.z) - lane) < 0.15))
        assert.ok(inside.every((q,i) => !i || (q.y - inside[i-1].y) * d > 0))
      }
    }
  }
  const from = w.places.find((p) => p.id === 'centralGate')
  const to = w.places.find((p) => p.id === 'track5')
  for (const path of [guide(to)(from), guide(from)(to)]) {
    assert.equal(path.filter((p,i) => i && w.paid(path[i-1]) !== w.paid(p)).length, 1)
    assert.ok(path.some((q) => q.y > 2 && q.y < 4 && onRamp(w.centralBanks.get(34), q.x, q.z)))
  }
})

test('All paid tactile branches meet their spine, including the last two stairs to the loop line', async () => {
  const { m2Guidance, mezzanineY } = await import('../../../src/stations/osaka/station/jrMezzanine.ts')
  const runs = m2Guidance.slice(0, 4)
  for (const branch of m2Guidance.slice(4)) {
    const [x,z] = branch[0]
    assert.ok(runs.some((path) => path.slice(1).some(([X,Z], i) =>
      x === X && x === path[i][0] && z <= Math.max(Z, path[i][1]) && z >= Math.min(Z, path[i][1]))),
    'detached tactile branch: ' + JSON.stringify(branch))
  }
  for (const path of m2Guidance) {
    for (let i = 1; i < path.length; ++i) {
      const [x,z] = path[i - 1], [X,Z] = path[i]
      const count = Math.ceil(Math.hypot(X - x, Z - z) / 0.06)
      for (let j = 0; j <= count; j++) {
        const u = x + (X - x) * j/count, v = z + (Z - z) * j/count
        const y = mezzanineY(u,v)
        assert.equal(w.walkY(u, y, v, 0.34), y, JSON.stringify({u,v}))
      }
    }
  }
})

test('Bridge exit arrows turn off the belt before reaching a shaft; the central signs fit below M2', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { Scene, Raycaster, Vector3 } = await import('three')
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const scene = new Scene()
  wayfinding(scene)
  scene.updateMatrixWorld(true)
  const directions = ['left','left','right','right','left','left','left','left','right','left','right']
  for (const [ref, group] of w.bridgeBanks) {
    const r = group.find((a) => a.paired)
    const ray = new Raycaster(new Vector3(r.to.x, 14.86, r.to.z), new Vector3(r.dx,0,0), 0, 1.45)
    const meta = ray.intersectObject(scene)[0]?.object.material.userData.signMeta
    assert.equal(meta?.arrows?.[0], directions[ref-4], 'bridge landing ' + ref)
  }
  for (const [ref, r] of w.centralBanks) {
    for (const y of [2.31, 2.56]) {
      const start = new Vector3(r.from.x - 2.9, y, r.from.z)
      const ray = new Raycaster(start, new Vector3(1,0,0), 0, 2.3)
      const meta = ray.intersectObject(scene)[0]?.object.material.userData.signMeta
      assert.ok(meta?.texts.includes(String(r.platform)), 'truncated sign at ' + ref)
    }
  }
})

test('Direct pair 33 has the real north and south comb positions and an illuminated 7/8 pier', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { Scene, Vector3, Raycaster } = await import('three')
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const scene = new Scene()
  const tick = halls(scene)
  const r = w.centralBanks.get(33)
  tick(0, r.from)
  scene.updateMatrixWorld(true)
  const clear = (offset) => {
    const p = rampPoint(r, -2.3, offset)
    return new Raycaster(new Vector3(p.x, 1.41, p.z), new Vector3(r.dx,0,r.dz), 0, 3.1).intersectObject(scene)[0]
  }
  assert.match(clear(0)?.object.material.name ?? '', /Central escalator pier 7/)
  for (const d of [-1,1]) assert.equal(clear(beltCenter(r,d)), undefined)
})

test('Both indicators of each 7/8 belt agree even next to the broad central pier', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { Scene, Vector3, Raycaster, Color } = await import('three')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new Scene()
  const r = w.centralBanks.get(33)
  const update = transport(scene)
  for (const d of [1, -1]) {
    const start = d === 1 ? r.from : r.to
    update(0, start)
    scene.updateMatrixWorld(true)
    const meshes = []
    scene.traverseVisible((o) => { if (o.isMesh) meshes.push(o) })
    for (const lane of [1, -1]) for (const radius of [r.divider + 0.04, r.w - 0.04]) {
      const p = rampPoint(r, d === 1 ? -2.25 : r.length + 2.25, lane * (r.divider + r.w) / 2)
      const q = rampPoint(r, d === 1 ? -0.59 : r.length + 0.59, lane * radius)
      const eye = new Vector3(p.x, start.y + 1.56, p.z)
      const target = new Vector3(q.x, start.y + 0.4, q.z)
      const ray = new Raycaster(eye, target.sub(eye).normalize(), 0, 2.6)
      const hit = ray.intersectObjects(meshes, false)[0]
      const color = new Color()
      hit.object.getColorAt(hit.instanceId, color)
      assert.equal(color.getHex(), lane === d * r.uphillSide ? 0x66ffb5 : 0xff4436)
    }
  }
})

test('Approaching from each gate lands in the correct aisle without a shortcut into the other fare zone', async (t) => {
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const shop of await rows()) {
    const target = {
      x: (shop.x0 + shop.x1) / 2,
      y: 3,
      z: (shop.side > 0 ? shop.z1 : shop.z0) + shop.side * 0.804,
    }
    for (const id of ['sakurabashiGate', 'centralGate', 'ekiMarcheGate']) {
      const origin = w.places.find((p) => p.id === id)
      for (const [a, b] of [
        [origin, target],
        [target, origin],
      ]) {
        const path = guide(b)(a)
        assert.ok(path.length, [id, shop.name])
        assert.equal(path.filter((q, i) => i && w.paid(q) !== w.paid(path[i - 1])).length, 1)
      }
    }
  }
})

test('M2 is a real bilingual destination automatically using the interior guide from either platform', async (t) => {
  const p = w.places.find((p) => p.id === 'sakurabashiM2')
  assert.ok(p && p.y === 3 && w.paid(p) && !p.id.startsWith('track'))
  assert.equal(w.walkY(p.x, p.y, p.z, 0.35), 3)
  assert.match(p.name.en, /Sakurabashi/)
  assert.match(p.name['zh-CN'], /樱桥/)
  assert.ok(p.jp.includes('中2階'))
  const guide = await makeGuide(w, async (url) =>
    gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + url, import.meta.url))),
  )
  t.after(guide.dispose)
  for (const id of ['track1', 'track4', 'track7', 'track9', 'track11']) {
    const stop = w.places.find((q) => q.id === id)
    for (const route of [guide(stop)(p), guide(p)(stop)])
      assert.ok(route.length && route.every((q) => w.paid(q)), id)
  }
})

test('The M2 crossing is visible from both stair aisles and has separate signs for the two directions', async () => {
  const { Scene, Raycaster, Vector3 } = await import('three')
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const scene = new Scene(),
    tick = halls(scene)
  scene.updateMatrixWorld(true)
  const pin = w.places.find((p) => p.id === 'sakurabashiM2')
  tick(0, pin)
  const arcade = scene.getObjectByName('Sakurabashi M2 arcade')
  assert.ok(arcade?.visible)
  for (const d of [-1, 1]) {
    const start = new Vector3(d > 0 ? -102 : -42, 5.29, 11.64)
    const hit = new Raycaster(start, new Vector3(d, 0, 0), 0, 13.5).intersectObject(arcade)[0]
    assert.equal(hit?.object.material.name, d > 0 ? 'To Central Gate' : 'To Sakurabashi Gate')
    for (const z of [10.32, 10.64, 11.6, 12.28, 12.86])
      for (const y of [0.56, 1.06, 1.59, 2.016]) {
        const hits = new Raycaster(
          new Vector3(start.x, y + 3, z),
          new Vector3(d, 0, 0),
          0,
          60.12,
        ).intersectObject(arcade)
        assert.ok(!hits.length, JSON.stringify([d, z, y, hits[0]?.point]))
      }
  }
  for (const s of await rows()) {
    const x = (s.x0 + s.x1) / 2
    const hit = new Raycaster(new Vector3(x, 5.057, 11.6), new Vector3(0, 0, -s.side), 0, 2.85).intersectObject(
      arcade,
    )[0]
    assert.ok(hit, [s.name, x])
  }
  tick(0, { x: -93, y: 3, z: 20 })
  assert.ok(arcade.visible)
  tick(0, { x: 284, y: 6, z: 232 })
  assert.ok(!arcade.visible)
})
