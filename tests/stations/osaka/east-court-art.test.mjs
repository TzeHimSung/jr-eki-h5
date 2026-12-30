import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Scene, Vector3 } from 'three'
import { localPoint } from '../../../src/core/world.ts'
import { eastCourt, lawson, midoIkari, portals } from '../../../src/stations/osaka/station/eastCourtLayout.ts'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const scene = new Scene(),
  tick = halls(scene)
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { default: data } = await import('../../../public/stations/osaka/street.json', { with: { type: 'json' } })
const street = new Scene()
stationExits(street, data)
street.updateMatrixWorld()
scene.updateMatrixWorld()
function first(group, site, u, h, side = 1) {
  const [x, z] = localPoint(site.x, site.z, site.yaw, u, 1.4 * side)
  return new Raycaster(
    new Vector3(x, (site.y ?? 0) + h, z),
    new Vector3(-Math.sin(site.yaw) * side, 0, -Math.cos(site.yaw) * side),
    0,
    3.55,
  )
    .intersectObject(group)
    .find((i) => !i.object.material.transparent)
}
test('East Court has its own front-facing public windows and south food counters', () => {
  const zone = scene.getObjectByName('JR East Court')
  assert.ok(zone)
  for (const name of [
    'bookstudio',
    'episode',
    'ikari',
    '麺家',
    '大阪みどう店',
    'Heart-in',
    '551',
    'HORAI',
    '豚まん',
    '焼売',
  ])
    assert.ok(words.has(name), name)
  for (const s of eastCourt) {
    if (s.id === 11) continue
    const header = first(zone, s, 0, s.id < 11 ? 3.31 : 2.7)
    assert.ok(header?.object.material.map?.isCanvasTexture && header.distance < 1.75, s.name)
    const counter = first(zone, s, s.id === 12 ? 1.78 : 0.916, 1.06)
    assert.ok(counter?.distance < 3.33, s.name + ' stock')
  }
  tick(0, { x: 124, y: 0, z: -10 })
  assert.ok(zone.visible)
  tick(1, { x: -120, y: 0, z: 20 })
  assert.equal(zone.visible, false)
})

test('Midosuji 551 shows both rows of food through glass without closing the serving hatch', () => {
  const zone = scene.getObjectByName('JR East Court')
  const shop = eastCourt.find((s) => s.id === 14)
  const cast = (u, y, target, depth) => {
    const [x, z] = localPoint(shop.x, shop.z, shop.yaw, u, 1.32)
    const [tx, tz] = localPoint(shop.x, shop.z, shop.yaw, u, -depth)
    const dir = new Vector3(tx - x, target - y, tz - z)
    const distance = dir.length()
    return new Raycaster(new Vector3(x, y, z), dir.normalize(), 0, distance).intersectObject(zone)
  }
  for (let bay = -3; bay <= 3; bay++)
    for (const offset of [-0.185, 0, 0.185])
      for (const h of [0.415, 0.673]) {
        const u = bay * 0.667 + offset
        const hits = cast(u, 1.55, h, 0.23)
        assert.ok(hits[0]?.object.material.userData.glazing, 'front glass ' + [u, h])
        const food = hits.find((hit) => !hit.object.material.transparent)
        assert.equal(food?.object.geometry.type, 'SphereGeometry', 'hidden stock ' + [u, h])
      }
  for (const u of [-1.1, 0, 1.1]) assert.equal(cast(u, 1.51, 1.51, 1.2).length, 0)
})

test('North displays keep the walking openings clear; glass doors react to the correct floor and side', () => {
  const zone=scene.getObjectByName('JR East Court')
  const directions=[ [0,2.4065],[1,-2.7],[1,2.7],[2,0],[5,-1.46] ]
  for(const [i,u] of directions) {
    const shop=eastCourt[i]
    for(const [y,v] of [[0,4],[3,0]]) {
      tick(0,{x:shop.x-v,y,z:shop.z+u})
      scene.updateMatrixWorld(true)
      const ray=new Raycaster(new Vector3(shop.x-1,1.59,shop.z+u+0.217),new Vector3(1,0,0),0,2.21)
      const hit=ray.intersectObject(zone)[0]
      if(i===1) assert.ok(!hit,'episode opens on both sides of the display')
      else assert.ok(hit?.object.material.transparent,'closed glass '+shop.id)
    }
    for(const v of [-0.47,0.53]) {
      tick(0,{x:shop.x-v,y:0,z:shop.z+u})
      scene.updateMatrixWorld(true)
      for (const du of [-0.54,0,0.54]) for (const h of [0.267,1.065,1.718]) {
        const ray=new Raycaster(new Vector3(shop.x-0.62,h,shop.z+u+du),new Vector3(1,0,0),0,2.63)
        assert.ok(!ray.intersectObject(zone).length,shop.id+' at '+[v,du,h])
      }
    }
  }
})

test('Ikari keeps a glazed transom and sidelights above the moving entrance, seen both ways', () => {
  const zone = scene.getObjectByName('JR East Court')
  const { leaf } = midoIkari.door
  const cast = (u, h, side) => {
    const [x, z] = localPoint(leaf.x, leaf.z, leaf.yaw, u, 0.53 * side)
    const dir = new Vector3(-Math.sin(leaf.yaw) * side, 0, -Math.cos(leaf.yaw) * side)
    return new Raycaster(new Vector3(x, h, z), dir, 0, 1.06).intersectObject(zone)[0]
  }
  for (const side of [-1, 1]) {
    tick(0, { x: leaf.x - 4, y: 0, z: leaf.z })
    scene.updateMatrixWorld(true)
    for (const u of [-1.73, -1.31, 1.31, 1.73])
      assert.ok(cast(u, 1.94, side)?.object.material.userData.glazing, 'side window ' + u)
    for (const v of [0, 4]) {
      tick(0, { x: leaf.x - v, y: 0, z: leaf.z })
      scene.updateMatrixWorld(true)
      for (const u of [-1.31, -0.86, 0.23, 0.86, 1.31])
        for (const h of [2.57, 2.746])
          assert.ok(cast(u, h, side)?.object.material.userData.glazing, 'transom ' + [side, u, h, v])
      assert.equal(Boolean(cast(0.23, 1.94, side)), v !== 0)
    }
  }
})

test('The doors on either side of Metro 9 admit the shoulder as well as the route', () => {
  const zone=scene.getObjectByName('JR East Court')
  for(const [shop,u] of [[eastCourt[4],0],[eastCourt[5],-1.46]]) {
    tick(0,{x:shop.x-0.7,y:0,z:shop.z+u})
    scene.updateMatrixWorld(true)
    for(const offset of [-0.56,0,0.56]) for (const y of [0.32,1.12,1.79])
      assert.ok(!first(zone,shop,u+offset,y),shop.name+' at '+[offset,y])
  }
})
test('Folded northern and southern exit doors frame a clear double passage with separate inward and outward nameplates', () => {
  const zone = scene.getObjectByName('Midosuji entrances')
  assert.ok(zone)
  for (const door of portals) {
    assert.ok(words.has('大阪駅' + door.jp) && words.has(door.jp))
    for (const side of [-1, 1])
      for (const sign of [-1, 1]) {
        const u = (door.width * sign) / 4
        const face = first(zone, door, u, 3.19, side)
        assert.ok(face?.object.material.map?.isCanvasTexture && face.distance < 1.41, door.jp)
        for (const v of [-1.19, 0, 1.19])
          for (const h of [0.16, 1.34, 1.94]) assert.equal(first(zone, door, u + v, h, side), undefined)
      }
  }
})
test('Metro portals 8 and 9 have their own directional signage; the lower kiosk faces the turn', () => {
  const zone = scene.getObjectByName('Umeda 9 landing')
  assert.ok(zone)
  for (const name of ['LAWSON', '出口 9', '出口 8', '地下鉄 御堂筋線', 'JR線 大阪駅'])
    assert.ok(words.has(name), name)
  const hit = first(zone, lawson, 0, 2.69)
  assert.ok(hit?.object.material.map?.isCanvasTexture)
  tick(0, { x: 148.2, y: -6, z: 31 })
  assert.ok(zone.visible)
  tick(0, { x: 148.2, y: 0, z: 10 })
  assert.ok(zone.visible)
  tick(1, { x: 0, y: 18, z: -10 })
  assert.equal(zone.visible, false)
})

test('Both southbound descents show the Metro face, both returns show JR and the exit number', () => {
  const land = street
  const near = (root, x, y, z, d) => {
    const front = new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, d), 0, 3).intersectObject(root)[0]
    assert.ok(front?.object.material.map?.isCanvasTexture)
    return front
  }
  const up8 = near(land, 128.4, 2.99, 44.5, 1),
    b8 = near(land, 128.4, -3.123, 61.62, -1)
  assert.equal(up8.object.material.map, b8.object.material.map)
  assert.ok(up8.uv.distanceTo(b8.uv) > 0.01)
  // Exit 9's 1F entry uses the integrated backlit white Osaka Metro portal lintel in exitNine()
  // (scene) while its B1 return keeps the JR Midosuji Gate sign in stationExits() (street).
  const up9 = near(scene, 148.2, 3.44, 13.8, 1),
    ret9 = near(scene, 148.2, 3.44, 18.0, -1),
    b9 = near(land, 148.2, -3.123, 31.53, -1)
  assert.equal(up9.object.material.map, ret9.object.material.map)
  assert.ok(up9.uv.distanceTo(ret9.uv) > 0.01)
  assert.ok(b9.object.material.map?.isCanvasTexture)
})

test('Midosuji has no duplicate suspended street-grid plates or opaque south shop shutters', () => {
  assert.ok(!words.has('5-42') && !words.has('5-38'), 'street-grid IDs are not Osaka Metro exit numbers')
  const shop = scene.getObjectByName('JR East Court')
  let glazing = 0
  for (let i = 0; i < 81; i++) {
    const x = 142.5 + i * 0.151
    const ray = new Raycaster(new Vector3(x, 1.14, 38.25), new Vector3(0, 0, -1), 0, 4)
    const first = ray.intersectObject(shop).find((i) => !i.object.material.transparent)
    if (first?.object.material.map?.isCanvasTexture) glazing++
  }
  assert.ok(glazing > 12, 'missing window tickets: ' + glazing)
})

test('Exit 9 treads are visible and animate from both levels and throughout the descent', async () => {
  const { transport } = await import('../../../src/stations/osaka/rail/transport.ts')
  const { metro9 } = await import('../../../src/stations/osaka/station/eastCourtLayout.ts')
  const group = new Scene()
  const move = transport(group)
  const bank = group.children.find(
    (o) => o.name === 'Paired escalators' && o.position.distanceTo(metro9.from) < 0.01,
  )
  assert.ok(bank)
  const belts = bank.children.filter((o) => o.isGroup)
  assert.equal(belts.length, 2)
  const z = []
  for (const [i, y] of [-6, -4.5, -3, -1, 0].entries()) {
    move(0.043 * i, { x: 148.2, y, z: 16.3 - 2 * y })
    assert.ok(bank.visible, 'flight hidden at y=' + y)
    z.push(belts[0].position.z)
  }
  assert.equal(new Set(z).size, z.length)
})

test('The roof remains continuous between the cafe return and the M16 headwell', () => {
  tick(0, { x: 138, y: 0, z: 10.6 })
  for (const x of [130.5, 133, 135.8, 139, 142.3, 146, 148.6])
    for (const z of [7.12, 8.45, 9.71, 11.83]) {
      const hit = new Raycaster(new Vector3(x, 1.68, z), new Vector3(0, 1, 0), 0, 2.63)
        .intersectObject(scene)
        .find((i) => !i.object.material.transparent)
      assert.ok(hit, [x, z])
    }
})

test('The two Metro wells have continuous linings from the street paving to the B1 ceiling', () => {
  tick(1, { x: 147, y: -2, z: 27 })
  for (const [x, z, width] of [
    [148.2, 16.3, 1.6],
    [128.4, 46.9, 2.25],
  ]) {
    for (const y of [-0.27, -1.45, -2.29]) {
      for (const side of [-1, 1])
        for (const t of [0.19, 0.36, 0.5, 0.71, 0.91]) {
          const hit = new Raycaster(new Vector3(x, y, z + 12 * t), new Vector3(side, 0, 0), 0, width + 0.28)
            .intersectObject(street)
            .find((i) => !i.object.material.transparent)
          assert.ok(hit && hit.distance >= width - 0.05, JSON.stringify([x, z, y, t, side, hit?.point]))
        }
    }
  }
})

test('B1 sign hangers reach the soffit, not the lower camera clearance', () => {
  for (const [x, z, w] of [
    [128.4, 60.03, 4.76],
    [148.2, 29.994, 3.32],
  ])
    for (const d of [-1, 1]) {
      const point = new Vector3(x + d * 0.396 * w, -1.5, z)
      const hit = new Raycaster(point, new Vector3(0, -1, 0), 0, 0.31).intersectObject(street)[0]
      assert.ok(hit && hit.point.y >= -1.7, JSON.stringify([x, z, d, hit?.point.y]))
    }
})

test('The metal edge of each well meets the adjacent B1 ceiling without leaving slots', async () => {
  const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
  const trim = new Scene()
  wayfinding(trim)
  trim.updateMatrixWorld()
  for (const [x, z, w, m] of [
    [128.4, 46.9, 2.25, 4.39],
    [148.2, 16.3, 1.6, 1.838],
  ]) {
    for (const h of [-0.375, 3.64, 7.03, 11.993, 12.603])
      for (const u of [-m, -w - 0.176, w + 0.176, m, ...(h < 0 || h > 12 ? [0] : [])]) {
        const hit = new Raycaster(new Vector3(x + u, -2.64, z + h), new Vector3(0, 1, 0), 0, 1.018)
          .intersectObjects([street, scene, trim])
          .find((i) => !i.object.material.transparent)
        assert.ok(hit, JSON.stringify([x, u, z + h]))
      }
  }
})
