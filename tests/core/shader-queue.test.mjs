import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { shaderQueue } from '../../src/core/shaderQueue.ts'

const original = T.ShaderChunk.shadowmap_pars_fragment

function setup(parallel = true) {
  const visit = new AbortController()
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera()
  const hdr = new T.WebGLRenderTarget()
  const jobs = []
  const previous = new T.WebGLRenderTarget()
  let target = previous
  const gl = { flush() {}, isContextLost: () => false }
  const renderer = {
    domElement: new EventTarget(),
    extensions: { has: (name) => parallel && name === 'KHR_parallel_shader_compile' },
    info: { programs: [] },
    getContext: () => gl,
    getRenderTarget: () => target,
    setRenderTarget: (next) => {
      target = next
    },
    compile(batch, eye, lights) {
      assert.equal(eye, camera)
      assert.notEqual(T.ShaderChunk.shadowmap_pars_fragment, original)
      const objects = []
      batch.traverse((o) => {
        if (o.isMesh) objects.push(o)
      })
      jobs.push({ target, lights, objects })
    },
    compileAsync(...args) {
      this.compile(...args)
      return new Promise((resolve, reject) => Object.assign(jobs.at(-1), { resolve, reject }))
    },
  }
  const queue = shaderQueue(renderer, visit.signal)
  return { renderer, queue, scene, camera, hdr, jobs, previous, visit }
}

test('Station batches submit before earlier links finish, retain the real scene and skip unchanged draws', async () => {
  const { renderer, queue, scene, camera, hdr, jobs, previous } = setup()
  const parent = new T.Group()
  const body = new T.SkinnedMesh()
  const bag = new T.InstancedMesh(new T.BoxGeometry(), body.material, 1)
  parent.add(body, bag)
  scene.add(new T.DirectionalLight(), parent)
  queue.collect(scene, camera, hdr)
  queue.collect(scene, camera, hdr)
  assert.equal(jobs.length, 1)
  assert.deepEqual(
    jobs[0].objects.map((o) => o.id),
    [body, bag].map((o) => o.id),
  )
  assert.equal(body.parent, parent)
  assert.equal(jobs[0].lights, scene)
  assert.equal(jobs[0].target, hdr)
  assert.equal(renderer.getRenderTarget(), previous)
  assert.equal(T.ShaderChunk.shadowmap_pars_fragment, original)
  body.material = body.material.clone()
  body.material.alphaHash = true
  queue.collect(scene, camera, hdr)
  assert.deepEqual(
    jobs[1].objects.map((o) => o.id),
    [body].map((o) => o.id),
  )
  let ready = false
  const finish = queue.drain().then(() => {
    ready = true
  })
  jobs[1].resolve()
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(ready, false)
  jobs[0].resolve()
  await finish
  assert.ok(ready)
  assert.equal(queue.stats.batches, 2)
})

test('A cancelled visit releases the wait and ignores a late compile failure', async () => {
  const { queue, scene, camera, hdr, jobs, visit } = setup()
  scene.add(new T.Mesh())
  queue.collect(scene, camera, hdr)
  const finish = queue.drain()
  visit.abort()
  await assert.rejects(finish, { name: 'AbortError' })
  jobs[0].reject(Error('late driver reply'))
  assert.throws(() => queue.collect(scene, camera, hdr), { name: 'AbortError' })
  await new Promise((resolve) => setImmediate(resolve))
})

test('Compilation errors propagate and always restore the output and PCF chunk', async () => {
  const { renderer, queue, scene, camera, hdr, jobs, previous } = setup()
  scene.add(new T.Mesh())
  queue.collect(scene, camera, hdr)
  jobs[0].reject(Error('link failed'))
  await assert.rejects(queue.drain(), /link failed/)
  const fresh = setup()
  fresh.renderer.compileAsync = () => {
    throw Error('submission failed')
  }
  fresh.scene.add(new T.Mesh())
  assert.throws(() => fresh.queue.collect(fresh.scene, camera, hdr), /submission failed/)
  assert.equal(fresh.renderer.getRenderTarget(), fresh.previous)
  assert.equal(renderer.getRenderTarget(), previous)
  assert.equal(T.ShaderChunk.shadowmap_pars_fragment, original)
})

test('Shared colored instances compile once without conflating other vertex layouts or changed materials', async () => {
  const { queue, scene, camera, hdr, jobs } = setup(false)
  const geo = new T.BoxGeometry()
  const base = new T.MeshStandardMaterial()
  const colored = () => {
    const mesh = new T.InstancedMesh(geo, base, 1)
    mesh.setColorAt(0, new T.Color())
    return mesh
  }
  const first = colored(),
    other = colored()
  const plain = new T.InstancedMesh(geo, base, 1)
  const fixed = new T.Mesh(geo, base)
  scene.add(first, other, plain, fixed)
  queue.collect(scene, camera, hdr)
  assert.deepEqual(
    jobs[0].objects.map((o) => o.id),
    [first, plain, fixed].map((o) => o.id),
  )
  other.material = base.clone()
  other.material.alphaHash = true
  queue.collect(scene, camera, hdr)
  assert.deepEqual(
    jobs[1].objects.map((o) => o.id),
    [other].map((o) => o.id),
  )
  await queue.drain()
})

test('Context loss releases a pending queue without waiting for another driver notification', async () => {
  const { queue, scene, camera, hdr, renderer, jobs } = setup()
  scene.add(new T.Mesh())
  queue.collect(scene, camera, hdr)
  const finish = queue.drain()
  renderer.domElement.dispatchEvent(new Event('webglcontextlost'))
  await assert.rejects(finish, /context lost/i)
  jobs[0].resolve()
})

test('Without parallel compilation the same HDR and canvas batches use the synchronous fallback', async () => {
  const { queue, camera, scene, hdr, jobs } = setup(false)
  scene.add(new T.Mesh())
  queue.collect(scene, camera, hdr)
  queue.submit(new T.Mesh(), camera, null)
  await queue.drain()
  assert.deepEqual(
    jobs.map((j) => j.target),
    [hdr, null],
  )
  assert.equal(queue.stats.parallel, false)
  assert.ok(jobs.every((j) => !j.resolve))
})

test('Cold uniform and attribute discovery finishes before the first interactive camera turn', async () => {
  for (const parallel of [true, false]) {
    const { scene, queue, camera, hdr, renderer, jobs } = setup(parallel)
    let reads = 0
    renderer.info.programs.push({
      getUniforms() {
        reads++
      },
    })
    scene.add(new T.Mesh())
    queue.collect(scene, camera, hdr)
    const ready = queue.drain()
    if (parallel) {
      assert.equal(reads, 0)
      jobs[0].resolve()
    }
    await ready
    assert.equal(reads, 1)
  }
})
