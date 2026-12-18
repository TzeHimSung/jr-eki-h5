import { animator, type Costume, type Frame, type MotionFrame } from './frameData.ts'
import { frameQueue } from './frameQueue.ts'

// The device's inbox stays bounded even when it spends many ticks drawing.
// postMessage copies the pose buffer synchronously, so the animator may
// reuse its own storage for the next tick while the device consumes its copy.
export function renderFrames(looks: Costume[], post: (frame: Frame) => void) {
  const animate = animator(looks)
  let latest: Frame
  const device = frameQueue((id, inspect) => {
    post({ ...latest, id, inspect })
  })
  return {
    prepare({ motion, ...view }: MotionFrame) {
      // Ignore stale input before touching the mutable pose workspace.
      if (latest && view.id <= latest.id) return
      const start = performance.now()
      const { data, count } = animate(motion, view.time, view.speed)
      latest = { ...view, data, count, prepMs: performance.now() - start }
      device.request(view.inspect, view.id)
    },
    submitted: device.complete,
  }
}
