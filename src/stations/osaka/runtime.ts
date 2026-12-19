import { frameQueue } from '../../core/frameQueue.ts'
import {
  costumes,
  motionStride,
  packWalkers,
  type MotionFrame,
  type ViewSnapshot,
} from '../../core/frameData.ts'
import { pedestrians } from '../../core/pedestrians.ts'
import { makeGuide } from '../../core/route.ts'
import type { OpenGraphics } from '../../core/view.ts'
import { trafficModel, advanceTraffic } from './traffic.ts'
import * as world from './world.ts'
import {
  bodies,
  type DeviceBoot,
  type DeviceMessage,
  type LoaderBoot,
  type LogicAssets,
  type RenderBoot,
  type RenderMessage,
} from './messages.ts'

function gate<T>() {
  let resolve!: (value: T) => void, reject!: (reason: Error) => void
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok
    reject = fail
  })
  return { promise, resolve, reject }
}

// The visit owns the workers, ports, buffers and pending replies.
export const openGraphics: OpenGraphics = async (canvas, display, signal, debug, onFailure) => {
  const assets = gate<LogicAssets>(),
    ready = gate<void>(),
    first = gate<void>()
  const observers = new Map<number, ReturnType<typeof gate<unknown>>>()
  const stats = { frames: 0, prepared: 0, width: 0, height: 0, threaded: false }
  const loading = new Worker(new URL('./loading.worker.ts', import.meta.url), {
    type: 'module',
    name: 'loading',
  })
  let worker: Worker | undefined, device: Worker | undefined, boards: Worker | undefined
  let loaderClosed = false,
    initialized = false,
    stopped = false
  let closing: ReturnType<typeof setTimeout> | undefined
  let queue: ReturnType<typeof frameQueue> | undefined
  function closeLoader() {
    if (loaderClosed) return
    loaderClosed = true
    loading.terminate()
  }
  function release() {
    clearTimeout(closing)
    device?.terminate()
    device = undefined
  }
  function stop() {
    if (stopped) return
    stopped = true
    queue?.close()
    closeLoader()
    worker?.terminate()
    boards?.terminate()
    boards = undefined
    for (const observer of observers.values()) observer.reject(new DOMException('Visit closed', 'AbortError'))
    observers.clear()
    if (device && initialized) {
      device.postMessage('close')
      closing = setTimeout(release, 2000)
    } else release()
  }
  signal.addEventListener('abort', stop, { once: true })
  const failure = gate<never>()
  let started = false,
    shown = false
  function fail(error: Error) {
    if (stopped) return
    stop()
    if (!started) failure.reject(error)
    else if (!shown) first.reject(error)
    else onFailure(error)
  }
  const error = (e: ErrorEvent) => {
    e.preventDefault()
    fail(Error(e.message || 'Worker failed to start'))
  }
  loading.onerror = error
  loading.onmessage = ({ data }) => {
    if (data.error) return fail(Error(data.error))
    if (data.done) closeLoader()
    else assets.resolve(data)
  }
  worker = new Worker(new URL('./render.worker.ts', import.meta.url), { type: 'module', name: 'render' })
  const render = worker
  loading.onmessageerror = worker.onmessageerror = () => fail(Error('Invalid worker reply'))
  worker.onerror = error
  worker.onmessage = ({ data }: MessageEvent<RenderMessage>) => {
    if (stopped) return
    if (data.kind === 'error') return fail(Error(data.error))
    // Render can take another simulation tick as soon as it has prepared
    // this one. The device independently signals when it can draw again.
    if (queue?.complete(data.id)) stats.prepared++
  }
  const volume = new MessageChannel(),
    images = new MessageChannel(),
    draws = new MessageChannel()
  const workerDevice =
    typeof canvas.transferControlToOffscreen === 'function' && typeof OffscreenCanvas !== 'undefined'
  const load: LoaderBoot = {
    workerDevice,
    base: new URL('./', document.baseURI).href,
    render: volume.port1,
    device: images.port1,
  }
  loading.postMessage(load, [load.render, load.device])
  const simulation = pedestrians(world)
  const looks = costumes(simulation.agents, bodies.length)
  const prepare: RenderBoot = { loader: volume.port2, device: draws.port1, looks }
  render.postMessage(prepare, [prepare.loader, prepare.device])
  const scratch = new Float32Array(looks.length * motionStride)
  function receive(message: DeviceMessage) {
    if (message.kind === 'closed') return release()
    if (stopped) return
    if (message.kind === 'error') return fail(Error(message.error))
    if (message.kind === 'ready') {
      initialized = true
      ready.resolve()
    }
    if (message.kind !== 'frame') return
    Object.assign(stats, message.stats)
    stats.frames++
    if (!shown) {
      shown = true
      first.resolve()
    }
    if (message.pixels) {
      for (const [id, observer] of observers)
        if (id <= message.stats.id) {
          observers.delete(id)
          observer.resolve(message.pixels)
        }
    }
  }
  let boardPort: MessagePort | undefined
  if (typeof OffscreenCanvas !== 'undefined') {
    const channel = new MessageChannel()
    boards = new Worker(new URL('./boards.worker.ts', import.meta.url), {
      type: 'module',
      name: 'platform-boards',
    })
    boards.onerror = (e) => {
      e.preventDefault()
      boards?.terminate()
      boards = undefined
    }
    boards.postMessage(channel.port1, [channel.port1])
    boardPort = channel.port2
  }
  const setup: DeviceBoot = {
    loader: images.port2,
    render: draws.port2,
    boards: boardPort,
    display,
    looks,
    canvas,
    debug,
  }
  if (workerDevice) {
    device = new Worker(new URL('./device.worker.ts', import.meta.url), { type: 'module', name: 'device' })
    device.onerror = error
    device.onmessageerror = () => fail(Error('Invalid device reply'))
    device.onmessage = (e) => receive(e.data)
    const surface = canvas.transferControlToOffscreen()
    stats.threaded = true
    const transfer: Transferable[] = [surface, setup.loader, setup.render]
    if (setup.boards) transfer.push(setup.boards)
    device.postMessage({ ...setup, canvas: surface }, transfer)
  } else {
    // Older WebGL2 browsers still use the loader and CPU render worker.
    import('./device.ts').then(({ createDevice }) => createDevice(setup, signal, receive)).catch(fail)
  }
  const logic = assets.promise.then(async ({ nav, streets }) => {
    signal.throwIfAborted()
    const guide = await makeGuide(world, async (name) => nav[name])
    if (signal.aborted) {
      guide.dispose()
      signal.throwIfAborted()
    }
    world.streetMap.roads = streets.street
    world.streetMap.parks = streets.landscape.filter((a) =>
      ['water', 'park', 'grass', 'wood'].includes(a.type),
    )
    signal.addEventListener(
      'abort',
      () => {
        guide.dispose()
        world.streetMap.roads = []
        world.streetMap.parks = []
        world.streetMap.vehicle = undefined
      },
      { once: true },
    )
    return { guide, traffic: trafficModel(streets) }
  })
  const [{ guide, traffic }] = await Promise.race([Promise.all([logic, ready.promise]), failure.promise])
  started = true
  const carState = new Float32Array(traffic.cars.length * 3)
  let actors = simulation.agents,
    latest: ViewSnapshot
  queue = frameQueue((id, inspect) => {
    const motion = packWalkers(scratch, actors, latest.p, latest.distance)
    const frame: MotionFrame = { ...latest, id, motion, cars: carState, inspect }
    // Structured clone copies the typed arrays as well as the nested view
    // state. Neither producer buffer is detached or shared with the worker.
    render.postMessage(frame)
  })
  return {
    guide,
    stats,
    first: first.promise,
    update(view) {
      const { c, cam, time, yaw, speed, distance, trail, dt } = view
      actors = simulation.step(dt, c.p, distance)
      advanceTraffic(traffic, world.streetMap, carState, time, c.p)
      // Capture the same tick even if a warp or resize happens just before an ACK.
      latest = {
        time,
        display: { ...display },
        aspect: cam.aspect,
        distance,
        p: c.p.clone(),
        yaw,
        speed,
        player: c.playerPose(),
        eye: cam.position.toArray(),
        rotation: cam.quaternion.toArray(),
        layers: cam.layers.mask,
        boom: c.boom,
        ride: c.ride,
        liftIndex: c.ride ? world.lifts.indexOf(c.ride.lift) : -1,
        trail,
      }
      queue!.request()
    },
    inspect() {
      if (!debug || stopped) throw Error('Frame inspection is unavailable')
      const probe = gate<unknown>()
      observers.set(queue!.request(true), probe)
      return probe.promise
    },
  }
}
