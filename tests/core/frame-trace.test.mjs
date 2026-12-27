import assert from 'node:assert/strict'
import test from 'node:test'
import { frameDistribution, swapTimings } from '../../tools/frameTrace.mjs'

test('submission and swap rates use elapsed time; lows include the whole slowest percentile', () => {
  const ms = [...Array(198).fill(8), 16, 24]
  const stats = frameDistribution(ms)
  assert.equal(stats.p99, 8)
  assert.equal(stats.fps, 123.15)
  assert.equal(stats.low1, 50)
  assert.equal(stats.over120HzBudget, 2)
  assert.equal(frameDistribution([1000 / 120]).over120HzBudget, 0)
  assert.equal(stats.max, 24)
  assert.equal(stats.over50, 0)
  assert.equal(ms[0], 8)
  assert.throws(() => frameDistribution([]))
  assert.throws(() => frameDistribution([1, NaN]))
  assert.throws(() => frameDistribution([0, 0]))
  assert.equal(frameDistribution([0, 10]).fps, 200)
})

const offscreen = 2147483648
const first = '9223372036854775800',
  second = '9223372036854775801',
  third = '-9223372036854775802'
function event(ts, payload) {
  return (
    '{"name":"Graphics.Pipeline","ts":' +
    ts * 1000 +
    ',"args":{"chrome_graphics_pipeline":{' +
    payload +
    '}}},'
  )
}
function receive(t, frame, sink = offscreen) {
  return event(
    t,
    '"step":"STEP_RECEIVE_COMPOSITOR_FRAME","frame_sink_id":{"frame_sink_client_id":1,"frame_sink_id":' +
      sink +
      '},"surface_frame_trace_id":' +
      frame,
  )
}
function swap(t, frame, display) {
  return [
    event(
      t - 2,
      '"step":"STEP_SURFACE_AGGREGATION","display_trace_id":' +
        display +
        ',"aggregated_surface_frame_trace_ids":[17,' +
        frame +
        ']',
    ),
    event(t, '"step":"STEP_FINISH_BUFFER_SWAP","display_trace_id":' + display),
  ]
}
const mark = (key, t) => JSON.stringify({ name: 'orbit-' + key, ts: t * 1000 })
const imported = (t) => JSON.stringify({ name: 'D3DImageBacking::ProduceGLTexturePassthrough', ts: t * 1000 })

test('count new canvas swaps, ignoring UI repaints, repeated images and samples outside the measured walk', async () => {
  const result = await swapTimings(
    [
      mark('start', 1),
      receive(2, first),
      receive(3, 17, 12),
      ...swap(10, first, first),
      ...swap(29, first, second),
      receive(30, second),
      ...swap(45, second, third),
      imported(63),
      imported(64),
      receive(70, third),
      ...swap(104, third, 19),
      mark('end', 105),
      receive(109, 20),
      ...swap(170, 20, 21),
    ].reverse(),
  )
  assert.deepEqual(result.intervals, [35, 59])
  assert.deepEqual(result.phases, [
    { second: 0.044, receiveToAggregateMs: 13, aggregateToSwapMs: 2 },
    { second: 0.103, receiveToAggregateMs: 32, aggregateToSwapMs: 2 },
  ])
  assert.equal(result.repeated, 1)
  assert.equal(result.withImport, 1)
  assert.equal(result.imports, 2)
  assert.deepEqual(result.spikes, [{ ...result.phases[1], ms: 59, imported: true }])
})
test('missing trace data cannot be mistaken for a smooth walk', async () => {
  await assert.rejects(
    swapTimings([mark('start', 1), mark('end', 9), receive(2, 17, 1), ...swap(6, 17, 10)]),
    /canvas/i,
  )
  await assert.rejects(swapTimings([]), /mark/i)
})

test('Chromium can append the trace metadata header to the final graphics event', async () => {
  const [aggregate, finish] = swap(45, second, second)
  const result = await swapTimings([
    mark('start', 1), receive(2, first), ...swap(10, first, first),
    receive(30, second), mark('end', 50), aggregate,
    finish.slice(0, -1) + '],"metadata":',
    '{"version":1}}',
  ])
  assert.deepEqual(result.intervals, [35])
})

test('out-of-order phase timestamps do not invent negative compositor latency', async () => {
  const result = await swapTimings([
    mark('start', 1), receive(2, first), ...swap(10, first, first),
    receive(44, second), ...swap(45, second, second), mark('end', 50),
  ])
  assert.deepEqual(result.intervals, [35])
  assert.deepEqual(result.phases, [
    { second: 0.044, receiveToAggregateMs: null, aggregateToSwapMs: null },
  ])
})

test('DXGI presents are optional and only complete calls within the walk are measured', async () => {
  const present = (ms, duration) =>
    JSON.stringify({ name: 'DXGISwapChainImageBacking::Present', ts: ms * 1000, dur: duration * 1000 })
  const frames = [
    mark('start', 1), receive(2, first), ...swap(10, first, first),
    receive(30, second), ...swap(45, second, second), mark('end', 50),
  ]
  assert.deepEqual((await swapTimings(frames)).dxgi, [])
  const result = await swapTimings([
    ...frames, present(0, 2), present(40, 11), present(31, 8), present(3, 4), present(14, undefined),
  ])
  assert.deepEqual(result.dxgi, [{ second: 0.006, ms: 4 }, { second: 0.038, ms: 8 }])
  assert.deepEqual(result.intervals, [35])
})
