import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Color, InstancedMesh, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { contains, inRing, within } from '../../../src/core/world.ts'

const walks = [
  ['hepFive', [300, 45], [343, 45], [378, 49], [389, 58]],
  ['hepNavio', [300, 45], [335, 64], [337.7, 91], [345.5, 97.2], [356, 106]],
  ['skyBuilding', [-228, -467], [-304.34, -520.99], [-283.62, -550.43]],
  ['skyGarden', [-304.34, -520.99], [-314.7, -506.27]],
]

test('each landmark is on a contiguous ground-level approach clear of fixtures', async () => {
  const { landmarkAreas, landmarkFixtures, landmarkPins } = await import(
    '../../../src/stations/osaka/districts/umekita/landmarkLayout.ts'
  )
  for (const [id, ...route] of walks) {
    const pin = landmarkPins.find((p) => p.id === id)
    assert.ok(pin?.zh && pin.en && pin.jp, id)
    assert.ok(Math.hypot(pin.x - route.at(-1)[0], pin.z - route.at(-1)[1]) < 0.1, id)
    for (const [i, [x, z]] of route.slice(1).entries()) {
      const [a, b] = route[i]
      const n = Math.ceil(Math.hypot(x - a, z - b) * 2)
      for (let j = 0; j <= n; j++) {
        const u = a + ((x - a) * j) / n
        const v = b + ((z - b) * j) / n
        const location = id + ' at ' + [u, v]
        assert.ok(
          landmarkAreas.some((area) => area.y === 0 && area.ring && inRing(area.ring, u, v)),
          location,
        )
        assert.ok(
          !landmarkFixtures.some((f) => (f.ring ? contains(f, u, v, 0.7) : within(f, u, v, 0.7))),
          location,
        )
      }
    }
  }
})

// Only canvas painting is stubbed. All meshes and animation matrices are real.
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const scene = new Scene()
let tick
async function render(time, point) {
  if (!tick) {
    const { landmarks } = await import('../../../src/stations/osaka/districts/umekita/landmarks.ts')
    tick = landmarks(scene)
  }
  tick(time, point)
  scene.updateMatrixWorld()
}

test('HEP carries 52 upright cabins through one 75 m rotation every 15 minutes', async () => {
  const p = { x: 345, y: 0, z: 56 }
  await render(0, p)
  const windows = scene.getObjectByName('HEP FIVE cabin glazing')
  assert.ok(windows?.isInstancedMesh)
  assert.equal(windows.count, 52)
  const positions = () =>
    Array.from({ length: windows.count }, (_, i) => {
      const matrix = new Matrix4()
      windows.getMatrixAt(i, matrix)
      matrix.premultiply(windows.matrixWorld)
      const up = new Vector3(0, 1, 0).transformDirection(matrix)
      assert.ok(up.y > 0.9999, 'tilted cabin ' + i)
      return new Vector3().setFromMatrixPosition(matrix)
    })
  const start = positions()
  assert.equal(new Set(start.map((p) => p.toArray().join(','))).size, 52)
  assert.ok(Math.abs(Math.max(...start.map((p) => p.y)) - 104.5) < 1)
  for (const [time, chord] of [
    [60, 75 * Math.sin(Math.PI / 15)],
    [225, 75 / Math.SQRT2],
    [450, 75],
    [900, 0],
  ]) {
    await render(time, p)
    positions().forEach((v, i) => assert.ok(Math.abs(v.distanceTo(start[i]) - chord) < 0.01))
  }
})

test('the ground passages are open and lead into furnished spaces below the landmarks', async () => {
  for (const [name, ...route] of walks) {
    const [X, Z] = route.at(-1)
    await render(30, { x: X, y: 0, z: Z })
    for (const [i, [x, z]] of route.slice(1).entries()) {
      const [a, b] = route[i]
      const ray = new Raycaster(
        new Vector3(a, 1.6, b),
        new Vector3(x - a, 0, z - b).normalize(),
        0,
        Math.hypot(x - a, z - b),
      )
      assert.equal(ray.intersectObject(scene).length, 0, name + ' blocked at ' + [a, b])
    }
    if (name.startsWith('hep')) {
      const interiorScene = new Scene()
      if (name === 'hepFive') {
        const { hepFiveArt } = await import('../../../src/stations/osaka/districts/east/hepFiveArt.ts')
        hepFiveArt(interiorScene)({ x: X, y: 0, z: Z })
      } else {
        const { hepNavioArt } = await import('../../../src/stations/osaka/districts/east/hepNavioArt.ts')
        hepNavioArt(interiorScene)({ x: X, y: 0, z: Z })
      }
      interiorScene.updateMatrixWorld(true)
      const back = new Raycaster(new Vector3(X, 1.6, Z), new Vector3(0.78, 0, 0.63).normalize(), 0, 45)
      assert.ok(back.intersectObject(interiorScene).length, name + ' multi-floor interior missing rear backdrop')
    }
  }
  const up = new Raycaster(new Vector3(-283.62, 1.6, -550.43), new Vector3(0, 1, 0))
  assert.equal(up.intersectObject(scene).length, 0, 'open centre of the Sky Building crater')
  up.ray.origin.x += 15
  assert.ok(
    up.intersectObject(scene).some(({ point }) => point.y > 150),
    'missing rooftop rim',
  )
})

test('the opaque observation deck joins both towers around the central aperture', async () => {
  const { sky, sitePoint } = await import('../../../src/stations/osaka/districts/umekita/landmarkLayout.ts')
  await render(4, { x: sky.x, y: 0, z: sky.z })
  for (const u of [-26, -21, -16, 16, 21, 26]) {
    for (const v of [-27, -17, 0, 17, 27]) {
      const [x, z] = sitePoint(sky, u, v)
      const ray = new Raycaster(new Vector3(x, 151, z), new Vector3(0, 1, 0), 0, 4)
      assert.ok(
        ray.intersectObject(scene).some(({ object }) => object.material.map && !object.material.transparent),
        'missing soffit at ' + [u, v],
      )
    }
  }
})

test('landmarks are batched, with only the skyline visible across town and nothing below ground', async () => {
  async function meshes(x, y, z) {
    await render(30, { x, y, z })
    let count = 0
    scene.traverseVisible((o) => {
      if (o.isMesh) count++
    })
    return count
  }
  const far = await meshes(0, 0, 3)
  assert.ok(far > 0 && far < 48, 'skyline draws: ' + far)
  for (const [x, z] of [
    [378, 49],
    [-283, -550],
  ]) {
    const near = await meshes(x, 0, z)
    assert.ok(near > far && near < 105, 'close draws: ' + near)
    assert.equal(await meshes(x, -6, z), 0)
  }
})

test('the forest path passes between flowing pools and ends at the two glazed lobbies', async () => {
  const { sky, sitePoint } = await import('../../../src/stations/osaka/districts/umekita/landmarkLayout.ts')
  const p = { x: -314.7, y: 0, z: -506.27 }
  await render(0, p)
  for (const side of [-1, 1]) {
    const [x, z] = sitePoint(sky, side * 6, 46.5)
    const water = new Raycaster(new Vector3(x, 2, z), new Vector3(0, -1, 0), 0, 2)
      .intersectObject(scene)
      .find(({ object }) => object.material.normalMap)
    assert.ok(water, 'missing water on side ' + side)
    const tex = water.object.material.normalMap
    const before = tex.offset.clone()
    await render(2 * side, p)
    assert.notDeepEqual(tex.offset, before)
    const [X, Z] = sitePoint(sky, 19 * side, 0)
    const ray = new Raycaster(
      new Vector3(sky.x, 1.6, sky.z),
      new Vector3(X - sky.x, 0, Z - sky.z).normalize(),
      0,
      21,
    )
    const facade = ray.intersectObject(scene)
    assert.ok(
      facade.some(({ object }) => object.material.transparent),
      'missing glass on side ' + side,
    )
    assert.ok(
      facade.every(({ distance }) => distance > 18),
      'lobby projects over the walk',
    )
  }
})

test('HEP window displays include distinct tenant prints and three-dimensional merchandise', async () => {
  const { five, navio, sitePoint } = await import('../../../src/stations/osaka/districts/umekita/landmarkLayout.ts')
  for (const site of [five, navio]) {
    await render(14, { x: site.x, y: 0, z: site.z })
    const prints = new Set()
    let models = 0
    const dir = new Vector3(-Math.sin(site.yaw), 0, -Math.cos(site.yaw))
    for (let u = -20; u < -8; u += 0.21) {
      const [x, z] = sitePoint(site, u, 2)
      const ray = new Raycaster(new Vector3(x, 1.42, z), dir, 1.46, 1.975)
      for (const { object } of ray.intersectObject(scene)) {
        if (object.material.map) prints.add(object.material.map)
        if (!object.material.transparent && object.geometry.type !== 'PlaneGeometry') models++
      }
    }
    assert.ok(prints.size >= 2, 'identical display windows at ' + site.x)
    assert.ok(models >= 4, 'missing merchandise at ' + site.x)
  }
})

test('UMEDA SKY BUILDING Christmas 2026 renders animated 25 m Starlight LED tree and 4 Wonder Christmas Marche stalls', async () => {
  const { sky, skyTree, wonderStalls, sitePoint } = await import('../../../src/stations/osaka/districts/umekita/landmarkLayout.ts')
  const w = await import('../../../src/stations/osaka/world.ts')
  const pin = w.places.find((p) => p.id === 'skyChristmas')
  assert.ok(pin && pin.y === 0 && w.walkY(pin.x, 0, pin.z, 0.5) === 0, 'skyChristmas pin must be walkable')
  const [tx, tz] = sitePoint(sky, skyTree.x, skyTree.z)
  assert.equal(w.walkY(tx, 0, tz), undefined, '25 m tree dais must block walking')
  for (const s of wonderStalls) {
    const [sx, sz] = sitePoint(sky, s.x, s.z)
    assert.equal(w.walkY(sx, 0, sz), undefined, `stall ${s.title} must block walking`)
  }
  await render(0, { x: sky.x, y: 0, z: sky.z })
  const leds = scene.getObjectByName('Sky Building Starlight LEDs')
  assert.ok(leds instanceof InstancedMesh && leds.count === 840, 'Starlight LED mapping mesh missing')
  const c0 = new Color(),
    c1 = new Color()
  leds.getColorAt(0, c0)
  await render(3.2, { x: sky.x, y: 0, z: sky.z })
  leds.getColorAt(0, c1)
  assert.ok(!c0.equals(c1), 'Starlight LED mapping colors should animate over time')
})

test('The Sky Building lights resume safely when a long visit leaves JR Umekita exit 1', async () => {
  const { umekitaExitViews } = await import('../../../src/stations/osaka/station/umekitaExits.ts')
  const point = (suffix) => {
    const [, x, y, z] = umekitaExitViews.find(([name]) => name.endsWith(suffix))
    return { x, y, z }
  }
  const stairs = point('b1-one-steps'), street = point('1f-one-lip')
  await render(0, street)
  const leds = scene.getObjectByName('Sky Building Starlight LEDs')
  assert.ok(leds?.instanceColor)
  const colors = leds.instanceColor
  // The first light used to cross a negative palette index at 277.805 s.
  for (const time of [277.804, 277.806, 300, 600, 3600, 86400]) {
    const version = colors.version
    await render(time - 0.001, stairs)
    assert.equal(colors.version, version, 'inactive underground')
    await render(time, street)
    assert.ok(colors.version > version, 'resumed at ' + time)
    assert.ok(colors.array.every(Number.isFinite), 'finite RGB values at ' + time)
  }
})

test('HEP FIVE entrance forecourt hosts BEYOND KAWAII CHRISTMAS 2026 Tokachi fir tree', async () => {
  const { five, hepTree, sitePoint } = await import('../../../src/stations/osaka/districts/umekita/landmarkLayout.ts')
  const w = await import('../../../src/stations/osaka/world.ts')
  const [tx, tz] = sitePoint(five, hepTree.u, hepTree.v)
  assert.equal(w.walkY(tx, 0, tz), undefined, 'HEP FIVE tree dais must block walking')
  const [vx, vz] = sitePoint(five, hepTree.u, hepTree.v + 3.2)
  assert.equal(w.walkY(vx, 0, vz), 0, 'HEP FIVE tree forecourt viewing apron must stay open')
  await render(0, { x: five.x, y: 0, z: five.z })
  const matNames = new Set()
  scene.traverse((o) => {
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
    for (const m of mats) if (m?.name) matNames.add(m.name)
  })
  assert.ok(matNames.has('HEP FIVE Christmas 2026 plaque'), 'missing HEP FIVE Christmas 2026 plaque')
})
