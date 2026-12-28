import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { rampPoint, inRing } from '../../../src/core/world.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('The Wind Garden follows the former railway bridge, not a parallel 2F shortcut over the road', async () => {
  const paths = JSON.parse(readFileSync('public/stations/osaka/walkways.json', 'utf8')).paths
  const check = (id) => {
    const { y, points } = paths.find((a) => a.id === id)
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      for (let j = 0; j <= 55; j++) {
        const u = x + ((X - x) * j) / 55,
          v = z + ((Z - z) * j) / 55
        assert.equal(w.walkY(u, y, v, 0.32), y, [id, u, v].join())
      }
    }
  }
  const { windBeds } = await import('../../../src/stations/osaka/districts/west/inogateLayout.ts')
  for (const [x, z] of windBeds.slice(0, 2)) {
    assert.ok(z > -66 && z < -62, 'planted strip is along the former railway edge')
    assert.equal(w.walkY(x, 6, z), undefined)
  }
  check('w1347368421')
  check('w1320007646')
  assert.equal(w.walkY(-161, 6, -81), undefined)
  assert.equal(w.walkY(-161, 0, -69.3), undefined)
  assert.ok(!w.ramps.some((r) => Math.hypot(r.from.x + 213.3, r.from.z + 101) < 1))
})

test('West Gate, 2F, the Garden and the west bridge use the surveyed lobby portals', async (t) => {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  const p = (id) => w.places.find((q) => q.id === id)
  assert.equal(p('inogate')?.y, 6)
  assert.equal(p('westArt')?.y, 0)
  assert.equal(p('windGarden')?.y, 6)
  for (const [a, b] of [
    ['westGate', 'inogate'],
    ['westArt', 'inogate'],
    ['atriumPlaza', 'windGarden'],
    ['windGarden', 'inogate'],
    ['inogate', 'grandGreenSouth'],
    ['inogate', 'greenBuses'],
  ]) {
    for (const [from, to] of [
      [p(a), p(b)],
      [p(b), p(a)],
    ]) {
      const path = guide(to)(from)
      assert.ok(path.length && !path.some(w.paid), from.id + ' to ' + to.id)
      if (from.y === 6 && to.y === 6) assert.ok(path.every((q) => q.y === 6))
      if (a === 'westGate')
        assert.ok(path.some((q) => q.x < -228 && q.x > -239 && q.y > 1 && q.y < 5))
      if (a === 'westArt')
        assert.ok(
          path.some((q) => q.x < -228 && q.x > -239 && q.y > 1 && q.y < 5) ||
            path.some((q) => Math.abs(q.x + 219.6) < 0.3 && Math.abs(q.z + 65.13) < 0.3),
        )
    }
  }
})

test('Inogate uses its own site and current operating leases, not the old tenant at 202', async () => {
  const { inogateRing, glassDisc, coffee } = await import('../../../src/stations/osaka/districts/west/inogateLayout.ts')
  const { stationLeases } = await import('../../../src/stations/osaka/station/stationLeases.ts')
  const original = JSON.parse(readFileSync('public/stations/osaka/city.json', 'utf8')).buildings.find((a) =>
    a.id.startsWith('bldg_4fbf020a'),
  )
  let area = 0,
    miss = 0
  for (let x = -310; x < -180; x++)
    for (let z = -87; z < -51; z++) {
      const before = inRing(original.footprint, x, z)
      if (before) area++
      if (before !== inRing(inogateRing, x, z)) miss++
    }
  assert.ok(miss / area < 0.056)
  assert.equal(glassDisc.diameter, 1.98)
  assert.equal(w.walkY(glassDisc.x, 0, glassDisc.z), undefined)
  assert.deepEqual(
    stationLeases.barchica.stores.map((a) => a[0]),
    ['猿田彦珈琲'],
  )
  assert.ok(coffee[0].x > -202 && coffee[0].y === 6)

  const { ino, cores2 } = await import('../../../src/stations/osaka/districts/west/inogateLayout.ts')
  const closed = cores2[3]
  assert.ok(closed[2] < -260, '202 is west of the public lift bank')
  for (const [x, y, z] of [
    [-245.89, 0, -71.032],
    [-219.6, 6, -63.61],
  ]) {
    for (const u of [-0.534, 0.534])
      assert.equal(w.walkY(x + u, y, z - 0.181, 0.04), undefined, 'solid lift threshold')
    for (const u of [-1.47, 0, 1.47])
      for (let v = -3.62; v < -0.62; v += 0.21) assert.equal(w.walkY(x + u, y, z + v), y, 'lift approach')
  }
  // 2F BARCHICA03 2-car bank is recessed to z = -60.15 to align vertically with 3F-5F
  for (const u of [-0.534, 0.534])
    assert.equal(w.walkY(-256.725 + u, 6, -60.15 + 0.181, 0.04), undefined, 'solid recessed lift threshold')
  for (const u of [-1.47, 0, 1.47])
    for (let v = -3.62; v < -0.62; v += 0.21)
      assert.equal(w.walkY(-256.725 + u, 6, -60.15 + v), 6, 'recessed lift alcove approach')
  for (const r of ino.ramps) {
    for (const offset of r.moving ? [-0.75, 0, 0.75] : [0]) {
      const low = rampPoint(r, -0.86, r.w * offset),
        high = rampPoint(r, r.length + 0.86, r.w * offset)
      assert.equal(w.walkY(low.x, r.from.y, low.z), r.from.y)
      assert.equal(w.walkY(high.x, r.to.y, high.z), r.to.y)
    }
  }
})

test('The Water Walk lightbox, pillars, second-floor cafe and rail garden clear people at head and waist height', async () => {
  const { inogateArt } = await import('../../../src/stations/osaka/districts/west/inogate.ts')
  const { ino, glassDisc } = await import('../../../src/stations/osaka/districts/west/inogateLayout.ts')
  const scene = new T.Scene()
  const tick = inogateArt(scene)
  scene.updateMatrixWorld(true)
  const art = scene.getObjectByName('West Gate glass')
  const box = new T.Box3().setFromObject(art)
  assert.ok(box.min.y < 0.07 && box.max.y > 2 && box.max.y < 2.85)
  // The straps of the sign below the ascending stairs stop under 3F.
  const through = new T.Raycaster(
    new T.Vector3(-212.46, 12.45, -70.34 + 4.64 * 0.39),
    new T.Vector3(0, -1, 0),
    0,
    0.45,
  )
  assert.equal(through.intersectObject(scene).length, 0)
  const { x, z, yaw } = glassDisc
  const d = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
  const hit = new T.Raycaster(
    new T.Vector3(x, 1.21, z).addScaledVector(d, 2.1),
    d.negate(),
    0,
    2.11,
  ).intersectObject(art)[0]
  assert.ok(hit?.object.material.map, 'glass mosaic')
  const clear = (x, y, z, X, Y, Z) => {
    const dir = new T.Vector3(X - x, Y - y, Z - z),
      len = dir.length()
    for (const h of [0.63, 1.54, 1.91]) {
      const hit = new T.Raycaster(new T.Vector3(x, y + h, z), dir.normalize(), 0, len).intersectObject(
        scene,
      )[0]
      assert.ok(!hit, JSON.stringify({ x, z, point: hit?.point }))
    }
  }
  for (const r of ino.ramps)
    for (const u of [-0.75, 0, 0.75]) {
      const a = rampPoint(r, 0, r.w * u),
        b = rampPoint(r, r.length, r.w * u)
      clear(a.x, a.y, a.z, b.x, b.y, b.z)
    }
  clear(-227.7, 0, -77.4, -180.9, 0, -80.5)
  clear(-141.7, 6, -69.2, -180.9, 6, -69.4)
  clear(-230, 0, -60, -230, 0, -72.3)
  for (const [x, y, z] of [
    [-222, 0, -79],
    [-160, 6, -69.3],
    [-238, 6, -72.3],
  ]) {
    const roof = new T.Raycaster(
      new T.Vector3(x, y + 1.62, z),
      new T.Vector3(0, 1, 0),
      0,
      4.42,
    ).intersectObject(scene)
    assert.ok(roof.length, 'roof at ' + x)
  }
  for (const p of [
    { x: -221, y: 0, z: -71 },
    { x: -202, y: 6, z: -69 },
    { x: -89, y: -6, z: 187 },
  ]) {
    tick(p)
    let n = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) n++
    })
    if (p.y < 0) assert.equal(n, 0)
    else assert.ok(n > 8 && n < 136, 'instanced calls: ' + n)
  }
})

test('Dining level 4F is real, but the Toki and platform stairs never announce a remote floor', () => {
  const names = w.floorNames
  assert.equal(names[w.floorIndex(15)], '4F')
  for (const r of w.ramps)
    for (let i = 0; i <= 20; i++) {
      const p = rampPoint(r, (r.length * i) / 20)
      const h = w.levels[w.floorIndex(p.y, p)]
      // A local switchback landing belongs to B1, not a selectable
      // intermediate floor. Both physical ends still map to real stories.
      const ends = [r.from.y,r.to.y].map(y => w.levels[w.floorIndex(y)])
      assert.ok(ends.includes(h), JSON.stringify({ from: r.from, to: r.to, p, h }))
    }
  const t = w.ramps.find((r) => r.to.y === 18 && r.from.y === 12 && r.from.x === 0)
  const half = rampPoint(t, t.length * 0.55)
  assert.equal(w.zone(half).id, 'tokiPlaza')
})

test('BARCHICA03 is continuous through its own escalators all the way from the west gate to 5F', async (t) => {
  const guide = await makeGuide(w, async (url) => gunzipSync(readFileSync('public/stations/osaka/' + url)))
  t.after(guide.dispose)
  const p = (id) => w.places.find((q) => q.id === id)
  for (const [i, id] of ['barchica3', 'barchica4', 'barchica5'].entries()) {
    const goal = p(id)
    assert.equal(goal?.y, 12 + i * 3, id)
    assert.equal(w.walkY(goal.x, goal.y, goal.z), goal.y)
    for (const origin of [p('westGate'), p('inogate'), p('windGarden')]) {
      for (const [a, b] of [
        [goal, origin],
        [origin, goal],
      ]) {
        const path = guide(b)(a)
        assert.ok(path.length && !path.some(w.paid), a.id + ' > ' + b.id)
        assert.ok(path.every((q) => q.y <= goal.y + 0.01 && q.y >= origin.y - 0.01))
      }
    }
  }
})

test('West Gate has twelve moving panels, a two-storey art well and a local visitor-reactive display', async () => {
  const { westArt } = await import('../../../src/stations/osaka/districts/west/westArt.ts')
  const { inogateArt } = await import('../../../src/stations/osaka/districts/west/inogate.ts')
  const { portrait, artPillars, artVoid } = await import('../../../src/stations/osaka/districts/west/inogateLayout.ts')
  const scene = new T.Scene()
  const show = westArt(scene)
  inogateArt(scene)
  scene.updateMatrixWorld(true)
  const flower = scene.getObjectByName('West Gate displays')
  const portraitBox = scene.getObjectByName('Colour Walk display')
  const glass = scene.getObjectByName('Garden lettering')
  assert.ok(flower && portraitBox && glass)
  const collect = (obj) => {
    const screens = []
    obj.traverse((o) => {
      if (o.material?.uniforms?.moment) screens.push(o)
    })
    return screens
  }
  const screens = collect(flower)
  assert.equal(
    screens.reduce((n, m) => n + m.count, 0),
    12,
  )
  const face = collect(portraitBox)[0].material.uniforms
  const near = { x: portrait.x + 2, y: 6, z: portrait.z }
  show(10, near)
  const bright = face.proximity.value
  assert.ok(bright > 0.43)
  assert.equal(w.walkY(near.x, near.y, near.z), 6)
  assert.equal(w.walkY(portrait.x, 6, portrait.z), undefined)
  show(22, { ...near, y: 0 })
  assert.ok(face.proximity.value < bright)
  assert.equal(screens[0].material.uniforms.moment.value, 22)
  for (const [x, z] of artPillars) {
    assert.equal(w.walkY(x + 0.91, 0, z), undefined)
    assert.equal(w.walkY(x + 3, 0, z), 0)
  }
  const [x, z] = artVoid[0]
  assert.equal(w.surfaceAt(x + 1.13, 6, z + 1.61), undefined)
  assert.equal(w.walkY(x + 1.13, 0, z + 1.61), 0)
  assert.ok(
    !new T.Raycaster(
      new T.Vector3(x + 1.13, 1.58, z + 1.61),
      new T.Vector3(0, 1, 0),
      0,
      6.52,
    ).intersectObject(scene).length,
  )
  show(101, { x: 5, y: -6, z: -60 })
  assert.ok(!flower.visible && !portraitBox.visible && !glass.visible)
})
