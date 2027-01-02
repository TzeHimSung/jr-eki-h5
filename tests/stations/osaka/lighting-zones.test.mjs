import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { decodeLight } from '../../../src/core/bakedLight.ts'
import { stations } from '../../../src/stations/registry.ts'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { contains, rampPoint } from '../../../src/core/world.ts'
import { areas, places, ramps, start } from '../../../src/stations/osaka/world.ts'
import { platformAt, platforms } from '../../../src/stations/osaka/rail/railProfiles.ts'
import { westPiers } from '../../../src/stations/osaka/layout.ts'
import { akatsukiPortal } from '../../../src/stations/osaka/station/akatsukiLayout.ts'
import { screen } from '../../../src/stations/osaka/station/midoStreetLayout.ts'
import { hourglassPosts } from '../../../src/stations/osaka/station/tokiPlazaLayout.ts'
import { westBank } from '../../../src/stations/osaka/station/westTransferLayout.ts'

function place(id) {
  const p = places.find((p) => p.id === id)
  assert.ok(p, id)
  return p
}

test('the eight lighting profiles follow station floors, including covered and open squares', async () => {
  // No canvas, renderer or visit is required to classify a point.
  const { resolveLightingZone: zone } = await import('../../../src/stations/osaka/station/lightingZones.ts')
  for (const [id, locations] of [
    ['outdoorDusk', ['northPark', 'umekitaPlaza', { x: -159, y: 6, z: -395 }]],
    ['greatRoof5f', ['tokiPlaza', 'tokiGold', 'northSouthBridge', 'bridgeGate']],
    ['atriumWarm', [start, 'atriumPlaza', { x: 0, y: 12, z: -66 }, { x: -14, y: 18, z: -52 }]],
    ['concourse1f', ['centralGate', 'westGate', 'midosujiGate', 'ekiMarche', 'southGatePlaza', 'waterClock']],
    ['mezzanineM2', ['centralPassageM2', 'sakuraStairsM2', { x: 82, y: 3, z: -52 }]],
    ['elevatedPlatform', Array.from({ length: 11 }, (_, i) => 'track' + (i + 1))],
    ['umekitaFuture', ['umekitaGate', 'jrWestLaboWall', 'westTransfer', 'track21', 'track22', 'track23', 'track24',
      platformAt(platforms.find((p) => p.number === 21), -109)]],
    ['undergroundMall', ['crost', 'whity', { x: -60, y: -12, z: -82 }, { x: -120, y: -6, z: -134 }]],
  ]) {
    for (const location of locations) {
      const p = typeof location === 'string' ? place(location) : location
      assert.equal(zone(p, false).id, id, p.id ?? JSON.stringify(p))
    }
  }
  assert.notEqual(zone(place('northPark'), true).id, 'outdoorDusk')
  assert.equal(zone(place('centralPassageM2'), false).pointHeight, 2.02)
  assert.equal(zone(place('sakurabashiGate'), false).pointHeight, 2.32)
  assert.equal(zone(place('centralGate'), false).pointHeight, 3.25)
  const cool = zone(place('umekitaGate'), false)
  assert.ok(cool.fogDensity < 0.0006)
  assert.equal(cool.envIntensity, 0.72)
})

test('the upper half of a covered flight does not pick up outdoor fog in the slab opening', async () => {
  const { resolveLightingZone: zone } = await import('../../../src/stations/osaka/station/lightingZones.ts')
  const climb = ramps.find((r) => r.from.y === 12 && r.from.z === -54 && r.to.y === 18)
  for (const fraction of [0.25, 0.5, 0.75]) {
    assert.equal(zone(rampPoint(climb, climb.length * fraction), false).id, 'greatRoof5f')
    assert.equal(zone(rampPoint(westBank.steps, westBank.length * fraction), false).id, 'umekitaFuture')
  }
})

// Capture world-space gradient centres on the actual canvas used by each slab.
async function environment(t) {
  const previous = globalThis.document
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  globalThis.document = {
    createElement() {
      const washes = []
      const ctx = new Proxy({
        createRadialGradient(x, z) {
          return { addColorStop: (stop, color) => { if (stop === 0) washes.push({ x, z, color }) } }
        },
      }, { get: (target, name) => target[name] ?? (() => ctx) })
      return { getContext: () => ctx, washes }
    },
  }
  return import('../../../src/stations/osaka/station/environment.ts')
}

const release = (scene) => disposeScene(scene, { dispose() {}, forceContextLoss() {} })
const points = (scene) => scene.children.filter((o) => o.isPointLight)

test('the shipped atlas follows the indoor rig, separates storeys and keeps local lights alive', async t => {
  const { light } = await environment(t)
  const { stationTools } = await import('../../../src/stations/osaka/tools.ts')
  const path = stations.find(s => s.id === stationTools.id).bakedLighting
  const bytes = gunzipSync(readFileSync(new URL('../../../public/' + path, import.meta.url)))
  const { header, pages, depth, bounce } = decodeLight(bytes, 8192)
  assert.deepEqual(header.key, stationTools.lightBake.key)
  assert.ok(depth.some(Boolean) && bounce.some((x, i) => x > 0 && i % 4 !== 3))
  const { origin, size } = header
  function lookup({ x, y, z }) {
    const u = Math.floor(x / 16) - origin[0], v = Math.floor(z / 16) - origin[2]
    const i = ((v * size[1] + Math.floor(y * 2) - origin[1]) * size[0] + u) * 4
    assert.ok(pages[i + 3] > 0)
    assert.equal((pages[i + 2] + origin[1]) / 2 + (pages[i + 3] >> 2) / 20, y)
    return pages[i] + 256 * pages[i + 1]
  }
  lookup(start)
  lookup(place('bridgeGate'))
  const lobby = { x: 23, z: -73.33 }
  assert.equal(new Set([-6, 0, 6].map(y => lookup({ ...lobby, y }))).size, 3)
  const scene = new T.Scene(), tick = light(scene, undefined, header.key)
  const sun = scene.children.find(o => o.isDirectionalLight)
  for (const [i, p] of [start, place('northPark'), place('bridgeGate')].entries()) {
    tick(i * 10, p)
    assert.equal(sun.castShadow, false)
    assert.deepEqual(sun.position.toArray(), header.key)
    assert.ok(points(scene).some(l => l.intensity > 0))
  }
  release(scene)
})

test('the grid never pierces M2 or its soffits, even on the first frame after a higher ceiling', async (t) => {
  const { light } = await environment(t)
  const scene = new T.Scene()
  const tick = light(scene)
  const lamps = points(scene).slice(0, 4)
  tick(0, place('tokiPlaza'))
  const highBay = lamps[0].position.y
  const fog = scene.fog
  const m2 = place('centralPassageM2')
  tick(1 / 60, m2)
  for (const lamp of lamps) assert.ok(lamp.position.y <= m2.y + 2.02, String(lamp.position.y))
  assert.equal(highBay, 18 + 3.9)
  assert.ok(scene.environmentIntensity > 0.58 && scene.environmentIntensity < 0.68)
  assert.ok(fog.density > 0.00045 && fog.density < 0.00085)
  for (const p of [place('sakurabashiGate'), { x: -109, y: 0, z: -12 }, { x: 68, y: 0, z: 38.52 }]) {
    tick(2, p)
    for (const lamp of lamps) assert.ok(lamp.position.y <= 2.32)
  }
  tick(8, place('umekitaGate'))
  assert.equal(scene.fog, fog)
  assert.equal(fog.color.getHex(), 0x162230)
  assert.ok(fog.density < 0.0006)
  const hemi = scene.children.find((o) => o.isHemisphereLight)
  assert.deepEqual([hemi.color.getHex(), hemi.groundColor.getHex()], [0xdff0ff, 0x8ea3b8])
  for (const lamp of lamps) {
    assert.ok([0xe6f4ff, 0xd8eeff].includes(lamp.color.getHex()))
    assert.ok(Math.abs(lamp.position.y - (-6 + 3.1)) < 0.001)
  }
  // One metre before the edge, only the x=-33 cells are fully under the slab.
  tick(12, { x: -28, y: 0, z: -12 })
  for (const { position } of lamps)
    if (position.x === -33) assert.equal(position.y, 2.32)
    else assert.ok(position.y > 2.32 && position.y < 3.25)
  release(scene)
})

test('two fixed accents follow the displays, clocks and bridge piers without spilling onto other floors', async (t) => {
  const { light } = await environment(t)
  const scene = new T.Scene()
  const tick = light(scene)
  const pool = points(scene)
  assert.equal(pool.length, 6)
  const accents = pool.slice(4)
  let time = 0
  const visit = (p, program) => {
    tick(++time, p, false, program && { terminal: 'test', program, since: time })
    assert.deepEqual(points(scene).map((l) => l.id), pool.map((l) => l.id))
    return accents.filter((l) => l.intensity > 0)
  }
  const labo = place('jrWestLaboWall')
  const [wall] = visit(labo)
  assert.ok(wall.color.b > wall.color.r)
  visit(labo, 'autumn')
  assert.ok(wall.color.r > wall.color.b)
  assert.equal(visit({ ...labo, y: -12 }).length, 0)
  for (const p of [
    { x: akatsukiPortal.x, y: 0, z: akatsukiPortal.z + 6 },
    { x: screen.x + 3, y: 0, z: screen.z },
    place('atriumPlaza'), place('fountainBoy'), place('waterClock'), place('tokiGold'), place('tokiSilver'),
    ...hourglassPosts.map((p) => ({ ...p, y: 18 })),
    ...westPiers.map((p) => ({ ...p, y: 0 })),
  ]) {
    const active = visit(p)
    assert.ok(active.some((l) => Math.hypot(l.position.x - p.x, l.position.z - p.z) < 14), JSON.stringify(p))
  }
  assert.equal(visit(place('northPark')).length, 0)
  assert.ok(pool.every((l) => l.visible))
  release(scene)
})

test('lit slots survive a ranking swap and fade before being reassigned to another hourglass', async (t) => {
  const { light } = await environment(t)
  const scene = new T.Scene()
  const tick = light(scene)
  const accents = points(scene).slice(4)
  const post = (x) => ({ x, y: 18, z: hourglassPosts[0].z })
  tick(0, post(-10))
  const left = accents.find((l) => l.position.x === -13.5)
  const right = accents.find((l) => l.position.x === -4.5)
  tick(1 / 60, post(-8))
  assert.deepEqual([left.position.x, right.position.x], [-13.5, -4.5])
  const before = left.intensity
  tick(2 / 60, post(-3))
  assert.ok(left.intensity > 0 && left.intensity < before && left.position.x === -13.5)
  for (let frame = 3; frame <= 60; frame++) {
    const prior = left.intensity
    const x = left.position.x
    tick(frame / 60, post(-3))
    if (left.position.x !== x) assert.ok(prior < 0.05)
    assert.ok(right.intensity > 0 && right.position.x === -4.5)
  }
  assert.ok(left.position.x === 4.5 && left.intensity > 0)
  release(scene)
})

test('linear half-float IBL has overhead HDR banks, a twilight zenith and visit-local disposal', async (t) => {
  const { light } = await environment(t)
  const scene = new T.Scene()
  let previous
  for (let i = 0; i < 2; i++) {
    light(scene)
    const env = scene.environment
    assert.ok(env.isDataTexture && env.version > 0)
    assert.notEqual(env, previous)
    assert.equal(env.type, T.HalfFloatType)
    assert.equal(env.format, T.RGBAFormat)
    assert.equal(env.mapping, T.EquirectangularReflectionMapping)
    assert.equal(env.colorSpace, T.LinearSRGBColorSpace)
    assert.deepEqual([env.minFilter, env.magFilter, env.generateMipmaps], [T.LinearFilter, T.LinearFilter, false])
    const { data, width, height } = env.image
    assert.deepEqual([width, height, data.byteLength], [512, 256, 1024 ** 2])
    const read = (x, y, c) => T.DataUtils.fromHalfFloat(data[4 * (x + y * width) + c])
    assert.ok(read(0, 255, 2) > 0.2 && read(0, 255, 0) < 0.05)
    let peaks = 0, windows = 0
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const g = read(x, y, 1)
      assert.ok(Number.isFinite(g) && g >= 0 && read(x, y, 3) === 1)
      if (y > 160 && g > 2.5) peaks++
      if (Math.abs(y - 128) < 14 && g > 1) windows++
    }
    assert.ok(peaks > 100 && windows > 50)
    let disposals = 0
    env.addEventListener('dispose', () => disposals++)
    release(scene)
    assert.equal(disposals, 1)
    assert.equal(scene.environment, null)
    previous = env
  }
})

test('existing slab canvases cover both sets of curved islands, LABO and the covered plazas', async (t) => {
  const { ground } = await environment(t)
  const { surfaces } = await import('../../../src/core/runtime/materials.ts')
  const visit = new AbortController()
  const { stone } = await surfaces({ loadAsync: async () => new T.Texture() }, visit.signal)
  const scene = new T.Scene()
  ground(scene, stone)
  const slabs = scene.children.filter((o) => o.userData.bake)
  const pixels = slabs.reduce((sum, o) => sum + o.userData.bake.image.width * o.userData.bake.image.height, 0)
  assert.ok(pixels > 0 && pixels < 3 * 2048 ** 2, String(pixels))
  const pbr = slabs.map((o) => o.material).filter((m) => m.normalMap && m.roughnessMap && m.aoMap && m.metalnessMap)
  assert.ok(new Set(pbr).size > 4)
  t.diagnostic(`${pixels} floor light-map pixels; ${new Set(pbr).size} PBR slab materials`)
  const at = (y) => slabs.find((o) => Math.abs(o.position.y - y) < 0.01).userData.bake.image.washes
  for (const a of areas.filter((a) => a.style === 'platform')) {
    const color = a.y === 6 ? '#eaf3ff90' : '#d6f0ff9a'
    const pools = at(a.y).filter((p) => p.color === color && contains(a, p.x, p.z))
    assert.ok(pools.length > 10 && pools.some((p) => p.x < a.x0 + 14) && pools.some((p) => p.x > a.x1 - 14))
  }
  const near = (p, radius) => at(p.y).filter((w) => Math.hypot(w.x - p.x, w.z - p.z) < radius)
  assert.ok(near(place('umekitaGate'), 8).some((w) => w.color === '#dceeff92'))
  assert.ok(near(place('jrWestLaboWall'), 10).some((w) => w.color === '#ffe2b888'))
  assert.ok(near(place('southGatePlaza'), 6).length && near(place('fountainBoy'), 3).length)
  assert.ok(near({ x: -10.4, y: 18, z: 9 }, 1).length)
  release(scene)
  visit.abort()
})
