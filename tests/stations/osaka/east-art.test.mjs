import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Color, InstancedMesh, Raycaster, Scene, Vector3 } from 'three'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { east, hankyu, arcade, windows, terminalBlocks, nu, nuTree, chayamachiLamps } from '../../../src/stations/osaka/districts/east/eastLayout.ts'
import { makeGuide } from '../../../src/core/route.ts'
import * as w from '../../../src/stations/osaka/world.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { eastDistrict } = await import('../../../src/stations/osaka/districts/east/east.ts')
const { brickExhibits } = await import('../../../src/stations/osaka/districts/east/brickMuseum.ts')
const scene = new Scene()
const update = eastDistrict(scene)
scene.updateMatrixWorld(true)

test('Hankyu department gallery has seven deep 8m x 9m display windows behind the outer glazing', () => {
  const g = scene.getObjectByName('Hankyu arcade')
  assert.ok(g)
  assert.equal(windows.length, 7)
  for (const z of windows) {
    for (const dx of [-3.9, 3.9])
      for (const y of [0.85, 9.28]) {
        const [x, Z] = east.at(arcade).point(-6, z + dx)
        const hits = new Raycaster(
          new Vector3(x, y, Z),
          new Vector3(-Math.cos(arcade.yaw), 0, Math.sin(arcade.yaw)),
          0,
          10,
        ).intersectObject(g)
        assert.ok(
          hits.some((h) => h.object.material.transparent),
          [y, z, dx].join(),
        )
        assert.ok(hits.at(-1).distance - hits[0].distance > 1.6, 'recess at ' + z)
      }
  }
})
test('BIGMAN hangs over the waiting area on 1F at the actual 208 inch panel size', () => {
  const screen = scene.getObjectByName('BIGMAN')
  assert.ok(screen)
  assert.deepEqual([screen.geometry.parameters.width, screen.geometry.parameters.height], [4.6, 2.6])
  const box = new Box3().setFromObject(screen)
  assert.ok(box.min.y > 2.04 && box.max.y < 6)
  const [x, z] = east.at(hankyu).point(0, -73)
  const before = screen.material.map.version
  update(26, { x, y: 0, z })
  assert.ok(screen.material.map.version > before)
})
test('Hankyu station and shops leave each flight and landing clear at eye height', () => {
  for (const r of east.ramps)
    for (const o of [-0.65, 0, 0.65]) {
      const p = new Vector3(r.from.x + r.dz * r.w * o, r.from.y + 1.55, r.from.z - r.dx * r.w * o)
      const d = new Vector3(r.to.x - r.from.x, r.to.y - r.from.y, r.to.z - r.from.z)
      const length = d.length()
      const ray = new Raycaster(p, d.normalize(), 0, length)
      const hit = ray.intersectObject(scene)[0]
      assert.ok(!hit, JSON.stringify([r.from, r.to, hit?.point]))
    }
})
test('The eastern terminal only draws nearby shop floors and disappears underground', () => {
  let n = 0
  const visible = () => {
    n = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) n++
    })
    return n
  }
  update(11, { x: 340, y: 0, z: -100 })
  assert.ok(visible() > 8 && n < 240, n)
  update(12, { x: 340, y: -6, z: -100 })
  assert.equal(visible(), 0)
  update(13, { x: -165, y: 0, z: 6 })
  assert.equal(visible(), 0)
})
test('The bridge and eastern arcade enter through actual facade openings', () => {
  for (const [u, v, y, axis] of [
    [-45.3, 0, 6, 'z'],
    [50, -111, 0, 'x'],
  ]) {
    const [x, z] = east.at(hankyu).point(u, v)
    const d = new Vector3(Number(axis === 'x'), 0, Number(axis === 'z')).applyAxisAngle(
      new Vector3(0, 1, 0),
      hankyu.yaw,
    )
    const ray = new Raycaster(new Vector3(x, y + 1.55, z).addScaledVector(d, -1), d, 0, 2)
    assert.ok(!ray.intersectObject(scene).length, 'closed portal ' + [u, v, y])
  }
  for (const [u, v] of [
    [8.23, 6.5],
    [8.23, 101.5],
    [-14.63, 45.67],
    [-14.63, 91.72],
  ]) {
    const [x, z] = east.at(arcade).point(u, v)
    assert.equal(w.walkY(x, 0, z), undefined, 'obstruction ' + [u, v])
  }
  for (const [x, z] of [
    [50, -53],
    [50, -133],
  ]) {
    const [u, v] = east.at(hankyu).point(x, z)
    assert.equal(w.walkY(u, 0, v), undefined, 'eastern glass ' + z)
  }
})

test('No Hankyu glazing, eaves or piers project through the car body on JR 10 or 11', async () => {
  const { trackAt } = await import('../../../src/stations/osaka/rail/rail.ts')
  const facade = scene.getObjectByName('Hankyu terminal facade')
  for (const track of w.tracks.filter((t) => t.number === 10 || t.number === 11)) {
    for (const side of [-1.5, 0.44, 1.49]) {
      for (let u = 318; u < 412; u += 2) {
        const a = trackAt(track, u, side),
          b = trackAt(track, u + 2, side)
        const d = new Vector3(b.x - a.x, 0, b.z - a.z)
        const len = d.length()
        for (const y of [5.16, 6.06, 7.6, 9.133]) {
          const ray = new Raycaster(new Vector3(a.x, y, a.z), d.normalize(), 0, len)
          const hit = ray.intersectObject(facade)[0]
          assert.ok(!hit, JSON.stringify([track.number, side, hit?.point]))
        }
      }
    }
  }
})

test('Every Hankyu terminal collision block has visible architectural or storefront faces on every walkable side', () => {
  const toWorld = (u, v) => east.at(hankyu).point(u, v)
  const dirWorld = (du, dv) =>
    new Vector3(du, 0, dv).applyAxisAngle(new Vector3(0, 1, 0), hankyu.yaw).normalize()
  for (const name of ['Hankyu BIGMAN', 'Hankyu 2F', 'Hankyu Sanbangai North']) {
    const g = scene.getObjectByName(name)
    assert.ok(g, 'missing group ' + name)
    g.visible = true
  }
  scene.updateMatrixWorld(true)

  for (const [idx, [y, u, v, bw, bd]] of terminalBlocks.entries()) {
    const x0 = u - bw / 2,
      x1 = u + bw / 2,
      z0 = v - bd / 2,
      z1 = v + bd / 2
    const probes = [
      ['west', -1, 0, x0 - 1.1, v, 0, bd],
      ['east', 1, 0, x1 + 1.1, v, 0, bd],
      ['north', 0, -1, u, z0 - 1.1, bw, 0],
      ['south', 0, 1, u, z1 + 1.1, bw, 0],
    ]
    let checkedWalkableSides = 0
    for (const [sideName, nx, nz, cx, cz, spanX, spanZ] of probes) {
      let walkable = false
      for (const t of [-0.27, 0.04, 0.27]) {
        const su = cx + spanX * t,
          sv = cz + spanZ * t
        const [wx, wz] = toWorld(su, sv)
        if (w.walkY(wx, y, wz) !== y) continue
        walkable = true
        const ray = new Raycaster(new Vector3(wx, y + 1.65, wz), dirWorld(-nx, -nz), 0, 4.2)
        const hit = ray.intersectObject(scene)[0]
        assert.ok(
          hit && hit.distance < 4.0,
          `Block #${idx} (${y},${u},${v},${bw},${bd}) invisible on walkable ${sideName} side at t=${t} (hit=${hit?.distance})`,
        )
      }
      if (walkable) checkedWalkableSides++
    }
    assert.ok(checkedWalkableSides >= 1, `Block #${idx} should have at least one walkable side`)
  }
})

test('Hankyu Brick Museum exposes all 5 vitrines and is publicly reachable on Sanbangai North 1F', async (t) => {
  const pin = w.places.find((p) => p.id === 'brickMuseum')
  assert.ok(pin, 'brickMuseum pin missing')
  assert.equal(pin.y, 0)
  assert.equal(w.paid(pin), false)
  const read = async (f) => gunzipSync(await readFile(new URL('../../../public/stations/osaka/' + f, import.meta.url)))
  const guide = await makeGuide(w, read)
  t.after(guide.dispose)
  const pts = guide(pin)(w.start)
  assert.ok(pts && pts.length > 1, 'public route to brickMuseum missing')
  assert.ok(pts.every((p) => !w.paid(p)), 'public route to brickMuseum must not enter JR paid zone')

  const north = scene.getObjectByName('Hankyu Sanbangai North')
  assert.ok(north, 'Hankyu Sanbangai North group missing')
  north.visible = true
  scene.updateMatrixWorld(true)

  const matNames = new Set()
  north.traverse((o) => {
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    for (const m of mats) if (m?.name) matNames.add(m.name)
  })
  assert.ok(matNames.has('Hankyu Brick Museum hero'), 'missing Brick Museum hero fascia')
  for (const ex of brickExhibits) {
    assert.ok(matNames.has(`Brick Museum plaque ${ex.en}`), `missing plaque for ${ex.en}`)
    assert.ok(matNames.has(`Brick Museum backdrop ${ex.id}`), `missing backdrop for ${ex.id}`)
    const [wx, wz] = east.at(hankyu).point(8.6, ex.z)
    const dir = new Vector3(-1, 0, 0).applyAxisAngle(new Vector3(0, 1, 0), hankyu.yaw).normalize()
    const hit = new Raycaster(new Vector3(wx, 1.9, wz), dir, 0, 5).intersectObject(north)[0]
    assert.ok(hit && hit.distance > 1.8 && hit.distance < 4.6, `vitrine ${ex.id} raycast failed (dist=${hit?.distance})`)
  }
})

test('NU Chayamachi hosts NU! CHRISTMAS! 2026 tufted tree, Tower Records directory and lit Chayamachi lane', () => {
  const shopping = scene.getObjectByName('NU Chayamachi')
  assert.ok(shopping, 'NU Chayamachi group missing')
  shopping.visible = true
  scene.updateMatrixWorld(true)

  const matNames = new Set()
  shopping.traverse((o) => {
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    for (const m of mats) if (m?.name) matNames.add(m.name)
  })
  for (const sign of [
    'NU Tower Records directory',
    'NU Christmas 2026 banner',
    'Chayamachi winter banner',
    'NU Christmas 2026 plaque',
  ]) {
    assert.ok(matNames.has(sign), 'missing NU Chayamachi sign ' + sign)
  }

  const n = east.at(nu)
  const [tx, tz] = n.point(nuTree.u, nuTree.v)
  assert.equal(w.walkY(tx, 0, tz), undefined, 'Kuuntele kuusta plinth must block walking')
  for (const [u, v] of [
    [nuTree.u, -5.2],
    [nuTree.u, 0],
    [-14, 0],
  ]) {
    const [wx, wz] = n.point(u, v)
    assert.equal(w.walkY(wx, 0, wz), 0, `NU Chayamachi walkway (${u}, ${v}) must remain open`)
  }
  // Eye-height ray along the Chayamachi shopping lane approach must clear all streetlamps & festoons
  const [ax, az] = n.point(-18, 0)
  const [bx, bz] = n.point(48, 0)
  const dir = new Vector3(bx - ax, 0, bz - az)
  const hit = new Raycaster(new Vector3(ax, 1.65, az), dir.clone().normalize(), 0, dir.length()).intersectObject(
    shopping,
  )[0]
  assert.ok(!hit, 'Chayamachi 1F promenade blocked at eye height: ' + JSON.stringify(hit?.point))
  assert.equal(chayamachiLamps.length, 3)
})

test('Hankyu 1F concourse displays Lumiere Ribbon 2026 animated LEDs and 7 Secret Christmas Party snow globes', () => {
  const g = scene.getObjectByName('Hankyu arcade')
  assert.ok(g, 'Hankyu arcade group missing')
  g.visible = true
  const leds = g.getObjectByName('Hankyu Lumiere Ribbon LEDs')
  assert.ok(leds instanceof InstancedMesh && leds.count === 780, 'Lumiere Ribbon LED mesh missing')
  const [x, z] = east.at(arcade).point(0, 46)
  update(0, { x, y: 0, z })
  const c0 = new Color(),
    c1 = new Color()
  leds.getColorAt(0, c0)
  update(2.4, { x, y: 0, z })
  leds.getColorAt(0, c1)
  assert.ok(!c0.equals(c1), 'Lumiere Ribbon LEDs should shimmer over time')
  const matNames = new Set()
  g.traverse((o) => {
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    for (const m of mats) if (m?.name) matNames.add(m.name)
  })
  for (let i = 1; i <= 7; i++)
    assert.ok(matNames.has(`Hankyu Christmas window ${i}`), `missing Christmas window plaque ${i}`)
})
