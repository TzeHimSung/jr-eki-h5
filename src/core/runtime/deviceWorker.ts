import { createDevice, type DeviceHooks } from './device.ts'
import type { DeviceBoot } from './messages.ts'

export function runDeviceWorker<TGeometry = unknown, TStreets = unknown, TFace = unknown>(
  hooks: DeviceHooks<TGeometry, TStreets, TFace>,
) {
  const visit = new AbortController()
  self.onmessage = ({ data }: MessageEvent<DeviceBoot | 'close'>) => {
    if (data === 'close') {
      visit.abort()
      return
    }
    createDevice(data, hooks, visit.signal, (message) => self.postMessage(message)).catch((error) => {
      if (!visit.signal.aborted) self.postMessage({ kind: 'error', error: String(error) })
    })
  }
}
