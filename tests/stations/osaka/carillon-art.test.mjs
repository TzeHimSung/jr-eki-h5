import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3, Matrix4 } from 'three'
import { walkY } from '../../../src/stations/osaka/world.ts'
import { cafePatio, carillonPlaza, carillonClock } from '../../../src/stations/osaka/districts/north/carillonLayout.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { lucuaArt } = await import('../../../src/stations/osaka/districts/north/lucua.ts')
const { publicInteriors } = await import('../../../src/stations/osaka/districts/interiors/interiors.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { preparePosters } = await import('../../../src/stations/osaka/signage/posters.ts')
const { storefronts } = await import('../../../src/stations/osaka/districts/interiors/shops.ts')
const scene = new Scene()
preparePosters()
const tickStation = station(scene)
lucuaArt(scene)
publicInteriors(scene)
storefronts(scene)
wayfinding(scene)
tickStation(0, { x: 126.92, y: 6, z: -73.085 })
scene.updateMatrixWorld(true)
const trace = (group, x, y, z, dx, dy, dz, length) => {
  const meshes = []
  group.traverse((o) => {
    if (o.isMesh) meshes.push(o)
  })
  return new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize(), 0, length).intersectObjects(
    meshes,
    false,
  )
}

test('The former east deck rail cannot cut through the tea counter or the public entrance', () => {
  for (const z of [-65.811, -71.666, -73.12]) {
    for (const y of [0.56, 1.067, 1.59, 2.03]) {
      const hit = trace(scene, 131.78, y + 6, z, -1, 0, 0, 14.79)[0]
      assert.ok(!hit, JSON.stringify([y, z, hit?.point]))
    }
  }
})

test('Carillon looks back onto fitted upper retail rooms rather than a full-height luminous panel', () => {
  const building = scene.getObjectByName('North Gate exterior')
  const walls = new Set()
  for (const h of [12.88, 16.52, 21.28, 28.45, 32.781, 36.49]) {
    let glazed = 0
    for (let i = 0; i < 16; i++) {
      const hits = trace(building, 141.448, h, -80.113 + i * 1.672, -1, 0, 0, 28)
      const first = hits.find((h) => !h.object.material.transparent)
      assert.ok(first && first.point.x > 126.6 && first.point.x < 131.9, JSON.stringify([h, first?.point]))
      if (first.object.material.map) {
        glazed++
        walls.add(first.object.material.map)
      }
    }
    // A sample may hit a mullion rather than a window.
    assert.ok(glazed >= 11, [h, glazed].join())
  }
  assert.ok(walls.size <= 2)
})

async function deck() {
  const { carillonArt } = await import('../../../src/stations/osaka/districts/north/carillon.ts')
  const g = new Scene()
  const show = carillonArt(g)
  show(carillonPlaza)
  g.updateMatrixWorld(true)
  return { g, show }
}

test('Every patio setting has its three chairs within the reservation, not in the glass entrance', async () => {
  const { g } = await deck()
  const patio = g.getObjectByName('Carillon cafe terrace')
  assert.ok(patio)
  const m = new Matrix4()
  let seats = 0
  patio.traverse((o) => {
    if (o.geometry?.name !== 'Carillon cafe seat') return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      const [x, y, z] = new Vector3().setFromMatrixPosition(m).toArray()
      assert.equal(walkY(x, 6, z), undefined)
      assert.ok(y > 6.36 && y < 6.54)
      seats++
    }
  })
  assert.equal(seats, 12)
  for (const { x, z } of cafePatio) {
    const table = trace(patio, x, 7.245, z, 0, -1, 0, 0.594)
    assert.ok(table.length)
  }
  for (const z of [-66.28, -65.16, -64.04, -71.4])
    for (const h of [0.56, 1.16, 1.777]) {
      assert.equal(trace(g, 135.66, h + 6, z, -1, 0, 0, 13.33).length, 0)
    }
})

test('Midosuji return, four lift bays and the clock approach are distinct, unobstructed landmarks', async () => {
  const { g, show } = await deck()
  const facade = g.getObjectByName('LUCUA east entrance')
  assert.ok(facade?.visible)
  const hit = trace(facade, 136, 9.18, -72.772, -1, 0, 0, 11)[0]
  assert.equal(hit?.object.material.name, 'LUCUA east sign')
  const lifts = []
  facade.traverse((o) => {
    if (o.material?.name === 'Midosuji lift indicator') lifts.push(o.count)
  })
  assert.equal(
    lifts.reduce((a, b) => a + b, 0),
    4,
  )
  const p = carillonPlaza
  for (const x of [-2.43, 0, 2.43]) {
    const u = p.x + x,
      v = p.z + 2.2
    const occluded = trace(g, u, 7.639, v, carillonClock.x - u, 6.4, carillonClock.z - v, 11.2)
    assert.equal(occluded.filter((h) => !h.object.material.transparent).length, 0)
  }
  show({ x: -224, y: 0, z: 46 })
  assert.ok(!facade.visible)
})

test('The 22 indoor seats have physical surfaces and the service counter runs to the right of the door', async () => {
  const { tea, teaBar, teaBench, teaWindow, teaSeats } = await import(
    '../../../src/stations/osaka/districts/interiors/interiorLayout.ts'
  )
  const { localPoint } = await import('../../../src/core/world.ts')
  const shop = scene.getObjectByName('teaCafe')
  const local = (f, x, z) =>
    localPoint(tea.site.x, tea.site.z, tea.site.yaw, ...localPoint(f.x, f.z, f.yaw, x, z))
  const occupied = new Set()
  function chair(f, a, c, y) {
    const [x, z] = local(f, a, c)
    const hit = trace(shop, x, 6 + y + 0.21, z, 0, -1, 0, 0.292).find((h) => !h.object.material.transparent)
    assert.ok(hit, JSON.stringify([x, z, y]))
    occupied.add([x, z].join())
  }
  for (const f of [teaWindow, teaBench])
    for (let i = 0; i < f.seats; i++)
      chair(f, ((i - (f.seats - 1) / 2) * (f.w - 0.296)) / f.seats, -0.332, 0.708)
  for (const f of teaSeats) for (const s of [-1, 1]) chair(f, s * 0.723, 0, 0.455)
  assert.equal(occupied.size, 22)
  for (const t of [-3.35, -0.57, 3.14]) {
    const [x, z] = local(teaBar, t, teaBar.d * 0.5 - 0.45)
    assert.ok(z < tea.site.z)
    assert.equal(walkY(x, 6, z), undefined)
    assert.ok(trace(shop, x, 7.615, z, 0, -1, 0, 0.851).length)
  }
})

test('The edge of the glass awning never crosses the tea shop fascia from the public approach', async () => {
  const { g } = await deck()
  for (const x of [130.25, 132, 134.81, 138.625]) {
    for (const z of [-67.24, -66.752, -65.16, -63.716, -63.25]) {
      const origin = new Vector3(x, 7.625, -65.16)
      const target = new Vector3(126.881, 9.745, z)
      const a = target.clone().sub(origin)
      const blocks = trace(g, ...origin.toArray(), ...a.toArray(), a.length()).filter(
        (h) => !h.object.material.transparent,
      )
      assert.ok(!blocks.length, JSON.stringify([x, z, blocks[0]?.point]))
    }
  }
})

test('The two coffee machines and their grinders have counter space outside the tea jars and merchandising shelves', async () => {
  const { teaBar } = await import('../../../src/stations/osaka/districts/interiors/interiorLayout.ts')
  const shop = scene.getObjectByName('teaCafe')
  const m = new Matrix4(),
    size = new Vector3(),
    shells = []
  shop.traverse((o) => {
    if (!o.isInstancedMesh) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      size.setFromMatrixScale(m)
      if (Math.abs(size.y - 0.464) < 0.0001 && Math.abs(Math.max(size.x, size.z) - 0.596) < 0.0001) {
        const t = m.elements[14] - teaBar.z,
          depth = teaBar.x - m.elements[12]
        shells.push([t, depth])
      }
    }
  })
  assert.equal(shells.length, 2)
  for (const [x, z] of shells) {
    assert.ok(x + 0.32 < -3.46 || x - 0.569 > 3.55, JSON.stringify({ x, z }))
    assert.ok(x - 0.569 > -teaBar.w / 2 && x + 0.333 < teaBar.w / 2)
    assert.ok(z - 0.187 > -teaBar.d / 2 + 0.39 && z + 0.37 < -teaBar.d / 2 + 1.17)
  }
})
