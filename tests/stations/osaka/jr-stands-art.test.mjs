import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { localPoint } from '../../../src/core/world.ts'
import { midoPaid } from '../../../src/stations/osaka/station/jrStandsLayout.ts'

const words = new Set()
const ctx = new Proxy({ fillText: (s) => words.add(s) }, { get: (o, k) => o[k] ?? (() => ctx) })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const render = async () => {
  const { jrStands } = await import('../../../src/stations/osaka/station/jrStands.ts')
  const scene = new Group()
  const update = jrStands(scene)
  scene.updateMatrixWorld(true)
  return { scene, update }
}
function shot(scene, s, h, u = 0, side = 1) {
  const [x, z] = localPoint(s.x, s.z, s.yaw, u, side > 0 ? 1 : -s.depth - 1)
  const dir = new Vector3(-Math.sin(s.yaw) * side, 0, -Math.cos(s.yaw) * side)
  return new Raycaster(new Vector3(x, s.y + h, z), dir, 0, s.depth + 1.03)
    .intersectObject(scene, true)
    .filter((i) => !i.object.material.transparent)
}
function fronts(zone, stalls) {
  for (const s of stalls) {
    const header = shot(zone, s, 2.73)[0]
    assert.ok(header?.object.material.map?.isCanvasTexture && header.distance < 1.12, s.name + ' fascia')
    if (s.kind === 'menya') {
      // The glazed entrance is recessed, with an order screen on either jamb.
      for (const side of [-1, 1]) {
        const lcd = shot(zone, s, 1.392, side * 1.78)[0]
        assert.ok(lcd?.object.material.map?.isCanvasTexture && lcd.distance < 1.4, 'order screen')
      }
      const counter = shot(zone, s, 0.77)[0]
      assert.ok(counter?.distance > 3 && counter.distance < 4.35, 'noodle counter through glass')
    } else {
      assert.ok(
        shot(zone, s, 0.77).some((i) => i.distance < 2.5),
        s.name + ' display',
      )
    }
    assert.ok(shot(zone, s, 1.47, 0, -1)[0]?.distance < 1.25, s.name + ' back')
  }
}
test('The paid stands have distinct standing signs, merchandise and closed returns', async () => {
  const { scene } = await render()
  const paid = scene.getObjectByName('Midosuji paid shops')
  assert.ok(paid)
  for (const word of ['旅弁当', 'Kiosk', '江戸屋', '本わらび餅', 'うどん・そば', 'らぽっぽ', 'Mini-on'])
    assert.ok(words.has(word), word)
  fronts(paid, midoPaid)
})

function geometry(zone, stands, budget) {
  const m = new Matrix4(),
    p = new Vector3(),
    maps = new Set()
  let draws = 0,
    triangles = 0
  const boxes = stands.map((s) => ({ ...s, c: Math.cos(s.yaw), d: Math.sin(s.yaw) }))
  zone.traverse((o) => {
    if (!o.isMesh) return
    assert.ok(o.isInstancedMesh, o.name)
    if (o.material.alphaTest > 0) maps.add(o.material.map)
    draws++
    const geo = o.geometry,
      a = geo.attributes.position
    triangles += ((geo.index?.count ?? a.count) / 3) * o.count
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      for (let k = 0; k < a.count; k++) {
        p.fromBufferAttribute(a, k).applyMatrix4(m)
        if (
          !boxes.some((s) => {
            const x = p.x - s.x,
              z = p.z - s.z
            const u = s.c * x - s.d * z,
              v = s.d * x + s.c * z
            return (
              Math.abs(u) < s.width / 2 + 0.00005 &&
              v < 0.00005 &&
              v > -s.depth - 0.00005 &&
              p.y >= s.y - 0.00005 &&
              p.y <= s.y + s.height + 0.00005
            )
          })
        )
          assert.fail('Outside shop fixture: ' + p.toArray())
      }
    }
  })
  assert.equal(maps.size, 1)
  assert.ok(draws < 64 && triangles < budget, JSON.stringify({ draws, triangles }))
}

test('No paid stock projects beyond the railings of its booth; the six signs share one atlas', async () => {
  const { scene } = await render()
  geometry(scene.getObjectByName('Midosuji paid shops'), midoPaid, 195000)
})

test('The hall installs and culls the arcade with the paid side visible from stair landings', async () => {
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const scene = new Scene(),
    tick = halls(scene)
  const block = scene.getObjectByName('Midosuji paid shops')
  assert.ok(block)
  for (const [x, y, z, on] of [
    [80, 0, -14, true],
    [130, 0, -8, true],
    [72, 2, -35, true],
    [90, 12, -20, false],
    [-183, 0, -37, false],
  ]) {
    tick(0, { x, y, z })
    assert.equal(block.visible, on, [x, y, z])
  }
})

test('The register support does not poke through the lower line of the cashier screen', async () => {
  const { Shop, plaque, terminal } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
  const group = new Group()
  const shop = new Shop(group)
  terminal(shop, 0, 0, 0, plaque('お会計', 'CASHIER'))
  shop.compile()
  group.updateMatrixWorld(true)
  for (const x of [-0.14, 0, 0.14]) {
    for (const y of [0.165, 0.202, 0.236, 0.32]) {
      const hit = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(group)[0]
      assert.ok(hit?.object.material.map?.isCanvasTexture, [x, y, hit?.point.z])
    }
  }
})

test('The 3F and platform showcases fit their fixtures, with a single atlas per floor', async () => {
  const { bridgePublic, bridgePaid, platformShops } = await import('../../../src/stations/osaka/station/jrStandsLayout.ts')
  const { scene } = await render()
  const bridge = scene.getObjectByName('Bridge Gate shops')
  const platform = scene.getObjectByName('Platform 11 shops')
  assert.ok(bridge && platform)
  geometry(bridge, [bridgePublic, ...bridgePaid], 160000)
  geometry(platform, platformShops, 90000)
  for (const word of ['iicot', '駅弁', 'Heart-in', '旅']) assert.ok(words.has(word), word)
  fronts(platform, platformShops)
  fronts(bridge, [bridgePublic, bridgePaid[1]])
  const [iicot] = bridgePaid
  assert.ok(shot(bridge, iicot, 2.7)[0]?.object.material.map?.isCanvasTexture)
  assert.ok(shot(bridge, iicot, 0.658)[0]?.distance < 3.25)
})

test('Menya has seats under the long wall menu, a screened standing counter, and a sliding entrance',async()=>{
  const {scene,update}=await render()
  const {menyaSeats,menyaDoor}=await import('../../../src/stations/osaka/station/menyaLayout.ts')
  const rack=scene.getObjectByName('Midosuji paid shops')
  for(const s of menyaSeats) {
    const ray=new Raycaster(new Vector3(s.x,.634,s.z),new Vector3(0,-1,0),0,.216)
    const hit=ray.intersectObject(rack,true)[0]
    assert.ok(hit && Math.abs(hit.point.y-s.height)<.009,s.id)
  }
  const s=midoPaid.find(a=>a.kind==='menya')
  const bar=shot(rack,s,1.468).find(h=>h.distance>3.45 && h.distance<4.76)
  assert.ok(bar,'the open upper part of the partition has a frame')
  const door=scene.getObjectByName(menyaDoor.id+' automatic door')
  assert.ok(door)
  const visibleGap=(x)=>{
    update({x,y:0,z:menyaDoor.z})
    scene.updateMatrixWorld(true)
    const hits=new Raycaster(new Vector3(menyaDoor.x+0.22,1.027,menyaDoor.z+0.258),new Vector3(-1,0,0),0,.44)
      .intersectObject(door,true)
    return !hits.length
  }
  assert.equal(visibleGap(menyaDoor.x+2.92),false)
  assert.equal(visibleGap(menyaDoor.x+0.46),true)
  assert.equal(visibleGap(menyaDoor.x-0.52),true)
  assert.equal(visibleGap(menyaDoor.x-2.71),false)
  for(const dir of [-1,1]){
    const near=new Vector3(60.407,1.38,menyaDoor.z+dir*1.058)
    update({x:near.x,y:0,z:near.z})
    scene.updateMatrixWorld(true)
    const touch=new Raycaster(near,new Vector3(1,0,0),0,0.27).intersectObject(door,true)
    assert.equal(touch.length,0,'door sliding behind its jamb leaves the player capsule clear')
  }
})
