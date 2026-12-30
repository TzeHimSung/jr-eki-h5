import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { atDestination } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { seatAt, seatView } from '../../../src/core/seating.ts'
import * as world from '../../../src/stations/osaka/world.ts'
import {
  busCenterDoors,
  busCenterSeats,
  busMachineFrontX,
  busMachineZs,
  busTicketCenterPlan,
} from '../../../src/stations/osaka/station/busTicketCenterLayout.ts'
import { kobanBox } from '../../../src/stations/osaka/station/northConcourseLayout.ts'

const read = async (file) => gunzipSync(readFileSync('public/stations/osaka/' + file))
const pin = (id) => world.places.find((p) => p.id === id)
const cjk = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/

test('1F JR Highway Bus Ticket Center, Waiting Room, WorkPLACE COCOLO, Office Tower 1F and Koban are public destinations with non-walkable restricted interiors', async (t) => {
  const guide = await makeGuide(world, read)
  t.after(guide.dispose)

  const newIds = [
    'jrBusTicketCenter',
    'jrBusWaitingRoom',
    'workplaceCocolo',
    'northOfficeTower1f',
    'osakaStationKoban',
  ]

  for (const id of newIds) {
    const p = pin(id)
    assert.ok(p, 'missing pin ' + id)
    assert.ok(p.arrival?.length, 'missing arrival polygon for ' + id)
    assert.equal(world.paid(p), false, id + ' must be unpaid/public')
    assert.equal(world.walkY(p.x, p.y, p.z, 0.36), 0, id + ' pin must be walkable')
    assert.doesNotMatch(p.name.en, cjk, id + ' English name contains CJK')
    assert.doesNotMatch(p.info.en, cjk, id + ' English description contains CJK')

    const path = guide(p)(world.start)
    assert.ok(path.length > 0 && atDestination(world, path.at(-1), p), 'route from Atrium to ' + id)
    const gateCrossings = path.slice(1).filter((q, i) => world.paid(q) !== world.paid(path[i])).length
    assert.equal(gateCrossings, 0, id + ' must not cross JR ticket gates from Atrium')
  }

  // Restricted back-office, police box interior, and reservation-only/office cores stay non-walkable.
  assert.equal(world.walkY(-114.5, 0, -79.85, 0.1), undefined, 'bus ticket back-office must be blocked')
  assert.equal(
    world.walkY((kobanBox.x0 + kobanBox.x1) / 2, 0, (kobanBox.z0 + kobanBox.z1) / 2, 0.1),
    undefined,
    'police box interior must be blocked',
  )
  assert.equal(world.walkY(-34.0, 0, -63.0, 0.1), undefined, 'WorkPLACE COCOLO interior must be blocked')
  assert.equal(world.walkY(-26.0, 0, -63.0, 0.1), undefined, 'Office Tower 1F core must be blocked')

  // Public walks immediately outside the police box, crosswalk, and bus doors remain clear.
  assert.equal(world.walkY(-26.2, 0, -106.5, 0.36), 0, 'north sidewalk in front of Koban must be clear')
  assert.equal(world.walkY(-36.0, 0, -109.0, 0.36), 0, 'west north crosswalk must remain clear')
  assert.equal(world.walkY(-108.9, 0, -82.05, 0.36), 0, 'bus ticket center north doorway must be passable')
  assert.equal(world.walkY(-108.9, 0, -77.65, 0.36), 0, 'bus ticket center south doorway must be passable')
})

test('JR Highway Bus Waiting Room seats are individually selectable, keep seated camera inside closed glass doors, and never clip benches', async (t) => {
  assert.equal(busCenterSeats.length, 8)
  const guide = await makeGuide(world, read)
  t.after(guide.dispose)

  for (const s of busCenterSeats) {
    assert.ok(world.seats.includes(s), s.id + ' missing from world.seats')
    assert.equal(world.walkY(s.stand.x, s.y, s.stand.z, 0.36), 0, s.id + ' stand must be clear')
    assert.equal(world.walkY(s.x, s.y, s.z, 0.05), undefined, s.id + ' bench must not be walkable')
    assert.equal(seatAt(world, s.stand), s, s.id + ' must select itself from stand')
    assert.equal(world.zone(s.stand).id, 'jrBusWaitingRoom', s.id + ' zone mismatch')
    const inbound = guide(s.stand)(world.start)
    assert.ok(inbound.length > 0 && seatAt(world, inbound.at(-1)) === s, s.id + ' navmesh arrival')
    for (const door of busCenterDoors) {
      const dx = door.x - s.x
      const dz = door.z - s.z
      const d = Math.hypot(dx, dz)
      const eye = { x: s.x, y: s.height + 0.84, z: s.z }
      const clipped = seatView(s, eye, { x: dx / d, y: 0, z: dz / d }, 4.8)
      assert.ok(clipped > 0.15 && clipped < d - 0.15, `${s.id} camera ${clipped} exceeded door ${door.id} at ${d}`)
    }
  }
  assert.ok(busTicketCenterPlan.fixtures.length > 0)
})

test('Bus ticket center screens, live departure LED, automatic doors, and JR animated displays carry FSR 3.1 reactive masks', async () => {
  globalThis.document = {
    createElement: () => {
      const words = []
      const ctx = new Proxy(
        {
          fillText: (s) => words.push(s),
          clearRect: () => {
            words.length = 0
          },
          fillRect: () => {},
        },
        { get: (o, k) => o[k] ?? (() => ctx) },
      )
      return { getContext: () => ctx, words, width: 0, height: 0 }
    },
  }

  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const { serviceScreens } = await import('../../../src/stations/osaka/station/serviceScreens.ts')
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const { stationFronts } = await import('../../../src/stations/osaka/station/stationFronts.ts')

  const scene = new T.Scene()
  const hallsTick = halls(scene)
  const railTick = transport(scene)
  const frontsGroup = new T.Group()
  scene.add(frontsGroup)
  const frontsTick = stationFronts(frontsGroup)
  const screensTick = serviceScreens(scene)

  // Activate bus ticket center & verify departure LED reactive + updates over time
  const inside = { x: -108.9, y: 0, z: -79.85 }
  hallsTick(0, inside)
  screensTick(0, inside)
  railTick(0, { x: -183, y: -12, z: -155 })
  frontsTick(0)
  scene.updateMatrixWorld(true)

  const reactiveNames = new Set()
  const busTicketMeshes = []
  let busDepMat
  scene.traverse((o) => {
    const m = o.material
    if (!m || Array.isArray(m)) return
    if (m.userData?.reactive >= 0.75 && m.name) reactiveNames.add(m.name)
    if (m.userData?.serviceScreen === 'busTicket' && o.isInstancedMesh) {
      busTicketMeshes.push(o)
    }
    if (m.name === 'JR Highway Bus departures LED') busDepMat = m
  })

  assert.ok(busDepMat, 'missing JR Highway Bus departures LED material')
  assert.ok(busDepMat.userData.reactive >= 0.8, 'bus departures LED must be reactive')
  const depVersion0 = busDepMat.map.version
  hallsTick(12, inside)
  assert.equal(busDepMat.map.version, depVersion0 + 1, 'bus departures LED should refresh after 10s')

  // Verify both busTicket vending machines exist at expected X/Z coordinates
  assert.equal(busTicketMeshes.length, 1)
  assert.equal(busTicketMeshes[0].count, busMachineZs.length)
  for (let i = 0; i < busTicketMeshes[0].count; i++) {
    const mat4 = new T.Matrix4()
    busTicketMeshes[0].getMatrixAt(i, mat4)
    mat4.premultiply(busTicketMeshes[0].matrixWorld)
    const pos = new T.Vector3().setFromMatrixPosition(mat4)
    assert.ok(Math.abs(pos.x - busMachineFrontX) < 0.05, 'busTicket machine X alignment')
  }

  // Verify comprehensive FSR 3.1 reactive mask coverage across animated JR displays
  for (const required of [
    'JR Highway Bus departures LED',
    'Central Sound Vision',
    'Station portrait display',
    'JR departures',
    'Umekita 21 express boarding',
    'Umekita Track 21 PSD 65-inch portrait LCD',
    'Hourglass LEDs',
  ]) {
    assert.ok(reactiveNames.has(required), 'missing FSR 3.1 reactive mask on ' + required)
  }
  assert.ok(
    [...reactiveNames].some((n) => n.startsWith('Umekita central variable digital')),
    'missing reactive mask on Umekita variable digital displays',
  )
  assert.ok(
    [...reactiveNames].some((n) => n.startsWith('Platform duty ')),
    'missing reactive mask on platform staff booth duty displays',
  )
})
