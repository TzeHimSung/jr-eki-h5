import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { pedestrians } from '../../src/core/pedestrians.ts'
import { humanPose, humanSkeleton } from '../../src/core/human.ts'
import { disposeScene } from '../../src/core/lifecycle.ts'

const context = new Proxy({}, { get: () => () => context })
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { bakeStride, crowdReady } = await import('../../src/core/crowdLod.ts')
const { peopleLoader, crowds } = await import('../../src/core/people.ts')
delete globalThis.document

test('Instanced animation uses the same bind-relative matrices as a close-up actor', () => {
  const map = bakeStride()
  const skeleton = humanSkeleton()
  const { width, height, data } = map.image
  assert.equal(width, 4 * skeleton.bones.length)
  assert.equal(height, 33)
  for (const i of [0, 8, 16, 24, 32]) {
    humanPose(skeleton.bones, (Math.PI * i) / 16, i < 32 ? 1 : 0, 0, 0)
    skeleton.bones[0].updateMatrixWorld(true)
    skeleton.update()
    assert.deepEqual(data.subarray(4 * width * i, 4 * width * (i + 1)), skeleton.boneMatrices)
  }
  assert.notDeepEqual(data.slice(0, width * 4), data.slice(-width * 4))
  map.dispose()
  skeleton.dispose()
})

const world = { ramps: [], lanes: [], queues: [], meetingPoints: [], staff: [], walkY: (_, y) => y }
test('Dormant routes advance on re-entry without leaving the corridor or missing a long lane', () => {
  const { agents, step } = pedestrians({ ...world, lanes: [[0, -100, 0, 100, 0, 10]] })
  const home = { x: 0, y: 0, z: 0 }
  assert.equal(step(0, home, 55).length, agents.length)
  const a = agents[0]
  const along = a.along
  assert.equal(step(50, { x: 900, y: 0, z: 900 }, 150).length, 0)
  assert.equal(a.along, along)
  assert.equal(step(5, { ...home, y: 42 }, 55).length, 0)
  assert.equal(step(0, home, 55).length, agents.length)
  assert.notEqual(a.along, along)
  for (const q of agents) {
    assert.ok(q.along >= 0 && q.along <= q.path.length)
    assert.ok(Math.abs(q.x) <= 100 && Number.isFinite(q.yaw))
  }
})

test('LOD changes use one representation per walker, reuse rigs and release the atlas', async (t) => {
  await crowdReady
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async () => {
    const scene = new T.Scene()
    scene.add(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()))
    return { scene }
  })
  const template = await peopleLoader({})('office')
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.065, 1350)
  const visit = new AbortController()
  let released = 0
  const renderer = {
    getRenderTarget: () => null,
    getClearColor: (c) => c,
    getClearAlpha: () => 0,
    setClearColor() {},
    setRenderTarget(target) {
      target?.addEventListener('dispose', () => released++)
    },
    render() {},
    dispose() {},
    forceContextLoss() {},
  }
  const queues = [8, 30, 60, 104, 175].map((z) => ({ x: 0, y: 0, z: -z, yaw: -9 * Math.PI }))
  const advance = crowds(scene, [template], { ...world, queues }, { renderer, signal: visit.signal })
  const frame = (z) => {
    camera.position.set(0, 1.6, z + 4.85)
    advance(0.016, 1, { x: 0, y: 0, z }, camera)
    const { near, medium, low, distant } = advance.stats
    return [near, medium, low, distant]
  }
  assert.equal(advance.stats.rigs, 0)
  assert.deepEqual(frame(0), [1, 1, 1, 1])
  const cards = scene.getObjectByName('crowd-silhouettes')
  assert.equal(cards.material.map.generateMipmaps, true)
  assert.equal(cards.material.map.minFilter, T.LinearMipmapLinearFilter)
  assert.equal(cards.geometry.getAttribute('outfit').getW(0), 68)
  assert.equal(advance.stats.rigs, 1)
  assert.deepEqual(frame(8), [1, 1, 1, 1])
  assert.deepEqual(frame(10), [0, 2, 1, 1])
  assert.deepEqual(frame(14), [0, 1, 2, 1])
  assert.deepEqual(frame(8), [0, 2, 1, 1])
  assert.deepEqual(frame(0), [1, 1, 1, 1])
  assert.equal(advance.stats.rigs, 1)
  advance.settings.distance = 55
  assert.deepEqual(frame(0), [1, 1, 0, 0])
  assert.equal(scene.getObjectByName('crowd-silhouettes').visible, false)
  assert.deepEqual(frame(500), [0, 0, 0, 0])
  visit.abort()
  assert.equal(released, 1)
  disposeScene(scene, renderer)
})
