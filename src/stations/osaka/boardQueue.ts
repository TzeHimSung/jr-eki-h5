import type { Texture } from 'three'
import type { BoardFace } from './platformPainter.ts'

type Job = { map: Texture; face: BoardFace; distance: number; paint: () => void }
export type BoardRequest = ReturnType<typeof boardQueue>['request']
type BoardChannel = {
  postMessage: (message: BoardFace) => void
  onmessage: ((event: MessageEvent<ImageBitmap | null>) => void) | null
  onmessageerror: ((event: MessageEvent) => void) | null
  onerror?: ((event: ErrorEvent) => void) | null
  terminate?: () => void
  close?: () => void
}

function startWorker(): BoardChannel | null {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null
  try {
    return new Worker(new URL('./boards.worker.ts', import.meta.url), {
      type: 'module',
      name: 'platform-boards',
    })
  } catch {
    return null
  }
}

// One bitmap in flight per visit. Never queue historical departures or allow a
// burst of worker replies to turn into a burst of mipmap uploads on one draw.
export function boardQueue(
  signal: AbortSignal,
  upload: (map: Texture) => void,
  worker: BoardChannel | null = startWorker(),
) {
  const pending = new Map<Texture, Job>()
  const displayed = new Map<Texture, ImageBitmap>()
  let active: Job | undefined
  let ready: ImageBitmap | undefined
  const stats = { threaded: !!worker, uploaded: 0, discarded: 0 }
  function stop() {
    worker?.terminate?.()
    worker?.close?.()
    worker = null
    stats.threaded = false
  }
  if (worker) {
    worker.onmessage = ({ data }: MessageEvent<ImageBitmap | null>) => {
      if (!data) return stop()
      if (!worker || !active || signal.aborted) data.close()
      else ready = data
    }
    if ('terminate' in worker) {
      worker.onerror = (event) => {
        event.preventDefault()
        stop()
      }
    }
    worker.onmessageerror = stop
  }
  signal.addEventListener(
    'abort',
    () => {
      stop()
      active = undefined
      pending.clear()
      ready?.close()
      ready = undefined
      for (const image of displayed.values()) image.close()
      displayed.clear()
    },
    { once: true },
  )

  function request(map: Texture, face: BoardFace, distance: number, paint: () => void) {
    if (!signal.aborted) pending.set(map, { map, face, distance, paint })
  }

  function commit({ map, paint }: Job, image?: ImageBitmap) {
    displayed.get(map)?.close()
    displayed.delete(map)
    if (image) {
      map.image = image
      map.needsUpdate = true
      displayed.set(map, image)
    } else paint()
    upload(map)
    stats.uploaded++
  }
  function step() {
    if (signal.aborted) return
    if (active) {
      if (worker && !ready) return
      if (pending.has(active.map)) {
        ready?.close()
        stats.discarded++
      } else commit(active, ready)
      active = undefined
      ready = undefined
      if (!worker) return
    }
    if (!pending.size) return
    let job: Job | undefined
    for (const entry of pending.values()) if (!job || entry.distance < job.distance) job = entry
    if (!job) return
    pending.delete(job.map)
    if (!worker) return commit(job)
    active = job
    try {
      worker.postMessage(job.face)
    } catch {
      // Keep the active request for the next frame's local fallback.
      stop()
    }
  }
  return { request, step, stats }
}
