import type { MotionFrame } from '../../core/frameData.ts'
import { renderFrames } from '../../core/renderFrames.ts'
import type { DeviceReceipt, RenderBoot, RenderMessage } from '../../core/runtime/messages.ts'
import { bakeCity, cityTransfers } from '../city/bake.ts'
import type { CityProfile, CitySource } from '../city/types.ts'

// CPU preparation only. No WebGL context, DOM or gameplay clock in this worker.
self.onmessage = ({ data: { loader, device, looks, cityProfile } }: MessageEvent<RenderBoot<CityProfile>>) => {
  const fail = (error: unknown) =>
    self.postMessage({ kind: 'error', error: String(error) } satisfies RenderMessage)
  const frames = renderFrames(looks, (frame) => device.postMessage(frame, [frame.data.buffer]))
  device.onmessage = ({ data }: MessageEvent<DeviceReceipt>) => {
    if (data.kind === 'submitted') frames.submitted(data.id, data.poses)
  }
  self.onmessageerror = device.onmessageerror = loader.onmessageerror = () => fail('Invalid render message')
  loader.onmessage = async ({ data }: MessageEvent<CitySource | null>) => {
    loader.close()
    try {
      if (!data || !cityProfile) {
        device.postMessage(null)
        return
      }
      const geometry = await bakeCity(data, cityProfile)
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
