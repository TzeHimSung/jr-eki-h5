import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
const solid = new T.MeshStandardMaterial()
import { prepareGlass, viewBatches } from '../../src/core/viewBatches.ts'

test('Main-view batches preserve culling, instance colours, world transforms and shadow visibility', () => {
  const scene = new T.Scene(), g = new T.BoxGeometry()
  const source = Array.from({ length: 8 }, (_, i) => {
    const parent = new T.Group()
    parent.position.set(i - 3, 0, -10)
    const obj = new T.InstancedMesh(g, solid, 1)
    obj.setColorAt(0, new T.Color(i / 8, 1, 0))
    obj.castShadow = true
    parent.add(obj)
    scene.add(parent)
    return obj
  })
  source[1].parent.visible = false
  source[4].position.z = 50
  source[6].userData.vertexMotion = true
  source[7].instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.updateMatrixWorld(true)
  const camera = new T.PerspectiveCamera(60, 1, .1, 100)
  const f = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  function draw() {
    const out = []
    scene.traverseVisible(o => {
      if (o.isMesh && o.intersectsFrustum(f)) out.push(o)
    })
    return out
  }
  const expected = draw()
  const batches = viewBatches(scene, [solid])
  const main = () => batches.render(draw)
  const combined = main()
  assert.equal(combined.length, 3)
  const group = combined.at(-1)
  assert.equal(group.count, 4)
  assert.equal(group.castShadow, false)
  assert.equal(group.instanceMatrix.array[12], -3)
  assert.equal(group.instanceMatrix.array[28], -1)
  assert.equal(group.instanceColor.array[3], 0.25)
  assert.deepEqual(draw(), expected)
  assert.deepEqual(batches.render(() => { draw(); return draw() }), expected)
  source[1].parent.visible = true
  source[0].parent.position.y += 2
  scene.updateMatrixWorld(true)
  main()
  assert.equal(group.count, 5)
  assert.equal(group.instanceMatrix.array[13], 2)
  assert.equal(batches.stats.saved, 4)
  assert.throws(() => batches.render(() => { throw Error('cancel') }))
  assert.equal(draw().length, 7)
})

test('Cached instance transforms survive view changes and invalidate on world or instance edits', () => {
  const scene = new T.Scene(), geometry = new T.BoxGeometry(), color = new T.Color()
  const source = Array.from({ length: 4 }, (_, i) => {
    const mesh = new T.InstancedMesh(geometry, solid, 3)
    mesh.setColorAt(0, color.setRGB(0, i / 4, 0))
    mesh.setColorAt(1, color.setRGB(1, 1, 0))
    mesh.count = 2
    mesh.position.x = i
    mesh.computeBoundingSphere()
    mesh.intersectsFrustum = () => true
    scene.add(mesh)
    return mesh
  })
  const batches = viewBatches(scene, [solid])
  const group = scene.children.at(-1)
  const render = () => batches.render(() => {
    scene.updateMatrixWorld(true)
    for (const o of source) if (o.visible) o.intersectsFrustum()
    assert.equal(group.intersectsFrustum(), true)
  })
  const mesh = source[1]
  const get = mesh.getMatrixAt.bind(mesh)
  let reads = 0
  mesh.getMatrixAt = (...args) => { reads++; get(...args) }
  render()
  const first = reads
  source[0].visible = false
  render()
  assert.equal(reads, first)
  assert.equal(group.count, 6)
  assert.equal(group.instanceMatrix.array[12], 1)
  assert.equal(group.instanceColor.array[1], 0.25)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(3, 2, 0))
  mesh.instanceMatrix.needsUpdate = true
  mesh.setColorAt(0, color.setRGB(1, 0, 0))
  render()
  assert.equal(group.instanceColor.array[0], 1)
  assert.equal(group.instanceMatrix.array[12], 4)
  assert.equal(group.instanceMatrix.array[13], 2)
  mesh.position.x = 0
  render()
  assert.equal(group.instanceMatrix.array[12], 3)
  mesh.position.x = 2
  mesh.instanceMatrix = mesh.instanceMatrix.clone()
  render()
  assert.equal(group.instanceMatrix.array[12], 5)
  mesh.count = 1
  render()
  assert.equal(group.count, 4)
})

test('Sun and eye collect different visible instances; skipped shadows, mirrors and probes keep their sources', () => {
  const scene = new T.Scene(), sun = new T.DirectionalLight()
  sun.castShadow = true
  sun.position.set(5, 0, 2)
  sun.target.position.set(5, 0, -8)
  scene.add(sun, sun.target)
  const eye = new T.PerspectiveCamera(60, 1, 0.1, 100)
  const view = new T.Frustum().setFromProjectionMatrix(eye.projectionMatrix)
  const mirror = new T.Frustum().setFromProjectionMatrix(new T.PerspectiveCamera(115, 1, 0.1, 100).projectionMatrix)
  const geo = new T.TorusGeometry(0.25, 0.04)
  const plain = new T.MeshBasicMaterial(), cutout = new T.MeshStandardMaterial({ alphaTest: 0.5 })
  const depth = new T.MeshDepthMaterial()
  for (let i = 0; i < 18; i++) {
    const parent = new T.Group()
    parent.position.set([1, 8, -3][i % 3], 0, -8)
    parent.rotation.y = i / 20
    parent.visible = i !== 10
    const mesh = new T.InstancedMesh(geo, i < 6 ? plain : i < 15 ? solid : cutout, 2)
    mesh.castShadow = i !== 3
    if (i >= 12 && i < 15) mesh.customDepthMaterial = depth
    for (let j = 0; j < 2; j++) {
      mesh.setMatrixAt(j, new T.Matrix4().makeTranslation(0.1 * j, i / 20, j / 4))
      if (i >= 3) mesh.setColorAt(j, new T.Color(i / 20, j, 0.125))
    }
    parent.add(mesh)
    scene.add(parent)
  }
  scene.updateMatrixWorld(true)
  sun.shadow.updateMatrices(sun)
  const shadow = sun.shadow.getFrustum()
  function draw(f, casting = false) {
    const out = []
    scene.traverseVisible(o => {
      if (o.isMesh && (!casting || o.castShadow) && o.intersectsFrustum(f) && o.material.visible) out.push(o)
    })
    return out
  }
  function instances(objects, casting = false) {
    return objects.flatMap(o => Array.from({ length: o.count }, (_, i) => {
      const m = new T.Matrix4()
      o.getMatrixAt(i, m)
      const world = Array.from(new Float32Array(m.premultiply(o.matrixWorld).elements))
      return casting ? [o.material.alphaTest, o.customDepthMaterial?.id, world]
        : [o.material.id, world, o.instanceColor?.array.slice(i * 3, i * 3 + 3)]
    })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  }
  const before = draw(view), casters = draw(shadow, true), reflected = draw(mirror)
  const batches = viewBatches(scene, [solid])
  assert.deepEqual(draw(mirror), reflected)
  for (const update of [true, false, true]) {
    batches.render(() => {
      const main = draw(view)
      assert.equal(main.length, 4)
      assert.deepEqual(instances(main), instances(before))
      if (update) {
        const sunList = draw(shadow, true)
        assert.equal(sunList.length, 3)
        assert.deepEqual(instances(sunList, true), instances(casters, true))
      }
      assert.deepEqual(draw(mirror), reflected)
      assert.deepEqual(instances(main), instances(before))
    })
    assert.deepEqual(draw(shadow, true), casters)
    assert.deepEqual(draw(view), before)
  }
  assert.equal(batches.stats.shadowSaved, casters.length - 3)
})

test('Large static uncoloured buckets are bounded, while sorted glass and changing sources stay independent', () => {
  const scene = new T.Scene(), geo = new T.PlaneGeometry(), mat = new T.MeshBasicMaterial()
  const glass = new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
  const sources = []
  for (let i = 0; i < 42; i++) {
    const mesh = new T.InstancedMesh(geo, i < 39 ? mat : glass, 256)
    scene.add(mesh)
    sources.push(mesh)
  }
  sources[36].userData.vertexMotion = true
  sources[37].instanceMatrix.setUsage(T.DynamicDrawUsage)
  const parent = new T.Group()
  parent.renderOrder = 1
  scene.add(parent)
  parent.add(sources[38])
  const batches = viewBatches(scene, [])
  sources[35].setColorAt(0, new T.Color())
  const f = new T.Frustum()
  const out = []
  batches.render(() => scene.traverseVisible(o => {
    if (o.isMesh && o.intersectsFrustum(f)) out.push(o)
  }))
  const grouped = out.filter(o => !sources.includes(o))
  assert.equal(grouped.length, 2)
  assert.equal(grouped.reduce((n, o) => n + o.count, 0), 35 * 256)
  for (const group of grouped) {
    assert.ok(group.instanceMatrix.count <= 8192)
    assert.equal(group.instanceColor, null)
  }
  assert.equal(out.length, 9)
  for (const mesh of sources.slice(35)) assert.ok(out.includes(mesh))
})

test('Only tagged coplanar contacts share a draw, and a moving floor can leave the batch', () => {
  const scene = new T.Scene(), geometry = new T.PlaneGeometry()
  const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
  const f = new T.Frustum()
  const sources = Array.from({ length: 8 }, (_, i) => {
    const mesh = new T.InstancedMesh(geometry, material, 1)
    const matrix = new T.Matrix4().makeRotationX(-Math.PI / 2)
    if (i === 7) matrix.identity()
    mesh.setMatrixAt(0, matrix)
    mesh.userData.floorContact = i !== 6
    if (i >= 3 && i < 6) mesh.position.y = 0.5
    scene.add(mesh)
    return mesh
  })
  scene.updateMatrixWorld(true)
  const batches = viewBatches(scene, [material])
  function draw() {
    const out = []
    batches.render(() => scene.traverseVisible(o => {
      if (o.isMesh && o.intersectsFrustum(f)) out.push(o)
    }))
    return out
  }
  const list = draw()
  assert.equal(list.length, 4)
  assert.ok(list.includes(sources[6]) && list.includes(sources[7]))
  assert.deepEqual(list.slice(2).map(o => [o.count, o.instanceMatrix.array[13]]), [[3, 0], [3, 0.5]])
  sources[0].position.y = 0.25
  scene.updateMatrixWorld(true)
  assert.ok(draw().includes(sources[0]))
})

test('Deferred sign pages stream at both densities without losing a face or crossing a floor switch', async t => {
  const prior = globalThis.document
  const ctx = new Proxy({}, { get: (o, key) => o[key] ?? (() => ctx) })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => {
    if (prior) globalThis.document = prior
    else delete globalThis.document
  })
  const { Batch } = await import('../../src/core/art.ts')
  const { withDeferredPrints, advanceAtlas, needsPrint, signSheet } = await import('../../src/core/printedTexture.ts')
  const { signMaterial, packSignQuads } = await import('../../src/kit/signage/canvas.ts')
  const scene = new T.Scene(), floor = new T.Group(), labels = []
  scene.add(floor)
  const update = await withDeferredPrints(async () => {
    const b = new Batch(floor)
    for (let i = 0; i < 8; i++) {
      const mat = signMaterial('test-' + i, 4, 1, () => labels.push(i), {
        role: 'directions', arrows: ['left'], texts: [String(i)], pxPerMeter: 300,
      })
      b.wall(i * 4.5, 2, -5, 4, 1, 0, mat)
    }
    b.finish()
    return packSignQuads(scene, new Set(['directions']))
  })
  const visible = () => {
    const pages = []
    scene.traverseVisible(o => { if (o.isMesh) pages.push(o) })
    return pages
  }
  assert.deepEqual(labels, [])
  for (const x of [0, 500]) {
    update({ x, y: 2, z: -5 })
    const pages = visible()
    assert.equal(pages.length, 2)
    assert.equal(pages.flatMap(o => o.userData.signMeta).length, 8)
    for (const mesh of pages) {
      const { map } = mesh.material, { width, height } = map.source.data
      assert.ok(Math.max(width, height) <= (x ? 1024 : 2048))
      assert.equal(signSheet(map), undefined)
      assert.ok(advanceAtlas(map, 0) && needsPrint(map))
      assert.ok(advanceAtlas(map, Infinity) && !needsPrint(map))
      const { position, uv } = mesh.geometry.attributes
      for (const [i, meta] of mesh.userData.signMeta.entries()) {
        assert.equal(position.getX(4 * i), Number(meta.texts[0]) * 4.5 - 2)
        assert.equal(Math.round((uv.getX(4 * i + 1) - uv.getX(4 * i)) * width * (x ? 2 : 1)), meta.canvasW - 1)
        assert.deepEqual([meta.worldW, meta.worldH, ...meta.arrows], [4, 1, 'left'])
      }
    }
  }
  assert.equal(labels.length, 16)
  floor.visible = false
  assert.equal(visible().length, 0)
})

test('Instance glass draws the same two sides consecutively without invalidating the material', () => {
  const scene = new T.Scene()
  const glass = new T.MeshStandardMaterial({ transparent: true, opacity: 0.27, depthWrite: false, side: T.DoubleSide })
  glass.onBeforeCompile = shader => { shader.fragmentShader += '\n// glass' }
  glass.customProgramCacheKey = () => 'glass-test'
  const make = () => {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), glass, 1)
    mesh.setColorAt(0, new T.Color(0x778899))
    scene.add(mesh)
    return mesh
  }
  const left = make(), right = make(), caster = make(), moving = make()
  caster.castShadow = true
  moving.userData.vertexMotion = true
  prepareGlass(scene, glass)
  const front = left.material
  assert.equal(front.side, T.FrontSide)
  assert.equal(right.material, front)
  assert.equal(transparentSide(glass), T.DoubleSide)
  assert.equal(caster.material, glass)
  assert.equal(moving.material, glass)
  const draws = []
  const renderer = {
    renderBufferDirect(cam, view, geometry, mat, mesh, group) {
      assert.equal(view, scene)
      assert.equal(geometry, mesh.geometry)
      assert.equal(group, null)
      draws.push([mesh.id, transparentSide(mat), mat])
    },
  }
  function transparentSide(mat) {
    assert.equal(mat.customProgramCacheKey(), 'glass-test')
    assert.equal(mat.onBeforeCompile, glass.onBeforeCompile)
    assert.equal(mat.opacity, glass.opacity)
    assert.equal(mat.transparent, true)
    assert.equal(mat.depthWrite, false)
    return mat.side
  }
  const version = front.version
  for (const mesh of [left, right]) {
    front.onBeforeRender(renderer, scene, null, mesh.geometry, mesh, null)
    renderer.renderBufferDirect(null, scene, mesh.geometry, front, mesh, null)
  }
  assert.deepEqual(draws.map(([id, side]) => [id, side]), [
    [left.id, T.BackSide], [left.id, T.FrontSide], [right.id, T.BackSide], [right.id, T.FrontSide],
  ])
  assert.equal(draws[0][2], draws[2][2])
  const camera = new T.PerspectiveCamera()
  left.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 3), 2)
  left.scale.setScalar(2)
  left.position.z = -75
  left.updateMatrixWorld()
  front.onBeforeRender(renderer, scene, camera, left.geometry, left, null)
  assert.equal(draws.length, 5, 'nearest glass at exactly 65 m still draws the back')
  camera.position.z = 0.01
  camera.updateMatrixWorld()
  front.onBeforeRender(renderer, scene, camera, left.geometry, left, null)
  assert.equal(draws.length, 5, 'the entire pane is now beyond 65 m')
  assert.equal(front.version, version)
  let disposed = 0
  draws[0][2].addEventListener('dispose', () => disposed++)
  front.dispose()
  assert.equal(disposed, 1)
})
