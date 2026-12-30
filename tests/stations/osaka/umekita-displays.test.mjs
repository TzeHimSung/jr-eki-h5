import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { nextDepartures } from '../../../src/stations/osaka/rail/timetable.ts'
import { clockText } from '../../../src/stations/osaka/rail/rail.ts'
import { localPoint } from '../../../src/core/world.ts'
import { umekitaStallCounts } from '../../../src/stations/osaka/station/umekitaCareLayout.ts'
import {
  umekitaLaboFrame as f,
  ekibenColdPlusSpec,
  paidAed96Spec,
} from '../../../src/stations/osaka/station/umekitaLaboLayout.ts'

globalThis.document = {
  createElement() {
    const words = []
    const c = new Proxy(
      { fillText: (s) => words.push(String(s)), clearRect: () => words.splice(0) },
      { get: (o, k) => o[k] ?? (() => c) },
    )
    return { words, getContext: () => c }
  },
}
const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
function pos(u, v, y = -6) {
  const [x, z] = localPoint(f.x, f.z, f.yaw, u, v)
  return { x, y, z }
}

function install() {
  const scene = new T.Scene()
  const update = umekitaLaboArt(scene)
  scene.updateMatrixWorld(true)
  const mats = new Map()
  scene.traverse((m) => {
    if (m.material?.name) mats.set(m.material.name, m.material)
  })
  return { scene, update, mats }
}

test('Variable B1 displays use the same clock and next train as the platforms; the track pair never flips sides', () => {
  const { mats, update } = install()
  for (const [key, pair] of [
    ['left21', [21, 22]],
    ['right24', [23, 24]],
  ]) {
    const sign = mats.get('Umekita central variable digital ' + key)
    const { map } = sign
    for (const time of [0, 19, 24.9, 25, 26, 120, 360, 23 * 3600]) {
      update(time, pos(-8, 3))
      const words = map.image.words
      assert.ok(words.includes(pair.join('・')))
      assert.ok(
        words.some((s) => /おおさか東線|Osaka Higashi Line/.test(s)),
        'give 22 and 23 their own line',
      )
      for (const track of pair) {
        const { trip, departure } = nextDepartures(track, time, 1)[0]
        assert.ok(words.includes(clockText(departure)), key + ' ' + time)
        assert.ok(words.includes(trip.destination) || words.includes(trip.english))
      }
      const tick = map.version
      update(time + 0.012, pos(-8, 3))
      assert.equal(map.version, tick)
      if (time === 25) {
        update(30 - 0.001, pos(-8, 3))
        assert.equal(map.version, tick)
      }
      update(time + 60, pos(-8, 3, -12))
      assert.equal(map.version, tick)
    }
  }
})

test('The availability row and private-door indicators change together and never exceed the actual stall counts', () => {
  const { mats, update } = install()
  for (const [kind, count] of Object.entries(umekitaStallCounts)) {
    const map = mats.get('Umekita restroom occupancy LCD ' + kind).map
    const states = new Set()
    for (const time of [0, 21, 44, 95, 157, 311, 385]) {
      update(time, pos(-36, -13))
      let free = 0
      for (let i = 0; i < count; i++) {
        const { r, g } = mats.get('Cubicle ' + kind + ' ' + i).color
        if (g > r) free++
      }
      assert.ok(
        map.image.words.some((v) => v.includes(free + '/' + count)),
        kind + ' at ' + time,
      )
      states.add(free)
    }
    assert.ok(states.size > 1)
  }
})

test('All 18 COLD+ compartments have individual glass, separate from the control panel', () => {
  const { scene } = install()
  const root = scene.getObjectByName('Umekita B1 JR WEST LABO and Amenities')
  const { u, v, w, h, d } = ekibenColdPlusSpec
  for (const x of [0.0975, 0.2475, 0.82])
    for (let j = 0; j < 6; j++) {
      const eye = new T.Vector3(
        u + (x - 0.5) * (w - 0.08),
        h / 2 + (0.4075 - j * 0.12) * (h - 0.08),
        v + d / 2 + 0.5,
      ).applyMatrix4(root.matrixWorld)
      const ray = new T.Raycaster(eye, new T.Vector3(0, 0, -1).transformDirection(root.matrixWorld), 0, 0.735)
      const hits = ray.intersectObject(root, true)
      assert.ok(hits[0].object.material.userData.glazing)
      const box = hits.find((h) => !h.object.material.transparent)
      assert.ok(box.distance > hits[0].distance && box.distance < 0.58)
    }
})

test('The cabinet at 96 has an inset AED inside its viewing window, not glass painted over sheet metal', () => {
  const { scene } = install()
  const root = scene.getObjectByName('Umekita B1 JR WEST LABO and Amenities')
  const { u, v, d } = paidAed96Spec
  for (const du of [-0.16, 0, 0.16]) {
    const eye = new T.Vector3(u + du, 1.02, v - d / 2 - 1).applyMatrix4(root.matrixWorld)
    const hits = new T.Raycaster(
      eye,
      new T.Vector3(0, 0, 1).transformDirection(root.matrixWorld),
      0,
      1.21,
    ).intersectObject(root, true)
    assert.ok(hits[0].object.material.userData.glazing)
    const body = hits.find((h) => !h.object.material.transparent)
    assert.ok(body.distance - hits[0].distance > 0.054 && body.distance < 1.14)
  }
})
