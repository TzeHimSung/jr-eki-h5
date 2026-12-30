import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import * as lab from '../../../src/stations/osaka/station/umekitaLaboLayout.ts'
import { localPoint } from '../../../src/core/world.ts'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination } from '../../../src/core/map.ts'
import { seatAt } from '../../../src/core/seating.ts'

const point = (u, v, y = -6) => {
  const f = lab.umekitaLaboFrame
  const [x, z] = localPoint(f.x, f.z, f.yaw, u, v)
  return { x, y, z }
}
const pin = (id) => w.places.find((p) => p.id === id)

test('The two banks of five and the six controls have independent, paid, front-side approaches', async (t) => {
  assert.equal(lab.laboBeamSpec.groups, 2)
  assert.equal(lab.laboBeamSpec.panelCount, 5)
  assert.equal(lab.laboTerminals.length, 6)
  const { laboExhibit } = await import('../../../src/stations/osaka/station/laboExhibit.ts')
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  for (const d of lab.laboTerminals) {
    const approach = point(d.entry.u, d.entry.v)
    assert.ok(w.paid(approach), d.id)
    assert.equal(w.walkY(approach.x, -6, approach.z, 0.35), -6, d.id)
    assert.equal(laboExhibit.at(approach), d.id)
    assert.equal(laboExhibit.at({ ...approach, y: -12 }), undefined)
    assert.equal(laboExhibit.at(point(d.u, d.v)), undefined)
    assert.ok(!seatAt(w, approach), 'seat masks a terminal: ' + d.id)
    assert.equal(w.zone(approach)?.id, 'umekitaSeasons')
    for (const [a, b] of [
      [pin('track21'), approach],
      [approach, pin('track24')],
    ]) {
      const path = guide(b)(a)
      assert.ok(path.length && path.every(w.paid), d.id)
      if (b === approach) assert.equal(laboExhibit.at(path.at(-1)), d.id)
    }
  }
  for (const p of [pin('jrWestLaboWall'), pin('umekitaLaboSeats'), pin('umekitaDrink1'), point(-64.7, 0.4)])
    assert.equal(laboExhibit.at(p), undefined)
  const target = pin('umekitaSeasons')
  assert.ok(atDestination(w, target, target))
  assert.ok(!atDestination(w, pin('jrWestLaboWall'), target))
  const route = guide(target)(w.start)
  assert.ok(route.length && laboExhibit.at(route.at(-1)))
  assert.equal(route.filter((p, i) => i > 0 && w.paid(p) !== w.paid(route[i - 1])).length, 1)
})

test('A presentation is scoped to one visit and a selection survives coalesced frames, not close or abort', async () => {
  const { exhibitSession } = await import('../../../src/core/exhibit.ts')
  const { laboExhibit } = await import('../../../src/stations/osaka/station/laboExhibit.ts')
  const a = new AbortController()
  const session = exhibitSession(laboExhibit, a.signal)
  assert.ok(!session.open(w.start, 0))
  assert.ok(!session.frame(16 / 9))
  const target = pin('umekitaSeasons')
  assert.ok(session.open(target, 1))
  const before = structuredClone(session.frame(16 / 9))
  assert.equal(before.program, 'winter')
  assert.equal(session.select(-1, 2), false)
  assert.equal(session.select(28, 2), false)
  assert.deepEqual(session.frame(16 / 9), before)
  assert.equal(session.select(2, 4), true)
  const after = session.frame(16 / 9)
  assert.equal(after.since, 4)
  assert.notEqual(before.program, after.program)
  assert.notEqual(after.eye.x, session.frame(9 / 16).eye.x)
  session.close()
  assert.equal(session.frame(1), undefined)
  assert.ok(session.open(target, 6))
  assert.equal(session.frame(1).program, before.program)
  a.abort()
  assert.equal(session.frame(1), undefined)
  assert.equal(session.open(target, 7), false)
  const next = exhibitSession(laboExhibit, new AbortController().signal)
  assert.equal(next.frame(1), undefined)
})

test('Seat and touchscreen never compete, including the end of the southern bench', async () => {
  const { laboExhibit } = await import('../../../src/stations/osaka/station/laboExhibit.ts')
  for (const d of lab.laboTerminals) {
    for (const u of [-0.495, -0.206, 0, 0.241, 0.491])
      for (const v of [-0.49, -0.339, 0.01, 0.346, 0.477]) {
        const p = point(d.entry.u + u, d.entry.v + v)
        if (laboExhibit.at(p) === d.id && w.walkY(p.x, -6, p.z, 0.345) === -6)
          assert.ok(!seatAt(w, p), d.id + ' overlaps a seat')
      }
  }
})

test('The portrait frames the visitor where they actually stopped, without a pillar or booth in front', async () => {
  const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
  const { laboExhibit } = await import('../../../src/stations/osaka/station/laboExhibit.ts')
  const { exhibitSession } = await import('../../../src/core/exhibit.ts')
  const scene = new T.Scene(),
    move = umekitaLaboArt(scene)
  const session = exhibitSession(laboExhibit, new AbortController().signal)
  const photo = laboExhibit.options.findIndex((o) => o.id === 'photo')
  for (const d of lab.laboTerminals) {
    for (const u of [-0.55, -0.5, 0, 0.4, 0.5, 0.55])
      for (const v of [-0.55, -0.5, 0, 0.35, 0.5, 0.55]) {
        const p = point(d.entry.u + u, d.entry.v + v)
        if (w.walkY(p.x, -6, p.z, 0.345) !== -6 || laboExhibit.at(p) !== d.id) continue
        assert.ok(session.open(p, 0) && session.select(photo, 1))
        const aspect = 390 / 844,
          cue = session.frame(aspect)
        move(1, p, cue)
        scene.updateMatrixWorld(true)
        const objects = []
        scene.traverseVisible((o) => {
          if (o.isMesh && (!o.material.transparent || o.material.opacity > 0.5)) objects.push(o)
        })
        assert.equal(
          w.walkY(cue.eye.x, -6, cue.eye.z, 0.18),
          -6,
          d.id + ' lens must be on the gallery, not over the escalators',
        )
        const cam = new T.PerspectiveCamera(56, aspect, 0.065, 1350)
        cam.position.copy(cue.eye)
        cam.lookAt(cue.target.x, cue.target.y, cue.target.z)
        cam.updateMatrixWorld(true)
        for (const height of [1.65, 1.18, 0.66, 0.18]) {
          const head = new T.Vector3(p.x, p.y + height, p.z)
          const ray = new T.Raycaster(
            cam.position,
            head.clone().sub(cam.position).normalize(),
            0,
            cam.position.distanceTo(head) - 0.16,
          )
          assert.equal(ray.intersectObjects(objects, false).length, 0, 'occluded ' + [d.id, u, v, height])
          const screen = head.project(cam)
          assert.ok(
            Math.abs(screen.x) < 0.15 && Math.abs(screen.y) < 0.72,
            'portrait framing ' + [d.id, u, v, height],
          )
        }
        session.close()
      }
  }
})

test('Water ripples and seasonal shows run on the surfaces, including glass touch faces, and sleep out of range', async () => {
  const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { umekitaLaboArt } = await import('../../../src/stations/osaka/station/umekitaLaboArt.ts')
  const { laboExhibit } = await import('../../../src/stations/osaka/station/laboExhibit.ts')
  const scene = new T.Scene(),
    move = umekitaLaboArt(scene)
  const screens = []
  scene.traverse((o) => {
    if (o.material?.userData.labo) screens.push(o)
  })
  const layer = (kind) => screens.filter((m) => m.material.userData.labo === kind)
  const count = (kind) => layer(kind).reduce((n, m) => n + (m.count ?? 1), 0)
  assert.equal(count('wall'), 1)
  assert.equal(count('beam'), 10)
  assert.equal(count('panel'), 6)
  scene.updateMatrixWorld(true)
  const map = layer('wall')[0].material.map
  const lcd = layer('beam')[0].material.map
  const panel = layer('panel')[0].material.map
  const version = () => [map.version, lcd.version, panel.version]
  const start = version()
  move(50, w.start)
  assert.deepEqual(version(), start, 'outside the exhibit')
  move(50, point(10, 0))
  const distant = version()
  assert.ok(distant[0] > start[0], 'the gate has a direct line of sight, even on the first visit')
  move(50.01, point(10, 0))
  assert.deepEqual(version(), distant, 'a distant wall should not redraw every frame')
  const p = pin('umekitaSeasons')
  move(51, p)
  const arrived = version()
  move(51, p)
  assert.deepEqual(version(), arrived)
  assert.ok(arrived[0] > start[0])
  for (const d of lab.laboTerminals) {
    const q = point(d.entry.u, d.entry.v),
      r = point(d.u, d.v)
    const dir = new T.Vector3(r.x - q.x, 0, r.z - q.z).normalize()
    const hits = new T.Raycaster(new T.Vector3(q.x, -6 + d.height, q.z), dir, 0, 1.98).intersectObject(scene, true)
    assert.ok(hits[0]?.object.material.userData.glazing, d.id)
    assert.ok(hits.find((h) => !h.object.material.transparent)?.object.material.userData.labo === 'panel', d.id)
  }
  for (const opt of laboExhibit.options) {
    const last = version()
    move(52, p, { terminal: lab.laboTerminals[0].id, program: opt.id, since: 52 })
    assert.ok(
      version().every((v, i) => v > last[i]),
      opt.id,
    )
  }
  const active = version()
  move(52, p)
  assert.ok(
    version().every((v, i) => v > active[i]),
    'closing immediately restores the passive projection',
  )
})
