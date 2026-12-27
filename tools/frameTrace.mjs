import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'

// Use one clock at a time. Neither submissions nor completed swaps prove scan-out.
export function frameDistribution(intervals) {
  if (!intervals.length || intervals.some(x => !Number.isFinite(x) || x < 0))
    throw Error('Missing or invalid frame intervals')
  const sorted = intervals.toSorted((a, b) => a - b)
  if (sorted.at(-1) === 0) throw Error('No elapsed time')
  const rate = ms => +(1000 * ms.length / ms.reduce((sum, x) => sum + x, 0)).toFixed(2)
  const p = quantile => +sorted[Math.ceil(sorted.length * quantile) - 1].toFixed(2)
  return {
    n: sorted.length, fps: rate(sorted), low1: rate(sorted.slice(-Math.ceil(sorted.length / 100))),
    p50: p(0.5), p95: p(0.95), p99: p(0.99), max: p(1),
    over120HzBudget: sorted.filter(x => x > 1000 / 120).length,
    over50: sorted.filter(x => x > 50).length,
  }
}

// Chromium's stream writes one event per line. Keep only the graphics
// pipeline links, not a multi-hundred-MB trace or a copy of all page events.
async function* chunks(session, handle) {
  try {
    while (true) {
      const { data, base64Encoded, eof } = await session.send('IO.read', { handle, size: 1024 * 1024 })
      yield base64Encoded ? Buffer.from(data, 'base64') : data
      if (eof) break
    }
  } finally {
    await session.send('IO.close', { handle })
  }
}

export async function startSwapTrace(page) {
  const session = await page.context().newCDPSession(page)
  await session.send('Tracing.start', {
    transferMode: 'ReturnAsStream',
    streamFormat: 'json',
    categories: '-*,benchmark,viz,gpu,blink.user_timing',
    options: 'record-continuously',
  })
  return async () => {
    const complete = new Promise((resolve) => session.once('Tracing.tracingComplete', resolve))
    try {
      await session.send('Tracing.end')
      const { stream, dataLossOccurred } = await complete
      if (dataLossOccurred) throw Error('Incomplete browser trace')
      return await swapTimings(
        createInterface({ input: Readable.from(chunks(session, stream)), crlfDelay: Infinity }),
      )
    } finally {
      await session.detach()
    }
  }
}

// Adjacent signed 64-bit trace IDs can round to the same JS number. Node 24
// exposes the original numeric token to the reviver, including its sign.
function exactID(_, value, context) {
  return typeof value === 'number' && !Number.isSafeInteger(value) ? context.source : value
}
export async function swapTimings(lines) {
  const surfaces = new Map(),
    aggregations = [],
    finished = new Map(),
    presents = [],
    imports = []
  let start, end
  for await (const line of lines) {
    if (
      !line.includes('Graphics.Pipeline') &&
      !line.includes('orbit-') &&
      !line.includes('DXGISwapChainImageBacking::Present') &&
      !line.includes('ProduceGLTexturePassthrough')
    )
      continue
    // The final event can share its line with the trace metadata header.
    // Keep that event, including its original 64-bit trace IDs.
    const event = line.trimEnd().replace(/(?:,|\]\s*,\s*"metadata"\s*:.*)$/, '')
    const { name, ts, dur, args } = JSON.parse(event, exactID)
    if (name === 'orbit-start') start = ts
    if (name === 'orbit-end') end = ts
    if (name === 'D3DImageBacking::ProduceGLTexturePassthrough') imports.push(ts)
    if (name === 'DXGISwapChainImageBacking::Present' && Number.isFinite(dur) && dur >= 0)
      presents.push({ ts, dur })
    const step = args?.chrome_graphics_pipeline
    if (!step) continue
    const { display_trace_id: display, frame_sink_id: sink } = step
    switch (step.step) {
      case 'STEP_RECEIVE_COMPOSITOR_FRAME': {
        // Renderer-allocated frame sinks (high bit set) carry the OffscreenCanvas.
        // The regular page sink also presents HUD-only repaints.
        if (!(sink?.frame_sink_id >= 0x80000000)) break
        const key = sink.frame_sink_client_id + '/' + sink.frame_sink_id
        if (!surfaces.has(key)) surfaces.set(key, new Map())
        surfaces.get(key).set(step.surface_frame_trace_id, ts)
        break
      }
      case 'STEP_SURFACE_AGGREGATION':
        aggregations.push([display, step.aggregated_surface_frame_trace_ids, ts])
        break
      case 'STEP_FINISH_BUFFER_SWAP':
        finished.set(display, ts)
        break
    }
  }
  if (!(start < end)) throw Error('Missing walk markers in browser trace')
  if (surfaces.size !== 1) throw Error('Expected a single OffscreenCanvas frame sink')
  const [canvas] = surfaces.values()
  const swaps = []
  for (const [display, ids, aggregate] of aggregations) {
    const t = finished.get(display)
    if (!(start <= t && t <= end)) continue
    const id = ids?.find((value) => canvas.has(value))
    if (id !== undefined) swaps.push({ id, t, aggregate, received: canvas.get(id) })
  }
  swaps.sort((a, b) => a.t - b.t)
  imports.sort((a, b) => a - b)
  let last,
    repeated = 0,
    withImport = 0,
    index = 0
  const phases = []
  const intervals = [],
    spikes = []
  for (const frame of swaps) {
    if (last?.id === frame.id) {
      repeated++
      continue
    }
    if (last) {
      const ms = (frame.t - last.t) / 1000
      intervals.push(ms)
      // The interval spans two displayed frames. Durations below describe
      // just the incoming canvas frame and can overlap previous work.
      const ordered = frame.received <= frame.aggregate && frame.aggregate <= frame.t
      const phase = {
        second: (frame.t - start) / 1e6,
        receiveToAggregateMs: ordered ? (frame.aggregate - frame.received) / 1000 : null,
        aggregateToSwapMs: ordered ? (frame.t - frame.aggregate) / 1000 : null,
      }
      phases.push(phase)
      while (index < imports.length && imports[index] <= last.t) index++
      if (ms > 50) {
        const imported = imports[index] <= frame.t
        if (imported) withImport++
        spikes.push({ ...phase, second: +phase.second.toFixed(3), ms: +ms.toFixed(2), imported })
      }
    }
    last = frame
  }
  if (!intervals.length) throw Error('No complete canvas swap intervals in browser trace')
  return {
    intervals,
    spikes,
    phases,
    // A Windows Present call may also belong to a HUD-only swap. Report
    // its end time independently, without assigning it to a canvas frame.
    dxgi: presents
      .filter(({ ts, dur }) => ts >= start && ts + dur <= end)
      .map(({ ts, dur }) => ({ second: (ts + dur - start) / 1e6, ms: dur / 1000 }))
      .sort((a, b) => a.second - b.second),
    repeated,
    withImport,
    imports: imports.filter((t) => start <= t && t <= end).length,
  }
}
