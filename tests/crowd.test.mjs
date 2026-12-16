import test from 'node:test'
import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import * as w from '../src/stations/osaka/world.ts'
import { BoxGeometry, Mesh, MeshStandardMaterial, Scene, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
test('Luggage, shopping bags and phones stay attached to the hand through an entire stride', async (t) => {
  const ctx = new Proxy({}, { get: () => () => ctx })
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  const { peopleLoader } = await import('../src/core/people.ts')
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async () => {
    const scene = new Scene()
    scene.add(new Mesh(new BoxGeometry(), new MeshStandardMaterial()))
    return { scene }
  })
  const template = await peopleLoader({})('office')
  for (const gear of [1, 2, 3]) {
    const person = template(false, 0x334455, gear)
    person.root.rotation.y = 0.24
    person.root.position.set(8, 6, -20)
    const handle = person.root.getObjectByName('Hand grip')
    assert.ok(handle)
    for (let j = 0; j < 90; j++) {
      person.animate(1 / 60, 1.5, j / 60)
      person.root.updateMatrixWorld(true)
      const forearm = person.root.children[0].children[0].skeleton.bones[6]
      const hand = new Vector3(1.53, -1.71, 2.35).applyMatrix4(forearm.matrixWorld)
      assert.ok(handle.getWorldPosition(new Vector3()).distanceTo(hand) < 0.01)
    }
  }
})

test('Pedestrian streams stay on a clear stretch of paving, with station queues and winter arrivals', async () => {
  const { pedestrians } = await import('../src/core/pedestrians.ts')
  const { agents, step } = pedestrians(w)
  assert.ok(agents.filter((a) => a.role).length >= 30)
  assert.ok(agents.length > 680)
  assert.ok(agents.filter((a) => a.waiting).length > w.queues.length)
  const prev = agents.map((a) => [a.x, a.z])
  let moved = 0
  for (let i = 0; i < 240; i++) {
    const target = w.places[i % w.places.length]
    step(1 / 30, target)
    for (const [j, a] of agents.entries()) {
      if (a.ramp) continue
      if (i % 40 === 0)
        assert.equal(w.walkY(a.x, a.y, a.z, 0.25), a.role ? undefined : a.y, JSON.stringify([a.x, a.y, a.z]))
      const [x, z] = prev[j]
      const gap = Math.hypot(a.x - x, a.z - z)
      if (gap > 0.01) moved++
      assert.ok(gap < 0.15)
      if (a.waiting) assert.equal(gap, 0)
      prev[j][0] = a.x
      prev[j][1] = a.z
    }
  }
  assert.ok(moved > 46000)
})

test('Local winter outfits use a single compressed colour atlas per person, not six skinned draws', async () => {
  await MeshoptDecoder.ready
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  const profiles = ['traveller', 'office', 'pedestrian', 'commuter', 'tailored', 'visitor']
  for (const id of profiles) {
    const doc = await io.read('public/' + id + '.glb')
    const root = doc.getRoot()
    assert.equal(root.listMeshes().length, 1, id)
    assert.equal(root.listTextures().length, 1, id)
    const mat = root.listMaterials()[0]
    assert.equal(mat.getName(), 'winter', id)
    assert.equal(mat.getBaseColorTexture().getMimeType(), 'image/ktx2')
    const uv = root.listMeshes()[0].listPrimitives()[0].getAttribute('TEXCOORD_0')
    const slots = new Set()
    for (let i = 0; i < uv.getCount(); i++) {
      const [s, t] = uv.getElement(i, [])
      slots.add(Math.floor(s * 3) + 3 * Math.floor(t * 2))
      assert.ok(s > 0 && s < 1 && t > 0 && t < 1)
    }
    assert.equal(slots.size, 6, id + ' faces, eyes, eyebrows, hair, coat and shoes')
  }
})
