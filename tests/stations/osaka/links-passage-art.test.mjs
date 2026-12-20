import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { localPoint } from '../../../src/core/world.ts'
import { aDeck, linksC, cPiers, cWindows, shopLine, linksEdges } from '../../../src/stations/osaka/districts/east/linksLayout.ts'
const words = new Set()
const textRuns = []
const ctx = new Proxy(
  {
    fillText: (s) => {
      words.add(s)
      textRuns.push(s)
    },
  },
  { get: (o, k) => o[k] ?? (() => ctx) },
)
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { linksDistrict } = await import('../../../src/stations/osaka/districts/east/links.ts')
const scene = new T.Scene(),
  update = linksDistrict(scene)
function tick(x, y, z, time = 0) {
  update(time, { x, y, z })
  scene.updateMatrixWorld(true)
}
const C = (u, y, v) => {
  const [x, z] = localPoint(linksC.x, linksC.z, linksC.yaw, u, v)
  return [x, y, z]
}
function cast(root, p, dir, len = 4, glass = false) {
  const meshes = []
  root.traverseVisible((o) => {
    if (o.isMesh && (glass || !o.material.transparent)) meshes.push(o)
  })
  return new T.Raycaster(new T.Vector3(...p), new T.Vector3(...dir).normalize(), 0, len).intersectObjects(
    meshes,
    false,
  )[0]
}
function along(dx, dz) {
  const [x, z] = localPoint(0, 0, linksC.yaw, dx, dz)
  return [x, 0, z]
}
test('The 2F A-deck landing has a landscape screen, two independent directions and an uninterrupted clear crosswalk', () => {
  tick(143, 6, -115)
  const panel = scene.getObjectByName('A-deck Vision')
  assert.ok(panel)
  assert.equal(panel.geometry.parameters.width, 4.5)
  assert.equal(panel.geometry.parameters.height, 2.5)
  for (const a of [-2.206, -1, 0, 1, 2.206])
    for (const y of [0.24, 1.39, 2.58]) {
      const hit = cast(scene, [aDeck.x + a, 6 + y, -115.41], [0, 0, -1], 4.6)
      assert.equal(hit?.object.name, panel.name)
      assert.ok(hit.point.z < -118.92 && hit.point.z > -119.29)
    }
  assert.ok(words.has('西入口') && words.has('東入口'))
  for (const d of [-1, 1]) {
    const sign = cast(scene, [143 + d * 3.78, 7.88, -116.88], [0, 0, -1])
    assert.ok(sign?.object.material.map?.isCanvasTexture)
  }
  for (const y of [6.44, 7.62, 8.06]) {
    const h = cast(scene, [122, y, -116.89], [1, 0, 0], 44, true)
    assert.ok(!h, JSON.stringify(h?.point))
  }
})
test('Each of the 39 column faces has two 49-inch portrait panels, visible from the path and divided by a real seam', () => {
  for (const y of [0, 6]) {
    tick(...C(35, y, 3.4))
    const room = scene.getObjectByName('C passage ' + y)
    assert.ok(room?.visible)
    const displays = new Set()
    for (const { u, v, sides } of cPiers.filter((q) => q.y === y))
      for (const dir of sides) {
        const from = (h) => C(u + dir * 2.48, y + h, v)
        const hit = (h, off = 0) => cast(room, C(u + dir * 2.48, y + h, v + off), along(-dir, 0), 2.39)
        for (const h of [0.644, 1.577, 1.92, 2.686]) {
          for (const off of [-0.297, 0.297]) {
            const s = hit(h, off)
            assert.equal(
              s?.object.material.name,
              'C passage signage',
              JSON.stringify([from(h), off, s?.point]),
            )
            assert.ok(s.distance > 1.52 && s.distance < 1.81)
            displays.add(s.object)
          }
          assert.notEqual(hit(h, 0.311)?.object.material.name, 'C passage signage')
        }
        const bar = hit(1.665)
        assert.ok(bar && !bar.object.material.map)
      }
    assert.equal(displays.size, 1)
    assert.equal([...displays][0].count, y === 0 ? 16 : 23)
  }
})
test('The screens change on 15-second boundaries, go dark at midnight and do not upload duplicate stills', () => {
  for (const [p, material] of [
    [[143, 6, -116], 'A-deck programme'],
    [C(24, 0, 3.3), 'C passage signage'],
  ]) {
    tick(...p)
    let target
    scene.traverseVisible((o) => {
      if (o.material?.name === material) target = o
    })
    assert.ok(target)
    const map = target.material.map
    const version = map.version
    tick(...p, 14.999)
    assert.equal(map.version, version)
    tick(...p, 15)
    assert.equal(map.version, version + 1)
    tick(...p, 6 * 3600)
    assert.equal(target.material.color.getHex(), 0)
    tick(...p, 13 * 3600)
    assert.notEqual(target.material.color.getHex(), 0)
  }
  tick(-191, -6, -67)
  for (const name of ['C passage 0', 'C passage 6', 'A-deck landing'])
    assert.equal(scene.getObjectByName(name).visible, false)
})
test('Shop windows, signs, warm light wells and the two western services face people on the C passage', () => {
  for (const y of [0, 6]) {
    tick(...C(35, y, 3.6))
    const room = scene.getObjectByName('C passage ' + y)
    assert.ok(room)
    for (const name of [
      'PLST',
      'UNIQLO',
      'AINZ & TULPE',
      'MARION CREPES',
      'ゆうちょ銀行',
      'FamilyMart',
      '御堂筋線',
    ])
      assert.ok(words.has(name), name)
    for (const { start, end } of cWindows.filter((f) => f.y === y)) {
      for (let u = start + 0.381; u < end; u += 1.73) {
        const facing = cast(room, C(u, y + 1.638, shopLine - 1.35), along(0, 1), 1.71, true)
        assert.ok(facing, JSON.stringify([u, y]))
        const back = cast(room, C(u, y + 1.637, shopLine - 0.21), along(0, 1), 3.133)
        assert.ok(back, JSON.stringify([u, y]))
      }
    }
    for (let u = 3; u < 68; u += 3.732) {
      const position = C(u, y + 1.69, 3.6)
      const above = cast(room, position, [0, 1, 0], 2.44)
      assert.ok(above?.point.y > y + 2.31 && above.point.y < y + 4.05, JSON.stringify([u, y]))
    }
    const clear = cast(room, C(0.1, y + 1.61, 3.67), along(1, 0), 91.44, true)
    assert.ok(!clear, JSON.stringify(clear?.point))
    if (y === 0) {
      assert.ok(cast(room, C(5.012, 0.845, 4.757), along(0, 1), 1.82))
      assert.ok(cast(room, C(-4.919, 1.276, 3.667), along(-1, 0), 1.689))
    }
  }
})
test('Glass and door frames never fill the pedestrian openings when seen from outside', () => {
  for (const f of linksEdges.filter((f) => f.open && f.y >= 0)) {
    tick(f.x, f.y, f.z)
    for (const u of [0.461 - f.length / 2, -0.543, 0, 0.543, f.length / 2 - 0.461]) {
      const [x, z] = localPoint(f.x, f.z, f.yaw, u, 1.364)
      const hit = cast(scene, [x, f.y + 1.51, z], [-Math.sin(f.yaw), 0, -Math.cos(f.yaw)], 2.728, true)
      assert.ok(!hit, JSON.stringify([f.x, f.y, f.z, hit?.point]))
    }
  }
})

test('Only the building-side arches carry the white membrane; the road bridges keep their sky openings', () => {
  tick(143, 6, -116)
  const decks = scene.getObjectByName('Yodobashi decks')
  for (const [x, z] of [
    [141.55, -116.487],
    [102.262, -117.7],
    [186.83, -119.712],
    [66.5, -131.875],
  ]) {
    const ceiling = cast(decks, [x, 7.1, z], [0, 1, 0], 3.52, true)
    assert.ok(ceiling?.point.y > 8.852 && ceiling.point.y < 10.071, JSON.stringify([x, z]))
    assert.ok(!ceiling.object.material.transparent)
  }
  for (const [x, z] of [
    [142.65, -101.634],
    [47.423, -129.53],
  ]) {
    const sky = cast(decks, [x, 7.66, z], [0, 1, 0], 5, true)
    assert.ok(!sky, JSON.stringify([x, z, sky?.point]))
  }
  for (const [x, z] of [
    [143.93, -111],
    [133.9, -116.994],
    [150.12, -116.818],
    [87.41, -117],
  ]) {
    const strip = cast(decks, [x, 6.19, z], [0, -1, 0], 0.183)
    assert.ok(strip?.point.y > 6.018, JSON.stringify([x, z]))
  }
})
test('The bridge glazing and true entrance signs replace solid blue side walls', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const g = new T.Scene()
  const show = wayfinding(g)
  for (const [x, z, dz] of [
    [143.16, -97.864, 0],
    [37, -128.088, 1],
    [115.42, -116.93, 1],
  ]) {
    const p = [x, 6.651, z],
      d = [1 - dz, 0, dz]
    show({ x, y: 6, z })
    g.updateMatrixWorld(true)
    const pane = cast(g, p, d, 3.977, true)
    assert.ok(pane?.object.material.transparent, JSON.stringify([x, z, pane?.point]))
  }
  for (const f of linksEdges.filter((a) => a.open && a.y === 6 && a.z > -145)) {
    tick(f.x, 6, f.z)
    const [x, z] = localPoint(f.x, f.z, f.yaw, 0, 1.727)
    const sign = cast(scene, [x, 8.645, z], [-Math.sin(f.yaw), 0, -Math.cos(f.yaw)], 2.177)
    assert.ok(sign?.object.material.map?.isCanvasTexture, JSON.stringify([x, z, sign?.point]))
  }
})

test('B approach changes from the flat glass arcade to the open road arch, with the hotel turn signed', () => {
  tick(31, 6, -128)
  const deck = scene.getObjectByName('Yodobashi decks')
  for (const x of [19.11, 22.57, 25.14, 31.975]) {
    const roof = cast(deck, [x, 7.31, -127.442], [0, 1, 0], 3.32, true)
    assert.ok(roof?.point.y > 9.13 && roof.point.y < 9.642, JSON.stringify([x, roof?.point]))
  }
  assert.ok(words.has('← ホテル阪急レスパイア大阪') && words.has('マルチメディア梅田'))
})

test('The membrane is supported at the railing and the A bridge has a detectable threshold and frosted panels', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const g = new T.Scene(),
    show = wayfinding(g)
  tick(130, 6, -116)
  show({ x: 130, y: 6, z: -116 })
  g.updateMatrixWorld(true)
  const edge = cast(g, [109.64, 8.51, -113.574], [1, 0, 0], 6.6)
  assert.ok(edge && edge.point.z < -113.5)
  const deck = scene.getObjectByName('Yodobashi decks')
  for (const x of [141.28, 142.98, 144.936]) {
    const pad = cast(deck, [x, 6.243, -113.942], [0, -1, 0], 0.239)
    assert.ok(pad?.point.y > 6.017)
  }
  for (const d of [-1, 1]) {
    const ads = cast(g, [143, 7.491, -104.824], [d, 0, 0], 3.636, true)
    assert.ok(ads?.object.material.transparent, JSON.stringify(ads?.point))
  }
})

test('The coloured graphics are behind the southern glazing and leave the A-deck turn open', () => {
  tick(121, 6, -116)
  for (const x of [96.03, 118.191, 160.31]) {
    const p = [x, 7.633, -117.55]
    const panel = cast(scene, p, [0, 0, -1], 2.312)
    assert.ok(panel?.object.material.map?.isCanvasTexture, JSON.stringify([x, panel?.point]))
    const glass = cast(scene, p, [0, 0, -1], 2.312, true)
    assert.ok(glass?.object.material.transparent && glass.distance < panel.distance)
  }
})

test('The generated deck guard does not separate either C entrance from the building', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const g = new T.Scene()
  const show = wayfinding(g)
  const doors = linksEdges.filter((f) => f.open && f.y === 6 && f.z < -191 && f.yaw > 2.7)
  assert.equal(doors.length, 2)
  for (const f of doors) {
    show({ x: f.x, y: f.y, z: f.z })
    g.updateMatrixWorld(true)
    for (const u of [-1.2, -0.57, 0, 0.57, 1.2]) {
      const [x, z] = localPoint(f.x, f.z, f.yaw, u, 1.55)
      for (const h of [0.183, 0.71, 1.07]) {
        const hit = cast(g, [x, 6 + h, z], [-Math.sin(f.yaw), 0, -Math.cos(f.yaw)], 3.1, true)
        assert.ok(!hit, JSON.stringify([x, z, hit?.point]))
      }
    }
  }
})

test('Facing the crepe return, FamilyMart is to the left, around the counter', () => {
  tick(...C(10, 0, 9.01))
  const room = scene.getObjectByName('C passage 0')
  const indicator = cast(room, C(9.984, 2.355, 9.01), along(-1, 0), 2.752)
  assert.ok(indicator?.object.material.map?.isCanvasTexture)
  assert.ok(textRuns.some((label, i) => label === 'FamilyMart' && textRuns[i + 1] === '←'))
})
