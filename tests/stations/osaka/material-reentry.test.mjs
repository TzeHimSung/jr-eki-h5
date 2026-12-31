import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Group, Mesh, Raycaster, Scene, Vector3 } from 'three'
import { disposeScene } from '../../../src/core/lifecycle.ts'

function mockCanvases(t) {
  const previous = globalThis.document
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  let allocations = 0
  globalThis.document = {
    createElement() {
      allocations++
      const surface = { paints: 0, getContext: () => ctx }
      const ctx = new Proxy({}, {
        get: () => () => {
          surface.paints++
          return ctx
        },
      })
      return surface
    },
  }
  return () => allocations
}

test('Fallback visits repaint shared shop finishes after teardown, never transient screens or live canvases', async (t) => {
  const allocations = mockCanvases(t)
  const art = await import('../../../src/core/art.ts')
  const { Shop, wood } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
  const trim = wood.clone()
  const original = wood.map
  for (let visit = 0; visit < 3; visit++) {
    const before = allocations()
    art.restoreModuleCanvases()
    const scene = new Scene()
    const shop = new Shop(scene)
    shop.block(0, 1, 0, 1, 1, 1, 0xffffff, trim)
    shop.light(0, 1, 0, 1, 1)
    art.contact(shop, 0, 0, 0, 1, 1)
    art.halo(scene, 0, 1, 0, 1)
    shop.finish()
    assert.equal(wood.map, original)
    assert.equal(trim.map, wood.map)
    const surfaces = scene.children.map((m) => m.material.map.image)
    assert.equal(surfaces.length, 4)
    for (const surface of surfaces) assert.ok(surface.width && surface.height && surface.paints, 'visit ' + visit)
    art.restoreModuleCanvases()
    assert.equal(allocations() - before, visit ? surfaces.length : 0)
    const screen = shop.screen(512, 128, 1, () => {})
    shop.wall(0, 2, 0, 1, 0.25, 0, screen)
    shop.finish()
    const beforeExit = allocations()
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    art.resetArt()
    for (const surface of [...surfaces, screen.map.image]) assert.deepEqual([surface.width, surface.height], [0, 0])
    assert.equal(allocations(), beforeExit, 'exiting should not rebuild canvases')
  }
})

test('West Gate shares the checker within a visit and releases every PBR layer exactly once', async (t) => {
  mockCanvases(t)
  const { resetArt } = await import('../../../src/core/art.ts')
  const { westCheckeredMaterial } = await import('../../../src/stations/osaka/station/westGateDetail.ts')
  let previous
  for (let visit = 0; visit < 2; visit++) {
    const scene = new Scene()
    const m = westCheckeredMaterial()
    assert.equal(m, westCheckeredMaterial())
    assert.notEqual(m, previous)
    assert.ok(m.map.image.width)
    scene.add(new Mesh(undefined, m))
    const disposals = [0, 0, 0]
    for (const [i, map] of [m.map, m.normalMap, m.roughnessMap].entries())
      map.addEventListener('dispose', () => disposals[i]++)
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    resetArt()
    assert.deepEqual(disposals, [1, 1, 1])
    previous = m
  }
})

test('JR exit faces share a compact atlas; the grates release both maps on every visit', async (t) => {
  mockCanvases(t)
  const { resetArt, restoreModuleCanvases } = await import('../../../src/core/art.ts')
  const { microDetails } = await import('../../../src/stations/osaka/station/microDetails.ts')
  let atlas
  for (let visit = 0; visit < 2; visit++) {
    restoreModuleCanvases()
    const scene = new Scene()
    microDetails(scene)
    const exits = new Set(), drains = new Set()
    scene.traverse(o => {
      if (o.material?.name === 'JR emergency exit') exits.add(o.material)
      if (o.material?.name === 'JR trench grate') drains.add(o.material)
    })
    assert.equal(exits.size, 1)
    assert.equal(drains.size, 1)
    const [exit] = exits, [drain] = drains
    assert.equal(exit.toneMapped, false)
    assert.deepEqual(exit.color.toArray(), [1.28, 1.38, 1.28])
    atlas ??= exit.map
    assert.equal(exit.map, atlas)
    assert.deepEqual([atlas.image.width, atlas.image.height], [512, 256])
    const surfaces = [atlas, drain.map, drain.normalMap].map(t => t.image)
    assert.ok(surfaces.every(s => s.width && s.height && s.paints))
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    resetArt()
    assert.ok(surfaces.every(s => !s.width && !s.height))
  }
})

test('JR equipment stays behind its front planes and repaints its labels after checkout', async (t) => {
  mockCanvases(t)
  const { Batch, resetArt, restoreModuleCanvases } = await import('../../../src/core/art.ts')
  const { jrBench, jrCounter, jrDrinkMachine, jrFareMachine, jrLockers, jrRecycling } =
    await import('../../../src/stations/osaka/station/jrEquipmentKit.ts')
  for (let visit = 0; visit < 2; visit++) {
    restoreModuleCanvases()
    const scene = new Scene()
    function unit(draw, w, h, d) {
      const g = new Group()
      scene.add(g)
      const batch = new Batch(g)
      draw(batch, { x: 0, z: 0, w, h, d })
      batch.finish()
      const { min, max } = new Box3().setFromObject(g)
      assert.ok(min.x >= -w / 2 - 1e-5 && max.x <= w / 2 + 1e-5 && min.y >= -1e-5 && max.y <= h + 1e-5 &&
        min.z >= -d / 2 - 1e-5 && max.z <= d / 2 + 1e-5, [w, h, d, min.toArray(), max.toArray()].join(' '))
      return g
    }
    const fare = unit((b, a) => jrFareMachine(b, { ...a, z: a.d / 2 }), 0.96, 1.92, 0.43)
    unit(jrLockers, 2.94, 2.12, 0.66)
    unit(jrRecycling, 0.42, 0.92, 0.68)
    unit((b, a) => jrBench(b, { ...a, d: 0.505, seat: 0.478, count: 2, pitch: 0.42 }), 0.832, 0.94, 0.576)
    const vendor = unit((b, a) => jrDrinkMachine(b, { ...a, platform: true }), 0.846, 1.919, 0.864)
    const desk = unit((b, a) => jrCounter(b, { ...a, y: 0.913, z: a.d / 2, color: 0xffffff,
      windows: [-1.1, 0, 1.1], display: 'bus' }), 4.22, 1.43, 0.72)
    const front = new Raycaster(new Vector3(-0.108, 1.364, 1), new Vector3(0, 0, -1))
    const hits = front.intersectObject(fare)
    assert.ok(hits[0].object.material.userData.glazing)
    assert.equal(hits.find(h => !h.object.material.transparent).object.material.userData.serviceScreen, 'fare')
    const drinks = new Raycaster(new Vector3(0, 1.54, 1.46), new Vector3(0, -0.5, -1.46).normalize())
      .intersectObject(vendor)
    assert.ok(drinks[0].object.material.userData.glazing)
    assert.equal(drinks.find(h => !h.object.material.transparent).object.material.userData.signMeta?.role, 'platform-vending')
    const surface = x => new Raycaster(new Vector3(x, 1.2, 0.18), new Vector3(0, -1, 0)).intersectObject(desk)[0].point.y
    assert.ok(surface(0) < surface(0.22) - 0.02)
    const maps = new Set()
    scene.traverse(m => { if (m.material?.map) maps.add(m.material.map) })
    const canvases = [...maps].map(m => m.image)
    assert.ok(canvases.length > 6 && canvases.every(c => c.width && c.height && c.paints))
    disposeScene(scene, { dispose() {}, forceContextLoss() {} })
    resetArt()
    assert.ok(canvases.every(c => !c.width && !c.height))
  }
})
