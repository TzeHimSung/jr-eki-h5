import type { MotionFrame } from '../../core/frameData.ts'
import { renderFrames } from '../../core/renderFrames.ts'
import { bakeCity, cityTransfers } from './cityBake.ts'
import type { CitySource } from './citySource.ts'
import type { DeviceReceipt, RenderBoot, RenderMessage } from './messages.ts'

// CPU preparation only. No WebGL context, DOM or gameplay clock in this worker.
self.onmessage = ({ data: { loader, device, looks } }: MessageEvent<RenderBoot>) => {
  const fail = (error: unknown) =>
    self.postMessage({ kind: 'error', error: String(error) } satisfies RenderMessage)
  const frames = renderFrames(looks, (frame) => device.postMessage(frame))
  device.onmessage = ({ data }: MessageEvent<DeviceReceipt>) => {
    if (data.kind === 'submitted') frames.submitted(data.id)
  }
  self.onmessageerror = device.onmessageerror = loader.onmessageerror = () => fail('Invalid render message')
  loader.onmessage = async ({ data }: MessageEvent<CitySource>) => {
    loader.close()
    try {
      const geometry = await bakeCity(data)
      device.postMessage(geometry, cityTransfers(geometry))
    } catch (error) {
      fail(error)
    }
  }
  self.onmessage = ({ data: frame }: MessageEvent<MotionFrame>) => {
    frames.prepare(frame)
    self.postMessage({
      kind: 'prepared',
      id: frame.id,
      preparedAt: performance.timeOrigin + performance.now(),
      inputBytes: frame.player.byteLength + frame.motion.byteLength + frame.cars.byteLength,
    } satisfies RenderMessage)
  }
}
