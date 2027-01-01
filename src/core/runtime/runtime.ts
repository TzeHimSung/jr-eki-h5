import { frameQueue } from '../frameQueue.ts'
import {
  costumes,
  motionStride,
  packWalkers,
  type MotionFrame,
  type ViewSnapshot,
  type WireSnapshot,
} from '../frameData.ts'
import { pedestrians } from '../pedestrians.ts'
import { makeGuide } from '../route.ts'
import type { StationAssetPaths } from '../station.ts'
import type { OpenGraphics } from '../view.ts'
import type { Pos, StreetMap, WalkMap } from '../world.ts'
import {
  bodies,
  type DeviceBoot,
  type DeviceMessage,
  type LoaderBoot,
  type LogicAssets,
  type RenderBoot,
  type RenderMessage,
} from './messages.ts'

export interface TrafficController {
  readonly carCount: number
  advance(carState: Float32Array, time: number, p: Pos): void
}

export interface StationRuntimeConfig<TStreets = unknown, TCityFilter = unknown, TCityProfile = unknown> {
  readonly world: WalkMap
  readonly assets: StationAssetPaths
  readonly cityFilter?: TCityFilter
  readonly cityProfile?: TCityProfile
  readonly createLoadingWorker: () => Worker
  readonly createRenderWorker: () => Worker
  readonly createDeviceWorker: () => Worker
  readonly createBoardsWorker?: () => Worker
  readonly createFallbackDevice: (
    setup: DeviceBoot,
    signal: AbortSignal,
    receive: (message: DeviceMessage) => void,
  ) => Promise<void>
  readonly applyStreets?: (streets: TStreets | undefined, streetMap: StreetMap) => void
  readonly createTraffic?: (streets: TStreets | undefined, streetMap: StreetMap) => TrafficController
}

function gate<T>() {
  let resolve!: (value: T) => void, reject!: (reason: Error) => void
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok
    reject = fail
  })
  return { promise, resolve, reject }
}

// The visit owns the workers, ports, buffers and pending replies.
export function createStationRuntime<TStreets = unknown, TCityFilter = unknown, TCityProfile = unknown>(
  config: StationRuntimeConfig<TStreets, TCityFilter, TCityProfile>,
): OpenGraphics {
  const { world, assets } = config
  return async (canvas, display, signal, debug, onFailure, onProgress) => {
    signal.throwIfAborted()
    const logicAssets = gate<LogicAssets<TStreets>>(),
      ready = gate<void>(),
      first = gate<void>()
    first.promise.catch(() => {})
    const observers = new Map<number, ReturnType<typeof gate<unknown>>>()
    const stats = { frames: 0, prepared: 0, width: 0, height: 0, threaded: false }
    const loading = config.createLoadingWorker()
    let worker: Worker | undefined, device: Worker | undefined, boards: Worker | undefined
    let loaderClosed = false,
      contextOpened = false,
      stopped = false
    let closing: ReturnType<typeof setTimeout> | undefined
    let queue: ReturnType<typeof frameQueue> | undefined
    const failure = gate<never>()
    failure.promise.catch(() => {})
    let started = false,
      shown = false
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
    function stop(reason?: Error) {
      if (stopped) return
      stopped = true
      queue?.close()
      closeLoader()
      worker?.terminate()
      boards?.terminate()
      boards = undefined
      const aborted = reason ?? new DOMException('Visit closed', 'AbortError')
      for (const observer of observers.values()) observer.reject(aborted)
      observers.clear()
      if (!started) failure.reject(aborted)
      else if (!shown) first.reject(aborted)
      if (device && contextOpened) {
        device.postMessage('close')
        closing = setTimeout(release, 2000)
      } else release()
    }
    signal.addEventListener('abort', () => stop(), { once: true })
    function fail(error: Error) {
      if (stopped) return
      stop(error)
      if (started && shown) onFailure(error)
    }
    const error = (e: ErrorEvent) => {
      e.preventDefault()
      fail(Error(e.message || 'Worker failed to start'))
    }
    loading.onerror = error
    loading.onmessage = ({ data }) => {
      if (data.error) return fail(Error(data.error))
      if (data.done) closeLoader()
      else logicAssets.resolve(data)
    }
    worker = config.createRenderWorker()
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
    const load: LoaderBoot<TCityFilter> = {
      workerDevice,
      base: new URL('./', document.baseURI).href,
      assets,
      cityFilter: config.cityFilter,
      render: volume.port1,
      device: images.port1,
    }
    loading.postMessage(load, [load.render, load.device])
    const simulation = pedestrians(world)
    const looks = costumes(simulation.agents, bodies.length)
    const prepare: RenderBoot<TCityProfile> = {
      loader: volume.port2,
      device: draws.port1,
      looks,
      cityProfile: config.cityProfile,
    }
    render.postMessage(prepare, [prepare.loader, prepare.device])
    const scratch = new Float32Array(looks.length * motionStride)
    function receive(message: DeviceMessage) {
      if (message.kind === 'closed') return release()
      if (stopped) return
      if (message.kind === 'context') {
        contextOpened = true
        return
      }
      if (message.kind === 'warmed') {
        onProgress?.('warmed')
        return
      }
      if (message.kind === 'error') return fail(Error(message.error))
      if (message.kind === 'ready') {
        contextOpened = true
        ready.resolve()
        return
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
    if (config.createBoardsWorker && typeof OffscreenCanvas !== 'undefined') {
      const channel = new MessageChannel()
      boards = config.createBoardsWorker()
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
      // The main-thread fallback receives this object by reference. Applying
      // an older frame there must not overwrite the menu's active profile.
      display: { ...display },
      looks,
      canvas,
      debug,
    }
    if (workerDevice) {
      device = config.createDeviceWorker()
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
      config.createFallbackDevice(setup, signal, receive).catch(fail)
    }
    const logic = logicAssets.promise.then(async ({ nav, streets }) => {
      signal.throwIfAborted()
      const guide = await makeGuide(world, async (name) => nav[name], {
        full: assets.navFull,
        publicOnly: assets.navPublic,
      })
      if (signal.aborted) {
        guide.dispose()
        signal.throwIfAborted()
      }
      config.applyStreets?.(streets, world.streetMap)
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
      const result = { guide, traffic: config.createTraffic?.(streets, world.streetMap) }
      if (!stopped) onProgress?.('logic')
      return result
    })
    const [{ guide, traffic }] = await Promise.race([Promise.all([logic, ready.promise]), failure.promise])
    started = true
    const carState = new Float32Array((traffic?.carCount ?? 0) * 3)
    let actors = simulation.agents,
      latest: WireSnapshot<ViewSnapshot>
    queue = frameQueue((id, inspect) => {
      const motion = packWalkers(scratch, actors, latest.p, latest.distance)
      const frame: WireSnapshot<MotionFrame> = { ...latest, id, motion, cars: carState, inspect }
      // packWalkers returns an exact slice. Transfer that private copy, never
      // the reusable scratch, vehicle state or player pose.
      render.postMessage(frame, [motion.buffer])
    })
    return {
      guide,
      stats,
      first: first.promise,
      update(view) {
        const { c, cam, time, yaw, speed, distance, trail, dt } = view
        const { ride } = c
        actors = simulation.step(dt, c.p, distance, time)
        traffic?.advance(carState, time, c.p)
        // Capture the same tick even if a warp or resize happens just before an ACK.
        latest = {
          time,
          display: { ...display },
          aspect: cam.aspect,
          distance,
          p: c.viewPosition.clone(),
          yaw,
          speed,
          player: c.playerPose(),
          eye: cam.position.toArray(),
          rotation: cam.quaternion.toArray(),
          layers: cam.layers.mask,
          // The panorama and portrait have different lenses; switching
          // seasons on the same screen can retain its temporal history.
          boom: view.exhibit
            ? { ...c.boom, revision: -1 - 2 * c.boom.revision - Number(!!view.exhibit.faceCamera) }
            : c.boom,
          exhibit: view.exhibit,
          ride: ride && {
            car: ride.car, from: ride.from, to: ride.to, y: ride.y,
            floor: ride.floor, open: ride.open, moving: ride.moving,
          },
          liftIndex: ride ? world.lifts.indexOf(ride.lift) : -1,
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
}
