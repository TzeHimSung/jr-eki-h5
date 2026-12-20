import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { makeGuide } from '../../../src/core/route.ts'
import { inRing, localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const pin = (id) => w.places.find((p) => p.id === id)
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('Three separate public approaches to Grand Green do not send walkers through JR', async (t) => {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  for (const [a, b, y] of [
    ['umekitaGate', 'timeOutMarket', -6],
    ['inogate', 'grandGreenSouth', 6],
    ['grandFrontNorth', 'jamBase', 6],
    ['hirameki', 'grandGreenSouth', 6],
  ]) {
    const target = pin(b)
    assert.equal(target?.y, y, b)
    const path = guide(target)(pin(a))
    assert.ok(path.length, a + ' / ' + b)
    assert.ok(
      path.every((p) => Math.abs(p.y - y) < 0.5 && !w.paid(p)),
      a + ' / ' + b + ' changed floors',
    )
  }
})

test('The public podiums meet the survey footprints and lease directories by floor', async () => {
  const { buildings } = JSON.parse(readFileSync('public/stations/osaka/city.json'))
  const { ggoRows, markets, seats, gateTower, parkTower, canopy, jamSite, southSite } = await import(
    '../../../src/stations/osaka/districts/umekita/ggoLayout.ts'
  )
  for (const [id, ring, site] of [
    ['2ed9445d', gateTower, southSite],
    ['f0c33738', parkTower, southSite],
    ['e5c9ed82', canopy, jamSite],
  ]) {
    const mesh = buildings.find((b) => b.id.startsWith('bldg_' + id))
    const edge = ring.map(([x, z]) => localPoint(site.x, site.z, site.yaw, x, z))
    const xs = mesh.footprint.map((p) => p[0]),
      zs = mesh.footprint.map((p) => p[1])
    let area = 0,
      miss = 0
    for (let x = Math.min(...xs); x < Math.max(...xs); x++)
      for (let z = Math.min(...zs); z < Math.max(...zs); z++) {
        const solid = inRing(mesh.footprint, x, z),
          below = inRing(edge, x, z)
        if (solid) area++
        if (solid !== below) miss++
      }
    assert.ok(miss / area < 0.055, [id, miss, area].join('/'))
  }
  const levels = (name) => ggoRows.filter((r) => r.stores.some((s) => s[0] === name)).map((r) => r.y)
  for (const [name, y] of [
    ['Nike Umeda', 0],
    ['Café Kitsuné', 0],
    ['SOMÈS SADDLE', 6],
    ['有隣堂', 6],
    ['patagonia', 0],
    ['TOM CAT BAKERY', -6],
    ['渡邊咖喱', -6],
    ['CELEBRITE', -6],
  ])
    assert.ok(levels(name).includes(y), name)
  assert.ok(levels('ZARA').includes(0) && levels('ZARA').includes(6))
  assert.equal(markets.length, 17)
  assert.equal(markets.filter((m) => m.tenant).length, 15, 'only tenants listed in the B1 directory')
  assert.ok(seats.length >= 760 && seats.length <= 820, seats.length + ' chairs')
  const staff = w.staff.filter((p) => p.y === -6 && p.x < -252 && p.z < -122)
  assert.ok(staff.length >= 15)
  for (const { x, y, z } of staff) assert.equal(w.walkY(x, y, z), undefined)
})

test('The covered Inogate link, North Gate link and internal escalators have continuous headroom', async () => {
  const { grandGreenArt } = await import('../../../src/stations/osaka/districts/umekita/grandGreen.ts')
  const { ggo, westBridge, northBridge } = await import('../../../src/stations/osaka/districts/umekita/ggoLayout.ts')
  const scene = new T.Scene(),
    tick = grandGreenArt(scene)
  scene.updateMatrixWorld(true)
  for (const [id, bridge] of [
    ['Inogate', westBridge],
    ['North', northBridge],
  ]) {
    for (let i = 1; i < bridge.length; i++) {
      const [x, z] = bridge[i - 1],
        [X, Z] = bridge[i]
      const dir = new T.Vector3(X - x, 0, Z - z),
        len = dir.length()
      for (let j = 0; j < 24; j++)
        assert.equal(w.walkY(x + ((X - x) * j) / 24, 6, z + ((Z - z) * j) / 24, 0.44), 6, id)
      const hit = new T.Raycaster(new T.Vector3(x, 7.45, z), dir.normalize(), 0, len).intersectObject(
        scene,
      )[0]
      assert.ok(!hit, JSON.stringify([id, i, hit?.point]))
    }
  }
  for (const r of ggo.ramps) {
    for (const h of [0.56, 1.59]) {
      const { x, y, z } = r.from,
        delta = new T.Vector3(r.to.x - x, 6, r.to.z - z),
        length = delta.length()
      const hit = new T.Raycaster(new T.Vector3(x, y + h, z), delta.normalize(), 0, length).intersectObject(
        scene,
      )[0]
      assert.ok(!hit, JSON.stringify([r.from, hit?.point]))
    }
  }
  const visible = () => {
    let n = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) n++
    })
    return n
  }
  for (const name of ['grandGreenSouth', 'jamBase', 'timeOutMarket']) {
    tick(0, pin(name))
    assert.ok(visible() > 6)
  }
  tick(0, { x: 311, y: 0, z: 442 })
  assert.equal(visible(), 0)
})
test('Time Out menus do not turn into neighbouring chains or invent another Marufuku', async () => {
  const { ggoRows, markets } = await import('../../../src/stations/osaka/districts/umekita/ggoLayout.ts')
  const { greenPlaceRows } = await import('../../../src/stations/osaka/districts/umekita/greenPlaceLayout.ts')
  const other = new Set(greenPlaceRows.flatMap((r) => r.meals ?? []))
  const { menus } = await import('../../../src/stations/osaka/districts/interiors/foodCounter.ts')
  for (const { tenant } of markets) {
    if (!tenant) continue
    const [name, key] = tenant
    assert.ok(!other.has(key), name + ' shares a Green Place chain menu')
    assert.ok(menus[key]?.length)
  }
  const names = ggoRows
    .flatMap((r) => r.stores.map((t) => t[0]))
    .filter((s) => s.includes('丸福') || s.includes('THE COFFEE PARLOUR'))
  assert.deepEqual(names, ['丸福珈琲店 THE COFFEE PARLOUR'])
})
test('Plant, exhibition, coffee and shoe fronts use their own fixtures and goods', async () => {
  const { ggoRows } = await import('../../../src/stations/osaka/districts/umekita/ggoLayout.ts')
  const { grandRows } = await import('../../../src/stations/osaka/districts/umekita/grandLayout.ts')
  const leases = new Map([...ggoRows, ...grandRows].flatMap((r) => r.stores))
  for (const [name, type] of [
    ['KEEPGREEN OSAKA', 'plants'],
    ['gardens umekita', 'plants'],
    ['大阪大学 みらい創発hive', 'exhibit'],
    ['JAM BASE', 'exhibit'],
    ['The Lab.', 'exhibit'],
    ['PAÑPURI', 'perfume'],
    ['VIVAIA', 'shoes'],
    ['SUNTORY WHISKY HOUSE', 'spirits'],
  ]) {
    assert.equal(leases.get(name), type, name)
  }
})

test('Visible lift shafts and angled doors share a single orientation', async () => {
  const { grandGreenArt } = await import('../../../src/stations/osaka/districts/umekita/grandGreen.ts')
  const { jamSite, jamCores, hotelCores, southSite } = await import('../../../src/stations/osaka/districts/umekita/ggoLayout.ts')
  const scene = new T.Scene()
  grandGreenArt(scene)
  scene.updateMatrixWorld(true)
  for (const [site, boxes] of [
    [jamSite, jamCores],
    [southSite, hotelCores],
  ])
    for (const box of boxes) {
      const [x, z, w, d, yaw] = box
      const [u, v] = localPoint(site.x, site.z, site.yaw, x, z)
      const shapes = []
      scene.traverse((o) => {
        if (!o.isInstancedMesh || o.geometry.type !== 'BoxGeometry') return
        const m = new T.Matrix4()
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m)
          m.premultiply(o.matrixWorld)
          if (Math.hypot(m.elements[12] - u, m.elements[14] - v) < 0.02 && m.elements[5] > 11.5)
            shapes.push(m.clone())
        }
      })
      assert.equal(shapes.length, 1)
      for (const a of [-0.5, 0.5])
        for (const c of [-0.5, 0.5]) {
          const p = new T.Vector3(a, 0, c).applyMatrix4(shapes[0])
          const [x, z] = localPoint(0, 0, -yaw - site.yaw, p.x - u, p.z - v)
          assert.ok(Math.abs(x) <= w / 2 && Math.abs(z) <= d / 2, JSON.stringify([box, x, z]))
        }
    }
})
