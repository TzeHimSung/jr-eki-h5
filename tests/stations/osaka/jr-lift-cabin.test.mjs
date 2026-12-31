import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { cabinLayer } from '../../../src/core/lift.ts'

// Keep the lettering with its own canvas: reading a placard isn't evidence
// that the animated in-car display is visible from either direction.
globalThis.document = {
  createElement() {
    const ink = [],
      colors = new Map()
    const ctx = new Proxy(
      {
        fillText(s) {
          ink.push(s)
          colors.set(s, this.fillStyle)
        },
        clearRect() {
          ink.length = 0
          colors.clear()
        },
      },
      { get: (o, key) => o[key] ?? (() => ctx) },
    )
    return { ink, colors, getContext: () => ctx }
  },
}
const { jrLiftCabin } = await import('../../../src/stations/osaka/lifts/jrLiftCabin.ts')
const sides = [-1, 1],
  direct = ['1F', '2F']
function car() {
  const { group, set } = jrLiftCabin()
  function update(side, gap, floor = '1F', destination = '2F', motion = 0, stops = direct) {
    set(side, gap, floor, destination, motion, stops)
    group.updateMatrixWorld(true)
  }
  function cast(x, y, z, dx, dy, dz) {
    const ray = new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz).normalize())
    ray.layers.set(cabinLayer)
    return ray.intersectObject(group)
  }
  const face = (side, x, y) => cast(x, y, 0, 0, 0, side)[0]
  const maps = new Set()
  group.traverse((o) => {
    if (o.material?.map) maps.add(o.material.map)
  })
  update(1, 0)
  return { group, update, cast, face, maps }
}

test('The closed JR car seals the travelling camera on the cabin layer, including jambs and returns', () => {
  const { group, cast } = car()
  assert.equal(group.name, 'JR platform cabin')
  group.traverse((o) => assert.equal(o.layers.mask, 1 << cabinLayer))
  for (const x of [0, -0.565, 0.565, -1.16, 1.16])
    for (const y of [0.015, 0.08, 1.55, 2.19, 2.41])
      for (const z of [-1.37, 0, 1.37]) {
        if (!x && !z && y === 1.55) continue
        const opaque = cast(0, 1.55, 0, x, y - 1.55, z).some(
          ({ object: { material: m } }) => !m.transparent && !m.alphaTest && m.opacity === 1,
        )
        assert.ok(opaque, 'unsealed ray ' + [x, y, z])
      }
  assert.ok(!cast(0, 1.55, 0, 0, 1, 0).some((h) => h.distance < 0.8))
})

test('Only the selected JR end parts from its centre; swapping ends reseals the previous opening', () => {
  const { group, update, face } = car()
  const material = face(1, 0.29, 1.55).object.material
  assert.ok(material.map && !material.transparent)
  for (const side of sides) {
    for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
      update(side, fraction)
      const box = new Box3().setFromObject(group)
      assert.ok(box.min.x >= -1.21 && box.max.x <= 1.21)
      assert.ok(box.min.z >= -1.411 && box.max.z <= 1.411)
      assert.ok(box.min.y > -0.001 && box.max.y <= 2.51)
      for (const d of sides) {
        for (const h of [0.081, 1.55, 2.146, 2.18]) {
          for (const x of [0, d * 0.514]) {
            assert.equal(face(-side, x, h).object.material, material)
            if (fraction === 1) assert.ok(!face(side, x, h))
          }
          const edge = 0.565 * fraction
          if (fraction > 0) assert.ok(!face(side, d * (edge - 0.003), h))
          if (fraction < 1) assert.equal(face(side, d * (edge + 0.003), h).object.material, material)
        }
      }
    }
  }
})

test('The closed centre seals still meet after the owner translates and rotates the shared car', () => {
  const { group, update, cast } = car()
  group.position.set(78.9, 4.55, -24.2)
  group.rotation.y = -0.789
  update(-1, 0, 'M2', '2F', 1, ['M2', '2F'])
  const eye = new Vector3(0, 1.55, 0).applyMatrix4(group.matrixWorld)
  for (const side of sides) {
    const dir = new Vector3(0, 0, side).transformDirection(group.matrixWorld)
    const [centre] = cast(...eye.toArray(), ...dir.toArray())
    assert.ok(centre && centre.distance < 1.41, 'light leak through the centre seal')
  }
})

test('Through-car mirrors and returned rails stay on the fixed panels, clear of either exit', () => {
  const { update, face, cast } = car()
  for (const side of sides) {
    update(side, 1)
    const mirror = face(side, side * 0.86, 1.5)
    assert.ok(mirror.object.material.metalness >= 0.8 && mirror.object.material.roughness < 0.2)
    assert.ok(face(side, side * 0.86, 1.8).distance < mirror.distance - 0.005, 'tilted safety glass')
    const rail = face(side, side * 0.86, 0.85)
    assert.ok(rail.distance < mirror.distance)
    for (const h of [rail, cast(0, 0.85, 0, side, 0, 0)[0]]) {
      assert.equal(h.object.geometry.parameters.radialSegments, 16)
    }
    for (const x of [-0.56, 0, 0.56]) assert.ok(!face(side, x, 0.85))
  }
})

test('Both headers show the current stop and both low control panels offer only served floors', () => {
  const { update, face, cast, maps } = car()
  const display = (side) => cast(0, 1.55, 0, 0, 0.75, side * 1.24)[0].object.material.map
  const buttons = (side) => cast(0, 1.06, side * 0.18, side, 0, 0)[0].object.material.map
  const idle = buttons(1).image.colors.get('1F')
  assert.ok(idle)
  assert.equal(display(1), display(-1))
  assert.equal(buttons(1), buttons(-1))
  for (const [floor, destination, motion, stops] of [
    ['1F', '2F', 1, direct],
    ['2F', '2F', 1, direct],
    ['2F', '2F', 0, direct],
    ['M2', '2F', 1, ['1F', 'M2', '2F']],
    ['2F', 'M2', -1, ['M2', '2F']],
    ['M2', 'M2', 0, ['M2', '2F']],
    ['1F', 'M2', 1, ['1F', 'M2', '2F']],
    ['2F', '1F', -1, direct],
    ['3F', '2F', -1, ['2F', '3F']],
    ['B1', 'B2', -1, ['B2', 'B1']],
    ['B2', 'B2', 0, ['B2', 'B1']],
  ]) {
    update(1, 0, floor, destination, motion, stops)
    for (const side of sides) {
      assert.ok(display(side).image.ink.includes(floor))
      assert.equal(face(side, -side * 0.86, 1.753).object.material.map, display(side), 'upright readout')
      assert.equal(cast(0, 1.2, side * 0.18, side, 0, 0)[0].object.material.map, display(side), 'low readout')
      assert.equal(face(side, -side * 0.86, 1.299).object.material.map, buttons(side), 'upright keys')
      assert.deepEqual(
        buttons(side).image.ink.filter((s) => ['1F', '2F', 'M2', '3F', 'B1', 'B2'].includes(s)),
        stops,
      )
      for (const s of stops) {
        const lit = buttons(side).image.colors.get(s) !== idle
        assert.equal(lit, s === destination && (!!motion || floor !== destination), 'selection: ' + s)
      }
      assert.ok(cast(0, 0.85, 0, side, 0, 0)[0].distance < 1.09, 'handrail')
    }
    const versions = Array.from(maps, (m) => m.version)
    update(1, motion ? 0 : 0.5, floor, destination, motion, [...stops])
    assert.deepEqual(
      Array.from(maps, (m) => m.version),
      versions,
      'no uploads on unchanged readings',
    )
  }
  const version = display(1).version
  update(1, 0, '2F', '1F', 0)
  assert.ok(display(1).version > version, 'direction clears before the car opens')
  const words = Array.from(maps).flatMap((m) => m.image.ink)
  for (const s of ['開', '閉', '非常', '大阪駅']) assert.ok(words.includes(s), s)
  for (const s of words) assert.doesNotMatch(s, /^[K-P]$|号機/)
})

test('The two linings share a finish independent from station concrete within a single car budget', () => {
  const { group, cast, maps } = car()
  const lining = (side) => cast(0, 1.55, 0, side, 0, 0)[0].object.material.map
  assert.ok(lining(1))
  assert.equal(lining(-1), lining(1))
  let meshes = 0,
    triangles = 0
  group.traverse((o) => {
    if (!o.isMesh) return
    meshes++
    triangles += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * o.count
  })
  const pixels = Array.from(maps).reduce((n, m) => n + m.image.width * m.image.height, 0)
  assert.ok(
    meshes <= 24 && triangles <= 8000 && pixels <= 3600000,
    JSON.stringify({ meshes, triangles, pixels }),
  )
})
