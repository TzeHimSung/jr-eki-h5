import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { d23, d24, d27, newEra } from '../../../src/stations/osaka/districts/underground/diamorNorthLayout.ts'
import data from '../../../public/stations/osaka/street.json' with { type: 'json' }
const ink = new Set()
const ctx = new Proxy({ fillText: (s) => ink.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { arcades } = await import('../../../src/stations/osaka/districts/underground/underground.ts')
const { stationExits, entranceNumber } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
const { westDistrict } = await import('../../../src/stations/osaka/districts/west/west.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const scene = new T.Scene()
const views = [arcades(scene), transport(scene), westDistrict(scene)]
const signs = [wayfinding(scene), stationExits(scene, data)]
delete globalThis.document
const store = scene.getObjectByName('New Era Umeda South')
const hall = scene.getObjectByName('Diamor north passage')
const street = scene.getObjectByName('Diamor north pavement')
function visit(p) {
  for (const f of views) f(0, p)
  for (const f of signs) f(p)
  scene.updateMatrixWorld(true)
}
const pt = (x, y, z) => new T.Vector3(x, y, z)
const at = (u, h, v) => {
  const [x, z] = localPoint(newEra.x, newEra.z, newEra.yaw, u, v)
  return pt(x, h - 6, z)
}
function ray(a, b, g = scene, glass = true) {
  const meshes = []
  g.traverseVisible((m) => {
    if (m.isMesh && (glass || !m.material.transparent)) meshes.push(m)
  })
  const dir = b.clone().sub(a)
  return new T.Raycaster(a, dir.clone().normalize(), 0, dir.length()).intersectObjects(meshes, false)[0]
}
test('the three covered exits keep the correct street and basement numbers, air space and rising sightlines', () => {
  for (const [ref, r] of [
    ['D-23', d23],
    ['D-24', d24],
    ['D-27', d27],
  ]) {
    assert.equal(entranceNumber(data, r), ref)
    const head = scene.getObjectByName('Street exit ' + ref)
    assert.ok(head && ink.has(ref))
    const q = (v, u, h, floor) => {
      const p = rampPoint(r, v, u)
      return pt(p.x, (floor ?? p.y) + h, p.z)
    }
    visit(r.to)
    for (const s of [0.251, 0.531, 0.779]) {
      const roof = ray(q(s * r.length, 0, 2.087, 0), q(s * r.length, 0, 3.652, 0), head)
      assert.ok(roof, ref + ' roof')
    }
    if (r !== d27) {
      assert.ok(
        ray(q(r.length + 1.315, 0, 2.211, 0), q(r.length + 1.315, 0, 3.661, 0), head),
        'projecting roof ' + ref,
      )
    }
    visit(q(0.5 * r.length, 0, 0))
    for (const k of [-0.82, 0, 0.82])
      for (const h of [0.288, 1.291, 1.808, 2.088]) {
        const hit = ray(q(0, k, h), q(r.length, k, h))
        assert.ok(!hit, JSON.stringify([ref, k, h, hit?.point]))
      }
  }
})
test('the actual northern path has a lit flat ceiling, SMBC, green pavement strips and clear passage between the leases', () => {
  visit(pt(-3, -6, 222))
  assert.ok(hall?.visible && !street?.visible)
  assert.ok(
    !scene.getObjectByName('Diamor Galleria')?.visible,
    'the vaulted roof belongs to Fashionable Street',
  )
  for (const s of [
    '三井住友銀行',
    'SMBC',
    'ATM',
    'ディアモール大阪',
    '阪神 大阪梅田駅',
    'JR 大阪駅',
    '円形広場',
  ])
    assert.ok(ink.has(s), s)
  for (const x of [-8.36, -4.03, 0.49]) {
    for (const z of [190.9, 198.994, 205.214, 211.148, 222.657, 230.93]) {
      const slab = ray(pt(x, -3.49, z), pt(x, -1.57, z), hall)
      assert.ok(slab, 'ceiling ' + [x, z])
    }
    for (const y of [-5.669, -4.417, -3.947]) {
      const hit = ray(pt(x, y, 193.1), pt(x, y, 239.031))
      assert.ok(!hit, JSON.stringify([x, y, hit?.point]))
    }
  }
  // Beyond the shop doors pedestrians pass on either side of the
  // northern column in the six-pillar ring.
  for (const x of [-8.36, -5.33, -2.31, 0.49]) {
    for (const y of [-5.669, -4.417, -3.947]) assert.ok(!ray(pt(x, y, 238.877), pt(x, y, 244.545)))
  }
  assert.ok(ray(pt(-4.03, -4.417, 238.877), pt(-4.03, -4.417, 241.616)))
  const bank = ray(pt(-1.241, -4.553, 213.983), pt(4.778, -4.553, 213.983), hall)
  assert.ok(bank)
  for (const z of [196, 201, 205]) {
    const strip = ray(pt(-7.638, -5.21, z), pt(-7.638, -6, z), hall)
    assert.ok(strip && strip.point.y > -5.993)
  }
})
test('the illuminated cap shop has two physical openings flanking the sign column and both islands can be inspected', () => {
  visit(at(0, 0, 3.14))
  assert.ok(store?.visible)
  assert.ok(ink.has('NEW ERA') && ink.has('UMEDA SOUTH'))
  for (const u of [-4.775, -4.148, 4.273, 4.71]) {
    for (const h of [0.161, 1.61, 2.113]) {
      const hit = ray(at(u, h, 0.76), at(u, h, -3.814))
      assert.ok(!hit, JSON.stringify([u, h, hit?.point]))
    }
  }
  for (const z of [-1.122, -3.875])
    for (const y of [0.35, 1.671, 2.062]) {
      const hit = ray(at(-5.31, y, z), at(5.31, y, z))
      assert.ok(!hit, JSON.stringify([z, y, hit?.point]))
    }
  for (const [u, v] of [
    [-2.075, -2.43],
    [2.346, -2.472],
  ]) {
    const top = ray(at(u, 2.105, v), at(u, 0.022, v), store)
    assert.ok(top && top.point.y > -5.36)
  }
  for (const u of [-4.441, -1.885, 0.552, 2.025]) {
    const wall = ray(at(u, 1.225, -4.145), at(u, 1.225, -6.046), store)
    assert.ok(wall && wall.point.x < -15.4)
  }
  assert.ok(ray(at(0, 1.52, 1.28), at(0, 1.52, -0.232), store))
  visit(pt(127, -6, 133))
  assert.ok(!store.visible)
})
test('the west approach stays on paving behind the twin canopies and lights while the central street stays open', () => {
  visit(pt(-15.457, 0, 221.12))
  assert.ok(street?.visible && !hall.visible && !store.visible)
  for (const x of [-15.551, 1.289, 7.813]) {
    for (const y of [0.256, 1.672, 2.056]) {
      const hit = ray(pt(x, y, 197.19), pt(x, y, 234.978))
      assert.ok(!hit, JSON.stringify(hit?.point))
    }
    for (const z of [201.251, 211.271, 222.811, 230.251])
      assert.ok(ray(pt(x, 0.245, z), pt(x, 0.001, z), street), 'paving ' + [x, z])
  }
  assert.ok(!ray(pt(-6, 0.422, 198), pt(-6, 0.422, 236)))
})

test('the two projecting blades do not mask the entrance lettering and are secured to the portal', () => {
  visit(at(0, 0, 3))
  for (const u of [-4.049, 3.199]) {
    for (const d of [-0.906, -0.415, -0.079, 0.27, 0.827]) {
      const hit = ray(at(u + d, 3.437, 3.651), at(u + d, 3.437, -0.772), store)
      assert.ok(hit?.object.material.map?.isCanvasTexture, JSON.stringify([u, d, hit?.point]))
    }
  }
})
test('the tiled fields are flat and level instead of two raised overlapping rows', () => {
  visit(pt(-4, -6, 221))
  const tops = []
  for (const z of [218.479, 222.418, 231.738]) {
    for (let x = -9.81; x < -6.981; x += 0.093) {
      const hit = ray(pt(x, -5.58, z), pt(x, -6, z), hall)
      tops.push(hit?.point.y)
    }
  }
  assert.ok(tops.every(Number.isFinite) && Math.max(...tops) - Math.min(...tops) < 0.002)
})

test('the northern tactile route has white edges and a single green stripe to its west', () => {
  visit(pt(-4, -6, 201))
  const colour = (x) => {
    const hit = ray(pt(x, -5.891, 201.124), pt(x, -6, 201.124), hall)
    const c = new T.Color()
    hit.object.getColorAt(hit.instanceId, c)
    return c
  }
  assert.equal(colour(-7.635).getHex(), 0x2b5449)
  assert.notEqual(colour(-0.432).getHex(), 0x2b5449)
  for (const k of [-1, 1]) {
    const edge = ray(pt(-2.759 + k * 0.203, -5.89, 201.124), pt(-2.759 + k * 0.203, -6, 201.124), hall)
    assert.ok(edge && edge.point.y > -5.984 && !edge.object.material.map)
  }
})

test('the inner returns close both stair cheeks rather than exposing the stringer behind the corner', () => {
  visit(pt(-4, -6, 201.5))
  for (const [x, z] of [
    [-10.44, 203.2],
    [2.48, 203.55],
  ]) {
    for (const h of [-5.447, -4.4, -3.664]) {
      assert.equal(hall.visible, true)
      const stop = ray(pt(x, h, 201.5), pt(x, h, z + 0.218), hall)
      assert.ok(stop && Math.abs(stop.point.z - z) < 0.177, 'missing inside jamb ' + [x, h, z])
      const edge = x < 0 ? -10.159 : 2.157
      const side = ray(pt(-4, h, z + 0.083), pt(edge, h, z + 0.083), hall)
      assert.ok(side, 'missing short longitudinal return ' + [x, h])
    }
  }
})
