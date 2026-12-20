import test from 'node:test'
import assert from 'node:assert/strict'
import { firstFrameReady } from '../../src/core/firstFrame.ts'

function driver() {
  const sync = {},
    events = []
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1,
    ALREADY_SIGNALED: 2,
    CONDITION_SATISFIED: 3,
    TIMEOUT_EXPIRED: 4,
    WAIT_FAILED: 5,
    lost: false,
    isContextLost: () => gl.lost,
    fenceSync(type, flags) {
      assert.equal(type, 1)
      assert.equal(flags, 0)
      events.push('fence')
      return sync
    },
    flush() {
      events.push('flush')
    },
    clientWaitSync(token, flags, timeout) {
      assert.equal(token, sync)
      assert.equal(flags, 0)
      assert.equal(timeout, 0)
      events.push('poll')
      return events.length < 4 ? gl.TIMEOUT_EXPIRED : gl.CONDITION_SATISFIED
    },
    deleteSync(token) {
      assert.equal(token, sync)
      events.push('free')
    },
  }
  return { gl, events, visit: new AbortController() }
}

test('The first interactive tick waits for queued GPU work without a blocking GL wait', async () => {
  const { gl, events, visit } = driver()
  const done = firstFrameReady(gl, visit.signal)
  assert.deepEqual(events, ['fence', 'flush', 'poll'])
  await done
  assert.deepEqual(events, ['fence', 'flush', 'poll', 'poll', 'free'])
})

test('Cancelling a load releases its fence and does not poll the destroyed context', async () => {
  const { gl, events, visit } = driver()
  const done = firstFrameReady(gl, visit.signal)
  visit.abort()
  await assert.rejects(done, { name: 'AbortError' })
  assert.deepEqual(events, ['fence', 'flush', 'poll', 'free'])
})

test('A lost context fails the visit, and an unavailable fence does not prevent rendering', async () => {
  const { gl, events, visit } = driver()
  const done = firstFrameReady(gl, visit.signal)
  gl.lost = true
  await assert.rejects(done, /context lost/i)
  assert.equal(events.at(-1), 'free')
  await firstFrameReady({ isContextLost: () => false }, visit.signal)
})
