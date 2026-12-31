import type { Texture } from 'three'
import { context2D, drawingSurface, releaseDrawingSurface } from '../canvas.ts'

type Job<TFace> = {
  map: Texture
  face: TFace
  distance: number
  paint: () => void
  priority: number
  stream?: string
}
export type BoardRequest<TFace = unknown> = {
  (map: Texture, face: TFace, paint: () => void, priority?: number): void
  (map: Texture, face: TFace, distance: number, paint: () => void, priority?: number, stream?: string): void
}

export type BoardChannel<TFace = unknown> = {
  postMessage: (message: TFace) => void
  onmessage: ((event: MessageEvent<ImageBitmap | null>) => void) | null
  onmessageerror: ((event: MessageEvent) => void) | null
  onerror?: ((event: ErrorEvent) => void) | null
  terminate?: () => void
  close?: () => void
}

// Remember the dimensions, not the original canvas: after a successful worker
// upload the texture owns a bitmap, and a later failure needs a fresh surface.
export function boardPainter<TFace>(map: Texture, paint: (c: CanvasRenderingContext2D, face: TFace) => void) {
  const { width, height } = map.image as ReturnType<typeof drawingSurface>
  return (face: TFace, boards?: BoardRequest<TFace>, distance = 0, priority = 1) => {
    function local() {
      const image = map.image as ReturnType<typeof drawingSurface> | ImageBitmap
      const surface = 'getContext' in image ? image : drawingSurface(width, height)
      paint(context2D(surface), face)
      map.image = surface
      map.needsUpdate = true
    }
    if (boards) boards(map, face, distance, local, priority)
    else local()
  }
}

// Two pipeline slots per visit. Refill on receipt, not just on the next draw:
// one result can wait for upload while the worker paints the next face. Only
// one unanswered message at a time, since legacy channels return untagged images.
export function boardQueue<TFace = unknown>(
  signal: AbortSignal,
  upload: (map: Texture) => void,
  worker: BoardChannel<TFace> | null = null,
) {
  const pending = new Map<Texture, Job<TFace>>()
  const displayed = new Map<Texture, ImageBitmap>()
  const ready: { job: Job<TFace>; image: ImageBitmap }[] = []
  let active: Job<TFace> | undefined
  let sentAt = 0
  let closed = false
  const stats = { threaded: !!worker, uploaded: 0, discarded: 0 }
  function stop() {
    if (!worker) return
    worker.onmessage = ({ data }) => data?.close()
    worker.onmessageerror = null
    if ('terminate' in worker) worker.onerror = null
    worker.terminate?.()
    worker.close?.()
    worker = null
    stats.threaded = false
  }
  function close() {
    if (closed) return
    closed = true
    signal.removeEventListener('abort', close)
    stop()
    active = undefined
    pending.clear()
    for (const { image } of ready) image.close()
    ready.length = 0
    for (const image of displayed.values()) image.close()
    displayed.clear()
  }
  if (worker) {
    worker.onmessage = ({ data }) => {
      if (!data) return stop()
      if (!worker || !active || closed) return data.close()
      ready.push({ job: active, image: data })
      active = undefined
      dispatch()
    }
    if ('terminate' in worker) {
      worker.onerror = (event) => {
        event.preventDefault()
        stop()
      }
    }
    worker.onmessageerror = stop
  }
  if (signal.aborted) close()
  else signal.addEventListener('abort', close, { once: true })

  const request: BoardRequest<TFace> = (
    map: Texture,
    face: TFace,
    distance: number | (() => void),
    paint?: (() => void) | number,
    priority?: number,
    stream?: string,
  ) => {
    if (closed) return
    if (typeof distance === 'function') {
      pending.set(map, { map, face, distance: 0, paint: distance, priority: typeof paint === 'number' ? paint : 0 })
    } else if (typeof paint === 'function') {
      // Older prefetch callers use Infinity for a non-interactive standby map.
      priority ??= distance === Infinity ? 2 : 0
      pending.set(map, { map, face, distance, paint, priority, stream })
    }
  }

  function before(a: Job<TFace>, b: Job<TFace>) {
    if (a.priority !== b.priority) return a.priority < b.priority
    // Keep companion screens FIFO. As the viewer approaches, newer samples
    // otherwise look closer and can overtake a waiting crop indefinitely.
    if (a.stream !== undefined && a.stream === b.stream) return false
    return a.distance < b.distance
  }

  function take() {
    let job: Job<TFace> | undefined
    for (const entry of pending.values()) {
      if (ready.some(({ job }) => job.map === entry.map)) continue
      if (!job || before(entry, job)) job = entry
    }
    if (job) pending.delete(job.map)
    return job
  }

  function dispatch() {
    if (!worker || active || ready.length >= 2 || !pending.size) return
    active = take()
    if (!active) return
    try {
      sentAt = performance.now()
      worker.postMessage(active.face)
    } catch {
      // Keep the active request for the next frame's local fallback.
      stop()
    }
  }

  function commit({ map, paint }: Job<TFace>, image?: ImageBitmap) {
    const previous = displayed.get(map)
    if (previous) {
      previous.close()
      displayed.delete(map)
    }
    if (image) {
      releaseDrawingSurface(map.image as ReturnType<typeof drawingSurface>)
      map.image = image
      map.needsUpdate = true
      displayed.set(map, image)
    } else paint()
    upload(map)
    stats.uploaded++
  }

  function step() {
    if (closed) return
    // A dead worker behind a MessagePort cannot emit an error on this end.
    if (worker && active && performance.now() - sentAt > 5000) stop()
    for (let i = ready.length - 1; i >= 0; i--) {
      const { job, image } = ready[i]
      const newer = pending.get(job.map)
      // Coalesce a continuous feed before dispatch. Never starve it by
      // discarding every completed sample when painting is slower than input.
      if (!newer || (job.stream !== undefined && job.stream === newer.stream)) continue
      image.close()
      ready.splice(i, 1)
      stats.discarded++
    }
    if (ready.length) {
      const index = ready.length > 1 && before(ready[1].job, ready[0].job) ? 1 : 0
      const { job, image } = ready.splice(index, 1)[0]
      commit(job, image)
    } else if (!worker) {
      const job = active && !pending.has(active.map) ? active : take()
      active = undefined
      if (job) commit(job)
    }
    dispatch()
  }
  return { request, step, close, stats }
}
