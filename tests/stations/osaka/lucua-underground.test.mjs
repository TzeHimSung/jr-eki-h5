import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { inRing, rampPoint } from '../../../src/core/world.ts'
import { atriumLift } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'
import { carillonLift } from '../../../src/stations/osaka/lifts/carillonLiftLayout.ts'
import {
  LUCUA_B2_CAMERA_CLEAR,
  LUCUA_B2_Y,
  lucuaB2Outline,
  lucuaB2Ramps,
} from '../../../src/stations/osaka/districts/north/lucuaUndergroundLinks.ts'
import { linkHall } from '../../../src/stations/osaka/station/westTransferLayout.ts'
import { tracks } from '../../../src/stations/osaka/rail/rail.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

const newPinIds = [
  'lucuaB1',
  'lucua1100B1',
  'lucuaFoodHall',
  'lucuaKitchenMarket',
  'lucuaBarchica',
  'lucuaBarchicaEast',
  'atriumLiftB2',
  'carillonLiftB2',
]

const newSurveySpotNames = [
  'lucua1100-b1',
  'lucua-east-b1',
  'lucua-b1-grandfront-link',
  'lucua-foodhall-west',
  'lucua-foodhall-island',
  'lucua-barchica-west',
  'lucua-barchica-alley',
  'lucua-barchica-alley-back',
  'atrium-lift-b2',
  'carillon-lift-b2',
]

test('LUCUA B1/B2 pins have unique, non-placeholder bilingual & Japanese metadata and walkable public coordinates', () => {
  const seenIds = new Set()
  const seenZh = new Set()
  const seenEn = new Set()
  for (const p of w.places) {
    assert.ok(!seenIds.has(p.id), `duplicate place id ${p.id}`)
    assert.ok(!seenZh.has(p.name['zh-CN']), `duplicate zh-CN name ${p.name['zh-CN']}`)
    assert.ok(!seenEn.has(p.name.en), `duplicate en name ${p.name.en}`)
    seenIds.add(p.id)
    seenZh.add(p.name['zh-CN'])
    seenEn.add(p.name.en)
  }

  for (const id of newPinIds) {
    const p = pin(id)
    assert.ok(p, `missing LUCUA underground pin ${id}`)
    assert.equal(w.paid(p), false, `LUCUA underground pin ${id} must stay outside JR paid areas`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `LUCUA underground pin ${id} must stand on walkable floor`)
    assert.ok(p.jp.trim().length >= 4, `pin ${id} missing authentic Japanese name`)
    assert.ok(p.info['zh-CN'].trim().length >= 16, `pin ${id} zh-CN description looks like a placeholder`)
    assert.ok(p.info.en.trim().length >= 24, `pin ${id} en description looks like a placeholder`)
  }
})

test('Public end-to-end journey connects 2F Atrium -> B2 Barchica/Food Hall -> B1 LUCUA 1100/Grand Front/East -> 2F Carillon with zero JR gate crossings', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)

  const legs = [
    ['atriumPlaza', 'atriumLiftB2', atriumLift],
    ['atriumLiftB2', 'lucuaBarchica', null],
    ['lucuaBarchica', 'lucuaBarchicaEast', null],
    ['lucuaBarchicaEast', 'lucuaFoodHall', null],
    ['lucuaFoodHall', 'lucuaKitchenMarket', null],
    ['lucuaKitchenMarket', 'lucua1100B1', null],
    ['lucua1100B1', 'umekitaCellar', null],
    ['umekitaCellar', 'lucuaB1', null],
    ['lucuaB1', 'lucuaBarchicaEast', null],
    ['lucuaBarchicaEast', 'carillonLiftB2', null],
    ['carillonLiftB2', 'carillonPlaza', carillonLift],
  ]

  for (const [fromId, toId, expectedLift] of legs) {
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path && path.length >= 2, `no public path ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.equal(w.paid(pt), false, `public path ${fromId} -> ${toId} entered JR paid zone at ${JSON.stringify(pt)}`)
    }
    if (expectedLift) {
      const rides = path.slice(1).map((pt, i) => liftStep(w, path[i], pt)).filter(Boolean)
      assert.ok(
        rides.some((r) => r.lift === expectedLift),
        `expected ${fromId} -> ${toId} to ride ${expectedLift.name.en}`,
      )
    }
  }
})

test('B2 lifts enforce door-side call boundaries and B2 footprint stays far clear of Umekita 21-24 tracks and West Transfer', () => {
  // Atrium Lift B2: east opening only
  const atriumB2 = landing(atriumLift, LUCUA_B2_Y)
  assert.equal(liftAt(w, atriumB2), atriumLift)
  for (const bad of [
    { x: atriumLift.x - 2.6, y: LUCUA_B2_Y, z: atriumLift.z },
    { x: atriumLift.x, y: LUCUA_B2_Y, z: atriumLift.z - 2.4 },
    { x: atriumLift.x, y: LUCUA_B2_Y, z: atriumLift.z + 2.4 },
  ]) {
    assert.equal(liftAt(w, bad), undefined, `atriumLift B2 non-door side must reject call: ${JSON.stringify(bad)}`)
  }

  // Carillon Lift B2: south opening only
  const carillonB2 = landing(carillonLift, LUCUA_B2_Y)
  assert.equal(liftAt(w, carillonB2), carillonLift)
  for (const bad of [
    { x: carillonLift.x, y: LUCUA_B2_Y, z: carillonLift.z - 2.6 },
    { x: carillonLift.x - 2.6, y: LUCUA_B2_Y, z: carillonLift.z },
    { x: carillonLift.x + 2.6, y: LUCUA_B2_Y, z: carillonLift.z },
  ]) {
    assert.equal(liftAt(w, bad), undefined, `carillonLift B2 non-door side must reject call: ${JSON.stringify(bad)}`)
  }

  // Clearance from paid West Transfer linkHall (x∈[-191,-175]) and Umekita tracks 21-24
  const minX = Math.min(...lucuaB2Outline.map(([x]) => x))
  assert.ok(minX - linkHall.x1 >= 55, `B2 west edge (${minX}) too close to linkHall (${linkHall.x1})`)

  const umekitaTracks = tracks.filter((t) => t.number >= 21 && t.number <= 24)
  assert.equal(umekitaTracks.length, 4)
  for (const tr of umekitaTracks) {
    for (const [ox, oz] of lucuaB2Outline) {
      const dist = Math.hypot(tr.x - ox, tr.z - oz)
      assert.ok(dist >= 50, `Umekita track ${tr.number} within ${dist.toFixed(1)} m of B2 vertex (${ox},${oz})`)
    }
  }
})

test('B2 camera ceiling covers the full LUCUA B2 hall with 4 escalator hole cutouts and all 4 B2->B1 belts are walkable', () => {
  const b2Room = w.cameraCeilings.find(
    (c) => Math.abs(c.y - (LUCUA_B2_Y + LUCUA_B2_CAMERA_CLEAR)) < 0.01 && c.top === -6 && c.rings.length === 5,
  )
  assert.ok(b2Room, 'missing LUCUA B2 cameraCeilings room with 4 escalator hole rings')
  for (const id of ['lucuaKitchenMarket', 'lucuaFoodHall', 'lucuaBarchica', 'lucuaBarchicaEast', 'atriumLiftB2', 'carillonLiftB2']) {
    const p = pin(id)
    assert.ok(inRing(b2Room.rings[0], p.x, p.z), `B2 pin ${id} outside cameraCeilings outer ring`)
  }

  assert.equal(lucuaB2Ramps.length, 4)
  for (const r of lucuaB2Ramps) {
    assert.equal(r.from.y, -12)
    assert.equal(r.to.y, -6)
    assert.equal(r.moving, true)
    assert.equal(r.paired, true)
    // Both riding lanes must be walkable mid-flight while center divider is blocked
    for (const off of [-0.5, 0.5]) {
      const mid = rampPoint(r, r.length / 2, r.w * off)
      assert.ok(Math.abs(w.walkY(mid.x, mid.y, mid.z) - mid.y) < 0.01, `escalator belt blocked at ${JSON.stringify(mid)}`)
    }
    const midCenter = rampPoint(r, r.length / 2, 0)
    assert.equal(w.walkY(midCenter.x, midCenter.y, midCenter.z), undefined, 'paired escalator center divider must be solid')
  }
})

test('All 10 new LUCUA B1/B2 4K survey spots stand on walkable public floor and art culling responds cleanly to player elevation', async () => {
  for (const name of newSurveySpotNames) {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `survey spot ${name} (${x}, ${y}, ${z}) is not walkable`)
    assert.equal(w.paid({ x, y, z }), false, `survey spot ${name} must stay outside JR paid areas`)
  }

  const makeCtx = () => {
    const st = { fillStyle: '#000', strokeStyle: '#000', font: '' }
    return new Proxy(st, {
      get: (t, p) =>
        p in t
          ? t[p]
          : p === 'createLinearGradient' || p === 'createRadialGradient'
            ? () => ({ addColorStop() {} })
            : p === 'measureText'
              ? (s) => ({ width: String(s).length * 20 })
              : () => {},
      set: (t, p, v) => {
        t[p] = v
        return true
      },
    })
  }
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: makeCtx }) }
  try {
    const { addLucuaUndergroundLinks } = await import(
      '../../../src/stations/osaka/districts/north/lucuaUndergroundLinksArt.ts'
    )
    const { addLucuaB1 } = await import('../../../src/stations/osaka/districts/north/lucuaB1Art.ts')
    const { addLucuaFoodHall } = await import('../../../src/stations/osaka/districts/north/lucuaFoodHallArt.ts')
    const { addLucuaBarchica } = await import('../../../src/stations/osaka/districts/north/lucuaBarchicaArt.ts')

    const scene = new T.Scene()
    const tickLinks = addLucuaUndergroundLinks(scene)
    const tickB1 = addLucuaB1(scene)
    const tickFoodHall = addLucuaFoodHall(scene)
    const tickBarchica = addLucuaBarchica(scene)

    const b1Group = scene.getObjectByName('LUCUA & LUCUA 1100 B1F Shopping Concourses')
    const fhGroup = scene.getObjectByName('LUCUA FOOD HALL & Kitchen & Market B2')
    const bcGroup = scene.getObjectByName('LUCUA Barchica B2')
    const wellGroup = scene.getObjectByName('LUCUA B2-B1 Escalator Wells')
    assert.ok(b1Group && fhGroup && bcGroup && wellGroup)

    // Above ground (2F): all underground art hidden
    const p2f = { x: 0, y: 6, z: -80 }
    tickLinks(0, p2f)
    tickB1(p2f)
    tickFoodHall(p2f)
    tickBarchica(p2f)
    assert.equal(b1Group.visible, false)
    assert.equal(fhGroup.visible, false)
    assert.equal(bcGroup.visible, false)
    assert.equal(wellGroup.visible, false)

    // On B1: B1 + wells + B2 visible (for looking down escalator wells)
    const pb1 = { x: 0, y: -6, z: -84 }
    tickLinks(0, pb1)
    tickB1(pb1)
    tickFoodHall(pb1)
    tickBarchica(pb1)
    assert.equal(b1Group.visible, true)
    assert.equal(fhGroup.visible, true)
    assert.equal(bcGroup.visible, true)
    assert.equal(wellGroup.visible, true)

    // On B2: B2 + wells visible
    const pb2 = { x: 0, y: -12, z: -84 }
    tickLinks(0, pb2)
    tickB1(pb2)
    tickFoodHall(pb2)
    tickBarchica(pb2)
    assert.equal(fhGroup.visible, true)
    assert.equal(bcGroup.visible, true)
    assert.equal(wellGroup.visible, true)

    // Confirm escalator well apron walls never intrude into the step corridor ray
    scene.updateMatrixWorld(true)
    for (const r of lucuaB2Ramps) {
      const start = new T.Vector3(r.from.x, r.from.y + 1.56, r.from.z)
      const dir = new T.Vector3(r.to.x - r.from.x, r.to.y - r.from.y, r.to.z - r.from.z)
      const len = dir.length()
      const hit = new T.Raycaster(start, dir.normalize(), 0, len).intersectObject(wellGroup, true)[0]
      assert.equal(hit, undefined, `escalator well apron obstructed flight ${JSON.stringify(r.from)} -> ${JSON.stringify(r.to)}`)
    }
  } finally {
    delete globalThis.document
  }
})
