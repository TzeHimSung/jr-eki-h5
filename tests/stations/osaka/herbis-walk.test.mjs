import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { landing } from '../../../src/core/lift.ts'
import { rampPoint } from '../../../src/core/world.ts'
import { herbisAt } from '../../../src/stations/osaka/districts/west/herbisLayout.ts'
import { herbisLift } from '../../../src/stations/osaka/lifts/herbisLiftLayout.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }

const ink = new Set()
const ctx = new Proxy({ fillText: (s) => ink.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { westDistrict } = await import('../../../src/stations/osaka/districts/west/west.ts')
const { stationLifts } = await import('../../../src/stations/osaka/lifts/jrLiftArt.ts')
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const scene = new T.Scene()
const views = [westDistrict(scene), stationLifts(scene), transport(scene)]
const signs = [stationExits(scene, data), wayfinding(scene)]
delete globalThis.document
const deck = scene.getObjectByName('ENT office terrace')
const approach = scene.getObjectByName('Garden Avenue to HERBIS')
const go = (p) => {
  for (const f of views) f(0, p)
  for (const f of signs) f(p)
  scene.updateMatrixWorld(true)
}
const local = (u, y, v) => {
  const [x, z] = herbisAt(u, v)
  return new T.Vector3(x, y, z)
}
function hit(root, a, dest, glass = false) {
  const meshes = []
  root.traverseVisible((m) => {
    if (m.isMesh && (!m.material.transparent || glass)) meshes.push(m)
  })
  const b = dest.clone().sub(a)
  return new T.Raycaster(a, b.clone().normalize(), 0, b.length()).intersectObjects(meshes, false)[0]
}

test('6-71 is entered through the illuminated colonnade and the tactile line reaches the vault at B2', () => {
  assert.ok(approach && deck)
  go({ x: -217.82, y: -6, z: 149.2 })
  assert.ok(approach.visible && !deck.visible)
  for (const label of ['6-71', 'ガーデンアベニュー', '空港バス', '高速バス', 'HERBIS PLAZA'])
    assert.ok(ink.has(label), label)
  for (const x of [-220.52, -214.82]) {
    assert.equal(w.walkY(x, -6, 146.988), undefined)
    const mark = hit(approach, new T.Vector3(x, -4.184, 143.511), new T.Vector3(x, -4.184, 147.01))
    assert.ok(mark?.object.material.map?.isCanvasTexture, x)
  }
  for (const x of [-218.556, -217.8, -217.17])
    for (const y of [-5.8, -4.88, -4.01]) {
      const line = hit(approach, new T.Vector3(x, y, 138), new T.Vector3(x, y, 154.581), true)
      assert.ok(!line, JSON.stringify(line?.point))
    }
  const p = landing(herbisLift, -6)
  for (let i = 1; i <= 15; i++) {
    const foot = new T.Vector3(p.x, -6, p.z).lerp(new T.Vector3(-217.8, -6, 152), i / 16)
    const struck = hit(approach, foot.clone().setY(-5.7), foot)
    assert.ok(struck && struck.point.y > -5.982, JSON.stringify(foot))
  }
  const roof = hit(
    approach,
    new T.Vector3(-219.16, -3.2, 153.818),
    new T.Vector3(-219.16, -1.63, 153.818),
    true,
  )
  assert.ok(roof)
})
test('the glazed ENT connection opens on approach; the 6-71 street stair remains passable instead of sharing its cut', () => {
  const x = -217.8
  go(new T.Vector3(x, -6, 149.212))
  const test = () =>
    hit(approach, new T.Vector3(x + 0.287, -4.432, 154), new T.Vector3(x + 0.287, -4.432, 159), true)
  assert.ok(test()?.object.material.transparent)
  go(new T.Vector3(x, -6, 156.207))
  assert.ok(!test())
  go(new T.Vector3(x, 0, 157.28))
  assert.ok(test()?.object.material.transparent, 'street visitors above cannot open the B2 doors')
  go(new T.Vector3(x, -6, 156.207))
  assert.ok(!test())
  const stair = w.ramps.find((r) => Math.abs(r.to.x + 204.5) < 0.17 && r.from.y === -6)
  for (const q of [-0.69, 0, 0.69])
    for (const h of [0.35, 1.67, 2.04]) {
      const a = rampPoint(stair, 0, q),
        b = rampPoint(stair, stair.length, q)
      const obstacle = hit(scene, new T.Vector3(a.x, a.y + h, a.z), new T.Vector3(b.x, b.y + h, b.z), true)
      assert.ok(!obstacle, JSON.stringify(obstacle?.point))
    }
})
test('upper terrace opens onto glazed office doors and does not place an exposed-edge fence across them', () => {
  go(local(-16.516, 6, 0.747))
  assert.ok(deck?.visible && !approach.visible)
  assert.ok(ink.has('HERBIS ENT') && ink.has('OFFICE TOWER'))
  for (const u of [-17.242, -16.234, -15.911]) {
    const door = hit(scene, local(u, 7.572, 0.56), local(u, 7.572, 3.311), true)
    assert.ok(door?.object.material.transparent, JSON.stringify([u, door?.point]))
  }
  for (const u of [-18.497, 0, 24]) {
    const outside = hit(scene, local(u, 7.076, 0.346), local(u, 7.076, -1.224), true)
    assert.ok(outside, 'top rail ' + u)
    const across = Array.from({ length: 21 }, (_, i) => u + (i - 10) * 0.017)
    const posts = across.filter((a) => hit(deck, local(a, 6.81, 0.346), local(a, 6.81, -1.234)))
    assert.ok(posts.length >= 2 && posts.length < 15, 'uprights with views between them')
  }
  for (const y of [6.213, 7.241, 8.03]) {
    const obstruction = hit(scene, local(-20, y, 0.412), local(24, y, 0.412), true)
    assert.ok(!obstruction, JSON.stringify(obstruction?.point))
  }
  go(new T.Vector3(400, 6, 143))
  assert.ok(!deck.visible && !approach.visible)
})

test('the closed office vestibule has a lit header behind the doors rather than the generic tower panels', () => {
  go(local(-16.516, 6, 0.747))
  for (const u of [-17.906, -16.232, -15.65]) {
    const bar = hit(deck, local(u, 8.961, 0.8), local(u, 8.961, 3.223))
    assert.ok(bar?.object.material.color.r > 1, JSON.stringify([u, bar?.point]))
  }
})
test('the B2 lift sits in a tiled reveal and cannot be entered from its dead side', () => {
  const landingB2 = landing(herbisLift, -6)
  go(landingB2)
  for (const d of [-1, 1]) {
    assert.equal(w.walkY(-226, -6, 152.163 + d * 2.296, 0.25), undefined)
    const returnWall = hit(
      approach,
      new T.Vector3(-222.43, -4.41, 152.163 + d * 2.296),
      new T.Vector3(-226.5, -4.41, 152.163 + d * 2.296),
    )
    assert.ok(returnWall)
  }
})

test('a waist-high rail follows the splayed bus kerb in front of the lift rather than leaving a gap at the turn', () => {
  go(landing(herbisLift, 0))
  const station = scene.getObjectByName('HERBIS Osaka Bus Terminal')
  const test = new T.Raycaster(
    local(29.91, 0.949, -1.98),
    local(25, 0.949, -1.98)
      .sub(local(29.91, 0.949, -1.98))
      .normalize(),
    0,
    4.61,
  )
  const hit = test.intersectObject(station)[0]
  assert.ok(hit && hit.distance > 2.62 && hit.distance < 3.99, JSON.stringify(hit?.point))
  for (let z = -2.05; z <= 1.122; z += 0.105) {
    const q = local(29.92, 0, z)
    assert.equal(w.walkY(q.x, 0, q.z, 0.634), 0)
  }
})
