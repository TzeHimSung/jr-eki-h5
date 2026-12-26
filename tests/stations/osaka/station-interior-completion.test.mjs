import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lifts, places, walkY, paid } from '../../../src/stations/osaka/world.ts'
import { stationLeases } from '../../../src/stations/osaka/station/stationLeases.ts'
import { umestTenants } from '../../../src/stations/osaka/station/westGateLayout.ts'
import {
  platformKiosks,
  platformVendingBanks,
  platformWaitingRooms,
} from '../../../src/stations/osaka/rail/platformAmenitiesLayout.ts'
import { lucua1100Pavilions } from '../../../src/stations/osaka/districts/north/lucua1100GroundLayout.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import { tracks } from '../../../src/stations/osaka/rail/rail.ts'

globalThis.document = {
  createElement() {
    const words = []
    const ctx = new Proxy(
      {
        fillText(text, x, y) {
          words.push({ text: String(text), x, y })
        },
        clearRect() {
          words.length = 0
        },
      },
      { get: (o, k) => o[k] ?? (() => ctx) },
    )
    return { words, getContext: () => ctx }
  },
}

const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { station } = await import('../../../src/stations/osaka/station/station.ts')

test('Wave 1: multi-face 1F concourse leases, UMEST and 3F OSC info desk are active with valid pins', () => {
  assert.ok(umestTenants.length >= 8)
  assert.ok(umestTenants.some((u) => u.wing === 'north') && umestTenants.some((u) => u.wing === 'east'))
  assert.equal(stationLeases.northWest.backFinish, 'warmStone')
  assert.equal(stationLeases.northEast.backFinish, 'warmStone')

  for (const id of ['ekiMarche', 'umest', 'entreMarche', 'travelServiceCenter', 'oscInfo3f']) {
    const p = places.find((pl) => pl.id === id)
    assert.ok(p, 'missing Wave 1 pin ' + id)
    assert.equal(walkY(p.x, p.y, p.z, 0.3), p.y, 'pin not walkable: ' + id)
    assert.equal(paid(p), false, 'public pin should stay outside fare gates: ' + id)
  }
})

test('Wave 2: barrier-free lift network closes >=55 lifts and >=204 landings cleanly', () => {
  assert.ok(lifts.length >= 55, `expected >= 55 lifts, got ${lifts.length}`)
  const landings = lifts.reduce((sum, l) => sum + l.stops.length, 0)
  assert.ok(landings >= 204, `expected >= 204 landings, got ${landings}`)

  const byStops = (match) => lifts.find((l) => l.name.en.includes(match))
  const ys = (l) => l.levels

  const atrium = lifts.find((l) => Math.abs(l.x - 16.5) < 2 && Math.abs(l.z + 73.33) < 1)
  assert.ok(atrium, 'missing Atrium lift')
  assert.deepEqual(ys(atrium), [-12, -6, 0, 6, 12, 18, 26, 39])

  const carillon = byStops('Carillon Lift')
  assert.ok(carillon, 'missing Carillon lift')
  assert.deepEqual(ys(carillon), [-12, -6, 0, 6, 12, 15, 18, 22, 26, 29.5, 33, 39])

  const southSun = byStops('South Gate Sun Plaza Lift')
  assert.ok(southSun)
  assert.deepEqual(ys(southSun), [0, 6, 56, 60, 65])

  const inogateShuttle = byStops('INOGATE Osaka 1F–2F Shuttle Lift')
  assert.ok(inogateShuttle)
  assert.deepEqual(ys(inogateShuttle), [0, 6])

  const greenPlace = byStops('Umekita Green Place Lift')
  assert.ok(greenPlace)
  assert.deepEqual(ys(greenPlace), [-6, 0, 6, 12])

  const daimaru = byStops('Daimaru Umeda · South Gate Lift')
  assert.ok(daimaru)
  assert.deepEqual(ys(daimaru), [-6, 0, 6])

  const southGatePlaza = byStops('South Gate Plaza Lift')
  assert.ok(southGatePlaza)
  assert.deepEqual(ys(southGatePlaza), [-6, 0, 6])

  // Verify no ghost cabin remains at y=27 in the activated Atrium south shaft (x≈15.85, z≈-73.33).
  const scene = new T.Scene()
  station(scene)
  scene.updateMatrixWorld(true)
  const box = new T.Box3()
  const mat = new T.Matrix4()
  let ghostFound = false
  scene.traverse((o) => {
    if (!o.isInstancedMesh) return
    o.geometry.computeBoundingBox()
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, mat)
      box.copy(o.geometry.boundingBox).applyMatrix4(mat.premultiply(o.matrixWorld))
      const c = box.getCenter(new T.Vector3())
      if (Math.abs(c.x - 15.85) < 0.6 && Math.abs(c.z + 73.33) < 0.8 && Math.abs(c.y - 27) < 0.8) {
        ghostFound = true
      }
    }
  })
  assert.equal(ghostFound, false, 'ghost static cabin must not exist in activated Atrium south shaft')
})

test('Wave 3: all 8 JR Osaka platforms host waiting rooms, kiosks, vending banks, express LEDs and two-sided Umekita strips', () => {
  assert.equal(platformWaitingRooms.length, 7)
  assert.equal(platformKiosks.length, 1)
  assert.equal(platformVendingBanks.length, 18)

  for (const w of platformWaitingRooms) {
    const p = places.find((pl) => pl.id === w.id)
    assert.ok(p, 'missing waiting room pin ' + w.id)
    assert.equal(paid(p), true, 'waiting room pin must be inside paid zone: ' + w.id)
    assert.equal(walkY(p.x, p.y, p.z, 0.3), p.y, 'waiting room pin not walkable: ' + w.id)
  }

  const scene = new T.Scene()
  const tick = transport(scene)
  for (const n of [3, 11, 21, 24]) {
    const t = tracks.find((tr) => tr.number === n)
    assert.ok(t, 'missing track ' + n)
    tick(0, { x: t.x, y: t.y, z: t.z })
    const g = scene.getObjectByName('track-' + n)
    assert.ok(g, 'missing track group ' + n)
    const matNames = new Set()
    g.traverse((o) => {
      if (o.isMesh && o.material?.name) matNames.add(o.material.name)
    })
    const expectedName =
      n === 11 ? 'Thunderbird boarding' : n === 3 ? 'Track 3 express boarding' : `Umekita ${n} express boarding`
    assert.ok(matNames.has(expectedName), `Track ${n} missing express reservation LED material ${expectedName}`)
  }

  // Verify Umekita islands 21 and 23 mount two-sided pillar direction strips (+X and -X -> 8 faces per island).
  for (const islandNum of [21, 23]) {
    const g = scene.getObjectByName('island-' + islandNum)
    assert.ok(g)
    let dirFaces = 0
    g.traverse((o) => {
      if (o.isInstancedMesh && o.material?.userData?.signMeta?.role === 'jr-pillar-directions') {
        dirFaces += o.count
      }
    })
    assert.equal(dirFaces, 8, `Umekita island ${islandNum} should have 8 two-sided pillar direction faces (4 pillars x 2 sides)`)
  }
})

test('Wave 4: LUCUA 1100 1F pavilions, Daimaru B1 Gochiso Paradise leases and B1 underpass pins are active', () => {
  assert.equal(lucua1100Pavilions.length, 2)
  assert.ok(stationLeases.hanshinNorth.stores.length >= 4)
  assert.ok(stationLeases.hanshinSouth.stores.length >= 4)

  for (const id of ['lucua1100_1f', 'daimaruB1', 'crost']) {
    const p = places.find((pl) => pl.id === id)
    assert.ok(p, 'missing Wave 4 pin ' + id)
    assert.equal(walkY(p.x, p.y, p.z, 0.3), p.y, 'pin not walkable: ' + id)
    assert.equal(paid(p), false, 'public B1/1F pin must stay outside fare gates: ' + id)
  }

  // Verify all new Wave 1-4 survey spots stand on walkable ground.
  const newSpots = [
    'eki-marche-gate',
    'entre-marche-west',
    'station-service-south',
    'umest-1f',
    'osc-info-3f',
    'atrium-lift-5f',
    'south-sun-lift-15f',
    'inogate-shuttle-1f',
    'green-place-lift-b1',
    'platform-waiting-56',
    'platform-waiting-11',
    'umekita-pillar-back',
    'lucua1100-1f',
    'daimaru-b1-hanshin',
  ]
  for (const name of newSpots) {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, 'missing survey spot ' + name)
    const [, x, y, z] = spot
    assert.equal(walkY(x, y, z, 0.25), y, `survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
  }
})
