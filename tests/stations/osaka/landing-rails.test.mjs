import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { Scene, Raycaster, Vector3 } from 'three'
import * as w from '../../../src/stations/osaka/world.ts'
import { rampPoint } from '../../../src/core/world.ts'
import { transfers } from '../../../src/stations/osaka/districts/underground/transferLayout.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const data = JSON.parse(readFileSync('public/stations/osaka/street.json', 'utf8'))
const { stationExits, entranceNumber } = await import('../../../src/stations/osaka/station/landingRails.ts')
const scene = new Scene()
const tick = stationExits(scene, data)
scene.updateMatrixWorld(true)

test('The public exit plates use the mapped street numbers and leave private stairs unnumbered', () => {
  const plates = w.ramps.map((r) => entranceNumber(data, r)).filter(Boolean)
  for (const ref of [
    '5-38',
    'M-9',
    'M-10',
    'M-13',
    'M-14',
    '11-23',
    'D-51',
    'E-13',
    '6-31',
    '6-57',
    'D-22',
  ]) {
    assert.ok(plates.includes(ref), ref)
    assert.ok(scene.getObjectByName('Street exit ' + ref))
  }
  assert.ok(!plates.includes('H-80') && !plates.includes('H-82'))
  const inside = w.ramps.find((r) => r.from.y === -6 && r.to.x === 114)
  assert.equal(entranceNumber(data, inside), undefined)
  tick({ x: 473, y: 0, z: 311 })
  assert.ok(scene.getObjectByName('Street exit M-10').visible)
  tick(w.start)
  assert.ok(!scene.getObjectByName('Street exit M-10').visible)
})

test('Open landing edges have a protective upper rail, without running that rail across the steps', () => {
  const ray = (a, b, h) => {
    const dir = new Vector3(b.x - a.x, b.y - a.y, b.z - a.z)
    const len = dir.length()
    return new Raycaster(new Vector3(a.x, a.y + h, a.z), dir.normalize(), 0, len).intersectObject(scene)[0]
  }
  let hanshinEdges = 0,
    marketEdges = 0
  for (const r of w.ramps) {
    for (const scale of r.moving ? [-0.75, 0, 0.75] : [0]) {
      const a = rampPoint(r, 0, r.w * scale),
        b = rampPoint(r, r.length, r.w * scale)
      for (const h of [0.61, 1.55, 1.88]) assert.ok(!ray(a, b, h), JSON.stringify([r.from, scale, h]))
    }
    if (r.from.y !== -12 || r.to.y !== -6 || r.from.x < 0) continue
    for (const d of [-1, 1]) {
      const a = rampPoint(r, r.length / 2, d * (r.w + 1.21))
      const b = rampPoint(r, r.length / 2, d * (r.w - 0.4))
      a.y = b.y = r.to.y
      if (transfers.ramps.includes(r)) {
        assert.equal(w.walkY(a.x, a.y, a.z), a.y)
        hanshinEdges++
      } else {
        // The far side of the diagonal B2 well is against the outer wall.
        if (w.walkY(a.x, a.y, a.z) !== a.y) continue
        marketEdges++
      }
      assert.ok(ray(a, b, 0.81), JSON.stringify(a))
    }
  }
  assert.equal(hanshinEdges, 4)
  assert.ok(marketEdges >= 5)
})

test('Side rails span the mid-floor drop between stacked escalators without a transverse barrier', async () => {
  const { foodPlan } = await import('../../../src/stations/osaka/districts/east/depachikaLayout.ts')
  for (const r of foodPlan.ramps.filter((r) => r.from.y === -6)) {
    for (const dir of [-1, 1]) {
      const a = rampPoint(r, r.length / 2, dir * (r.w + 1)),
        b = rampPoint(r, r.length / 2, dir * (r.w - 0.5))
      if (w.walkY(a.x, 0, a.z) !== 0) continue
      const v = new Vector3(b.x - a.x, 0, b.z - a.z).normalize()
      const ray = new Raycaster(new Vector3(a.x, 0.81, a.z), v, 0, 1.5)
      assert.ok(ray.intersectObject(scene).length, JSON.stringify(a))
    }
  }
})

test('Multi-part underground exit numbers fit a dedicated column in the station sign', async () => {
  const { board } = await import('../../../src/core/art.ts')
  const cells = [],
    words = []
  const canvas = new Proxy(
    {
      fillRect: (...args) => cells.push(args),
      fillText: (...args) => words.push(args),
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  )
  const old = globalThis.document
  try {
    globalThis.document = { createElement: () => ({ getContext: () => canvas }) }
    board('北新地駅　東口', 'Kitashinchi East', '#202122', '#ffffff', '#ffee22', '11-21')
    const [, x, , width] = words.find(([s]) => s === '11-21')
    const slot = cells[1][2]
    assert.ok(slot >= 254 && width <= slot - 12)
    assert.ok(x >= width / 2 && x + width / 2 <= slot)
    for (const [, x, , w] of words.slice(1)) assert.ok(x > slot && x + w < 1024)
  } finally {
    globalThis.document = old
  }
})
