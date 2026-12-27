import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { controller } from '../../../src/core/controller.ts'
import { landing, liftAt, liftStep, LiftRide } from '../../../src/core/lift.ts'
import { searchRank } from '../../../src/core/map.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { atriumLift, atriumLiftPlan } from '../../../src/stations/osaka/lifts/atriumLiftLayout.ts'
import {
  lucua1100AtriumLift,
  lucuaEastAtriumLift,
} from '../../../src/stations/osaka/lifts/lucuaInteriorLiftsLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'

const painted = []
const paper = () => {
  const labels = []
  const c = new Proxy(
    {
      fillText(text, x, y) {
        painted.push(text)
        labels.push({ text, x, y })
      },
    },
    { get: (obj, k) => obj[k] ?? (() => c) },
  )
  return { getContext: () => c, labels }
}
globalThis.document = { createElement: paper }
const { atriumLiftArt } = await import('../../../src/stations/osaka/lifts/atriumLiftArt.ts')
delete globalThis.document

const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
const pin = (id) => w.places.find((p) => p.id === id)

test('Japanese names for the cinema lobby and atrium lift identify separate landings', () => {
  for (const n of [10, 11]) {
    const cinema = pin('cinemaLift' + n)
    const atrium = pin('atriumLift' + n)
    for (const p of [cinema, atrium]) {
      const term = p.jp.normalize('NFKC').toLowerCase()
      assert.deepEqual(w.places.filter((place) => searchRank(place, term) === 0).map((a) => a.id), [p.id])
    }
  }
})

test('North Central south car serves the eight numbered buttons through 11F, east face only', () => {
  assert.ok(w.lifts.includes(atriumLift))
  assert.deepEqual(atriumLift.levels, [-12, -6, 0, 6, 12, 18, 39, 45])
  assert.deepEqual(atriumLift.numbers, [-2, -1, 1, 2, 3, 5, 10, 11])
  assert.equal(atriumLift.levels.length, atriumLift.stops.length)
  assert.equal(atriumLiftPlan.pins.length, 8)
  assert.match(atriumLift.stops.at(-1).en, /Cinema/)
  assert.match(pin('atriumLift11').jp, /ノース中央エレベーター/)
  assert.match(pin('atriumLift11').info['zh-CN'], /左转/)
  assert.match(pin('atriumLift11').info.en, /left/)

  for (const y of atriumLift.levels) {
    const p = landing(atriumLift, y)
    assert.ok(!w.paid(p), `landing on y=${y} must stay public`)
    assert.equal(w.walkY(p.x, y, p.z, 0.5), y, `landing on y=${y} must be clear and walkable`)
    assert.equal(w.walkY(atriumLift.x, y, atriumLift.z), undefined, `shaft interior on y=${y} must be blocked`)
    assert.equal(liftAt(w, p), atriumLift, `landing on y=${y} must summon the Atrium lift`)
    assert.equal(w.zone(p)?.id, atriumLiftPlan.pins.find((a) => a.y === y)?.id)
    // Non-opening sides (west/north/south) must never summon the lift.
    for (const bad of [
      { x: atriumLift.x - 2.6, y, z: atriumLift.z },
      { x: atriumLift.x, y, z: atriumLift.z - 2.4 },
      { x: atriumLift.x, y, z: atriumLift.z + 2.4 },
    ]) {
      assert.equal(liftAt(w, bad), undefined, `non-door side at ${JSON.stringify(bad)} must not summon lift`)
    }
  }
  // Outside the apron, nearby plazas keep their own HUD names instead of the lift pin.
  assert.equal(w.zone({ x: 0, y: 6, z: -90 })?.id, 'atriumPlaza')
  assert.equal(w.zone({ x: 29, y: 39, z: -61 })?.id, 'lucuaDining')
})

test('The 7F bridge stays public and step-free via either LUCUA wing, not the North Central south car', async (t) => {
  const bypass = { ...landing(atriumLift, 6), y: 26 }
  assert.equal(pin('atriumLift7'), undefined)
  assert.equal(liftAt(w, bypass), undefined)
  assert.equal(w.walkY(bypass.x, 26, bypass.z, 0.5), 26)
  assert.equal(w.walkY(atriumLift.x, 26, atriumLift.z), undefined)
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const bridge = pin('gateGallery')
  const transfer = landing(atriumLift, 18)
  for (const bank of [lucuaEastAtriumLift, lucua1100AtriumLift]) {
    const five = landing(bank, 18)
    const seven = landing(bank, 26)
    for (const [start, end] of [[five, seven], [seven, five]]) {
      const ride = guide(end)(start)
      assert.ok(ride.slice(1).some((p, i) => liftStep(w, ride[i], p)?.lift === bank))
      assert.ok(ride.every((p) => (p.y === 18 || p.y === 26) && !w.paid(p)))
    }
    for (const [a, b] of [[transfer, five], [seven, bridge], [seven, bypass]]) {
      for (const walk of [guide(a)(b), guide(b)(a)]) {
        assert.ok(walk.length > 1 && walk.every((p) => p.y === a.y && !w.paid(p)))
      }
    }
  }
})

test('Public navigation uses the Atrium observation lift through 11F without entering JR paid areas', async (t) => {
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  for (const [fromId, toId, mustRideLift] of [
    ['atriumLift2', 'atriumLift3', true],
    ['atriumLift3', 'atriumLift5', true],
    ['atriumLift5', 'atriumLift3', true],
    ['atriumLift2', 'atriumLift5', true],
    ['atriumLift5', 'atriumLift11', true],
    ['atriumLift2', 'atriumLift11', true],
    ['atriumLift11', 'atriumLift2', true],
    ['atriumLift2', 'atriumLift10', true],
    ['atriumLift10', 'atriumLiftB2', true],
    ['atriumLiftB2', 'atriumLiftB1', true],
    ['atriumLiftB1', 'atriumLift1', true],
    ['atriumLift2', 'atriumLiftB2', true],
    ['atriumPlaza', 'lucuaFoodHall', false],
    ['atriumPlaza', 'lucuaDining', false],
    ['umekitaCellar', 'yawaragi', false],
  ]) {
    const a = pin(fromId),
      b = pin(toId)
    assert.ok(a && b, `missing pin ${fromId} or ${toId}`)
    const path = guide(b)(a)
    assert.ok(path && path.length >= 2, `no public path ${fromId} -> ${toId}`)
    for (const pt of path) {
      assert.ok(!w.paid(pt), `public path ${fromId} -> ${toId} entered JR paid zone at ${JSON.stringify(pt)}`)
    }
    if (mustRideLift) {
      const usesAtriumLift = path.some((_, i) => {
        if (i === 0) return false
        const step = liftStep(w, path[i - 1], path[i])
        return step?.lift === atriumLift
      })
      assert.ok(usesAtriumLift, `expected ${fromId} -> ${toId} to ride the Atrium observation lift`)
    }
  }
})

test('All eight stops allow a clean east-facing exit, including direct 2F and 11F rides both ways', async (t) => {
  const c = await controller(
    { root: new T.Group(), animate() {} },
    new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350),
    w,
  )
  t.after(() => c.dispose())
  for (const [from, to] of [
    [6, 12],
    [12, 18],
    [18, 39],
    [39, 45],
    [45, 6],
    [6, 45],
    [39, -12],
    [-12, -6],
    [-6, 0],
    [0, 6],
  ]) {
    const start = landing(atriumLift, from)
    c.warp(start.x, start.y, start.z, -Math.PI / 2)
    assert.equal(c.takeLift(from), false)
    assert.equal(c.takeLift(3), false)
    assert.equal(c.takeLift(26), false)
    assert.ok(c.takeLift(to), `failed to board Atrium lift from y=${from} to y=${to}`)
    let moved = false
    for (let i = 0; i < 960 && c.ride; i++) {
      c.frame(1 / 60, i / 60)
      if (c.ride?.moving) moved = true
    }
    assert.ok(moved, `lift ride ${from} -> ${to} never entered moving phase`)
    assert.equal(c.ride, undefined, `lift ride ${from} -> ${to} did not finish`)
    const end = landing(atriumLift, to)
    assert.equal(c.p.y, to)
    assert.ok(c.p.distanceTo(new T.Vector3(end.x, end.y, end.z)) < 0.05, `exited off landing on y=${to}`)
    assert.equal(w.paid(c.p), false)
    const out = c.p.clone()
    assert.ok(Math.sin(c.yaw) > 0.99, `not facing east at y=${to}`)
    // Turn south out of the narrow 3F/5F bays; at 11F turn left towards the cinema.
    if (to === 12 || to === 18 || to === 45) c.turn(((to === 45 ? 0 : Math.PI) - c.yaw) / 0.0028, 0)
    c.keys.add('KeyW')
    for (let j = 0; j < 24; j++) c.frame(1 / 60, j / 60)
    c.keys.delete('KeyW')
    assert.ok(c.p.distanceTo(out) > 0.5 && c.p.y === to, `exit walk failed on y=${to}`)
    if (to === 45) assert.ok(c.p.z < out.z - 0.5)
  }
})

test('The 11F lift hall only joins the public foyer beyond the north end of the bank', async (t) => {
  const door = landing(atriumLift, 45)
  for (let z = door.z; z > -84; z -= 0.15) {
    assert.equal(w.walkY(door.x, 45, z, 0.55), 45, `blocked lift aisle at z=${z}`)
  }
  assert.equal(w.walkY(door.x, 45, -71.5), undefined, 'no shortcut behind concessions')
  assert.equal(w.walkY(atriumLift.x, 45, -79.67), undefined, 'block the north shaft too')
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const cinema = pin('cinema')
  for (const [start, end] of [[door, cinema], [cinema, door]]) {
    const path = guide(end)(start)
    assert.ok(path.some((p) => p.z < -81.25 && p.x > 14), 'pass the north end before turning')
    assert.ok(path.every((p) => p.y === 45 && !w.paid(p)))
  }
})

test('Atrium lift portals slide open cleanly on all 8 floors with unobstructed cabin entry', () => {
  globalThis.document = { createElement: paper }
  const scene = new T.Scene()
  const tick = atriumLiftArt(scene)
  tick(0, landing(atriumLift, 6), undefined)
  delete globalThis.document
  assert.ok(!scene.getObjectByName('Atrium observation lift 7F'))
  assert.ok(!painted.includes('7F'))
  assert.ok(painted.includes('11F'))
  for (const code of ['B2', 'B1', '1F', '2F', '3F', '5F', '10F', '11F']) {
    const portal = scene.getObjectByName('Atrium observation lift ' + code)
    assert.ok(portal, 'missing portal ' + code)
    const sliding = portal.children.filter((o) => o.userData.slideOpenX !== undefined)
    assert.equal(sliding.length, 2, 'expected 2 sliding door leaves on ' + code)
    const p = landing(atriumLift, portal.position.y)
    const ride = new LiftRide(atriumLift, p, p.y === 6 ? 45 : 6)
    ride.advance(0.86)
    tick(0, p, ride)
    assert.ok(sliding.every((leaf) => Math.abs(leaf.position.x - leaf.userData.slideOpenX) < 0.001))
    portal.updateMatrixWorld(true)
    const ray = new T.Raycaster(new T.Vector3(p.x, p.y + 1.55, p.z), new T.Vector3(-1, 0, 0), 0, 2)
    assert.equal(ray.intersectObject(portal).length, 0, 'blocked open doorway on ' + code)
  }
  tick(0, landing(atriumLift, 6))
  const cabin = scene.getObjectByName('North Gate Atrium lift cabin')
  assert.ok(cabin, 'missing observation cabin')
  assert.equal(cabin.visible, false)
})

test('North Central control panel lights the numbered key, skipping the blank above 5', () => {
  globalThis.document = { createElement: paper }
  const scene = new T.Scene()
  const tick = atriumLiftArt(scene)
  delete globalThis.document
  const cabin = scene.getObjectByName('North Gate Atrium lift cabin')
  let panel
  cabin.traverse((o) => {
    if (o.material?.name === 'North Central operating panel') panel = o
  })
  assert.ok(panel, 'missing numbered button panel')
  const map = panel.material.map
  const buttons = map.image.labels.filter(({ x }) => x < map.image.width / 3).sort((a, b) => a.y - b.y)
  assert.deepEqual(buttons.map(({ text }) => text), ['11', '10', '5', '3', '2', '1', 'B1', 'B2'])
  const pitch = buttons[1].y - buttons[0].y
  assert.equal(buttons[2].y - buttons[1].y, 2 * pitch, 'leave an unnumbered slot between 5 and 10')
  const selected = cabin.getObjectByName('North Central selected button')
  const revision = map.version
  const matrix = new T.Matrix4()
  panel.getMatrixAt(0, matrix)
  for (const [i, to] of [45, 39, 18, 12, 6, 0, -6, -12].entries()) {
    const start = landing(atriumLift, to === 6 ? 45 : 6)
    tick(0, start, new LiftRide(atriumLift, start, to))
    assert.ok(selected?.visible)
    const { x, y } = buttons[i]
    const label = new T.Vector3(x / map.image.width - 0.5, 0.5 - y / map.image.height, 0).applyMatrix4(matrix)
    assert.ok(selected.position.distanceTo(label) < 0.005, 'light beneath ' + buttons[i].text)
  }
  assert.equal(map.version, revision, 'selecting a button must not re-upload the directory')
})
