import assert from 'node:assert/strict'
import test from 'node:test'
import { createStationRuntime } from '../../src/core/runtime/runtime.ts'

function fakeWorker() {
  const posted = []
  let terminated = false
  return {
    posted,
    get terminated() {
      return terminated
    },
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage(data) {
      posted.push(data)
    },
    terminate() {
      terminated = true
    },
  }
}

function minimalWorld() {
  return {
    places: [],
    zones: [],
    lifts: [],
    ramps: [],
    blocks: [],
    walkable: [],
    lanes: [],
    queues: [],
    meetingPoints: [],
    staff: [],
    conversations: [],
    streetMap: { roads: [], parks: [] },
    spawn: { x: 0, y: 0, z: 0, yaw: 0 },
    start: { x: 0, y: 0, z: 0, yaw: 0 },
    bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
    walkY: () => 0,
    floorLabel: () => '1F',
    zone: () => ({ id: 'a', name: { 'zh-CN': 'A', en: 'A' }, jp: 'A', info: { 'zh-CN': '', en: '' }, x: 0, y: 0, z: 0 }),
    ambience: () => ({}),
  }
}

test('createStationRuntime rejects immediately on mid-load abort and sends close once WebGL context opens', async () => {
  const loading = fakeWorker()
  const render = fakeWorker()
  const device = fakeWorker()
  const open = createStationRuntime({
    world: minimalWorld(),
    assets: { navFull: 'full.nav', navPublic: 'public.nav' },
    createLoadingWorker: () => loading,
    createRenderWorker: () => render,
    createDeviceWorker: () => device,
    createFallbackDevice: async () => {},
  })

  const visit = new AbortController()
  const canvas = { transferControlToOffscreen: () => ({ width: 1, height: 1 }) }
  const origOffscreen = globalThis.OffscreenCanvas
  const origDocument = globalThis.document
  globalThis.OffscreenCanvas = class {}
  globalThis.document = { baseURI: 'http://127.0.0.1/' }
  try {
    const stages = []
    const pending = open(
      canvas,
      { width: 1280, height: 720, fast: false },
      visit.signal,
      false,
      () => {},
      (stage) => stages.push(stage),
    )
    device.onmessage({ data: { kind: 'context' } })
    device.onmessage({ data: { kind: 'warmed' } })
    assert.deepEqual(stages, ['warmed'])
    visit.abort()

    await assert.rejects(pending, { name: 'AbortError' })
    assert.equal(loading.terminated, true)
    assert.equal(render.terminated, true)
    assert.equal(device.posted.at(-1), 'close', 'device worker must receive close so WebGL context is force-lost')
    assert.equal(device.terminated, false)

    device.onmessage({ data: { kind: 'closed', lost: true } })
    assert.equal(device.terminated, true)
  } finally {
    globalThis.OffscreenCanvas = origOffscreen
    globalThis.document = origDocument
  }
})

test('createStationRuntime rejects immediately when invoked with an already-aborted signal', async () => {
  let spawned = 0
  const open = createStationRuntime({
    world: minimalWorld(),
    assets: { navFull: 'full.nav', navPublic: 'public.nav' },
    createLoadingWorker: () => {
      spawned++
      return fakeWorker()
    },
    createRenderWorker: () => fakeWorker(),
    createDeviceWorker: () => fakeWorker(),
    createFallbackDevice: async () => {},
  })
  const visit = new AbortController()
  visit.abort()
  await assert.rejects(
    open({}, { width: 1280, height: 720, fast: false }, visit.signal, false, () => {}),
    { name: 'AbortError' },
  )
  assert.equal(spawned, 0)
})
