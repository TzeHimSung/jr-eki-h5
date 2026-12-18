import { animator, type Frame } from '../../core/frameData.ts'
import { bakeCity, cityTransfers } from './cityBake.ts'
import type { CitySource } from './citySource.ts'
import type { RenderBoot } from './messages.ts'

// CPU preparation only. No WebGL context, DOM or gameplay clock in this worker.
self.onmessage = ({ data: { loader, device, looks } }: MessageEvent<RenderBoot>) => {
  const prepare = animator(looks)
  loader.onmessage = async ({ data }: MessageEvent<CitySource>) => {
    loader.close()
    try {
      const geometry = await bakeCity(data)
      device.postMessage(geometry, cityTransfers(geometry))
    } catch (error) {
      self.postMessage({ error: String(error) })
    }
  }
  self.onmessage = ({ data: frame }: MessageEvent<Frame>) => {
    const start = performance.now()
    prepare(frame.data, frame.count, frame.time, frame.speed)
    frame.prepMs = performance.now() - start
    device.postMessage(frame, [frame.data.buffer, frame.cars.buffer])
  }
}
