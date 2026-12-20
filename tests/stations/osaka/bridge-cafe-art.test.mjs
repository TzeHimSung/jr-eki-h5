import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Raycaster, Vector3 } from 'three'
import { localPoint } from '../../../src/core/world.ts'
import {
  express as room,
  expressDoor,
  expressSeats,
  expressStaff,
} from '../../../src/stations/osaka/station/jrStandsLayout.ts'
import { tracks, trackAt, trainState } from '../../../src/stations/osaka/rail/rail.ts'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const scene = new Scene()
const refresh = [station(scene), halls(scene), transport(scene)],
  signs = wayfinding(scene)
const cafe = scene.getObjectByName('DELI CAFE Express Osaka')
function at(u, v, h = 0) {
  const [x, z] = localPoint(room.x, room.z, room.yaw, u, v)
  return new Vector3(x, room.y + h, z)
}
function tick(p, time = 0) {
  for (const move of refresh) move(time, p)
  signs(p)
  scene.updateMatrixWorld()
}
function visible(root) {
  const meshes = []
  root.traverseVisible((o) => {
    if (o.isMesh && !o.material.transparent) meshes.push(o)
  })
  return meshes
}
const cast = (m, p, dir, len) =>
  new Raycaster(p, new Vector3(...dir).normalize(), 0, len).intersectObjects(m, false)
const child = (o, parent) => o === parent || (!!o.parent && child(o.parent, parent))

test('The illuminated cafe lettering, menu cases and automatic doors are readable from the gate side', () => {
  assert.ok(cafe)
  tick(at(expressDoor, 6.455))
  const front = visible(cafe)
  assert.ok(cafe.visible && words.has('DELI CAFE') && words.has('EXPRESS'))
  const hit = cast(front, at(expressDoor, 4, 3.183), [1, 0, 0], 4.35)[0]
  assert.ok(hit?.object.material.map?.isCanvasTexture)
  assert.ok(cast(front, at(expressDoor + 0.027, 3, 1), [1, 0, 0], 3.46).length)
  tick(at(expressDoor, 1))
  for (const u of [-0.85, 0, 0.85]) {
    for (const h of [0.2, 1, 1.5, 2]) {
      assert.equal(cast(visible(cafe), at(expressDoor + u, 1, h), [1, 0, 0], 2.7).length, 0)
    }
  }
  const cases = visible(cafe)
  for (const u of [-4.687, -3.432, 0.476, 1.609, 2.742, 3.875, 4.93]) {
    for (let j = -15; j <= 15; j++) {
      const x = u + j * 0.0315
      for (const h of [0.081, 0.69, 1.044, 1.321, 1.423]) {
        const poster = cast(cases, at(x, 1, h), [1, 0, 0], 1.282)[0]
        assert.ok(poster?.object.material.map?.isCanvasTexture, 'poster occluded at ' + [x, h])
      }
    }
  }
  tick({ x: -165, y: 0, z: -106 })
  assert.ok(!cafe.visible)
})

test('The window counter, table seats and barista positions fit inside the actual shop', () => {
  assert.ok(cafe)
  tick(at(0, -5))
  const mesh = visible(cafe)
  for (const f of expressSeats) {
    const top = cast(mesh, at(f.x, f.z + (f.window ? -0.322 : 0), 2), [0, -1, 0], 1.46)[0]
    assert.ok(top?.point.y > 12.665 && top.point.y < 13.11, JSON.stringify([f, top?.point]))
    for (const s of [-1, 1]) {
      const pos = at(f.x + s * (f.window ? 1.339 : 0.733), f.z + (f.window ? 0.362 : 0), 1.293)
      const chair = cast(mesh, pos, [0, -1, 0], 1.12)[0]
      assert.ok(chair?.point.y > 12.419 && chair.point.y < 12.85, JSON.stringify([f, s, chair?.point]))
    }
  }
  for (const { x, y, z } of expressStaff) {
    for (const dx of [-0.265, 0, 0.265])
      for (const dz of [-0.244, 0.244]) {
        assert.equal(cast(mesh, new Vector3(x + dx, y + 0.046, z + dz), [0, 1, 0], 1.882).length, 0)
      }
    assert.equal(cast(mesh, new Vector3(x, y + 1.683, z), [0, 0, 1], 1.626).length, 0)
    assert.ok(cast(mesh, new Vector3(x, y + 0.781, z), [0, 0, 1], 1.42).length)
  }
  assert.ok(mesh.length < 61)
})

test('Both platforms are visible through the east window and the view contains moving vehicles, not a painted train', () => {
  assert.ok(cafe)
  const eye = at(0, -11.62, 1.63)
  for (const n of [8, 9]) {
    const t = tracks.find((q) => q.number === n)
    for (const elapsed of [-7, 5]) {
      const time = t.firstDeparture + elapsed
      assert.equal(trainState(t, time).phase, elapsed < 0 ? 'stopped' : 'depart')
      tick(at(0, -11.62), time)
      const target = scene.getObjectByName('train-' + n)
      assert.ok(target?.visible)
      const mesh = visible(scene)
      let count = 0
      for (const offset of [53, 58, 64, 68, 73, 78, 82, 87, 93, 101]) {
        const p = trackAt(t, offset)
        const hit = cast(mesh, eye, [p.x - eye.x, p.y + 2.482 - eye.y, p.z - eye.z], 93)[0]
        if (hit && child(hit.object, target)) count++
      }
      assert.ok(count >= 5, 'track ' + n + ' at ' + time + ': ' + count + ' clear views')
    }
  }
})

test('Each cafe registers both sliding leaves with the camera and keeps the full lettering clear of mullions', () => {
  for (const [group, x, z] of [
    [cafe, room.x, room.z + expressDoor],
    [scene.getObjectByName('DELI CAFE Kitchen Osaka mido'), 129.57, -9],
  ]) {
    const leaves = group.children.filter((o) => Number.isFinite(o.userData.slideOpenX))
    assert.equal(leaves.length, 2)
    for (const [d, phase, dy = 0] of [
      [6.4, 'slideClosedX'],
      [0.4, 'slideOpenX'],
      [0.4, 'slideClosedX', 3],
    ]) {
      tick({ x: x - d, y: group.position.y + dy, z })
      for (const leaf of leaves) {
        assert.ok(Math.abs(leaf.position.x - leaf.userData[phase]) < 1e-6, phase)
        assert.ok(Math.abs(leaf.userData.slideClosedX - leaf.userData.slideOpenX) > 1.19)
      }
    }
  }
  tick(at(expressDoor, 5.51))
  const mesh = visible(cafe)
  for (let i = -200; i <= 200; i++) {
    const first = cast(mesh, at(expressDoor + i * 0.01, 1.16, 3.183), [1, 0, 0], 1.336)[0]
    assert.ok(first?.object.material.map?.isCanvasTexture, 'fascia occluded at ' + i)
  }
})

test('The rail window keeps the overhead spot reflections out of the central view', () => {
  tick(at(0, -11.52))
  const hit = new Raycaster(at(0, -11.52, 1.62), new Vector3(1, 0, 0), 0, 1.27).intersectObject(cafe)[0]
  assert.ok(hit?.object.material.transparent)
  const m = hit.object.material
  assert.ok(m.opacity > 0 && m.opacity < 0.045 && m.metalness <= 0.05 && m.roughness > 0.32, [
    m.opacity,
    m.metalness,
    m.roughness,
  ])
})
