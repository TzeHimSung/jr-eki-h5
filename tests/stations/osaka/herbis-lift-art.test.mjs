import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { landing, LiftRide, liftFloor } from '../../../src/core/lift.ts'
import { herbisLift as lift } from '../../../src/stations/osaka/lifts/herbisLiftLayout.ts'
import { jrLifts } from '../../../src/stations/osaka/lifts/jrLiftLayout.ts'
const paper = () => {
  const words = []
  const c = new Proxy(
    {
      fillText: (s) => words.push(String(s)),
      clearRect() {
        words.length = 0
      },
    },
    { get: (obj, k) => obj[k] ?? (() => c) },
  )
  return { getContext: () => c, words }
}
globalThis.document = { createElement: paper }
const { stationLifts } = await import('../../../src/stations/osaka/lifts/jrLiftArt.ts')
const scene = new T.Scene(),
  refresh = stationLifts(scene)
delete globalThis.document
const car = scene.getObjectByName('HERBIS transfer cabin')
const at = (y) => scene.getObjectByName('HERBIS lift ' + y)
function tick(p, ride) {
  refresh(ride?.elapsed ?? 0, p, ride)
  scene.updateMatrixWorld(true)
}
const paperWords = (o) => {
  const ink = new Set()
  o.traverseVisible((m) => m.material?.map?.image.words.forEach((s) => ink.add(s)))
  return ink
}
const captions = {
  B2: ['ガーデンアベニュー', 'Garden Avenue'],
  B1: ['バスのりば', 'Bus Terminal'],
  '1F': ['オフィスエントランス', 'Office Entrance'],
}
function ray(g, y, d) {
  const p = landing(lift, y)
  const eyes = new T.Vector3(p.x, y + 1.56, p.z)
  const dir = new T.Vector3(lift.x - p.x, 0, lift.z - p.z).normalize()
  const probe = new T.Raycaster(eyes, dir, 0, d)
  probe.layers.enable(1)
  return probe.intersectObject(g)[0]
}

test('the lift presents the local B2/B1/1F directory, without JR train or restaurant panels', () => {
  assert.ok(car)
  for (const y of lift.levels) {
    tick(landing(lift, y))
    const g = at(y)
    assert.ok(g?.visible && ray(g, y, 2))
    const labels = paperWords(g)
    for (const s of ['B2', 'B1', '1F', 'HERBIS']) assert.ok(labels.has(s), s)
    assert.ok(!car.visible)
  }
})

test('only the docked landing opens, with both through and same-side exit on the correct face', () => {
  assert.ok(car)
  for (const from of lift.levels)
    for (const to of lift.levels)
      if (from !== to) {
        const s = new LiftRide(lift, landing(lift, from), to)
        const seen = new Set(),
          screens = new Set()
        for (const t of [1.13, 3.32, 4.48, 5.63, 7.89, 8.304]) {
          s.advance(t - s.elapsed)
          tick(s, s)
          assert.ok(car.visible)
          assert.ok(!scene.getObjectByName('JR platform cabin').visible)
          const ink = paperWords(car)
          assert.ok(ink.has('HERBIS'))
          const floor = liftFloor(s.floor)
          const led = new Set()
          car.traverseVisible((m) => {
            const page = m.material?.map?.image
            if (page?.width === 624 && page.height === 144) led.add(page)
          })
          assert.equal(led.size, 1)
          const [panel] = led
          assert.deepEqual(panel.words, [floor, ...captions[floor]])
          screens.add(floor)
          for (const text of ['大阪駅', '改札階', 'Ticket Gates', 'Platforms', 'M2', '2F'])
            assert.ok(!ink.has(text), text)
          if (s.moving) {
            assert.equal(s.open, 0)
            assert.deepEqual(car.position.toArray(), [lift.x, s.y, lift.z])
            const eye = new T.Vector3(lift.x, s.y + 1.55, lift.z)
            for (const z of [-1, 1]) {
              const r = new T.Raycaster(eye, new T.Vector3(0, 0, z).applyQuaternion(car.quaternion), 0, 1.41)
              r.layers.set(1)
              assert.ok(r.intersectObject(car)[0]?.object.material.map, 'opaque inner smoked panel')
            }
          }
          for (const y of lift.levels) {
            const open = s.y === y && s.open > 0.99
            if (open) {
              seen.add(y)
              assert.ok(at(y).visible)
              assert.ok(!ray(at(y), y, 2.24) && !ray(car, y, 2.24))
            } else if (s.y !== y) assert.ok(ray(at(y), y, 2))
          }
        }
        assert.deepEqual(seen, new Set([from, to]))
        if (Math.abs(to - from) === 12) assert.ok(screens.has('B1'), 'intermediate floor')
      }
  const other = new LiftRide(jrLifts[0], landing(jrLifts[0], 0), 6)
  other.advance(5.48)
  tick(other, other)
  assert.ok(!car.visible && scene.getObjectByName('JR platform cabin').visible)
})
