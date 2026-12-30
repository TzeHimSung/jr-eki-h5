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
  assert.equal(front.version, version)
  let disposed = 0
  draws[0][2].addEventListener('dispose', () => disposed++)
  front.dispose()
  assert.equal(disposed, 1)
})
