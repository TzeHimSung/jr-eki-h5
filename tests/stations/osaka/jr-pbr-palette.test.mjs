import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { WebGLPrograms } from 'three/src/renderers/webgl/WebGLPrograms.js'
import { disposeScene } from '../../../src/core/lifecycle.ts'
import { advanceAtlas, needsPrint, withDeferredPrints } from '../../../src/core/printedTexture.ts'

// Keep actual RGBA writes for the procedural maps. Text-only signs need no rasterizer.
let allocations = 0
globalThis.document = {
  createElement() {
    allocations++
    const surface = { getContext: () => ctx }
    const ctx = new Proxy({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: ({ data }) => { surface.pixels = data },
      measureText: () => ({ width: 60 }),
    }, { get: (target, key) => target[key] ?? (() => ctx) })
    return surface
  },
}
const art = await import('../../../src/core/art.ts')
const { surfaces } = await import('../../../src/core/runtime/materials.ts')
const { jrPbr } = await import('../../../src/stations/osaka/station/jrPbrPalette.ts')
const { printAtlas, Prints, tenants } = await import('../../../src/stations/osaka/districts/interiors/retail-print.ts')
const renderer = { dispose() {}, forceContextLoss() {} }

function shaderOf(mat) {
  const shader = { uniforms: {}, vertexShader: T.ShaderLib.standard.vertexShader }
  mat.onBeforeCompile(shader)
  return shader
}

// Check Three's complete program key, including the map slots and OPAQUE define,
// for the same colored, instanced box. No GL context or browser required.
function programKey(mat) {
  const programs = WebGLPrograms({
    getRenderTarget: () => null,
    state: { buffers: { depth: { getReversed: () => false } } },
    shadowMap: { enabled: false },
  }, new Map(), new Set(), { precision: 'highp' }, {}, { numPlanes: 0, numIntersection: 0 })
  const lights = new Proxy({ numLightProbes: 0, numSpotLightShadowsWithMaps: 0 }, {
    get: (target, key) => target[key] ?? [],
  })
  const box = new T.InstancedMesh(art.cube, mat, 1)
  box.setColorAt(0, new T.Color())
  return programs.getProgramCacheKey(programs.getParameters(mat, lights, [], new T.Scene(), box, []))
}

test('Concrete is dielectric and brushed steel keeps the shared 3 m loaded-surface shader', async () => {
  const abort = new AbortController()
  const { stone, road } = await surfaces({ loadAsync: async () => new T.Texture() }, abort.signal)
  try {
    assert.deepEqual([art.solid.roughness, art.solid.metalness], [0.78, 0])
    assert.deepEqual([art.steel.roughness, art.steel.metalness], [0.28, 0.84])
    assert.deepEqual(art.steel.normalScale.toArray(), [0.24, 0.24])
    assert.equal(road.normalScale.x, 0.64)
    const key = programKey(stone)
    for (const mat of [art.steel, art.solid, stone, road]) {
      assert.equal(mat.customProgramCacheKey(), 'instanced-world-uv')
      assert.equal(shaderOf(mat).uniforms.uWorldUvScale.value, 3)
      assert.equal(programKey(mat), key)
    }
    for (const mat of Object.values(jrPbr())) assert.equal(programKey(mat), key, mat.name)
  } finally {
    abort.abort()
    art.resetArt()
  }
})

const spec = {
  paintedSteel: [0.36, 0.38, 2],
  architecturalWood: [0.56, 0, 1.6],
  honedMarble: [0.3, 0, 1.8],
  flamedGranite: [0.68, 0.02, 1.2],
  perforatedMetal: [0.4, 0.62, 0.8],
  tactilePbr: [0.78, 0, 0.3],
  matteRubber: [0.88, 0, 0.6],
  frostedGlassPbr: [0.42, 0.08, 0.6],
  turfPbr: [0.94, 0, 1.5],
}

test('Nine JR finishes share one shader and repaint the same compact textures on three returns', () => {
  const palette = jrPbr()
  assert.deepEqual(Object.keys(palette).sort(), Object.keys(spec).sort())
  const textures = new Set()
  const shaders = new Set()
  for (const [name, mat] of Object.entries(palette)) {
    assert.ok(mat.isMeshStandardMaterial && mat.side === T.FrontSide, name)
    assert.equal(mat.customProgramCacheKey(), 'instanced-world-uv')
    const shader = shaderOf(mat)
    assert.match(shader.vertexShader, /uniform float uWorldUvScale;/)
    assert.match(shader.vertexShader, /USE_INSTANCING/)
    shaders.add(shader.vertexShader)
    assert.deepEqual([mat.roughness, mat.metalness, shader.uniforms.uWorldUvScale.value], spec[name], name)
    assert.equal(mat.transparent, name === 'frostedGlassPbr')
    assert.equal(mat.depthWrite, !mat.transparent)
    assert.equal(mat.opacity, mat.transparent ? 0.55 : 1)
    assert.equal(mat.aoMap, mat.roughnessMap)
    assert.equal(mat.metalnessMap, mat.roughnessMap)
    for (const map of [mat.map, mat.normalMap, mat.roughnessMap]) {
      assert.ok(map?.isCanvasTexture, name)
      assert.equal(map.colorSpace, map === mat.map ? T.SRGBColorSpace : T.NoColorSpace)
      assert.ok(map.wrapS === T.RepeatWrapping && map.wrapT === T.RepeatWrapping)
      assert.ok(map.image.width === map.image.height && [256, 512].includes(map.image.width))
      textures.add(map)
    }
    const albedo = mat.map.image.pixels, arm = mat.roughnessMap.image.pixels
    assert.ok(albedo.some((v, i) => i % 4 === 0 && v !== albedo[0]), name + ' diffuse detail')
    assert.equal(arm.some((v, i) => i % 4 === 1 && v !== arm[1]), name !== 'paintedSteel', name)
    const normals = mat.normalMap.image.pixels
    assert.ok(normals.some((v, i) => i % 4 < 2 && Math.abs(v - 128) > 1), name + ' normal detail')
    assert.ok(normals.every((v, i) => i % 4 !== 2 || v > 127), name + ' positive tangent Z')
  }
  assert.equal(shaders.size, 1)
  assert.equal(palette.turfPbr.emissive.getHex(), 0)
  assert.equal(textures.size, 27)
  const bytes = [...textures].reduce((n, t) => n + t.image.width * t.image.height * 4, 0)
  assert.ok(bytes * 4 / 3 < 18 * 1024 ** 2, 'RGBA8 including mipmaps: ' + bytes * 4 / 3)
  const originals = new Map()
  let disposals = 0
  for (const t of textures) {
    originals.set(t, t.image.pixels)
    t.addEventListener('dispose', () => disposals++)
  }
  for (let visit = 1; visit <= 3; visit++) {
    const scene = new T.Scene()
    const b = new art.Batch(scene)
    for (const [i, mat] of Object.values(jrPbr()).entries()) b.block(i, 0, 0, 1, 1, 1, 0xffffff, mat)
    b.finish()
    const before = allocations
    disposeScene(scene, renderer)
    art.resetArt()
    assert.equal(disposals, textures.size * visit)
    for (const t of textures) assert.deepEqual([t.image.width, t.image.height], [0, 0])
    assert.equal(allocations, before)
    art.restoreModuleCanvases()
    assert.equal(jrPbr(), palette)
    art.restoreModuleCanvases()
    assert.equal(allocations - before, textures.size)
    for (const [t, pixels] of originals) {
      assert.ok(t.image.width && t.image.height)
      assert.notEqual(t.image.pixels, pixels)
      assert.deepEqual(t.image.pixels, pixels)
    }
  }
})

test('The shared shop atlas defers its 32 cells and addresses all seven prints without overlap', async () => {
  const scene = new T.Scene()
  const mat = await withDeferredPrints(async () => printAtlas(scene))
  assert.equal(printAtlas(scene), mat)
  const { width, height } = mat.map.source.data
  assert.deepEqual([width, height], [2048, 4096])
  assert.ok(needsPrint(mat.map))
  const ctx = mat.map.source.data.getContext('2d')
  const words = [], stack = []
  let transform = new T.Matrix3()
  ctx.save = () => stack.push(transform.clone())
  ctx.restore = () => { transform = stack.pop() }
  ctx.translate = (x, y) => transform.multiply(new T.Matrix3().makeTranslation(x, y))
  ctx.scale = (x, y) => transform.multiply(new T.Matrix3().makeScale(x, y))
  ctx.fillText = (word, x, y) => words.push({ word, at: new T.Vector2(x, y).applyMatrix3(transform) })
  assert.ok(advanceAtlas(mat.map, 0))
  assert.ok(needsPrint(mat.map))
  assert.ok(advanceAtlas(mat.map, Infinity))
  assert.ok(!needsPrint(mat.map))
  const prints = new Prints()
  const names = Object.keys(tenants)
  assert.equal(names.length, 32)
  for (const name of names)
    for (const part of ['sign', 'menu', 'back', 0, 1, 2, 3]) prints.add(name, part, 0, 0, 0, 0, 1, 1)
  const b = new art.Batch(scene)
  prints.flush(b, mat)
  b.finish()
  const uv = scene.children[0].geometry.getAttribute('uv')
  assert.equal(uv.count, 32 * 7 * 4)
  for (let i = 0; i < names.length; ++i) {
    const left = (i % 2) * 1024, top = Math.floor(i / 2) * 256
    const [title, sub, , , ...goods] = tenants[names[i]]
    const expected = [[title, sub], [title, ...goods], [], ...goods.map((word) => [word])]
    const rects = []
    for (let j = 0; j < 7; ++j) {
      const k = (i * 7 + j) * 4
      const x = uv.getX(k) * width, y = (1 - uv.getY(k + 2)) * height
      const X = uv.getX(k + 2) * width, Y = (1 - uv.getY(k)) * height
      assert.ok(x > left && X < left + 1024 && y > top && Y < top + 256 && X > x && Y > y, names[i])
      for (const r of rects) assert.ok(X <= r.x || Y <= r.y || x >= r.X || y >= r.Y, names[i])
      const within = words.filter(({ at }) => at.x > x && at.x < X && at.y > y && at.y < Y)
      assert.deepEqual(within.map(({ word }) => word), expected[j], names[i])
      rects.push({ x, y, X, Y })
    }
  }
  disposeScene(scene, renderer)
  assert.equal(mat.map.source.data.width, 0)
  const next = await withDeferredPrints(async () => printAtlas(scene))
  assert.notEqual(next, mat)
  assert.ok(needsPrint(next.map))
  assert.equal(next.map.source.data.width, width)
  scene.add(new T.Mesh(art.cube, next))
  disposeScene(scene, renderer)
})

test('M2 keeps its panels but batches the six tiled finishes by material, not dimensions', async () => {
  const { m2AmenitiesArt } = await import('../../../src/stations/osaka/station/m2AmenitiesArt.ts')
  const key = programKey(jrPbr().honedMarble)
  const build = () => {
    const scene = new T.Scene()
    m2AmenitiesArt(scene)
    const root = scene.getObjectByName('JR Osaka M2 Mezzanines Amenities')
    const panels = root.children.filter(({ material: m }) =>
      m?.isMeshStandardMaterial && m.map?.wrapS === T.RepeatWrapping && m.map.image.width === 512)
    const materials = new Set(panels.map((o) => o.material))
    assert.equal(panels.reduce((sum, o) => sum + o.count, 0), 131)
    assert.equal(materials.size, 6)
    assert.equal(panels.length, 6)
    for (const m of materials) {
      assert.equal(m.customProgramCacheKey(), 'instanced-world-uv')
      assert.equal(programKey(m), key)
      assert.equal(m.side, T.FrontSide)
      assert.ok(m.map.image.height && m.normalMap.image.height && m.roughnessMap.image.height)
      assert.equal(shaderOf(m).uniforms.uWorldUvAligned.value, true)
    }
    const grid = panels.find((o) => o.material.roughness === 0.72)
    assert.equal(shaderOf(grid.material).uniforms.uWorldUvScale.value / 4, 0.6)
    const stone = panels.find((o) => o.material.roughness === 0.52).material
    assert.equal(shaderOf(stone).uniforms.uWorldUvScale.value / stone.map.repeat.y, 1.8)
    disposeScene(scene, renderer)
    art.resetArt()
    for (const m of materials) assert.equal(m.map.image.width, 0)
    art.restoreModuleCanvases()
    return materials
  }
  const first = build()
  for (const m of build()) assert.ok(!first.has(m))
})

// Inspect the emitted batches: merely constructing a palette entry doesn't
// mean the surface stopped using Batch.block/pipe's default concrete.
function instances(root, material, match = () => true) {
  const pose = new T.Matrix4(), tint = new T.Color()
  let count = 0
  root.traverse(m => {
    if (!m.isInstancedMesh || m.material !== material || !m.instanceColor) return
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, pose)
      m.getColorAt(i, tint)
      if (match(pose.elements, tint.getHex(), m.geometry)) count++
    }
  })
  return count
}

test('Great Roof chords, atrium decks and all six Nomura lawns use the station finishes', async () => {
  const { station } = await import('../../../src/stations/osaka/station/station.ts')
  const { turfZones, nomuraBenches, sculptSeats } = await import('../../../src/stations/osaka/station/tokiPlazaLayout.ts')
  const scene = new T.Scene()
  station(scene)
  const p = jrPbr()
  const roof = scene.getObjectByName('Dome roof')
  assert.equal(instances(roof, p.paintedSteel, (m, color, g) =>
    g.type === 'CylinderGeometry' && color === 0xf2f1e9 && Math.abs(m[0] - 0.45) < 1e-4), 17)
  assert.equal(instances(roof, p.paintedSteel, (_, color) => color === 0xccd2d0), 17 * 20)
  assert.equal(instances(roof, art.solid), 0)
  assert.ok(instances(scene, p.honedMarble, (_, color) => color === 0xe4e0d6))
  assert.ok(instances(scene, p.architecturalWood, (m) => Math.abs(m[13] - 11.32) < 0.001))

  const plaza = scene.getObjectByName('Toki-no-Hiroba 2026 Nomura Renovation')
  assert.equal(instances(plaza, p.turfPbr), turfZones.length)
  for (const mat of [p.turfPbr, p.flamedGranite, p.architecturalWood]) {
    assert.ok(instances(plaza, mat) > 0, mat.name)
    assert.equal(mat.emissive.getHex(), 0, mat.name)
  }
  assert.equal(instances(plaza, p.architecturalWood, m => Math.abs(m[5] - 0.068) < 1e-4), nomuraBenches.length * 2)
  assert.equal(instances(plaza, p.matteRubber, (_, __, g) => g.type === 'CylinderGeometry'), sculptSeats.length)
  disposeScene(scene, renderer)
  art.resetArt()
  art.restoreModuleCanvases()
})

test('The oak vault and axial rib grooves receive light and restore their maps on re-entry', async () => {
  const { atrium } = await import('../../../src/stations/osaka/station/atrium.ts')
  const previous = new Map()
  for (let visit = 0; visit < 2; visit++) {
    const scene = new T.Scene()
    atrium(scene, art.glass)
    const maps = new Set()
    for (const name of ['Atrium gallery oak', 'Atrium vaulted lining', 'Atrium graphite soffit', 'Atrium silver soffit',
      'Atrium lift grille', 'Atrium west fins', 'Atrium gallery eaves']) {
      const mesh = scene.children.find(o => o.material?.name === name)
      const m = mesh?.material
      assert.ok(mesh?.receiveShadow && m?.isMeshStandardMaterial, name)
      assert.ok(m.map.image.width >= 1024 && m.normalMap.image.width, name)
      if (visit) assert.ok(previous.get(name) === m, name)
      previous.set(name, m)
      maps.add(m.map)
      maps.add(m.normalMap)
      if (name === 'Atrium gallery oak' || name === 'Atrium vaulted lining') {
        assert.ok(m.normalMap === jrPbr().architecturalWood.normalMap)
        assert.deepEqual([m.roughness, m.metalness, m.emissive.getHex()], [0.54, 0, 0])
      } else {
        assert.deepEqual([m.roughness, m.metalness], [0.34, 0.72])
        assert.equal(m.normalMap.colorSpace, T.NoColorSpace)
        assert.deepEqual(m.normalMap.repeat.toArray(), m.map.repeat.toArray())
        const axis = name === 'Atrium silver soffit' || name === 'Atrium west fins' ? 0 : 1
        const n = m.normalMap.image.pixels
        assert.ok(n.some((v, i) => i % 4 === axis && v < 120) && n.some((v, i) => i % 4 === axis && v > 136), name)
      }
    }
    disposeScene(scene, renderer)
    art.resetArt()
    for (const map of maps) assert.equal(map.image.width, 0)
    art.restoreModuleCanvases()
    for (const map of maps) assert.ok(map.image.width && map.image.height)
  }
})

test('JR concourses bind marble shafts, granite bases, acoustic panels, tactile runs and painted equipment', async () => {
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const { atriumLiftArt } = await import('../../../src/stations/osaka/lifts/atriumLiftArt.ts')
  const scene = new T.Scene()
  halls(scene)
  const p = jrPbr()
  const piers = scene.getObjectByName('JR main passages')
  for (const c of [0xe6d6bb, 0xdedfdc])
    assert.ok(instances(piers, p.honedMarble, (_, tint) => tint === c), 'pier ' + c.toString(16))
  for (const c of [0x58514b, 0x696967])
    assert.ok(instances(piers, p.flamedGranite, (_, tint) => tint === c), 'base ' + c.toString(16))
  assert.ok(instances(scene, p.architecturalWood, m => Math.abs(m[0] - 0.085) < 1e-4 && Math.abs(m[5] - 0.068) < 1e-4))
  const islands = scene.getObjectByName('Umekita light islands')
  assert.ok(instances(islands, p.perforatedMetal, (_, __, g) => g.name === 'Umekita acoustic leaf'))
  for (const y of [-6, 0, 3, 6, 12])
    assert.ok(instances(scene, p.tactilePbr, m => Math.abs(m[13] - y - 0.02) < 0.004), 'tactile at ' + y)
  atriumLiftArt(scene)
  const lift = scene.getObjectByName('Atrium observation lift 5F')
  assert.ok(instances(lift, p.tactilePbr, m => Math.abs(m[0] - 1.6) < 1e-4))
  for (const c of [0x303836, 0x79ad35, 0x139466, 0x4c5754, 0x121613, 0x4a5052, 0xffd139])
    assert.ok(instances(scene, p.paintedSteel, (_, tint) => tint === c), 'machine ' + c.toString(16))
  assert.ok(instances(scene, p.matteRubber, m => Math.abs(m[5] - 0.038) < 1e-4 && Math.abs(m[10] - 0.103) < 1e-4),
    'turnstile ticket mouth')
  disposeScene(scene, renderer)
  art.resetArt()
  art.restoreModuleCanvases()
})

test('All eight islands distinguish guide bars from warning studs and keep both curved edge finishes', async () => {
  const { platforms, tracks } = await import('../../../src/stations/osaka/rail/rail.ts')
  const { platformTactileLinks } = await import('../../../src/stations/osaka/rail/boardingArt.ts')
  const { trains } = await import('../../../src/stations/osaka/rail/trains.ts')
  const scene = new T.Scene()
  for (const p of platforms) {
    platformTactileLinks(scene, p)
    const mesh = scene.getObjectByName('platform-tactile-links-' + p.number)
    assert.ok(mesh?.material === jrPbr().tactilePbr && mesh.receiveShadow, 'platform ' + p.number)
    const uv = mesh.geometry.getAttribute('uv')
    const heights = new Set()
    for (let i = 0; i < uv.count; i += 4) heights.add(uv.getY(i + 2) - uv.getY(i))
    assert.ok(heights.has(1) && [...heights].some(h => h > 0 && h < 0.04))
  }
  trains(scene)
  const finishes = new Set()
  for (const { number } of tracks) {
    const name = [3, 4].includes(number) ? 'JR open platform edge' : 'JR platform edge'
    const track = scene.getObjectByName('track-' + number)
    let edge
    track.traverse(m => { if (m.material?.name === name) edge = m })
    assert.ok(edge?.receiveShadow && edge.material.normalMap?.colorSpace === T.NoColorSpace, name)
    finishes.add(edge.material)
  }
  assert.equal(finishes.size, 2)
  assert.equal(new Set([...finishes].map(m => m.normalMap)).size, 1)
  disposeScene(scene, renderer)
  art.resetArt()
  art.restoreModuleCanvases()
})
