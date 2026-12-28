import { animator, stride, type Costume, type Frame, type MotionFrame } from './frameData.ts'
import { frameQueue } from './frameQueue.ts'

// One buffer can be in flight. While the device owns it we keep preparing
// the latest pose in a second workspace, even if multiple ticks coalesce.
// A synchronous copy (e.g. a local consumer) leaves that workspace attached.
export function renderFrames(looks: Costume[], post: (frame: Frame) => void) {
  const animate = animator(looks)
  const capacity = (looks.length + 1) * stride * Float32Array.BYTES_PER_ELEMENT
  let workspace = new ArrayBuffer(capacity)
  let returned: ArrayBuffer | undefined
  let latest: Frame
  const device = frameQueue((id, inspect) => {
    post({ ...latest, id, inspect })
  })
  return {
    prepare({ motion, ...view }: MotionFrame) {
      // Ignore stale input before touching the mutable pose workspace.
      if (latest && view.id <= latest.id) return
      const start = performance.now()
      if (!workspace.byteLength) {
        workspace = returned ?? new ArrayBuffer(capacity)
        returned = undefined
      }
      const { data, count } = animate(motion, view.time, view.speed, workspace, view.p)
      latest = { ...view, data, count, prepMs: performance.now() - start }
      device.request(view.inspect, view.id)
    },
    submitted(id: number, storage?: ArrayBuffer) {
      // Only the active receipt can return storage. complete may synchronously
      // send a newer pose prepared in the other workspace.
      if (!device.complete(id)) return false
      if (storage?.byteLength === capacity) returned = storage
      return true
    },
  }
}
