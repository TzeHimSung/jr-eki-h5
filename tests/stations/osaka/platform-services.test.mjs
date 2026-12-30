import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Raycaster, Scene, Vector3 } from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { platformAeds, platformEmergencyUnits, platformStaffBooths, platformVendingBanks } from '../../../src/stations/osaka/rail/platformAmenitiesLayout.ts'

const pin = id => w.places.find((p) => p.id === id)

test('Each island has individually searchable equipment with a clear, same-island approach', async (t) => {
  const guide = await makeGuide(w, async (name) => gunzipSync(readFileSync('public/stations/osaka/' + name)))
  t.after(guide.dispose)
  const units = platformEmergencyUnits.filter((a) => a.hasButton || a.hasIntercom)
  assert.ok(units.some((a) => a.platform === 23))
  const equipments = [
    ...platformAeds, ...units,
    ...platformVendingBanks.flatMap((v) => v.devices.map((a) => ({...v,id:a.id}))),
  ]
  assert.equal(new Set(equipments.map((e) => e.id)).size, equipments.length)
  for (const a of equipments) {
    const p = pin(a.id)
    assert.ok(p?.arrival, a.id)
    assert.ok(w.paid(p))
    assert.equal(w.walkY(p.x, p.y, p.z, 0.36), p.y, a.id)
    assert.equal(w.zone(p), p, a.id)
    for (const name of [p.name.en, p.name['zh-CN'], p.jp]) {
      const term = name.normalize('NFKC').toLowerCase()
      assert.equal(searchRank(p, term), 0)
      assert.ok(!w.places.some((q) => q !== p && q.y === p.y && searchRank(q,term) === 0), name)
    }
    assert.ok(!atDestination(w, { ...p, y: p.y-3 }, p))
    const waiting = pin('track' + a.platform)
    for (const route of [guide(p)(waiting), guide(waiting)(p)])
      assert.ok(route.length && route.every((q) => w.paid(q) && q.y === p.y), a.id)
    const [x,z] = localPoint(a.x, a.z, a.yaw, 0, -1.25)
    if (a.devices) assert.ok(!atDestination(w,{x,z,y:p.y},p))
  }
})

test('The eleven high-level AED cases, pink ice cream vendor and drink machines are visible from their pins', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const scene = new Scene()
  const update = transport(scene)
  function at(p, x, z, h) {
    update(0, p)
    scene.updateMatrixWorld(true)
    const meshes = []
    scene.getObjectByName('island-' + h.n).traverseVisible((o) => {
      if (o.isMesh) meshes.push(o)
    })
    const eye = new Vector3(p.x, p.y + 1.54, p.z)
    const v = new Vector3(x, p.y + h.y, z).sub(eye)
    return new Raycaster(eye, v.clone().normalize(), 0, v.length() + 0.1).intersectObjects(meshes, false)
  }
  assert.equal(platformAeds.length, 11)
  for (const a of platformAeds) {
    const p = pin(a.id)
    assert.ok(p, a.id)
    if ([3, 5, 7, 9].includes(a.platform) && a.section === 'central') {
      const group = w.centralBanks.get(35 - (a.platform - 3) / 2)
      const bridge = w.bridgeBanks.get(14 - a.platform)[0]
      assert.ok(a.x > group.to.x && a.x < bridge.from.x)
    }
    assert.equal(
      at(p, a.x, a.z, { n: a.platform, y: 1.48 })[0]?.object.material.userData.signMeta?.role,
      'platform-aed-cabinet',
      a.id,
    )
  }
  const vendors = platformVendingBanks.flatMap((a) =>
    a.devices.filter((d) => d.kind !== 'recycle').map((d) => ({ a, d })),
  )
  assert.equal(vendors.filter(({ d }) => d.kind === 'ice').length, 1)
  for (const { a, d } of vendors) {
    const [x, z] = localPoint(a.x, a.z, a.yaw, d.u, 0)
    const hits = at(pin(d.id), x, z, { n: a.platform, y: 1.04 })
    assert.ok(hits[0]?.object.material.userData.glazing, d.id + ' protective glass')
    const hit = hits.find((h) => !h.object.material.transparent)
    assert.equal(
      hit?.object.material.userData.signMeta?.role,
      d.kind === 'ice' ? 'platform-ice' : 'platform-vending',
      d.id,
    )
  }
})

test('Each platform duty room has continuous glazing and framing at both head and corner returns', async () => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { platforms } = await import('../../../src/stations/osaka/rail/rail.ts')
  const { platformAmenities } = await import('../../../src/stations/osaka/rail/platformAmenities.ts')
  const { Bay } = await import('../../../src/stations/osaka/rail/platformRoof.ts')
  for (const s of platformStaffBooths) {
    const scene = new Scene(),
      b = new Bay(scene)
    platformAmenities(
      b,
      platforms.find((p) => p.number === s.platform),
    )
    b.finish()
    scene.updateMatrixWorld(true)
    function ray(x, z, u, v, y) {
      const [a, c] = localPoint(s.x, s.z, s.yaw, x, z)
      const [dx, dz] = localPoint(0, 0, s.yaw, u, v)
      return new Raycaster(new Vector3(a, y, c), new Vector3(dx, 0, dz), 0, 0.24).intersectObject(scene, true)
    }
    for (const side of [-1, 1]) {
      const z = side * (s.depth / 2 + 0.06)
      assert.ok(ray(0.286, z, 0, -side, 1.62)[0]?.object.material.userData.glazing, s.id)
      for (const u of [0.22, s.length / 2 - 0.106])
        for (const y of [1.021, 2.246, 2.441, 2.48])
          assert.ok(ray(u, z, 0, -side, y).length, s.id + ' open edge ' + [u, y])
    }
    assert.ok(ray(s.length / 2 + 0.062, 0, -1, 0, 1.648)[0]?.object.material.userData.glazing, s.id)
    for (const face of [-1, 1])
      for (const z of [0, s.depth / 2 - 0.125, s.depth / 2 - 0.19])
        for (const y of [0.974, 2.09, 2.443])
          assert.ok(ray(face * (s.length / 2 + 0.062), z, -face, 0, y).length, s.id + ' opening ' + [face, z, y])
  }
})

test('Duty-room displays use the local trip and clock, sleep away from the booth and reset on re-entry', async () => {
  const words = []
  const ctx = new Proxy({ fillText: (t) => words.push(t) }, { get: (o, k) => o[k] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { platforms, tracks, trainState, clockText } = await import('../../../src/stations/osaka/rail/rail.ts')
  const { platformAmenities } = await import('../../../src/stations/osaka/rail/platformAmenities.ts')
  const { Bay } = await import('../../../src/stations/osaka/rail/platformRoof.ts')
  function setup(n) {
    const scene = new Scene(),
      b = new Bay(scene)
    const update = platformAmenities(
      b,
      platforms.find((p) => p.number === n),
    )
    b.finish()
    const sheets = new Set()
    scene.traverse((m) => {
      if (m.material?.name === 'Platform duty ' + n) sheets.add(m.material.map)
    })
    assert.equal(sheets.size, 1, 'one paired display sheet per booth')
    const [map] = sheets
    assert.ok(map.image.width * map.image.height <= 512 * 144)
    return { map, update }
  }
  for (const booth of platformStaffBooths) {
    const n = booth.platform
    const { map, update } = setup(n)
    const t = tracks.find((t) => t.number === n),
      dep = trainState(t, 0).departure
    const a = map.version
    update(64, { x: booth.x + 90, y: booth.y, z: booth.z })
    assert.equal(map.version, a)
    words.length = 0
    update(dep - 6.7, booth)
    assert.ok(words.includes(clockText(dep - 6.7)) && words.includes('停車中'), [n, words])
    const at = map.version
    assert.ok(at > a)
    update(dep - 6.62, booth)
    assert.equal(map.version, at)
    words.length = 0
    update(dep + 4.4, booth)
    assert.ok(map.version > at && words.includes('発車') && words.includes(clockText(dep)), n)
    assert.equal(words[4], trainState(t, dep + 4.4).activeTrip.destination)
    assert.notEqual(setup(n).map, map)
  }
})
