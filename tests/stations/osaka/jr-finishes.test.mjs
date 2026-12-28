import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, MeshStandardMaterial, Raycaster, Scene, Vector3 } from 'three'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { localPoint, rampPoint } from '../../../src/core/world.ts'
import { gates, westLeading, places, walkY, ramps, start } from '../../../src/stations/osaka/world.ts'
const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }

test('1F, the bridge and Umekita keep independent paving even when the renderer first sees an ordinary slab', async () => {
  const { ground } = await import('../../../src/stations/osaka/station/environment.ts')
  const scene = new Scene()
  const display = { width: 2560, height: 1440, fast: false }
  const update = ground(scene, new MeshStandardMaterial(), display)
  const slabs = scene.children.filter((m) => m.userData.bake)
  let pixels = 0
  for (const slab of slabs) {
    assert.ok(!slab.isReflector && !slab.getRenderTarget, 'paving must not render a second camera')
    assert.ok(slab.receiveShadow && slab.material.isMeshStandardMaterial)
    const { width, height } = slab.userData.bake.image
    pixels += width * height
    const shader = { vertexShader: '', fragmentShader: '', uniforms: {} }
    slab.material.onBeforeCompile(shader)
    const { x, y, z } = shader.uniforms.spillTransform.value
    assert.equal(z, 2048 / 1536, 'keep the original light map texel density')
    assert.ok(Number.isInteger(x) && Number.isInteger(y), 'preserve the texel grid')
    const p = slab.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * z + x
      const v = -p.getY(i) * z + y // local Y points towards negative world Z
      assert.ok(u >= 16 && u <= width - 16 && v >= 16 && v <= height - 16)
    }
  }
  assert.ok(pixels < 3 * 2048 ** 2, 'avoid a city-sized light map per floor')
  const at = (y) => slabs.find((m) => Math.abs(m.position.y - y) < 0.006).material
  const code = (m) => {
    const s = {
      uniforms: {},
      vertexShader: '#include <begin_vertex>',
      fragmentShader: '#include <color_fragment>',
    }
    m.onBeforeCompile(s)
    return s.fragmentShader
  }
  const materials = [3, 0, 12, -6, 6].map(at)
  assert.equal(new Set(materials.map((m) => m.customProgramCacheKey())).size, 5)
  assert.equal(new Set(materials.map(code)).size, 5)
  // A floor snippet can declare a local frame. It must not be scoped
  // inside the trailing else of an unrelated treatment on the same floor.
  for (const fragment of materials.map(code))
    assert.doesNotMatch(fragment, /\belse\s+(?:vec[234]|float)\s+\w+\s*=/)
  for (const a of slabs)
    for (const b of slabs) {
      if (a.material.customProgramCacheKey() === b.material.customProgramCacheKey())
        assert.equal(code(a.material), code(b.material))
    }
  assert.equal(update(start), 6)
  assert.equal(update(places.find((p) => p.id === 'track1')), null)
  assert.equal(update({ x: 0, y: 0, z: 2 }), 0, 'the street level is a valid reflection plane')
  display.fast = true
  assert.equal(update(start), null)
  display.fast = false
  assert.equal(update(start), 6)
  const released = new Set()
  for (const slab of slabs)
    slab.userData.bake.addEventListener('dispose', () => released.add(slab.userData.bake))
  disposeScene(scene, { dispose() {}, forceContextLoss() {} })
  assert.equal(released.size, slabs.length)
})

const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const scene = new Scene(),
  tick = halls(scene)
scene.updateMatrixWorld(true)
const ray = (group, x, y, z, dx, dy, dz, length) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz), 0, length).intersectObject(group)

test('Four bridge patterns glow on solid stone piers in the paid West Gate waiting area, never across the paths to the six flights', () => {
  const gate = gates.find((g) => g.name === '西口')
  tick(0, gate)
  const place = scene.getObjectByName('West Gate waiting hall')
  assert.ok(place?.visible)
  const piers = place.children.filter((o) => o.name.startsWith('West pier '))
  assert.ok(piers.length >= 6)
  const patterns = new Set()
  for (const pier of piers) {
    const { x, z } = pier.position
    assert.ok(x > -201 && x < -172 && z > -60 && z < 40.8)
    assert.equal(walkY(x, 0, z), undefined, pier.name)
    assert.ok(ray(pier, x + 2, 1.49, z, -1, 0, 0, 1.7).length)
    pier.traverse((o) => {
      if (o.material?.name.startsWith('Bridge lattice ')) patterns.add(o.material.name)
    })
  }
  assert.deepEqual(
    [...patterns].sort(),
    ['淀屋橋', '天神橋', '水晶橋', '戎橋'].map((b) => 'Bridge lattice ' + b).sort(),
  )
  const west = westLeading
  assert.equal(west.length, 6)
  for (const r of west)
    for (const d of [-0.79, 0, 0.79]) {
      const a = rampPoint(r, -3.65, d * r.w)
      assert.equal(walkY(a.x, 0, a.z, 0.31), 0)
      for (const h of [0.65, 1.55, 1.94]) assert.equal(ray(place, a.x, h, a.z, r.dx, 0, r.dz, 3.66).length, 0)
    }
  tick(0, { x: 105, y: 0, z: -3 })
  assert.equal(place.visible, false)
})

test('Umekita light islands have three panels, a light return above them, and do not span the outgoing escalators', () => {
  const gate = gates.find((g) => g.y === -6)
  tick(0, gate)
  const g = scene.getObjectByName('Umekita light islands')
  assert.ok(g?.visible)
  const sectors = [],
    sizes = new Set()
  let rim = 0
  const m = new Matrix4()
  g.traverse((o) => {
    if (o.material?.name === 'Indirect light') rim += o.count
    if (o.geometry?.name !== 'Umekita acoustic leaf') return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      const scale = new Vector3().setFromMatrixScale(m)
      sectors.push(m.clone())
      sizes.add(Math.round(scale.x * 10))
    }
  })
  assert.ok(rim >= 10 && sectors.length === 3 * rim)
  assert.ok(sizes.size >= 3)
  for (const pose of sectors) {
    const p = new Vector3().setFromMatrixPosition(pose).applyMatrix4(g.matrixWorld)
    assert.ok(p.y > gate.y + 3.38 && p.y < gate.y + 4.31)
    assert.ok(Math.hypot(p.x - gate.x, p.z - gate.z) < 82)
  }
  const r = ramps.find((r) => r.from.x === -173 && r.from.y === -6)
  for (let t = 0; t <= r.length; t += 0.38)
    for (const lane of [-0.91, 0, 0.91]) {
      const p = rampPoint(r, t, lane * r.w)
      assert.equal(ray(g, p.x, p.y + 1.27, p.z, 0, 1, 0, 1.3).length, 0)
    }
  for (const u of [-8, 6]) {
    const [x, z] = localPoint(gate.x, gate.z, gate.yaw, u, 0)
    assert.ok(
      ray(g, x, -4, z, 0, 1, 0, 3).length,
      'expected an island over the ' + (u < 0 ? 'paid' : 'public') + ' apron',
    )
  }
})

test('West Gate platform numbers mark the real stairpairs at the leading edge, with a continuous clear strip', () => {
  const g = scene.getObjectByName('West Gate waiting hall')
  for (const r of westLeading) {
    const platform = r.platform
    const pair = platform === 11 ? '11' : String(platform + 1) + ' / ' + platform
    const post = g?.getObjectByName('West platform ' + pair)
    assert.ok(post, pair)
    const { x, z } = post.position
    assert.ok(Math.hypot(x - r.from.x, z - r.from.z) < 3)
    assert.equal(walkY(x, 0, z), undefined)
    for (const t of [-6.2, -3, 0.21, 1.84, 3.7]) {
      const p = rampPoint(r, t)
      assert.equal(ray(post, p.x, p.y + 1.25, p.z, r.dz, 0, -r.dx, r.w).length, 0)
      assert.equal(ray(post, p.x, p.y + 1.25, p.z, -r.dz, 0, r.dx, r.w).length, 0)
    }
  }
})

test('The lower stairs rise into an actual soffit, not an unlined opening through which the truss sky is visible', () => {
  for (const r of ramps.filter((r) => r.from.x === -23 && r.to.y === 3)) {
    const a = rampPoint(r, 3)
    assert.ok(ray(scene, a.x, a.y + 1.57, a.z, 0, 1, 0, 3.48).length, JSON.stringify(a))
  }
})

test('The ceiling stays over Piccolo, the south counter backs and the public turn around them', () => {
  tick(0, {x:56,y:0,z:43.1})
  // The previously open placeholder is occupied by 17-19 and the CROST
  // well. Keep the original roof probes and follow the public corner too.
  for (const [x,z] of [[53.46,43.751],[55.95,42.645],[58.443,44.272],[61.276,45.66],
    [49.5,43.751],[49.5,51.12],[53.46,52.877],[57.963,52.877]]) {
    assert.equal(walkY(x,0,z),x>51&&z<52 ? undefined:0)
    const hits=ray(scene,x,1.64,z,0,1,0,2.72)
    assert.ok(hits.some(h=>h.point.y>3.82&&h.point.y<4.24),[x,z].join())
  }
  const inside=ray(scene,55.56,1.822,33.88,0,1,0,2.27)
  assert.ok(inside.length && inside[0].point.y>3.73)
})

test('The underside of each paid mezzanine has a finished ceiling at 1F with the Sakurabashi stair cut through it', () => {
  tick(0, { x: -70, y: 0, z: 20 })
  for (const [x, z] of [
    [-109, -12],
    [-35, -10],
    [-70, 11.62],
    [-74.8, 27.5],
    [81.94, -52.65],
    [104.83, 28.43],
    [68, 38.52],
  ]) {
    const hits = ray(scene, x, 1.84, z, 0, 1, 0, 1.035)
    assert.ok(
      hits.some((h) => h.point.y >= 2.55 && h.point.y < 2.84),
      [x, z].join(),
    )
  }
  for (const x of [-108.46, -107.4, -105.76]) {
    assert.equal(ray(scene, x, 2.51, 30, 0, 1, 0, 0.83).length, 0)
  }
})

test('Bridge and concourse boards hang from the structural deck, not from the lower row of lamps', async () => {
  const { station } = await import('../../../src/stations/osaka/station/station.ts')
  const hall = new Scene()
  halls(hall)
  station(hall)
  hall.updateMatrixWorld(true)
  const failures = [],
    solids = []
  hall.traverse((o) => {
    if (o.isMesh && !o.material.transparent) solids.push(o)
  })
  const pose = new Matrix4(),
    size = new Vector3()
  for (const gate of gates) {
    const line = hall.getObjectByName('JR ' + gate.en)
    let checked = 0
    line.traverse((o) => {
      if (!o.isInstancedMesh || o.geometry.type !== 'BoxGeometry') return
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, pose)
        size.setFromMatrixScale(pose)
        if (
          ![0.063, 0.066].some((w) => Math.abs(size.x - w) < 0.0001) ||
          size.z > 0.073 ||
          pose.elements[13] - gate.y < 2.8
        )
          continue
        const point = new Vector3().setFromMatrixPosition(pose).applyMatrix4(o.matrixWorld)
        const deck = gate.y + (gate.y === 12 ? 5.34 : gate.y < 0 ? 4.279 : 3.993)
        const top = point.y + size.y / 2
        if (top < deck - 0.012 || top > deck + 0.035) failures.push([gate.name, point.x, point.z, top])
        const hits = new Raycaster(
          new Vector3(point.x, point.y + size.y / 2 - 0.175, point.z),
          new Vector3(0, 1, 0),
          0,
          0.212,
        ).intersectObjects(solids, false)
        if (!hits.some((h) => h.object !== o || h.instanceId !== i))
          failures.push(['no fixing', gate.name, point])
        checked++
      }
    })
    if (gate.y === 12) assert.equal(checked, 7)
  }
  assert.deepEqual(failures, [])
})

test('The transverse tactile strip meets the warning mat before the Sakurabashi handrail, not across the newel', () => {
  const m = new Matrix4()
  let z
  scene.traverse((o) => {
    if (!o.isInstancedMesh || o.geometry.type !== 'BoxGeometry') return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      if (
        Math.abs(m.elements[13] - 3.019) < 0.002 &&
        Math.abs(m.elements[12] + 72) < 0.01 &&
        Math.abs(m.elements[8]) > 67
      )
        z = m.elements[14]
    }
  })
  assert.ok(z > 10.1 && z < 13.1, z)
  for (let i = 0; i <= 680; i++) {
    const x = -106 + i * 0.1
    assert.equal(walkY(x, 3, z, 0.31), 3, [x, z].join())
  }
})
