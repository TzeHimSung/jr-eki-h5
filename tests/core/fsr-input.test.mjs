import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { film } from '../../src/core/film.ts'
import { printedTexture, withDeferredPrints } from '../../src/core/printedTexture.ts'

function pipeline(external, spatial) {
  const scene = new T.Scene()
  const draws = []
  let target = null
  const renderer = {
    domElement: { width: 853, height: 480 },
    extensions: { has: name => name === 'EXT_color_buffer_float' },
    shadowMap: {}, info: {}, getContext() {}, compile() {},
    getRenderTarget: () => target,
    setRenderTarget: next => { target = next },
    getClearColor() {}, getClearAlpha() {}, setClearColor() {}, setClearAlpha() {}, clear() {},
    render: object => draws.push({ material: object.material, target }),
  }
  const image = film(renderer, scene, new T.PerspectiveCamera(), new AbortController().signal, external, spatial)
  function draw(fast) {
    draws.length = 0
    image.configureFsr(1280)
    image.render(fast, null)
    return draws
  }
  return { image, scene, renderer, draw }
}

test('only fast spatial AA filters opaque tone-mapped input at its actual size, without history', () => {
  const { image, renderer, draw } = pipeline(true, true)
  const direct = draw(false)
  const count = direct.length
  const grade = direct.at(-1).material
  assert.equal(direct.at(-1).target, null)
  assert.equal(grade.defines.OPAQUE_SPATIAL, 1)
  const filtered = draw(true)
  assert.equal(filtered.length, count + 1)
  assert.equal(filtered[0].target.samples, 0)
  const scratch = filtered.at(-2).target
  assert.equal(filtered.at(-2).material, grade)
  assert.equal(grade.uniforms.reuse.value, false)
  assert.deepEqual([scratch.width, scratch.height, scratch.depthBuffer], [853, 480, false])
  const fxaa = filtered.at(-1).material
  assert.equal(fxaa.uniforms.subpixel.value, 0.35)
  assert.equal(filtered.at(-1).target, null)
  assert.equal(fxaa.uniforms.tDiffuse.value, scratch.texture)
  assert.deepEqual(fxaa.uniforms.resolution.value.toArray(), [1 / 853, 1 / 480])
  renderer.domElement = { width: 777, height: 431 }
  assert.equal(draw(true).at(-2).target, scratch)
  assert.deepEqual(fxaa.uniforms.resolution.value.toArray(), [1 / 777, 1 / 431])
  const fine = draw(false)
  assert.equal(fine[0].target.samples, 4)
  assert.equal(fine.at(-1).material, grade)
  assert.equal(fine.length, count)
  assert.deepEqual([scratch.width, scratch.height], [1, 1])
  image.dispose()
})

test('other WebGPU modes still hand off directly; WebGL still uses FXAA and its history', () => {
  for (const external of [false, true]) {
    const { image, draw } = pipeline(external, false)
    for (const reused of [false, true]) {
      const draws = draw(true)
      assert.equal(draws.at(-1).target, null)
      if (!external) assert.equal(draws.at(-1).material.uniforms.subpixel.value, 1)
      const grade = draws.at(external ? -1 : -2).material
      assert.equal(grade.uniforms.reuse.value, !external && reused)
      if (!external) assert.equal(draws.at(-1).material.uniforms.tDiffuse.value, draws.at(-2).target.texture)
    }
    image.dispose()
  }
})

test('only FSR whole signs share a live mip bias; custom and atlas programs stay untouched', async t => {
  const saved = globalThis.document
  globalThis.document = { createElement: () => ({}) }
  t.after(() => { if (saved) globalThis.document = saved; else delete globalThis.document })
  const [map, atlas] = await withDeferredPrints(async () => [true, false].map(whole =>
    printedTexture(512, 128, () => assert.fail('must not rasterize for shader preparation'), whole)))
  const first = new T.MeshBasicMaterial({ map })
  const second = new T.MeshBasicMaterial({ map: map.clone() })
  const other = new T.MeshBasicMaterial({ map: atlas })
  const custom = first.clone(), keyed = first.clone()
  const hook = custom.onBeforeCompile = () => {}
  keyed.customProgramCacheKey = () => 'own-program'
  const { image, scene, renderer } = pipeline(true, true)
  const plane = new T.PlaneGeometry()
  const original = T.ShaderChunk.map_fragment
  scene.add(new T.Mesh(plane, [first, other, custom, keyed]), new T.InstancedMesh(plane, first, 2))
  image.enqueue()
  const version = first.version
  scene.add(new T.Mesh(plane, second))
  image.enqueue()
  assert.equal(first.version, version)
  assert.equal(first.customProgramCacheKey(), second.customProgramCacheKey())
  assert.notEqual(first.customProgramCacheKey(), other.customProgramCacheKey())
  assert.equal(custom.onBeforeCompile, hook)
  assert.equal(keyed.onBeforeCompile, T.Material.prototype.onBeforeCompile)
  assert.equal(keyed.customProgramCacheKey(), 'own-program')
  const compile = material => {
    const shader = { fragmentShader: T.ShaderLib.basic.fragmentShader, uniforms: {} }
    material.onBeforeCompile(shader, renderer)
    assert.match(shader.fragmentShader, /texture2D\( map, vMapUv, fsrMipBias \)/)
    return shader.uniforms.fsrMipBias
  }
  const bias = compile(first)
  assert.equal(compile(second), bias)
  for (const width of [1280, 1706, 853]) {
    image.configureFsr(width)
    assert.equal(bias.value, Math.log2(853 / width))
  }
  assert.equal(first.version, version)
  assert.equal(T.ShaderChunk.map_fragment, original)
  image.dispose()
  for (const external of [true, false]) {
    const next = pipeline(external, false)
    next.scene.add(new T.Mesh(plane, first))
    next.image.enqueue()
    next.image.configureFsr(1280)
    assert.equal(first.onBeforeCompile, T.Material.prototype.onBeforeCompile)
    assert.equal(first.customProgramCacheKey(), other.customProgramCacheKey())
    next.image.dispose()
  }
})
