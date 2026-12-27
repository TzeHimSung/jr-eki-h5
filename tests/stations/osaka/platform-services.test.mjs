import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Raycaster, Scene, Vector3 } from 'three'
import { makeGuide } from '../../../src/core/route.ts'
import { atDestination, searchRank } from '../../../src/core/map.ts'
import { localPoint } from '../../../src/core/world.ts'
import * as w from '../../../src/stations/osaka/world.ts'
import { platformAeds, platformEmergencyUnits, platformVendingBanks } from '../../../src/stations/osaka/rail/platformAmenitiesLayout.ts'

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
    update(0,p)
    scene.updateMatrixWorld(true)
    const meshes = []
    scene.getObjectByName('island-' + h.n).traverseVisible((o) => { if (o.isMesh) meshes.push(o) })
    const eye = new Vector3(p.x,p.y+1.54,p.z)
    const v = new Vector3(x, p.y + h.y, z).sub(eye)
    return new Raycaster(eye, v.clone().normalize(), 0, v.length() + 0.1).intersectObjects(meshes, false)[0]
  }
  assert.equal(platformAeds.length, 11)
  for (const a of platformAeds) {
    const p = pin(a.id)
    assert.ok(p, a.id)
    if ([3, 5, 7, 9].includes(a.platform) && a.section === 'central') {
      const group = w.centralBanks.get(35 - (a.platform - 3)/2)
      const bridge = w.bridgeBanks.get(14 - a.platform)[0]
      assert.ok(a.x > group.to.x && a.x < bridge.from.x)
    }
    assert.equal(at(p,a.x,a.z,{n:a.platform,y:1.48})?.object.material.userData.signMeta?.role,
      'platform-aed-cabinet', a.id)
  }
  const vendors = platformVendingBanks.flatMap((a) => a.devices.filter((d) => d.kind !== 'recycle').map((d) => ({a,d})))
  assert.equal(vendors.filter(({d}) => d.kind === 'ice').length, 1)
  for (const {a,d} of vendors) {
    const [x,z] = localPoint(a.x,a.z,a.yaw,d.u,0)
    const hit = at(pin(d.id),x,z,{n:a.platform,y:1.04})
    assert.equal(hit?.object.material.userData.signMeta?.role, d.kind === 'ice' ? 'platform-ice' : 'platform-vending', d.id)
  }
})
