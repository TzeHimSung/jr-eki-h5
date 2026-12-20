import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { rampPoint, beltCenter, localPoint } from '../../../src/core/world.ts'
import * as l from '../../../src/stations/osaka/districts/east/linksLayout.ts'
import osm from '../../../public/stations/osaka/street.json' with { type: 'json' }
const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { linksDistrict } = await import('../../../src/stations/osaka/districts/east/links.ts')
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const scene = new T.Scene(),
  tick = linksDistrict(scene),
  rail = stationExits(scene, osm)
function see(p, time = 0) {
  tick(time, p)
  rail(p)
  scene.updateMatrixWorld(true)
}
function ray(g, q, d, far, glass = false) {
  const meshes = []
  g.traverseVisible((o) => {
    if (o.isMesh && (glass || !o.material.transparent)) meshes.push(o)
  })
  return new T.Raycaster(new T.Vector3(...q), new T.Vector3(...d).normalize(), 0, far).intersectObjects(
    meshes,
    false,
  )[0]
}
const eye = (u, y, v, s = l.visionSite) => {
  const [x, z] = l.linksPlan.at(s).point(u, v)
  return [x, y, z]
}
const dir = (u, y, v, s = l.visionSite) => {
  const [x, z] = localPoint(0, 0, s.yaw, u, v)
  return [x, y, z]
}
test('The public signs at the two M16 north exits show passenger numbers, not street asset IDs', () => {
  see(l.exitFour.from)
  for (const label of ['3-2', '3-4']) assert.ok(!words.has(label), label)
  for (const word of [
    'M16',
    '4',
    '5',
    '御堂筋線　梅田駅',
    'ヨドバシカメラ',
    'Eat & Walk',
    'オイシイもの横丁',
  ])
    assert.ok(words.has(word), word)
  const five = ray(scene, eye(-4.153, -3.03, 29.67), dir(0, 0, -1), 1.998)
  assert.ok(five?.object.material.map?.isCanvasTexture, JSON.stringify(five?.point))
  for (const r of [l.exitFour]) {
    const a = rampPoint(r, -2.25)
    const s = ray(scene, [a.x, -3.03, a.z], [r.dx, 0, r.dz], 2.52)
    assert.ok(s?.object.material.map?.isCanvasTexture, JSON.stringify(s?.point))
  }
})
test('The landing, curve, circular column and seven 75-inch panels use separate projection layouts', () => {
  see(l.exitFive.from)
  const screens = scene.getObjectByName('LINKS Vision')
  const media = ['1F LINKS Vision', 'B1 LINKS curved entrance', 'B1 LINKS column', 'B1 portrait'].map((s) =>
    screens.getObjectByName(s),
  )
  assert.equal(new Set(media.map((m) => m.material.map)).size, 4)
  const [top, curve, disk, panel] = media
  const ratios = [11 / 3, 9.36 / 2.64, 6 / 3.06, 0.9603 / 1.6824]
  for (const [i, m] of media.entries()) {
    const { width, height } = m.material.map.image
    assert.ok(Math.abs(width / height - ratios[i]) < 0.01 * ratios[i])
  }
  assert.equal(screens.children.filter((m) => m.material === panel.material).length, 7)
  assert.ok(
    Math.abs(curve.geometry.parameters.thetaLength * curve.geometry.parameters.radiusTop - 9.36) < 0.001,
  )
  assert.ok(Math.abs(disk.geometry.parameters.radiusTop * Math.PI * 2 - 6) < 0.001)
  const [x, , z] = eye(0, 0, 0, l.curveSite)
  const hit = ray(screens, eye(0, -4.52, 2.175, l.curveSite), dir(0, 0, -1, l.curveSite), 2.59)
  assert.equal(hit?.object.name, curve.name)
  assert.ok(Math.hypot(hit.point.x - x, hit.point.z - z) < 0.04)
  for (const u of [-3.45, 0, 2.8]) {
    const hit = ray(scene, eye(u, -4.41, 0.635), dir(0, 8.37, -15.024), 18)
    assert.equal(hit?.object.name, top.name, JSON.stringify([u, hit?.point]))
  }
})
test('The east atrium contains an actual open well, a glass shaft by the fixed steps and a lit ceiling past the landing', () => {
  see(l.exitFive.to)
  const { u, v } = l.glassCore
  for (const y of [-4.53, -1.25, 1.53, 3.8]) {
    const a = eye(u - 1.31, y, v)
    const h = ray(scene, a, dir(1, 0, 0), 1.01, true)
    assert.ok(h, JSON.stringify([a, y]))
  }
  for (const x of [-3.27, -1.56, 1.96]) {
    const h = ray(scene, eye(x, 1.63, -16.61), [0, 1, 0], 3.98)
    assert.ok(h?.point.y > 4.13 && h.point.y < 5.57)
  }
})
test('A continuous liner reaches the B1 ceiling at the two sides and foot of 4', () => {
  see(l.exitFour.from)
  for (const x of [-1, 1])
    for (const z of [-0.57, -2.733, -6.801, -9.433]) {
      const h = ray(scene, eye(0, -2.37, z, l.fourHead), dir(x, 0, 0, l.fourHead), 1.972)
      assert.ok(h && h.distance > 1.55, JSON.stringify([x, z, h?.point]))
    }
  const end = ray(scene, eye(0, -2.37, -8.407, l.fourHead), dir(0, 0, -1, l.fourHead), 1.493)
  assert.ok(end)
})
test('Neither store furniture nor direction signs interrupt the trips on foot and by belt', () => {
  for (const r of [l.exitFour, l.exitFive, l.visionBelts]) {
    see(r.from)
    for (const u of r.moving ? [beltCenter(r, -1), beltCenter(r, 1)] : [-0.66 * r.w, 0, 0.66 * r.w])
      for (const h of [0.32, 1.4, 1.98]) {
        const q = (t) => {
          const p = rampPoint(r, t, u)
          return [p.x, Math.max(-6, Math.min(0, p.y)) + h, p.z]
        }
        for (const [a, b] of [
          [-1.45, 0],
          [0, r.length],
          [r.length, r.length + 1.45],
        ]) {
          const f = q(a),
            d = q(b).map((v, i) => v - f[i])
          const hit = ray(scene, f, d, Math.hypot(...d), true)
          assert.ok(!hit, JSON.stringify([r.from, u, h, hit?.point, hit?.object.parent.name]))
        }
      }
  }
})

test('Facing the paired belts from the public apron, the exit board never covers the illuminated centre of the atrium', () => {
  see(l.exitFive.from)
  for (const u of [-1.59, 0.68, 2.681]) {
    const hit = ray(scene, eye(u, -4.44, 3.243), dir(0, 8.43, -17.633), 21)
    assert.equal(hit?.object.name, '1F LINKS Vision', JSON.stringify([u, hit?.point]))
  }
  for (const u of [-4.781, 4.859]) {
    for (const h of [0.28, 0.685, 1.036]) {
      const hit = ray(scene, eye(u, h, -14.817), dir(0, 0, 1), 1.488, true)
      assert.ok(hit, JSON.stringify([u, h]))
    }
  }
})
test('The M16 walk continues under the metal ceiling past the advertising column to the warning tiles', () => {
  see(l.exitFive.from)
  for (const [u, v] of [
    [-4.153, 23.331],
    [-4.153, 15.73],
    [-4.153, 7.728],
    [0.113, 4.215],
    [1.987, 0.132],
  ]) {
    const pad = ray(scene, eye(u, -5.827, v), [0, -1, 0], 0.171)
    assert.ok(pad?.point.y >= -5.978, JSON.stringify([u, v, pad?.point]))
  }
  for (const [u, v] of [
    [-5.6, 21.47],
    [-4.291, 12.8],
    [-3.146, 3.36],
  ]) {
    const ceiling = ray(scene, eye(u, -4.612, v), [0, 1, 0], 3.04)
    assert.ok(ceiling?.point.y >= -2.74 && ceiling.point.y < -1.69, JSON.stringify([u, v, ceiling?.point]))
  }
})
