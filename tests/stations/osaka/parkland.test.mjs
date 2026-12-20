import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { contains, inRing, onRamp } from '../../../src/core/world.ts'
import { project } from '../../../src/stations/osaka/city/traffic.ts'

const read = (file) => JSON.parse(readFileSync(new URL('../../../public/stations/osaka/' + file, import.meta.url), 'utf8'))
const { paths } = read('walkways.json')
const data = read('street.json')
const walk = ['w1313936486', 'w1313936489', 'w1313936490']
const route = walk.flatMap((id, i) => paths.find((p) => p.id === id).points.slice(i ? 1 : 0))

const layout = () => import('../../../src/stations/osaka/districts/umekita/greenLayout.ts')

test('Hirameki follows all three mapped ways, including both turns and the road crossing', async () => {
  const { hirameki, onHirameki, piers } = await layout()
  assert.deepEqual(hirameki, route)
  for (const [i, [x, z]] of route.entries()) {
    assert.ok(onHirameki(x, z))
    if (!i) continue
    const [X, Z] = route[i - 1]
    const l = Math.hypot(x - X, z - Z)
    for (const side of [-2, 2])
      assert.ok(onHirameki((x + X) / 2 + (side * (z - Z)) / l, (z + Z) / 2 - (side * (x - X)) / l))
  }
  for (const [x, z] of [
    [-179, -149],
    [-113, -408],
    [-56, -481],
    [0, -126],
  ])
    assert.equal(onHirameki(x, z), false)
  assert.ok(piers.length >= 12)
  for (const [x, z] of piers) assert.ok(project(route, x, z).distance < 1.9, 'pier outside deck')
})

test('the North Park groves and bridge piers reserve space without fencing the mapped trails or stairs', async () => {
  const { green, parkTrees, piers } = await layout()
  const { ramps } = await import('../../../src/stations/osaka/layout.ts')
  const local = paths.filter(
    (p) => p.y === 0 && !p.area && p.points.some(([x, z]) => x > -290 && x < -10 && z < -150 && z > -520),
  )
  const ponds = data.landscape.filter((p) => ['w1313936495', 'w1576682310', 'w1576682327'].includes(p.id))
  const woods = data.landscape.find((p) => p.id === 'w385292810')
  assert.ok(parkTrees.filter(([x, z]) => inRing(woods.points, x, z)).length >= 100)
  assert.ok(parkTrees.filter(([, z]) => z > -350).length >= 50)
  for (const [x, z] of [...parkTrees, ...piers]) {
    const id = [x, z].join(',')
    assert.ok(
      green.fixtures.some((f) => f.y === 0 && contains(f, x, z)),
      'missing footprint ' + id,
    )
    assert.ok(!ponds.some((a) => inRing(a.points, x, z)), 'in water ' + id)
    assert.ok(!ramps.some((r) => r.from.y === 0 && onRamp(r, x, z, 0.65)), 'on stair ' + id)
    const path = local.find((p) => project(p.points, x, z).distance < 1.38)
    assert.ok(!path, 'blocked ' + path?.id + ' at ' + id)
  }
  for (const [x, z] of [
    [-169, -221],
    [-127, -412],
    [-66, -370],
    [-143, -391],
    [-163, -323],
    [-83, -463],
  ])
    assert.ok(!green.fixtures.some((f) => f.y === 0 && contains(f, x, z, 0.68)), 'blocked landmark ' + [x, z])
})

test('the survey traces and new park pins remain on the public routes, including the path behind the cascade', async () => {
  const { green, parkWays } = await layout()
  const { walkY } = await import('../../../src/stations/osaka/world.ts')
  for (const [id, points] of Object.entries(parkWays)) {
    const path = paths.find((p) => p.id === id)
    assert.deepEqual(points, path?.points, id)
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i]
      const n = Math.ceil(Math.hypot(x - X, z - Z) * 2)
      for (let j = 0; j <= n; j++) {
        const u = x + ((X - x) * j) / n,
          v = z + ((Z - z) * j) / n
        assert.equal(walkY(u, 0, v, 0.52), 0, id + ' at ' + [u, v])
      }
    }
  }
  assert.ok(green.pins.some((p) => p.id === 'umekitaFalls'))
  for (const p of green.pins) assert.equal(walkY(p.x, p.y, p.z, 0.4), p.y, p.id)
})

test('the dark stone banks and viewing seats are solid but the passage under the lip stays open', async () => {
  const { green } = await layout()
  for (const [x, z] of [
    [-60, -423.7],
    [-88.9, -393.8],
    [-104.4, -460.3],
    [-78.5, -390.1],
  ])
    assert.ok(
      green.fixtures.some((f) => contains(f, x, z, 0.1)),
      'missing wall or seat ' + [x, z],
    )
  const passage = paths.find((p) => p.id === 'w1582608170')
  for (const [x, z] of passage.points) assert.ok(!green.fixtures.some((f) => contains(f, x, z, 0.91)))
})

test('the forest staircases follow the four mapped flights via their intermediate landings', async () => {
  const { ramps, walkY } = await import('../../../src/stations/osaka/world.ts')
  for (const [id, y] of [
    ['w1582608166', 0],
    ['w1582609588', 3],
    ['w1347368414', 0],
    ['w1582806932', 3],
  ]) {
    const [[x, z], [X, Z]] = data.walkways.find((r) => r.id === id).points
    const ramp = ramps.find((r) => Math.hypot(r.from.x - x, r.from.z - z) < 0.14)
    assert.equal(ramp?.from.y, y, id)
    assert.equal(ramp.to.y, y + 3)
    assert.ok(Math.hypot(ramp.to.x - X, ramp.to.z - Z) < 0.14)
    for (const t of [0, 0.5, 1])
      assert.ok(Math.abs(walkY(x + (X - x) * t, y + 3 * t, z + (Z - z) * t) - y - 3 * t) < 0.01)
  }
})

// The canvas pixels are not read back; check the actual meshes and their UVs.
const ctx = new Proxy(
  {},
  {
    get: (_, name) =>
      name === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ctx,
  },
)
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

async function art(name) {
  const url = new URL('../../../src/stations/osaka/districts/umekita/' + name + '.ts', import.meta.url)
  assert.ok(existsSync(url), 'missing ' + name)
  return import(url)
}

test('the timber overlay follows the elevated bends and does not bridge the stair holes', async () => {
  const { parkDeck } = await art('parkDeck')
  const scene = new Scene()
  parkDeck(scene)
  scene.updateMatrixWorld()
  const floor = (x, z) =>
    new Raycaster(new Vector3(x, 6.4, z), new Vector3(0, -1, 0), 0, 0.4).intersectObject(scene)[0]
  for (let i = 1; i < route.length; i++) {
    const [x, z] = route[i - 1],
      [X, Z] = route[i]
    const hit = floor((x + X) / 2, (z + Z) / 2)
    assert.ok(hit?.object.material.map, 'missing deck segment ' + i)
    assert.ok(Number.isFinite(hit.uv.x + hit.uv.y))
  }
  for (const [x, z] of [
    [-153, -320.1],
    [-154.63, -397.6],
    [-73.4, -475.96],
  ])
    assert.equal(floor(x, z), undefined, 'stairs at ' + [x, z])
  // Oblique triangles left by the boolean floor cuts must not bend a
  // transverse board in two. Sample the visible seam at the south bend.
  const plank = Array.from({ length: 16 }, (_, i) => floor(-142 + i * 0.2, -277).uv.y * 4.48)
  assert.ok(Math.max(...plank) - Math.min(...plank) < 0.3)
  for (let i = 2; i < plank.length; i++)
    assert.ok(Math.abs(plank[i] - 2 * plank[i - 1] + plank[i - 2]) < 0.016)
})

test('the balustrade uses spaced gold fins and a slim metal handrail, not an opaque panel', async () => {
  const { hiramekiRail } = await art('parkDeck')
  const { Batch, steel } = await import('../../../src/core/art.ts')
  const scene = new Scene(),
    b = new Batch(scene)
  hiramekiRail(b, -151, -359, 0.144, 2.4)
  b.finish()
  const fins = scene.children.find((m) => m.count >= 16)
  assert.ok(fins)
  const index = Math.floor(fins.count / 2)
  const [r, g, blue] = fins.instanceColor.array.slice(index * 3, index * 3 + 3)
  assert.ok(r > g && g > blue)
  const m = new Matrix4()
  fins.getMatrixAt(index, m)
  assert.ok(new Vector3().setFromMatrixScale(m).x < 0.09, 'fins obscure oblique views of the lawn')
  assert.ok(scene.children.some((m) => m.material === steel && m.count < 12))
})

test('granite follows the arrival plaza, fountain ring, forest crossing and waterfall passage', async () => {
  const { parkPaths } = await art('parkPaving')
  const scene = new Scene()
  parkPaths(scene)
  scene.updateMatrixWorld()
  const ground = (x, z) =>
    new Raycaster(new Vector3(x, 0.6, z), new Vector3(0, -1, 0), 0, 0.6).intersectObject(scene)[0]
  for (const [x, z] of [
    [-169, -221],
    [-179, -297],
    [-179, -148],
    [-108.9, -427.3],
    [-65.5, -400],
    [-65.9, -402.7],
    [-134.2, -409.4],
    [-134.2, -413],
    [-122.9, -387.6],
  ]) {
    const hit = ground(x, z)
    assert.ok(hit?.face.normal.y > 0.99 && hit.object.material.map, 'no paving at ' + [x, z])
    assert.ok(Number.isFinite(hit.uv.x + hit.uv.y))
  }
  for (const [x, z] of [
    [-120, -444],
    [-90, -416],
    [-200, -297],
    [-192, -265],
  ])
    assert.equal(ground(x, z), undefined, 'stone across water or lawn at ' + [x, z])
})

test('winter turf covers the three surveyed meadows, not the water or event plaza', async () => {
  const { parkTurf } = await art('parkPaving')
  const scene = new Scene()
  parkTurf(scene, data)
  const ground = (x, z) =>
    new Raycaster(new Vector3(x, 0.3, z), new Vector3(0, -1, 0), 0, 0.3).intersectObject(scene)[0]
  for (const [x, z] of [
    [-192, -265],
    [-137, -427],
    [-91, -437],
  ])
    assert.ok(ground(x, z)?.object.material.map)
  for (const [x, z] of [
    [-120, -444],
    [-90, -416],
    [-200, -297],
    [-192, -220],
  ])
    assert.equal(ground(x, z), undefined, 'turf outside grounds ' + [x, z])
})

test('the three park shells cover the open square and two pavilions without obstructing Hirameki', async () => {
  const { parkRoofs } = await art('parkRoofs')
  const { green, kitchen } = await layout()
  const scene = new Scene()
  parkRoofs(scene)
  scene.updateMatrixWorld()
  const roof = (x, z) =>
    new Raycaster(new Vector3(x, 16, z), new Vector3(0, -1, 0), 0, 16).intersectObject(scene)[0]?.point.y
  const crown = roof(-192, -220)
  assert.ok(crown > 12 && crown < 13.5, 'main roof crest ' + crown)
  assert.ok(roof(-160, -240) > 5 && roof(-124, -266) > 5)
  assert.ok(roof(-146, -402) > 7, 'two-storey cafe by North Park')
  for (const [x, z] of kitchen) assert.ok(roof(x, z) > 4, 'kitchen outside eaves ' + [x, z])
  for (const [x, z] of [
    [-218.6, -217.7],
    [-175.9, -243.8],
    [-161.4, -223],
    [-205.1, -200.3],
  ])
    assert.ok(
      green.fixtures.some((f) => contains(f, x, z, 0.3)),
      'walk under low roof ' + [x, z],
    )
  const publicSpace = new Raycaster(new Vector3(-192, 1.7, -220), new Vector3(0, 0, -1), 0, 27)
  assert.ok(!publicSpace.intersectObject(scene).length)
  const kitchenWindow = new Raycaster(new Vector3(-146, 1.46, -412), new Vector3(0, 0, 1), 0, 14)
  assert.ok(
    kitchenWindow.intersectObject(scene).some((h) => h.object.material.emissive?.r > 0.04),
    'black frontage under the open kitchen',
  )
  const diningWindow = new Raycaster(new Vector3(-146, 6.32, -412), new Vector3(0, 0, 1), 0, 14)
  assert.ok(
    !diningWindow.intersectObject(scene).some((h) => !h.object.material.transparent),
    'blank partition through the middle of the glass dining room',
  )
  const { surfaceAt } = await import('../../../src/stations/osaka/world.ts')
  for (const z of [-403, -402.6, -402]) {
    const landing = new Raycaster(new Vector3(-154, 7.2, z), new Vector3(1, 0, 0), 0, 4)
    const hits = landing.intersectObject(scene)
    assert.ok(hits.length && !hits.some((h) => surfaceAt(h.point.x, 6, z)), 'glass on stair landing at ' + z)
  }
  for (let i = 1; i < route.length; i++) {
    const [a, b] = route[i - 1],
      [x, z] = route[i],
      len = Math.hypot(x - a, z - b)
    const eye = new Raycaster(new Vector3(a, 7.53, b), new Vector3(x - a, 0, z - b).normalize(), 0, len)
    assert.ok(!eye.intersectObject(scene).length, 'blocked elevated walk at segment ' + i)
  }
})

test('the falls spill into the east pool and the stone lintel spans an open public passage', async () => {
  const { parkWater } = await art('parkWater')
  const scene = new Scene()
  const update = parkWater(scene, data)
  scene.updateMatrixWorld()
  const water = (x, z) =>
    new Raycaster(new Vector3(x, 0.8, z), new Vector3(0, -1, 0), 0, 0.9)
      .intersectObject(scene)
      .find((h) => h.object.material.normalMap)
  for (const [x, z] of [
    [-120, -444],
    [-90, -416],
    [-200, -297],
  ])
    assert.ok(water(x, z), 'dry pond ' + [x, z])
  assert.ok(!water(-93, -145), 'Umekita Cellar is a separate structure')
  const apron = new Raycaster(new Vector3(-202, 0.3, -284), new Vector3(0, -1, 0), 0, 0.3)
  assert.ok(
    apron.intersectObject(scene).some((h) => h.object.material.map && !h.object.material.normalMap),
    'gap between the fountain and stone ring',
  )
  const ray = new Raycaster(new Vector3(-66, 1.45, -401), new Vector3(-0.7, 0, -0.7).normalize(), 0, 8)
  const curtain = ray
    .intersectObject(scene)
    .find((h) => h.object.material.transparent && h.object.material.map)
  assert.ok(curtain, 'no water sheet at east edge')
  const foam = new Raycaster(new Vector3(-68.3, 0.7, -404.4), new Vector3(0, -1, 0), 0, 0.7)
    .intersectObject(scene)
    .find((h) => h.object.material.transparent && h.object.material.map)
  assert.ok(foam, 'missing surface aeration')
  const foamU = foam.object.material.map.offset.x
  const sheet = curtain.object.material.map,
    ripples = water(-90, -416).object.material.normalMap
  const v = sheet.offset.y,
    u = ripples.offset.x
  update(1.2)
  assert.notEqual(sheet.offset.y, v)
  assert.notEqual(ripples.offset.x, u)
  assert.notEqual(foam.object.material.map.offset.x, foamU)
  const route = paths.find((p) => p.id === 'w1582608170').points
  for (let i = 1; i < route.length; i++) {
    const [a, b] = route[i - 1],
      [x, z] = route[i]
    const sight = new Raycaster(
      new Vector3(a, 1.7, b),
      new Vector3(x - a, 0, z - b).normalize(),
      0,
      Math.hypot(x - a, z - b),
    )
    assert.equal(sight.intersectObject(scene).length, 0, 'obstruction behind falls')
  }
  const overhead = new Raycaster(new Vector3(-65.5, 1.75, -400), new Vector3(0, 1, 0), 0, 2.1)
  assert.ok(overhead.intersectObject(scene).length, 'no soffit above waterfall walk')
})

test('the park batches winter trees at their solid roots and culls the garden when underground', async (t) => {
  const { parkland } = await art('parkland')
  const { parkTrees } = await layout()
  // Decode the actual bundled geometry in Node; only texture decoding needs a browser.
  globalThis.self = globalThis
  globalThis.createImageBitmap = async () => ({ width: 1024, height: 1024, close() {} })
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async function (path) {
    assert.equal(path, './shared/models/shrubs.glb')
    const bytes = readFileSync(new URL('../../../public/shared/models/shrubs.glb', import.meta.url))
    return this.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
  })
  const scene = new Scene()
  const update = await parkland(scene, data)
  scene.updateMatrixWorld()
  update(1, { x: -127, y: 0, z: -412 })
  const roots = [],
    matrix = new Matrix4(),
    species = new Set()
  let closeShrubs = 0,
    shrubDraws = 0,
    draws = 0
  scene.traverseVisible((m) => {
    if (!m.isInstancedMesh) return
    if (m.material.name === 'shrub_03' && m.userData.drawDistance <= 36) {
      closeShrubs += m.count
      shrubDraws++
    }
    if (!m.material.alphaTest || m.material.name === 'shrub_03') return
    m.geometry.computeBoundingBox()
    const box = m.geometry.boundingBox
    if (box.max.y - box.min.y < 4) return
    species.add(m.geometry.id)
    draws++
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix)
      const { elements: e } = matrix
      roots.push([e[12], e[14]])
      assert.ok(e[13] + box.min.y * e[5] < 0.02, 'floating root')
    }
  })
  for (const [x, z] of parkTrees)
    assert.ok(
      roots.some(([a, b]) => Math.hypot(x - a, z - b) < 0.01),
      'no tree at ' + [x, z],
    )
  assert.ok(species.size >= 3 && draws < 80)
  assert.ok(closeShrubs > 45)
  assert.ok(shrubDraws < 30, 'too many near shrub batches ' + shrubDraws)
  const { guides } = await layout()
  for (const [x, z, yaw] of guides) {
    const ray = new Raycaster(
      new Vector3(x + Math.sin(yaw), 1.41, z + Math.cos(yaw)),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      1.1,
    )
    assert.ok(
      ray.intersectObject(scene).some((h) => h.object.material.map && h.object.material.isMeshBasicMaterial),
      'unmarked wayfinder ' + [x, z],
    )
  }
  for (const p of [
    { x: -165, y: -6, z: -230 },
    { x: 402, y: 0, z: 224 },
  ]) {
    update(3, p)
    let count = 0
    scene.traverseVisible((m) => {
      if (m.isMesh) count++
    })
    assert.equal(count, 0)
  }
})

test('planters share the park vegetation atlas within one visit, never across scenes', async () => {
  const { greeneryKit } = await art('parkFlora')
  assert.equal(typeof greeneryKit, 'function')
  const scene = new Scene(),
    group = new Scene()
  scene.add(group)
  const palette = greeneryKit(scene)
  assert.equal(greeneryKit(group), palette)
  assert.notEqual(greeneryKit(new Scene()).mat, palette.mat)
})
