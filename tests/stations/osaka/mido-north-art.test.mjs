import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Scene, Vector3 } from 'three'
import { rampPoint, localPoint, beltCenter } from '../../../src/core/world.ts'
import {
  northLockers,
  northDrinks,
  northMaps,
  northFlight,
  northMetro,
  busD,
  postBox,
} from '../../../src/stations/osaka/station/midoNorthLayout.ts'
import { eastCourt } from '../../../src/stations/osaka/station/eastCourtLayout.ts'
import { eastCurb } from '../../../src/stations/osaka/station/midoStreetLayout.ts'
const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { default: osm } = await import('../../../public/stations/osaka/street.json', { with: { type: 'json' } })
const scene = new Scene()
const wet = halls(scene)
const rail = stationExits(scene, osm)
const assemble = async () => {
  const { northReturn } = await import('../../../src/stations/osaka/station/midoNorth.ts')
  const g = new Scene()
  const show = northReturn(g)
  const update = (p) => {
    show(p)
    wet(0, p)
    rail(p)
    g.updateMatrixWorld(true)
    scene.updateMatrixWorld(true)
  }
  update({ x: 156, y: 0, z: -62 })
  return { g, update }
}
function cast(root, point, dir, far, glass = false) {
  const all = []
  root.traverseVisible((o) => {
    if (o.isMesh && (glass || !o.material.transparent)) all.push(o)
  })
  return new Raycaster(new Vector3(...point), new Vector3(...dir).normalize(), 0, far).intersectObjects(
    all,
    false,
  )
}
function look(root, s, y, u = 0) {
  const [x, z] = localPoint(s.x, s.z, s.yaw, u, 1.5)
  return cast(root, [x, s.y + y, z], [-Math.sin(s.yaw), 0, -Math.cos(s.yaw)], 1.911)[0]
}
test('Seven locker IDs, the drinks, maps, post and alighting sign are fitted to the surveyed fixtures', async () => {
  const { g, update } = await assemble()
  for (const s of northLockers) {
    assert.ok(words.has(s.ref))
    assert.ok(look(g, s, 2.149)?.object.material.map?.isCanvasTexture)
    for (const h of [0.35, 0.91, 1.53]) assert.ok(look(g, s, h)?.distance < 1.42)
  }
  for (const s of northDrinks) assert.ok(look(g, s, 0.83)?.distance < 1.36)
  for (const sign of ['curico', 'コインロッカー', '大阪駅周辺案内', '2-18', 'おりば専用', 'D'])
    assert.ok(words.has(sign), sign)
  assert.ok(look(g, postBox, 1.122)?.distance < 1.37)
  assert.ok(look(g, busD, 2.762)?.object.material.map?.isCanvasTexture)
  for (const s of northMaps) {
    update(s)
    assert.ok(look(g, s, 1.37)?.object.material.map?.isCanvasTexture)
  }
  update({ x: 0, y: -12, z: 250 })
  let count = 0
  g.traverseVisible((o) => {
    if (o.isMesh) count++
  })
  assert.equal(count, 0)
})

test('The soffit cantilevers over the clear bus walk without painting a book pattern across the side street', async () => {
  const { g } = await assemble()
  for (const [x, z, h] of [
    [165.33, -52.31, 11],
    [173.451, -53.61, 8.1],
    [178.317, -56.52, 8.1],
  ]) {
    const top = cast(g, [x, 16, z], [0, -1, 0], 16)[0]
    assert.ok(Math.abs(top?.point.y - h) < 0.24, JSON.stringify([x, z, top?.point]))
  }
  const upper = cast(g, [161.38, 15, -51], [0, -1, 0], 14)[0]
  assert.ok(Math.abs(upper?.point.y - 11) < 0.23)
  for (const z of [-54.84, -56, -58, -60.47, -61.03]) {
    const x = eastCurb(z)
    const ceiling = cast(g, [x, 1.55, z], [0, 1, 0], 3)[0]
    assert.ok(ceiling?.point.y > 3.28 && ceiling.point.y < 4.53, JSON.stringify([x, z, ceiling?.point]))
  }
  const shop = eastCourt[0]
  assert.ok(words.has('bookstudio') && words.has('episode'))
  const sign = cast(scene, [shop.x - 4.42, 3.292, shop.z], [1, 0, 0], 4.7)[0]
  assert.ok(sign?.object.material.map?.isCanvasTexture)
  const wall = cast(g, [161.508, 1.72, -56.65], [0, 0, 1], 5)[0]
  assert.ok(wall && wall.point.z < -52)
})

test('Both lanes, the central stair and street stair 79 retain headroom and open aprons', async () => {
  const { g } = await assemble()
  for (const r of [northMetro, northFlight]) {
    for (const u of r.moving ? [beltCenter(r, -1), -0.77, 0.77, beltCenter(r, 1)] : [-1.7, 0, 1.7]) {
      for (let i = 0; i <= 32; i++) {
        const a = rampPoint(r, (r.length * i) / 32, u)
        const hit = cast(g, [a.x, a.y + 0.21, a.z], [0, 1, 0], 1.85, true)[0]
        assert.ok(!hit, JSON.stringify([a, hit?.point]))
      }
    }
  }
  const roof = cast(g, [165.72, 1.86, -80.741], [0, 1, 0], 2.4)[0]
  assert.ok(roof?.point.y > 3.09)
})

test('The bookstore has a bright northern window bank and a recessed door nearest the ticket hall', () => {
  wet(0, { x: 156, y: 0, z: -56 })
  scene.updateMatrixWorld()
  const store = scene.getObjectByName('JR East Court')
  const s = eastCourt[0]
  const glassHit = (u) => {
    const [x, z] = localPoint(s.x, s.z, s.yaw, u, 1)
    return cast(store, [x, 1.516, z], [1, 0, 0], 2, true).find((h) => h.object.material.transparent)
  }
  assert.ok(glassHit(-1.21)?.distance < 1.18)
  assert.ok(glassHit(2.306)?.distance > 1.2)
})

test('Doorways give a direct view onto the grocer windows, not a dead-end or a generic street plate', async () => {
  const { g } = await assemble()
  for (const x of [142.8, 147.55]) {
    const first = cast(scene, [x, 3.311, -45.68], [0, 0, 1], 15.8)[0]
    assert.ok(first && first.point.z > -37 && first.object.material.map, JSON.stringify(first?.point))
  }
  assert.ok(!words.has('3-1') && words.has('M16') && words.has('3A'))
  assert.ok(g.getObjectByName('North return services'))
})

test('The ribbed north guidance strip clears the book return, both metro stairs and exit jambs', async () => {
  const { walkY } = await import('../../../src/stations/osaka/world.ts')
  wet(0, { x: 146, y: 0, z: -59 })
  scene.updateMatrixWorld()
  for (const [x, z] of [
    [125.252, -44.85],
    [142.854, -47.109],
    [143.43, -70.41],
    [148.8, -81.04],
    [158.61, -80.736],
    [130.85, -62.72],
    [135.23, -59.6],
    [141.658, -76.31],
    [148.55, -55.42],
    [151.007, -57.94],
    [159.23, -55.42],
    [168.55, -53.56],
    [173.012, -50.34],
    [eastCurb(-48.671), -48.671],
    [eastCurb(-58.32), -58.32],
    [eastCurb(-61.457), -61.457],
  ]) {
    assert.equal(walkY(x, 0, z, 0.314), 0)
    const h = cast(scene, [x, 0.217, z], [0, -1, 0], 0.214)[0]?.point.y
    assert.ok(h >= 0.029 && h < 0.06, JSON.stringify([x, z, h]))
  }
})

test('The M16 shaft liner meets the B1 soffit below the street on all three sides', async () => {
  const { g } = await assemble()
  const { dx, dz } = northMetro
  for (const f of [0.13, 0.5, 0.93]) {
    const q = rampPoint(northMetro, f * northMetro.length)
    for (const d of [-1, 1]) {
      const h = cast(g, [q.x, -2.41, q.z], [d * dz, 0, -d * dx], 2.579)[0]
      assert.ok(h?.distance > 2.37, JSON.stringify([f, d, h?.distance]))
    }
  }
  const { x, z } = northMetro.from
  assert.ok(cast(g, [x, -2.41, z], [-dx, 0, -dz], 0.3).length)
})
