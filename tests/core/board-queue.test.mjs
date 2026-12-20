import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { boardQueue } from '../../src/core/runtime/boardQueue.ts'

function setup(threaded = true) {
  const sent = [],
    uploaded = [],
    local = []
  const visit = new AbortController()
  const worker = {
    postMessage(task) {
      sent.push(task)
    },
    terminate() {
      this.stopped = true
    },
  }
  const queue = boardQueue(visit.signal, (tex) => uploaded.push(tex.image), threaded ? worker : null)
  const request = (texture, time, distance = 0) =>
    queue.request(texture, { track: 3, face: 1, time }, distance, () => {
      texture.image = time
      local.push(time)
    })
  const reply = (value) => {
    const image = {
      value,
      closed: 0,
      close() {
        this.closed++
      },
    }
    worker.onmessage({ data: image })
    return image
  }
  return { queue, visit, worker, request, reply, sent, uploaded, local }
}

test('Departure boards prioritize nearby faces and commit at most one completed image per frame', () => {
  const { queue, visit, request, reply, sent, uploaded, worker } = setup()
  const a = new Texture(),
    b = new Texture()
  request(a, 1, 42)
  request(b, 2, 8)
  queue.step()
  assert.deepEqual(
    sent.map((m) => m.time),
    [2],
  )
  const near = reply(2)
  assert.equal(uploaded.length, 0)
  queue.step()
  assert.deepEqual(uploaded, [near])
  assert.equal(b.image, near)
  assert.equal(b.version, 1)
  const far = reply(1)
  queue.step()
  assert.equal(a.image, far)
  assert.equal(uploaded.length, 2)
  visit.abort()
  assert.ok(worker.stopped)
  assert.equal(far.closed, 1)
  assert.equal(near.closed, 1)
})

test('Superseded, replaced, queued and late bitmaps close without ever showing stale content', () => {
  const { queue, visit, request, reply, uploaded, sent } = setup()
  const a = new Texture()
  request(a, 1)
  queue.step()
  request(a, 2)
  request(a, 3)
  const stale = reply(1)
  queue.step()
  assert.equal(stale.closed, 1)
  assert.equal(uploaded.length, 0)
  assert.deepEqual(
    sent.map((x) => x.time),
    [1, 3],
  )
  const current = reply(3)
  queue.step()
  request(a, 4)
  queue.step()
  const next = reply(4)
  queue.step()
  assert.equal(current.closed, 1)
  assert.equal(next.closed, 0)
  request(a, 5)
  queue.step()
  const waiting = reply(5)
  visit.abort()
  assert.equal(waiting.closed, 1)
  assert.equal(next.closed, 1)
  assert.equal(reply(6).closed, 1)
  queue.step()
  assert.equal(uploaded.length, 2)
})

test('A failed or unavailable worker falls back to one painter per frame and keeps both faces', () => {
  for (const threaded of [true, false]) {
    const { queue, visit, request, worker, local, uploaded } = setup(threaded)
    request(new Texture(), 1)
    request(new Texture(), 2)
    if (threaded) {
      queue.step()
      worker.onerror({ preventDefault() {} })
    }
    queue.step()
    assert.deepEqual(local, [1])
    queue.step()
    assert.deepEqual(local, [1, 2])
    assert.deepEqual(uploaded, [1, 2])
    visit.abort()
  }
})

test('A raster failure after a successful update releases the old bitmap on local replacement', () => {
  const { queue, visit, request, reply, worker, uploaded } = setup()
  const a = new Texture(),
    b = new Texture()
  request(a, 1)
  queue.step()
  const first = reply(1)
  queue.step()
  request(b, 2)
  request(a, 3)
  queue.step()
  worker.onmessage({ data: null })
  queue.step()
  queue.step()
  assert.deepEqual(uploaded, [first, 2, 3])
  assert.equal(first.closed, 1)
  visit.abort()
  assert.equal(first.closed, 1)
})

test('Board queue works over a transferred MessagePort and closes cleanly on visit abort', () => {
  const sent = [],
    uploaded = []
  let closed = false
  const visit = new AbortController()
  const port = {
    postMessage(task) {
      sent.push(task)
    },
    close() {
      closed = true
    },
    onmessage: null,
    onmessageerror: null,
  }
  const queue = boardQueue(visit.signal, (tex) => uploaded.push(tex.image), port)
  const tex = new Texture()
  queue.request(tex, { track: 1, face: 1, time: 10 }, 4, () => {})
  queue.step()
  assert.equal(sent.length, 1)
  const bmp = { closed: 0, close() { this.closed++ } }
  port.onmessage({ data: bmp })
  queue.step()
  assert.deepEqual(uploaded, [bmp])
  visit.abort()
  assert.equal(closed, true)
  assert.equal(bmp.closed, 1)
  assert.equal(queue.stats.threaded, false)
})
