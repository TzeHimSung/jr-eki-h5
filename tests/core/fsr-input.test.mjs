import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { film } from '../../src/core/film.ts'
import { printedTexture, withDeferredPrints } from '../../src/core/printedTexture.ts'
import { fsrHandoffLayout, fsrMipBias } from '../../src/core/renderPlan.ts'

function pipeline(mode) {
  const scene = new T.Scene()
  const draws = []
  let target = null
  const renderer = {
    domElement: { width: 853, height: 480 },
    extensions: { has: (name) => name === 'EXT_color_buffer_float' },
    shadowMap: {},
    info: {},
    autoClear: true,
    getContext() {},
    compile() {},
    getRenderTarget: () => target,
    setRenderTarget: (next) => {
      target = next
    },
    getClearColor: (c) => c.set(0),
    getClearAlpha: () => 1,
    setClearColor() {},
    setClearAlpha() {},
    clear() {},
    render: (object) => draws.push({ object, material: object.material, target }),
  }
  const image = film(renderer, scene, new T.PerspectiveCamera(), new AbortController().signal, mode)
  function draw(fast, w = 853, h = 480, layout) {
    draws.length = 0
    image.configureFsr(w, 1280)
    image.render(fast, null, false, 0, w, h, layout)
    return draws
  }
  return { image, scene, renderer, draw }
}

test('FSR 3.1 mode renders linear HDR with MSAA off, no FXAA, reactive pass, and 3-tile opaque handoff', () => {
  const { image, scene, draw } = pipeline('fsr')
  const paneMat = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, opacity: 0.3 })
  paneMat.userData.glazing = true
  const glassPane = new T.Mesh(new T.PlaneGeometry(2, 2), paneMat)
  glassPane.position.set(0, 0, -5)
  const railCar = new T.Mesh(new T.BoxGeometry(), paneMat)
  railCar.userData.vertexMotion = true
  scene.add(glassPane, railCar)
  scene.updateMatrixWorld(true)
  image.enqueue()
  assert.equal(image.fsrInput.reactiveTracked, 1, 'must track glazing and skip vertexMotion rail mesh')

  const layout = fsrHandoffLayout(853, 480, 8192)
  const fullDraws = draw(false, 853, 480, layout)
  assert.equal(fullDraws[0].target.samples, 0, 'FSR 3.1 disables MSAA even in full effects')
  const gradeDraw = fullDraws.at(-2)
  const handoffDraw = fullDraws.at(-1)
  assert.equal(gradeDraw.material.defines.HDR_HANDOFF, 1)
  assert.equal(gradeDraw.target.texture.type, T.HalfFloatType)
  assert.equal(handoffDraw.target, null)
  assert.equal(handoffDraw.material.uniforms.layoutKind.value, 0)
  assert.equal(image.fsrInput.handoffKind, 'vertical')
  assert.equal(image.fsrInput.reactiveDraws, 1)

  // Split fallback skips combined handoff draw until packTile() is called per tile.
  const split = fsrHandoffLayout(4096, 4096, 8192)
  const splitDraws = draw(true, 853, 480, split)
  assert.equal(splitDraws.at(-1).material.defines.HDR_HANDOFF, 1)
  image.packTile(2)
  assert.equal(splitDraws.at(-1).target, null)
  assert.equal(splitDraws.at(-1).material.uniforms.layoutKind.value, 2)
  assert.equal(splitDraws.at(-1).material.uniforms.singleTile.value, 2)
  image.dispose()
})

test('WebGPU native uses opaque tone-mapped handoff; WebGL 2 retains FXAA and history', () => {
  const native = pipeline('native')
  const fullNative = native.draw(false)
  assert.equal(fullNative[0].target.samples, 4)
  assert.equal(fullNative.at(-1).target, null)
  assert.equal(fullNative.at(-1).material.defines.OPAQUE_NATIVE, 1)
  const fastNative = native.draw(true)
  assert.equal(fastNative[0].target.samples, 0)
  assert.equal(fastNative.at(-1).target, null)
  assert.equal(fastNative.at(-1).material.uniforms.subpixel.value, 1)
  native.image.dispose()

  const gl = pipeline('gl')
  for (const reused of [false, true]) {
    const draws = gl.draw(true)
    assert.equal(draws.at(-1).target, null)
    assert.equal(draws.at(-1).material.uniforms.subpixel.value, 1)
    assert.equal(draws.at(-2).material.uniforms.reuse.value, reused)
  }
  const fullGl = gl.draw(false)
  assert.equal(fullGl.at(-1).material.uniforms.subpixel.value, 0.65)
  gl.image.dispose()
})

test('only FSR whole signs share a live FSR 3.1 mip bias; custom and atlas programs stay untouched', async (t) => {
  const saved = globalThis.document
  globalThis.document = { createElement: () => ({}) }
  t.after(() => {
    if (saved) globalThis.document = saved
    else delete globalThis.document
  })
  const [map, atlas] = await withDeferredPrints(async () =>
    [true, false].map((whole) =>
      printedTexture(512, 128, () => assert.fail('must not rasterize for shader preparation'), whole),
    ),
  )
  const first = new T.MeshBasicMaterial({ map })
  const second = new T.MeshBasicMaterial({ map: map.clone() })
  const other = new T.MeshBasicMaterial({ map: atlas })
  const custom = first.clone(),
    keyed = first.clone()
  const hook = (custom.onBeforeCompile = () => {})
  keyed.customProgramCacheKey = () => 'own-program'
  const { image, scene, renderer } = pipeline('fsr')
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
  const compile = (material) => {
    const shader = { fragmentShader: T.ShaderLib.basic.fragmentShader, uniforms: {} }
    material.onBeforeCompile(shader, renderer)
    assert.match(shader.fragmentShader, /texture2D\( map, vMapUv, fsrMipBias \)/)
    return shader.uniforms.fsrMipBias
  }
  const bias = compile(first)
  assert.equal(compile(second), bias)
  for (const width of [1280, 1706, 853]) {
    image.configureFsr(853, width)
    assert.equal(bias.value, fsrMipBias(853, width))
  }
  assert.equal(first.version, version)
  assert.equal(T.ShaderChunk.map_fragment, original)
  image.dispose()
  for (const mode of ['native', 'gl']) {
    const next = pipeline(mode)
    next.scene.add(new T.Mesh(plane, first))
    next.image.enqueue()
    next.image.configureFsr(853, 1280)
    assert.equal(first.onBeforeCompile, T.Material.prototype.onBeforeCompile)
    assert.equal(first.customProgramCacheKey(), other.customProgramCacheKey())
    next.image.dispose()
  }
})
