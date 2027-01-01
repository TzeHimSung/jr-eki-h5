import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Group, PerspectiveCamera } from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep } from '../../../src/core/lift.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { beltLanding, inRing, localPoint, rampPoint } from '../../../src/core/world.ts'
import {
  HANKYU_9F_Y,
  HANKYU_10F_Y,
  HANKYU_ATRIUM_VOID_BOX_UV,
  HANKYU_LIFT_LANDING_UV,
  hankyuEscalatorRamps,
  hankyuGrandStairRamp,
  hankyuLocal,
  hankyuUpperOutline,
  inHankyuAtriumVoid,
} from '../../../src/stations/osaka/districts/south/hankyuUpperLinks.ts'
import { hankyu9fMeetingPoints } from '../../../src/stations/osaka/districts/south/hankyu9fPlazaLayout.ts'
import { hankyu10fMeetingPoints } from '../../../src/stations/osaka/districts/south/hankyu10fSouqLayout.ts'
import { hankyuDeptLift } from '../../../src/stations/osaka/lifts/deptStoreLiftLayout.ts'
import { surveySpots } from '../../../src/stations/osaka/surveySpots.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const pin = (id) => w.places.find((p) => p.id === id)

const NEW_PIN_IDS = [
  'hankyuDeptLift9',
  'hankyuDeptLift10',
  'hankyuFestivalPlaza',
  'hankyuChristmasMarket',
  'hankyuMarufuku',
  'hankyuUmedaSouq',
  'hankyuBeautyMaison',
]

const NEW_SURVEY_SPOTS = [
  'hankyu-9f-plaza-south',
  'hankyu-9f-plaza-north',
  'hankyu-9f-christmas-booths',
  'hankyu-9f-marufuku',
  'hankyu-9f-starbucks-hall',
  'hankyu-9f-lift',
  'hankyu-10f-overlook-south',
  'hankyu-10f-souq',
  'hankyu-10f-beauty-maison',
  'hankyu-10f-lift',
]

test('Osaka exposes >=20 floor levels including 9F (y=33) and 10F (y=39) with accurate labels', () => {
  assert.ok(w.levels.length >= 20, `expected >= 20 levels, got ${w.levels.length}`)
  assert.equal(w.floorNames.length, w.levels.length)
  const i9 = w.floorIndex(HANKYU_9F_Y)
  const i10 = w.floorIndex(HANKYU_10F_Y)
  assert.equal(w.levels[i9], HANKYU_9F_Y)
  assert.equal(w.floorNames[i9], '9F')
  assert.equal(w.levels[i10], HANKYU_10F_Y)
  assert.equal(w.floorNames[i10], '10F')

  const [px, pz] = hankyuLocal(-25, 56.5)
  assert.equal(w.floorLabel({ x: px, y: HANKYU_9F_Y, z: pz }), '9F')
  const [sx, sz] = hankyuLocal(-16, 34.8)
  assert.equal(w.floorLabel({ x: sx, y: HANKYU_10F_Y, z: sz }), '10F')
})

test('All 7 Hankyu 9F/10F pins are unique, walkable, public, and free of CJK in English copy', () => {
  const cjk = /[\u3040-\u30ff\u3400-\u9fff]/
  const idCounts = new Map()
  for (const p of w.places) idCounts.set(p.id, (idCounts.get(p.id) ?? 0) + 1)

  for (const id of NEW_PIN_IDS) {
    assert.equal(idCounts.get(id), 1, `pin ${id} must appear exactly once`)
    const p = pin(id)
    assert.ok(p, `missing pin ${id}`)
    assert.equal(w.walkY(p.x, p.y, p.z, 0.3), p.y, `pin ${id} must be walkable`)
    assert.equal(w.paid(p), false, `pin ${id} must be public`)
    assert.ok(p.name['zh-CN'].length >= 4 && p.name.en.length >= 4 && p.jp.length >= 2)
    assert.ok(p.info['zh-CN'].length >= 16 && p.info.en.length >= 30)
    assert.ok(!cjk.test(p.name.en), `CJK leaked in name.en for ${id}: ${p.name.en}`)
    assert.ok(!cjk.test(p.info.en), `CJK leaked in info.en for ${id}: ${p.info.en}`)
  }
})

test('10F atrium void is open/unwalkable at y=39 while 9F/10F stay >= 2.0 m inside flagshipTower podium', () => {
  // Sample points inside the 10F atrium void must NOT be walkable at y=39
  for (const [u, v] of [
    [-25, 66],
    [-33, 60],
    [-17, 72],
    [-25, 80],
    [-35, 45],
  ]) {
    const [x, z] = hankyuLocal(u, v)
    assert.equal(w.walkY(x, HANKYU_10F_Y, z), undefined, `10F atrium void (${u},${v}) must not be walkable`)
  }
  // 10F overlook promenade around all 4 sides of the void IS walkable
  for (const [u, v] of [
    [-25, 36], // north (top of grand stair)
    [-25, 90], // south promenade
    [-42.5, 62], // west balcony (north of 10F->11F west escalator)
    [-8.5, 66], // east balcony
  ]) {
    const [x, z] = hankyuLocal(u, v)
    assert.equal(w.walkY(x, HANKYU_10F_Y, z, 0.3), HANKYU_10F_Y, `10F overlook (${u},${v}) must be walkable`)
  }

  // Verify hankyuUpperOutline stays >= 2.0 m inside flagshipTower.ts hollow podium polygon
  const towerSrc = readFileSync('src/stations/osaka/districts/south/flagshipTower.ts', 'utf8')
  const match = towerSrc.match(/const podium:\s*Point\[\]\s*=\s*(\[[\s\S]*?\n\])/)
  assert.ok(match)
  const podiumWorld = Function(`return ${match[1]}`)()
  const segDist = (px, pz, ax, az, bx, bz) => {
    const dx = bx - ax
    const dz = bz - az
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)))
    return Math.hypot(px - (ax + dx * t), pz - (az + dz * t))
  }
  let minClear = Infinity
  for (let i = 0; i < hankyuUpperOutline.length; i++) {
    const [ax, az] = hankyuUpperOutline[i]
    const [bx, bz] = hankyuUpperOutline[(i + 1) % hankyuUpperOutline.length]
    for (let s = 0; s <= 8; s++) {
      const px = ax + ((bx - ax) * s) / 8
      const pz = az + ((bz - az) * s) / 8
      assert.ok(inRing(podiumWorld, px, pz))
      for (let j = 0; j < podiumWorld.length; j++) {
        const [p0x, p0z] = podiumWorld[j]
        const [p1x, p1z] = podiumWorld[(j + 1) % podiumWorld.length]
        minClear = Math.min(minClear, segDist(px, pz, p0x, p0z, p1x, p1z))
      }
    }
  }
  assert.ok(minClear >= 2.0, `Expected >= 2.0 m podium clearance, got ${minClear.toFixed(3)} m`)
})

test('Grand Staircase, paired escalators and non-door lift rejections work physically in Rapier controller', async (t) => {
  const camera = new PerspectiveCamera()
  const root = new Group()
  const c = await controller({ root, animate() {} }, camera, w)
  t.after(() => c.dispose())

  // 1. Climb the 9F->10F Grand Staircase physically across its entire length
  const gs = hankyuGrandStairRamp
  assert.equal(gs.from.y, HANKYU_9F_Y)
  assert.equal(gs.to.y, HANKYU_10F_Y)
  assert.equal(gs.moving, false)
  let prevY = HANKYU_9F_Y
  for (let d = -1.2; d <= gs.length + 1.5; d += 0.35) {
    const p = rampPoint(gs, d, 0)
    const expY = d <= 0 ? HANKYU_9F_Y : d >= gs.length ? HANKYU_10F_Y : p.y
    const wy = w.walkY(p.x, expY, p.z, 0.3)
    assert.ok(wy !== undefined && Math.abs(wy - expY) < 0.05, `Grand Stair blocked at d=${d.toFixed(2)}`)
    assert.ok(wy >= prevY - 0.02, `Grand Stair non-monotonic at d=${d.toFixed(2)}`)
    prevY = wy
  }

  // 2. Both 9F<->10F paired escalators have walkable upper and lower belt landings
  assert.equal(hankyuEscalatorRamps.length, 2)
  for (const r of hankyuEscalatorRamps) {
    assert.equal(r.moving, true)
    assert.equal(r.paired, true)
    for (const dir of [-1, 1]) {
      for (const arrival of [false, true]) {
        const pt = beltLanding(r, dir, arrival)
        assert.equal(w.walkY(pt.x, pt.y, pt.z, 0.3), pt.y, `escalator landing blocked at y=${pt.y}`)
      }
    }
  }

  // 3. Lift call succeeds at 9F/10F door side, rejects non-door back side & non-stop floor, and rides 2F->9F->10F->1F
  for (const y of [HANKYU_9F_Y, HANKYU_10F_Y]) {
    const door = landing(hankyuDeptLift, y)
    assert.equal(liftAt(w, door), hankyuDeptLift)
    const [bx, bz] = localPoint(
      hankyuDeptLift.x,
      hankyuDeptLift.z,
      hankyuDeptLift.shaft.yaw,
      0,
      -(hankyuDeptLift.shaft.depth / 2 + 1.2),
    )
    assert.equal(liftAt(w, { x: bx, y, z: bz }), undefined, `non-door side must reject call at y=${y}`)
  }
  const door9 = landing(hankyuDeptLift, HANKYU_9F_Y)
  assert.equal(liftAt(w, { ...door9, y: 60 }), undefined)

  for (const [from, to] of [
    [6, HANKYU_9F_Y],
    [HANKYU_9F_Y, HANKYU_10F_Y],
    [HANKYU_10F_Y, 0],
  ]) {
    const start = landing(hankyuDeptLift, from)
    c.warp(start.x, start.y, start.z)
    assert.equal(c.takeLift(to), true)
    let ticks = 0
    while (c.ride && ticks++ < 600) c.frame(1 / 30, ticks / 30)
    assert.equal(c.ride, undefined)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(landing(hankyuDeptLift, to)) < 0.05)
  }
})

test('Full public multi-floor journeys connect 2F JR Atrium, Hankyu 1F, 9F Plaza & 10F Souq/Beauty without crossing JR gates', async (t) => {
  const guide = await makeGuide(w, async (f) => gunzipSync(readFileSync('public/stations/osaka/' + f)))
  t.after(guide.dispose)

  for (const [fromId, toId] of [
    ['atriumPlaza', 'hankyuFestivalPlaza'],
    ['hankyuStore', 'hankyuFestivalPlaza'],
    ['hankyuFestivalPlaza', 'hankyuUmedaSouq'],
    ['hankyuUmedaSouq', 'hankyuBeautyMaison'],
    ['hankyuBeautyMaison', 'hankyuMarufuku'],
    ['hankyuChristmasMarket', 'hankyuBeautyMaison'],
    ['hankyuUmedaSouq', 'atriumPlaza'],
  ]) {
    const a = pin(fromId)
    const b = pin(toId)
    assert.ok(a && b, `missing pin in ${fromId} -> ${toId}`)
    const path = guide(b)(a)
    assert.ok(path.length > 0, `no public route ${fromId} -> ${toId}`)
    const ridesByLift = new Map()
    for (let i = 0; i < path.length; i++) {
      assert.equal(w.paid(path[i]), false, `public route ${fromId}->${toId} entered paid zone`)
      if (i > 0) {
        const st = liftStep(w, path[i - 1], path[i])
        if (st) ridesByLift.set(st.lift, (ridesByLift.get(st.lift) ?? 0) + 1)
      }
    }
    for (const [lift, count] of ridesByLift) {
      assert.equal(count, 1, `route ${fromId}->${toId} rode ${lift.name.en} ${count} times`)
    }
  }
})

test('All 10 Hankyu 9F/10F survey spots, crowd meetingPoints and ambience zones are valid', () => {
  for (const name of NEW_SURVEY_SPOTS) {
    const spot = surveySpots.find((s) => s[0] === name)
    assert.ok(spot, `missing survey spot ${name}`)
    const [, x, y, z] = spot
    assert.equal(w.walkY(x, y, z, 0.25), y, `survey spot ${name} (${x}, ${y}, ${z}) not walkable`)
  }

  const [lx, lz] = hankyuLocal(...HANKYU_LIFT_LANDING_UV)
  for (const pt of [...hankyu9fMeetingPoints, ...hankyu10fMeetingPoints]) {
    assert.equal(w.walkY(pt.x, pt.y, pt.z, 0.3), pt.y, `meetingPoint (${pt.x.toFixed(1)}, ${pt.y}, ${pt.z.toFixed(1)}) blocked`)
    assert.ok(Math.hypot(pt.x - lx, pt.z - lz) >= 1.5, 'meetingPoint too close to Hankyu lift landing')
    if (pt.y === HANKYU_10F_Y) {
      assert.equal(inHankyuAtriumVoid(pt.x, pt.z, 0.4), false, '10F meetingPoint too close to atrium void')
    }
  }

  const plaza = pin('hankyuFestivalPlaza')
  const marufuku = pin('hankyuMarufuku')
  const souq = pin('hankyuUmedaSouq')
  const ambPlaza = w.ambience(plaza, 0)
  assert.equal(ambPlaza.indoor, true)
  assert.ok((ambPlaza.festive ?? 0) > 0.5)
  assert.ok((w.ambience(marufuku, 0).dining ?? 0) > 0.4)
  const ambSouq = w.ambience(souq, 0)
  assert.equal(ambSouq.indoor, true)
  assert.ok((ambSouq.festive ?? 0) > 0.1)

  // Sanity guard on atrium void dimensions
  assert.equal(HANKYU_ATRIUM_VOID_BOX_UV.u1 - HANKYU_ATRIUM_VOID_BOX_UV.u0, 28)
  assert.equal(HANKYU_ATRIUM_VOID_BOX_UV.v1 - HANKYU_ATRIUM_VOID_BOX_UV.v0, 48)
})
