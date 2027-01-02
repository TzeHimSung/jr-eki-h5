import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { bakeLight, encodeLight } from '../../tools/lib/lightBake.mjs'
import { decodeLight, loadBakedLight } from '../../src/core/bakedLight.ts'

const rig = {
  key: [-8, 26, -7],
  fillDirection: [1, 2, 1],
  tier: () => 2,
  zone: () => ({ sun: [0xffffff, 1.2], hemi: [0xffffff, 0xffffff, 1], fill: [0xffffff, 0.5] }),
}
function bake(scene, levels = [0]) {
  const surfaces = levels.map(y => ({ y, rings: [[[1, 1], [15, 1], [15, 15], [1, 15], [1, 1]]] }))
  return bakeLight(scene, { surfaces }, rig)
}
function box(parent, x, y, z, w, h, d, color = 0xffffff) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color }))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}
function depth(result, x, z, y = 0) {
  const tile = result.tiles.find(t => t.y === y)
  const i = tile.sx + Math.floor((x + 2) * tile.scale)
  const j = tile.sz + Math.floor((z + 2) * tile.scale)
  return result.depth[j * result.layout.width + i] * 4 / 255
}

test('static shadow stores projected blocker height, not floor colour or a screen-space footprint', () => {
  const scene = new T.Scene()
  box(scene, 5, 1, 5, 0.6, 2, 0.6)
  const map = bake(scene)
  assert.ok(Math.abs(depth(map, 5.62, 5.54) - 2) < 0.03)
  assert.equal(depth(map, 4.5, 4.5), 0)
  assert.equal(depth(map, 9, 9), 0)
})

test('overlapping floors isolate shadow casters, including fractional levels and transformed instances', () => {
  const scene = new T.Scene(), parent = new T.Group()
  parent.position.set(5, 3.5, 4)
  const batch = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial(), 1)
  batch.setMatrixAt(0, new T.Matrix4().makeTranslation(1, 0.5, 2))
  batch.castShadow = true
  parent.add(batch)
  scene.add(parent)
  const map = bake(scene, [0, 3.5])
  assert.equal(depth(map, 7, 7, 0), 0)
  assert.ok(depth(map, 6.31, 6.27, 3.5) > 0.97)
  assert.ok(map.tiles.find(t => t.y === 0).ceiling < 3.5)
})

test('empty sky has zero bounce, an illuminated red wall transfers red light, opaque partitions stop it', () => {
  const scene = new T.Scene()
  assert.ok(bake(scene).bounce.every(x => x === 0))
  box(scene, 8, 1.9, 8, 0.4, 3.8, 14, 0xff0000)
  const map = bake(scene)
  const i = ((8 + 1) * map.layout.probeWidth + 5 + 1) * 4
  assert.ok(map.bounce[i] > 2 && map.bounce[i + 3] > 0)
  assert.equal(map.bounce[i + 1] + map.bounce[i + 2], 0)
  box(scene, 6.6, 2, 8, 0.35, 4, 16, 0x000000)
  assert.equal(bake(scene).bounce[i], 0)
})

test('moving ancestors, articulated batches, cabin layers, transparent panels and skin are never baked', () => {
  const scene = new T.Scene()
  for (const data of [{ slideOpenX: 0 }, { slideOpenZ: 1 }, { liftOpenY: 0 }, { vertexMotion: true },
    { dynamicMotion: true }, { slideReach: 1 }, { shadowPose: { version: 0 } }]) {
    const part = new T.Group()
    part.userData = data
    box(part, 6, 1, 6, 5, 2, 5)
    scene.add(part)
  }
  const panel = box(scene, 3, 1, 6, 5, 2, 5)
  panel.material.transparent = true
  box(scene, 6, 1, 5, 2, 2, 2).layers.set(1)
  const moving = new T.InstancedMesh(panel.geometry, new T.MeshStandardMaterial(), 1)
  moving.instanceMatrix.setUsage(T.DynamicDrawUsage)
  moving.castShadow = true
  moving.position.set(7, 2, 5)
  scene.add(moving)
  const skin = new T.SkinnedMesh(panel.geometry, moving.material)
  skin.castShadow = true
  skin.position.set(5, 1, 6)
  scene.add(skin)
  const result = bake(scene)
  assert.ok(!result.depth.some(Boolean) && !result.bounce.some(Boolean))
})

test('validated light transport payload restores prior PBR hooks and releases all textures on exit', async () => {
  const scene = new T.Scene(), wall = box(scene, 6, 1, 3, 1, 2, 1)
  wall.receiveShadow = true
  const bytes = encodeLight(bake(scene))
  const { depth, bounce } = decodeLight(bytes, 8192)
  assert.ok(depth.some(Boolean) && bounce.some(Boolean))
  assert.throws(() => decodeLight(bytes.subarray(0, -1), 8192))
  assert.throws(() => decodeLight(bytes, 32))
  const visit = new AbortController()
  const light = await loadBakedLight('data:application/octet-stream;base64,' + gzipSync(bytes).toString('base64'), visit.signal, 8192)
  assert.ok(light)
  const m = wall.material, previous = m.onBeforeCompile, key = m.customProgramCacheKey
  const tread = box(scene, 5, 1, 2, 1, 2, 1)
  tread.receiveShadow = true
  tread.material.onBeforeCompile = (shader, renderer) => m.onBeforeCompile(shader, renderer)
  light.bind(scene)
  light.bind(scene)
  const shader = { fragmentShader: T.ShaderLib.standard.fragmentShader, uniforms: {} }
  tread.material.onBeforeCompile(shader)
  assert.equal(shader.fragmentShader.match(/uniform sampler2D bakedDepth/g)?.length, 1)
  assert.ok(shader.fragmentShader.includes('directLight.color *= stationLight.a'))
  assert.ok(shader.fragmentShader.includes('irradiance += stationLight.rgb'))
  let releases = 0
  for (const { value } of Object.values(shader.uniforms)) {
    if (value?.isTexture) value.addEventListener('dispose', () => releases++)
  }
  visit.abort()
  assert.equal(releases, 3)
  assert.equal(m.onBeforeCompile, previous)
  assert.equal(m.customProgramCacheKey, key)
})

test('bad or missing optional data preserves realtime mode, cancelled visits never resume', async t => {
  const warning = t.mock.method(console, 'warn', () => {})
  const visit = new AbortController()
  const url = 'data:application/octet-stream;base64,AA=='
  assert.equal(await loadBakedLight(url, visit.signal, 8192), undefined)
  assert.equal(warning.mock.callCount(), 1)
  visit.abort()
  await assert.rejects(loadBakedLight(url, visit.signal, 8192), { name: 'AbortError' })
})
